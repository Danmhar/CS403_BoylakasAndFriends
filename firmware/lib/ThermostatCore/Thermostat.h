#pragma once

namespace core {

constexpr float kMinTargetC = 10.0f;
constexpr float kMaxTargetC = 40.0f;

/**
  The decision logic only: no pins, no Wi-Fi. It turns the fan on above
  target + hysteresis and off below target - hysteresis, and reports once
  per cooling cycle when the room has come down to the target.
*/
class Thermostat {
 public:
  struct Update {
    bool fanChanged;
    bool targetReached;
  };

  static bool isValidTarget(float targetC) { return targetC >= kMinTargetC && targetC <= kMaxTargetC; }

  Thermostat(float hysteresisC, float initialTargetC);

  void setTarget(float targetC);
  float target() const { return targetC_; }
  bool fanOn() const { return fanOn_; }

  Update update(float temperatureC);

 private:
  float hysteresisC_;
  float targetC_;
  bool fanOn_ = false;
  bool reachedReported_ = false;
};

}  // namespace core
