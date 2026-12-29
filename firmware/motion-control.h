#pragma once

#include "movement-sequences.h"

// The sketch services HTTP, DNS and the face animation between motor writes.
extern void pollMotion();
extern void writeServoAngle(uint8_t channel, int angle);
extern int motorCurrentDelay;

namespace Motion {
// Settings are small non-negative integers. Reject missing digits, signs,
// decimals and out-of-range values before an unsigned delay can wrap.
inline bool parseSetting(const String& value, int low, int high, int& result) {
  if (!value.length()) return false;
  int number = 0;
  for (unsigned int i = 0; i < value.length(); ++i) {
    if (value[i] < '0' || value[i] > '9') return false;
    number = number * 10 + (value[i] - '0');
    if (number > high) return false;
  }
  if (number < low) return false;
  result = number;
  return true;
}

enum class Kind { Direction, Animation, HoldPose };
struct Command {
  const char* name;
  const char* serial;
  void (*run)();
  Kind kind;
};

// Web, JSON and serial commands share the same interruption and recovery path.
const Command commands[] = {
  {"forward",  "rn wf", runWalkPose,     Kind::Direction},
  {"backward", "rn wb", runWalkBackward, Kind::Direction},
  {"left",     "rn tl", runTurnLeft,     Kind::Direction},
  {"right",    "rn tr", runTurnRight,    Kind::Direction},
  {"rest",     "rn rs", runRestPose,     Kind::HoldPose},
  {"stand",    "rn st", nullptr,         Kind::Animation},  // just the final stand
  {"wave",     "rn wv", runWavePose,     Kind::Animation},
  {"dance",    "rn dn", runDancePose,    Kind::Animation},
  {"swim",     "rn sw", runSwimPose,     Kind::Animation},
  {"point",    "rn pt", runPointPose,    Kind::Animation},
  {"pushup",   "rn pu", runPushupPose,   Kind::Animation},
  {"bow",      "rn bw", runBowPose,      Kind::Animation},
  {"cute",     "rn ct", runCutePose,     Kind::Animation},
  {"freaky",   "rn fk", runFreakyPose,   Kind::Animation},
  {"worm",     "rn wm", runWormPose,     Kind::Animation},
  {"shake",    "rn sk", runShakePose,    Kind::Animation},
  {"shrug",    "rn sg", runShrugPose,    Kind::Animation},
  {"dead",     "rn dd", runDeadPose,     Kind::HoldPose},
  {"crab",     "rn cb", runCrabPose,     Kind::Animation}
};

inline const Command* find(const String& name, bool serial = false) {
  for (const auto& cmd : commands) {
    if (name == (serial ? cmd.serial : cmd.name)) return &cmd;
  }
  return nullptr;
}

constexpr uint32_t timeoutMs = 1200;
const Command* pending = nullptr;
bool playing = false, interrupted = false, standing = false;
uint32_t lastHold = 0;
String session;

inline const char* currentName() {
  if (standing || interrupted) return "stand";
  return pending ? pending->name : "";
}

inline void request(const Command* next) {
  // Latch cancellation even if another request arrives during motor spacing.
  if (playing && next != pending) interrupted = true;
  pending = next;
  session = "";
  if (next && next->kind == Kind::Direction) lastHold = millis();
}

inline void expire() {
  if (pending && pending->kind == Kind::Direction &&
      uint32_t(millis() - lastHold) >= timeoutMs) request(nullptr);
}

// A late refresh or release cannot restart a stopped walk or affect a new one.
inline bool updateHold(const String& id, bool release) {
  expire();
  if (!session.length() || session != id) return false;
  if (release) request(nullptr);
  else lastHold = millis();
  return true;
}

inline bool wait(uint32_t ms, bool motorSpacing = false) {
  const uint32_t start = millis();
  while (uint32_t(millis() - start) < ms) {
    if (interrupted && !motorSpacing) return false;
    pollMotion();
    expire();
    delay(1);
  }
  expire();
  return !interrupted;
}

inline void play() {
  expire();
  if (!pending) return;
  const Command* cmd = pending;
  playing = true;
  if (cmd->run) cmd->run();
  playing = false;

  // Keep any replacement command for the next iteration of loop(). A second
  // stop during recovery must not leave the robot halfway through standing.
  const bool recover = interrupted || cmd->kind != Kind::HoldPose;
  if (!interrupted) request(nullptr);
  interrupted = false;
  if (recover) {
    standing = true;
    runStandPose(1);
    standing = false;
  }
}
}  // namespace Motion

inline bool waitForMotion(uint32_t ms) {
  return Motion::wait(ms);
}

inline void setServoAngle(uint8_t channel, int angle) {
  if (channel >= 8 || Motion::interrupted) return;
  writeServoAngle(channel, angle);
  // Finish the configured spacing even when STOP arrives inside this wait.
  Motion::wait(motorCurrentDelay, true);
}
