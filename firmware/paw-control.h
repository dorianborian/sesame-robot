#pragma once

#include <stdint.h>

// All angles are logical, before per-servo subtrim. The normal servo writer
// also remembers its last targets so a new session can ease out of any pose.
namespace PawControl {
enum Phase { Idle, Waiting, Sitting, Tracking, Lowering, Standing };
enum class Mode : uint8_t { Right, Left, Both };
struct Axes { int x, y; };
struct Frame { Axes left, right; };
struct Angles { int hip, knee; };

Phase phase = Idle;
Mode mode = Mode::Right, pawsToLower = Mode::Right;
Angles leftTarget, rightTarget;
uint32_t lastFrame = 0, lastWrite = 0;
uint32_t lastStep[8] = {};
uint8_t nextChannel = 0;
int position[8] = {90, 90, 90, 90, 90, 90, 90, 90};
constexpr uint32_t timeoutMs = 1200;

inline bool busy() { return phase != Idle; }
inline bool receiving() { return phase == Waiting || phase == Sitting || phase == Tracking; }

inline void stop() {
  if (phase == Waiting) phase = Idle;
  else if (phase == Sitting || phase == Tracking) phase = Lowering;
}

inline void expire(uint32_t now) {
  if (receiving() && now - lastFrame >= timeoutMs) stop();
}

// Reserve control first. A lost start response must never move the robot.
inline void start(uint32_t now, Mode selected) {
  mode = selected;
  phase = Waiting;
  lastFrame = now;
}

inline void aim(uint32_t now, Mode selected, const Frame& frame) {
  if (phase == Waiting || selected != mode) {
    // Changing sides goes through the seated, feet-down pose. Until then a
    // stop must also lower the old paw, even after several quick switches.
    pawsToLower = phase == Waiting ? selected : Mode::Both;
    mode = selected;
    phase = Sitting;
  }
  lastFrame = now;
  // Mirror the left servos so both sticks use the same directions.
  leftTarget = {45 - frame.left.x * 45 / 100, 90 + frame.left.y * 90 / 100};
  rightTarget = {135 + frame.right.x * 45 / 100, 90 - frame.right.y * 90 / 100};
}

// Lower the rear before lifting either paw. Return every selected paw to
// its standing target before straightening the rear.
inline void tick(uint32_t now, uint32_t motorDelayMs, void (*writeAngle)(uint8_t, int)) {
  expire(now);
  // Keep servicing HTTP between writes, including the final delay before unlocking.
  if (phase == Idle || phase == Waiting || now - lastWrite < motorDelayMs) return;
  const bool stand = phase == Standing;
  const bool right = phase == Tracking && mode != Mode::Left;
  const bool left = phase == Tracking && mode != Mode::Right;
  // Channel order from ServoName: R1 R2 L1 L2 R4 R3 L3 L4.
  // An unselected paw stays at its standing angles.
  const int targets[] = {
    right ? rightTarget.hip : 135, stand ? 45 : 60,
    left ? leftTarget.hip : 45, stand ? 135 : 120,
    stand ? 0 : 78, right ? rightTarget.knee : 180,
    left ? leftTarget.knee : 0, stand ? 180 : 102
  };
  bool settled = true;
  // Rotate the first channel so a moving hip cannot starve the knee.
  const uint8_t first = nextChannel;
  for (uint8_t offset = 0; offset < 8; ++offset) {
    const uint8_t i = (first + offset) % 8;
    // An interrupted sit may start from REST or a manually adjusted pose.
    // Hold the support legs where they are until the selected paws are down.
    if (phase == Lowering) {
      const bool moveRight = pawsToLower != Mode::Left && (i == 0 || i == 5);
      const bool moveLeft = pawsToLower != Mode::Right && (i == 2 || i == 6);
      if (!moveRight && !moveLeft) continue;
    }
    const int delta = targets[i] - position[i];
    if (!delta) continue;
    if (now - lastStep[i] < 25) {
      settled = false;
      continue;
    }
    const int step = delta < -5 ? -5 : (delta > 5 ? 5 : delta);
    position[i] += step;
    writeAngle(i, position[i]);
    lastStep[i] = lastWrite = now;
    nextChannel = (i + 1) % 8;
    if (motorDelayMs) return;
    if (step != delta) settled = false;
  }
  if (!settled) return;
  if (phase == Sitting) {
    pawsToLower = mode;
    phase = Tracking;
  } else if (phase == Lowering) phase = Standing;
  else if (phase == Standing) phase = Idle;
}
}  // namespace PawControl
