// c++ -std=c++11 tests/paw-control.cpp -o /tmp/test-paw && /tmp/test-paw
#include <cassert>
#include <cstdlib>
#include "../firmware/paw-control.h"

using namespace PawControl;
int actual[8] = {90, 90, 90, 90, 90, 90, 90, 90};
int writes = 0;

void record(uint8_t i, int angle) {
  assert(i < 8 && angle >= 0 && angle <= 180);
  assert(std::abs(actual[i] - angle) <= 5);
  if (phase == Tracking) assert(i == 0 || i == 5);  // R1 and R3 only
  if (phase == Standing) assert(actual[5] == 180 || i == 5);
  actual[i] = angle;
  ++writes;
}

void expectStand() {
  const int stand[] = {135, 45, 45, 135, 0, 180, 0, 180};
  assert(!busy());
  for (int i = 0; i < 8; ++i) assert(actual[i] == stand[i]);
}

int main() {
  // Losing the start response cannot cause movement, including near millis rollover.
  uint32_t now = UINT32_MAX - 400;
  start(now);
  tick(now + timeoutMs - 1, record);
  assert(busy() && writes == 0);
  now += timeoutMs;
  tick(now, record);
  assert(!busy() && writes == 0);

  start(now);
  for (int i = 0; i < 60; ++i) {
    now += 25;
    aim(now, 0, 0);
    tick(now, record);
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
      now += 25;
      aim(now, corner[0], corner[1]);
      tick(now, record);
    }
    assert(actual[0] == corner[2] && actual[5] == corner[3]);
  }
  now += timeoutMs;
  tick(now, record);
  assert(phase == Lowering && !receiving());
  // From the highest position the paw lands before the rear straightens.
  for (int i = 0; i < 60; ++i) tick(now += 25, record);
  expectStand();

  // Stop during the transition, then again while tracking.
  for (int steps = 3; steps <= 43; steps += 40) {
    start(now);
    aim(now, 0, 0);
    for (int i = 0; i < steps; ++i) tick(now += 25, record);
    stop();
    stop();
    assert(!receiving());
    for (int i = 0; i < 50; ++i) tick(now += 25, record);
    expectStand();
  }
}
