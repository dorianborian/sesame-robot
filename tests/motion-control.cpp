// c++ -std=c++11 -Itests/host tests/motion-control.cpp -o /tmp/motion && /tmp/motion
#include <cassert>
#include <cstdint>
#include <cstdio>
#include <functional>
#include <string>
#include <vector>

using String = std::string;
#define F(s) s
struct { void println(const char*) {} } Serial;
uint32_t now = 0;
uint32_t millis() { return now; }
void delay(uint32_t ms) { now += ms; }
#include "../firmware/motion-control.h"

int motorCurrentDelay = 20, frameDelay = 100;
struct Write { uint32_t time; uint8_t channel; int angle; };
std::vector<Write> writes;
std::function<void(uint32_t)> onPoll;
uint32_t startTime;
int stopCases = 0;
uint32_t elapsed() { return now - startTime; }

void setFaceWithMode(const String&, FaceAnimMode) {}
void enterIdle() {}
void pollMotion() {
  assert(elapsed() < 60000);  // Catch a missing timeout.
  if (onPoll) onPoll(elapsed());
}

void writeServoAngle(uint8_t i, int angle) {
  assert(!Motion::interrupted && i < 8 && angle >= 0 && angle <= 180);
  if (!writes.empty()) assert(elapsed() - writes.back().time >= uint32_t(motorCurrentDelay));
  writes.push_back({elapsed(), i, angle});
}

void begin(const char* name, int spacing = 20) {
  assert(!Motion::pending && Motion::session.empty() && !Motion::playing && !Motion::standing);
  writes.clear();
  onPoll = nullptr;
  startTime = now = UINT32_MAX - 600;  // Cross millis rollover.
  motorCurrentDelay = spacing;
  Motion::request(Motion::find(name));
  assert(Motion::pending);
}

size_t checkStand() {
  const int stand[] = {135, 45, 45, 135, 0, 180, 0, 180};
  assert(writes.size() >= 8);
  const size_t first = writes.size() - 8;
  for (int i = 0; i < 8; ++i) {
    assert(writes[first + i].channel == i && writes[first + i].angle == stand[i]);
  }
  assert(elapsed() - writes.back().time >= uint32_t(motorCurrentDelay));
  return first;
}

void testInterruptions(const Motion::Command& cmd) {
  assert(Motion::find(cmd.serial, true) == &cmd);
  begin(cmd.name);
  Motion::play();
  if (cmd.kind != Motion::Kind::HoldPose) checkStand();
  else assert(writes.back().angle == 90);  // Rest and Dead hold their final pose.
  const uint32_t duration = elapsed();
  if (String(cmd.name) == "dance") assert(duration == 4420);
  if (cmd.kind == Motion::Kind::Direction) assert(duration == 1200 + 8 * 20);

  // Stop inside frames, inside motor spacing and during the final stand.
  for (uint32_t at = 0; at < duration; at += 37) {
    begin(cmd.name);
    size_t writesAtStop = 0;
    bool stopped = false;
    onPoll = [&](uint32_t t) {
      if (t == at) {
        stopped = true;
        writesAtStop = writes.size();
        Motion::request(nullptr);
        assert(String(Motion::currentName()) == "stand");
      }
    };
    Motion::play();
    assert(stopped && !Motion::pending && writes.size() >= 8);
    // Only the eight standing writes (or the remaining part of them) may follow.
    assert(writes.size() - writesAtStop <= 8);
    checkStand();
    assert(elapsed() <= at + 20 + 8 * 20);
    ++stopCases;
  }
}

int main() {
  for (const auto& cmd : Motion::commands) testInterruptions(cmd);
  assert(!Motion::find("unknown"));
  for (const char* dir : {"forward", "backward", "left", "right"}) {
    for (int spacing : {0, 20, 500}) {
      begin(dir, spacing);
      Motion::session = "abc";
      onPoll = [](uint32_t t) {
        if (t < 3000 && t % 300 == 0) assert(Motion::updateHold("abc", false));
        if (t == 3200) assert(!Motion::updateHold("old", true));
      };
      Motion::play();
      const size_t first = checkStand();
      assert(writes[first].time >= 2700 + Motion::timeoutMs);
      assert(writes[first].time <= 2700 + Motion::timeoutMs + spacing);
      assert(!Motion::updateHold("abc", false));
    }
  }

  // A refresh at the deadline cannot revive a lost controller.
  begin("right");
  Motion::session = "old";
  delay(Motion::timeoutMs);
  assert(!Motion::updateHold("old", false));
  Motion::play();
  assert(writes.empty());
  begin("right");
  Motion::session = "new";
  assert(!Motion::updateHold("old", true));
  onPoll = [](uint32_t t) {
    if (t == 303) assert(Motion::updateHold("new", true));
  };
  Motion::play();
  assert(writes[checkStand()].time == 320);

  // Changing direction during a motor write finishes the stand first. A
  // delayed release of the original direction cannot cancel its replacement.
  begin("forward");
  Motion::session = "first";
  onPoll = [](uint32_t t) {
    if (t == 110) {
      Motion::request(Motion::find("left"));
      Motion::session = "second";
    }
    if (t == 175) {
      assert(String(Motion::currentName()) == "stand");
      assert(!Motion::updateHold("first", true));
      assert(Motion::updateHold("second", false));
    }
  };
  Motion::play();
  assert(checkStand() == 1 && elapsed() == 280);
  assert(String(Motion::currentName()) == "left");
  onPoll = [](uint32_t t) {
    if (t == 395) assert(Motion::updateHold("second", true));
  };
  Motion::play();
  assert(writes[checkStand()].time == 400 && !Motion::pending);

  // STOP while dancing, then a new command while recovering.
  begin("dance");
  onPoll = [](uint32_t t) {
    if (t == 200 || t == 210) Motion::request(nullptr);
    if (t == 230) Motion::request(Motion::find("rest"));
  };
  Motion::play();
  assert(checkStand() == 8);
  assert(elapsed() <= 361 && Motion::pending == Motion::find("rest"));
  onPoll = nullptr;
  Motion::play();
  assert(!Motion::pending && writes.size() == 24 && writes.back().angle == 90);

  int value = 42;
  for (const auto* invalid : {"", "-1", "+1", "1.5", "1e2", " 1", "1x", "501", "999999999999"}) {
    assert(!Motion::parseSetting(invalid, 0, 500, value) && value == 42);
  }
  assert(!Motion::parseSetting("0", 1, 1000, value));
  assert(Motion::parseSetting("0", 0, 500, value) && value == 0);
  assert(Motion::parseSetting("500", 0, 500, value) && value == 500);
  std::printf("%d interruptions, hold timeouts and settings passed\n", stopCases);
}
