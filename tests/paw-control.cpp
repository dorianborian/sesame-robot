// c++ -std=c++11 tests/paw-control.cpp -o /tmp/test-paw && /tmp/test-paw
#include <cassert>
#include <cstdlib>
#include "../firmware/paw-control.h"

using namespace PawControl;
const int stand[] = {135, 45, 45, 135, 0, 180, 0, 180};
int actual[8] = {90, 90, 90, 90, 90, 90, 90, 90};
int writes = 0;
bool switching = false;
uint32_t now = UINT32_MAX - 400;
uint32_t spacing = 0, previousWrite = 0, previousStep[8] = {};

void record(uint8_t i, int angle) {
  assert(i < 8 && angle >= 0 && angle <= 180);
  assert(std::abs(actual[i] - angle) <= 5);
  assert(now - previousWrite >= spacing);
  assert(now - previousStep[i] >= 25);
  previousStep[i] = previousWrite = now;
  if (phase == Tracking || phase == Lowering) {
    const Mode moving = switching && phase == Lowering ? Mode::Both : mode;
    if (i == 0 || i == 5) assert(moving != Mode::Left);
    else if (i == 2 || i == 6) assert(moving != Mode::Right);
    else assert(false);  // Support legs must stay still.
  }
  if (phase == Tracking) {
    assert(actual[1] == 60 && actual[3] == 120 && actual[4] == 78 && actual[7] == 102);
  }
  if (phase == Standing) {
    if (switching || mode != Mode::Left) assert(actual[0] == 135 && actual[5] == 180);
    if (switching || mode != Mode::Right) assert(actual[2] == 45 && actual[6] == 0);
  }
  actual[i] = angle;
  ++writes;
}

void advance(uint32_t ms) {
  now += ms;
  tick(now, spacing, record);
}

void recover() {
  assert(!receiving());
  for (int i = 0; busy() && i < 120000; ++i) advance(1);
  assert(!busy() && now - previousWrite >= spacing);
  for (int i = 0; i < 8; ++i) assert(actual[i] == stand[i]);
}

void fromRest() {
  for (int i = 0; i < 8; ++i) actual[i] = position[i] = 90;
}

void testInterruptions(Mode selected, bool rest, uint32_t delayMs) {
  spacing = delayMs;
  // Cover every 25 ms stop point through sitting, lifting and tracking.
  for (int steps = 0; steps <= 200; ++steps) {
    if (rest) fromRest();
    start(now, selected);
    const Frame frame = {{-100, 100}, {100, 100}};
    aim(now, selected, frame);
    for (int i = 0; i < steps; ++i) {
      aim(now, selected, frame);
      advance(25);
    }
    stop();
    stop();
    recover();
  }
}

void testSpacing(Mode selected, uint32_t delayMs) {
  spacing = delayMs;
  fromRest();
  // Poll every millisecond, including across the timer wrap.
  now = UINT32_MAX - 100;
  start(now, selected);
  const int hipR = selected == Mode::Left ? 135 : 180;
  const int kneeR = selected == Mode::Left ? 180 : 0;
  const int hipL = selected == Mode::Right ? 45 : 0;
  const int kneeL = selected == Mode::Right ? 0 : 180;
  for (int i = 0; i < 120000; ++i) {
    if (i % 300 == 0) aim(now, selected, {{100, 100}, {100, 100}});
    advance(1);
    if (phase == Tracking && actual[0] == hipR && actual[5] == kneeR &&
        actual[2] == hipL && actual[6] == kneeL) break;
  }
  assert(phase == Tracking && actual[0] == hipR && actual[5] == kneeR);
  assert(actual[2] == hipL && actual[6] == kneeL);
  // Every selected joint gets a turn even when the hip targets keep changing.
  for (int i = 0; i < (selected == Mode::Both ? 4 : 2); ++i) {
    const int x = -100 + 10 * i;
    aim(now, selected, {{x, -100}, {x, -100}});
    advance(delayMs + 25);
  }
  if (selected != Mode::Left) assert(actual[0] < 180 && actual[5] > 0);
  if (selected != Mode::Right) assert(actual[2] > 0 && actual[6] < 180);
  advance(timeoutMs);
  assert(phase == Lowering);
  recover();
}

void testTargets(Mode selected) {
  spacing = 0;
  fromRest();
  start(now, selected);
  for (int i = 0; i < 60; ++i) {
    aim(now, selected, {{0, 0}, {0, 0}});
    advance(25);
    if (phase == Sitting) assert(actual[5] >= 90 && actual[6] <= 90);
  }
  assert(phase == Tracking && mode == selected && actual[0] == 135 && actual[2] == 45);
  assert(actual[5] == (selected == Mode::Left ? 180 : 90));
  assert(actual[6] == (selected == Mode::Right ? 0 : 90));

  // Independent corners, partial travel and releasing one stick while holding the other.
  struct Sample { Axes axes; int hip, knee; };
  const Sample samples[] = {
    {{-100, 100}, 90, 0}, {{-100, -100}, 90, 180}, {{100, -100}, 180, 180},
    {{100, 100}, 180, 0}, {{0, 0}, 135, 90}, {{40, -50}, 153, 135}
  };
  for (const auto& left : samples) {
    for (const auto& right : samples) {
      // A full knee sweep takes 36 steps at 5 degrees per step.
      for (int i = 0; i < 36; ++i) {
        aim(now, selected, {left.axes, right.axes});
        advance(25);
      }
      assert(actual[0] == (selected == Mode::Left ? 135 : right.hip));
      assert(actual[5] == (selected == Mode::Left ? 180 : right.knee));
      assert(actual[2] == (selected == Mode::Right ? 45 : 180 - left.hip));
      assert(actual[6] == (selected == Mode::Right ? 0 : 180 - left.knee));
    }
  }
  advance(timeoutMs);
  assert(phase == Lowering);
  recover();
}

void testSwitch(Mode from, Mode to, uint32_t delayMs) {
  spacing = delayMs;
  const Frame high = {{-100, 100}, {100, 100}};
  for (int steps = 0; steps <= 200; ++steps) {
    start(now, from);
    for (int i = 0; i < 150; ++i) {
      aim(now, from, high);
      advance(25);
    }
    assert(phase == Tracking);
    assert(actual[5] == (from == Mode::Left ? 180 : 0));
    assert(actual[6] == (from == Mode::Right ? 0 : 180));

    // A switch must plant the old paw before lifting the new one, with
    // no movement of the rear legs and no new session.
    switching = true;
    aim(now, to, high);
    assert(phase == Sitting);
    for (int i = 0; i < steps; ++i) {
      const Phase before = phase;
      aim(now, to, high);
      advance(25);
      assert(actual[1] == 60 && actual[3] == 120 && actual[4] == 78 && actual[7] == 102);
      if (before == Sitting && phase == Tracking) {
        assert(actual[0] == 135 && actual[2] == 45 && actual[5] == 180 && actual[6] == 0);
      }
    }
    if (steps == 200) {
      assert(phase == Tracking && mode == to);
      assert(actual[5] == (to == Mode::Left ? 180 : 0));
      assert(actual[6] == (to == Mode::Right ? 0 : 180));
    }
    // Interrupt every step, including a second selection before the first tick.
    if (steps == 0) aim(now, from, high);
    stop();
    recover();
    switching = false;
  }
}

int main() {
  const Mode modes[] = { Mode::Right, Mode::Left, Mode::Both };
  const uint32_t delays[] = { 0, 1, 20, 45, 500 };
  for (auto selected : modes) {
    // Losing the start response cannot cause movement, even near millis rollover.
    const int before = writes;
    start(now, selected);
    advance(timeoutMs - 1);
    assert(busy() && writes == before);
    advance(1);
    assert(!busy() && writes == before);

    testTargets(selected);
    testInterruptions(selected, true, 0);
    testInterruptions(selected, false, 0);
    testInterruptions(selected, true, 20);
    testInterruptions(selected, false, 20);
    for (auto delayMs : delays) testSpacing(selected, delayMs);
    for (auto other : modes) {
      if (other == selected) continue;
      testSwitch(selected, other, 0);
      testSwitch(selected, other, 20);
    }
  }
}
