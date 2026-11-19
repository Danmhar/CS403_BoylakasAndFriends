#include "Thermostat.h"

namespace core {

Thermostat::Thermostat(float hysteresisC, float initialTargetC)
    : hysteresisC_(hysteresisC), targetC_(initialTargetC) {}

void Thermostat::setTarget(float targetC) {
  targetC_ = targetC;
  reachedReported_ = false;
}

Thermostat::Update Thermostat::update(float temperatureC) {
  Update result = {false, false};

  if (!fanOn_ && temperatureC > targetC_ + hysteresisC_) {
    fanOn_ = true;
    reachedReported_ = false;
    result.fanChanged = true;
  } else if (fanOn_ && temperatureC < targetC_ - hysteresisC_) {
    fanOn_ = false;
    result.fanChanged = true;
  }

  if (fanOn_ && !reachedReported_ && temperatureC <= targetC_) {
    reachedReported_ = true;
    result.targetReached = true;
  }
  return result;
}

}  // namespace core
