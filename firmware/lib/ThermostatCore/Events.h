#pragma once

#include <stdint.h>

namespace core {

enum class EventType : uint8_t { Boot, FanOn, FanOff, TargetReached };

inline const char* eventName(EventType type) {
  switch (type) {
    case EventType::Boot: return "BOOT";
    case EventType::FanOn: return "FAN_ON";
    case EventType::FanOff: return "FAN_OFF";
    case EventType::TargetReached: return "TARGET_REACHED";
  }
  return "UNKNOWN";
}

struct Event {
  EventType type;
  float temperatureC;
  float humidity;
  float targetC;
  uint32_t atMs;     // device uptime when it happened
};

}  // namespace core
