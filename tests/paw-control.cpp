// c++ -std=c++11 tests/paw-control.cpp -o /tmp/test-paw && /tmp/test-paw
#include <cassert>
#include <cstdlib>
#include "../firmware/paw-control.h"

using namespace PawControl;
int actual[8] = {90, 90, 90, 90, 90, 90, 90, 90};
int writes = 0;
uint32_t now = UINT32_MAX - 400;
uint32_t spacing = 0, previousWrite = 0, previousStep[8] = {};

void record(uint8_t i, int angle) {
  assert(i < 8 && angle >= 0 && angle <= 180);
  assert(std::abs(actual[i] - angle) <= 5);
  assert(now - previousWrite >= spacing);
  assert(now - previousStep[i] >= 25);
  previousStep[i] = previousWrite = now;
  if (phase == Tracking || phase == Lowering) assert(i == 0 || i == 5);
  if (phase == Standing) assert(actual[5] == 180);
  actual[i] = angle;
  ++writes;
}

void advance(uint32_t ms) {
  now += ms;
  tick(now, spacing, record);
}

void expectStand() {
  const int stand[] = {135, 45, 45, 135, 0, 180, 0, 180};
  assert(!busy() && now - previousWrite >= spacing);
  for (int i = 0; i < 8; ++i) assert(actual[i] == stand[i]);
}

void recover() {
  assert(!receiving());
  for (int i = 0; busy() && i < 60000; ++i) advance(1);
  expectStand();
}

void testInterruptions(bool fromRest, uint32_t delayMs) {
  spacing = delayMs;
  // Cover every 25 ms stop point through sitting and into tracking.
  for (int steps = 0; steps <= 100; ++steps) {
    if (fromRest) {
      for (int i = 0; i < 8; ++i) actual[i] = position[i] = 90;
    }
    start(now);
    aim(now, 0, 0);
    for (int i = 0; i < steps; ++i) {
      aim(now, 0, 0);
      advance(25);
    }
    stop();
    stop();
    recover();
  }
}

void testSpacing(uint32_t delayMs) {
  spacing = delayMs;
  for (int i = 0; i < 8; ++i) actual[i] = position[i] = 90;
  // Poll every millisecond, including across the timer wrap.
  now = UINT32_MAX - 100;
  start(now);
  for (int i = 0; i < 60000 && (phase != Tracking || actual[0] != 180 || actual[5] != 0); ++i) {
    if (i % 300 == 0) aim(now, 100, 100);
    advance(1);
  }
  assert(phase == Tracking && actual[0] == 180 && actual[5] == 0);
  // Both axes must get a turn even when the hip target keeps changing.
  aim(now, -100, -100);
  advance(delayMs + 25);
  aim(now, -90, -100);
  advance(delayMs + 25);
  assert(actual[0] < 180 && actual[5] > 0);
  advance(timeoutMs);
  assert(phase == Lowering);
  recover();
}

int main() {
  // Losing the start response cannot cause movement, including near millis rollover.
  start(now);
  advance(timeoutMs - 1);
  assert(busy() && writes == 0);
  advance(1);
  assert(!busy() && writes == 0);

  start(now);
  for (int i = 0; i < 60; ++i) {
    aim(now, 0, 0);
    advance(25);
    if (phase == Sitting) assert(actual[5] >= 90);
  }
  assert(phase == Tracking && actual[0] == 135 && actual[5] == 90);
  assert(actual[4] == 78 && actual[7] == 102);
  // All four corners must reach both limits without moving the support legs.
  const int corners[][4] = {{-100, 100, 90, 0}, {-100, -100, 90, 180},
                            {100, -100, 180, 180}, {100, 100, 180, 0}};
  for (const auto& corner : corners) {
    // A full knee sweep takes 36 steps at 5 degrees per step.
    for (int i = 0; i < 36; ++i) {
      aim(now, corner[0], corner[1]);
      advance(25);
    }
    assert(actual[0] == corner[2] && actual[5] == corner[3]);
  }
  advance(timeoutMs);
  assert(phase == Lowering && !receiving());
  // From the highest position the paw lands before the rear straightens.
  recover();

  testInterruptions(true, 0);
  testInterruptions(false, 0);
  testInterruptions(true, 20);
  testInterruptions(false, 20);
  testSpacing(0);
  testSpacing(1);
  testSpacing(20);
  testSpacing(45);
  testSpacing(500);
}
