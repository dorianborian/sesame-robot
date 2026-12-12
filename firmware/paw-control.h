#pragma once

#include <stdint.h>

// All angles are logical, before per-servo subtrim. The normal servo writer
// also remembers its last targets so a new session can ease out of any pose.
namespace PawControl {
enum Phase { Idle, Waiting, Sitting, Tracking, Lowering, Standing };
Phase phase = Idle;
uint32_t lastFrame = 0, lastStep = 0;
int hip = 135, knee = 90;
int position[8] = {90, 90, 90, 90, 90, 90, 90, 90};
constexpr uint32_t timeoutMs = 1200;

inline bool busy() { return phase != Idle; }
inline bool receiving() { return phase == Waiting || phase == Sitting || phase == Tracking; }

inline void stop() {
  if (phase == Waiting) phase = Idle;
  else if (phase == Sitting) phase = Standing;
  else if (phase == Tracking) phase = Lowering;
}

inline void expire(uint32_t now) {
  if (receiving() && now - lastFrame >= timeoutMs) stop();
}

// Reserve control first. A lost start response must never move the robot.
inline void start(uint32_t now) {
  phase = Waiting;
  lastFrame = now;
}

inline void aim(uint32_t now, int x, int y) {
  if (phase == Waiting) phase = Sitting;
  lastFrame = now;
  // The stock poses span R1 90..180 and R3 0..180 degrees.
  hip = 135 + x * 45 / 100;
  knee = 90 - y * 90 / 100;
}

// Lower the rear before lifting the front right leg. Put the foot back
// down before straightening the rear. Never block the web server here.
inline void tick(uint32_t now, void (*writeAngle)(uint8_t, int)) {
  expire(now);
  if (phase == Idle || phase == Waiting || now - lastStep < 25) return;
  lastStep = now;
  const bool stand = phase == Standing;
  const bool follow = phase == Tracking;
  // Channel order from ServoName: R1 R2 L1 L2 R4 R3 L3 L4.
  const int targets[] = {
    follow ? hip : 135, stand ? 45 : 60, 45, stand ? 135 : 120,
    stand ? 0 : 78, follow ? knee : 180, 0, stand ? 180 : 102
  };
  bool settled = true;
  for (uint8_t i = 0; i < 8; ++i) {
    const int delta = targets[i] - position[i];
    if (!delta) continue;
    const int step = delta < -5 ? -5 : (delta > 5 ? 5 : delta);
    position[i] += step;
    writeAngle(i, position[i]);
    if (step != delta) settled = false;
  }
  if (!settled) return;
  if (phase == Sitting) phase = Tracking;
  else if (phase == Lowering) phase = Standing;
  else if (phase == Standing) phase = Idle;
}
}  // namespace PawControl
