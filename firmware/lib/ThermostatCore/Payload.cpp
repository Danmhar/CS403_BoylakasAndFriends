#include "Payload.h"

#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "Thermostat.h"

namespace core {

namespace {

float finiteOrZero(float v) { return isfinite(v) ? v : 0.0f; }

size_t lengthOrZero(int written, size_t capacity) {
  return (written > 0 && static_cast<size_t>(written) < capacity) ? static_cast<size_t>(written) : 0;
}

}  // namespace

size_t buildReadingJson(char* out, size_t capacity, const char* deviceId,
                        float temperatureC, float humidity, bool fanOn, float targetC) {
  const int n = snprintf(out, capacity,
                         "{\"deviceId\":\"%s\",\"temp\":%.1f,\"hum\":%.0f,\"fan\":%s,\"target\":%.1f}",
                         deviceId, finiteOrZero(temperatureC), finiteOrZero(humidity),
                         fanOn ? "true" : "false", finiteOrZero(targetC));
  return lengthOrZero(n, capacity);
}

size_t buildEventJson(char* out, size_t capacity, const char* deviceId,
                      const Event& event, uint32_t nowMs) {
  const uint32_t ageSec = (nowMs - event.atMs) / 1000;   // unsigned maths survives millis() rollover
  const int n = snprintf(out, capacity,
                         "{\"deviceId\":\"%s\",\"type\":\"%s\",\"temp\":%.1f,\"hum\":%.0f,\"target\":%.1f,\"ageSec\":%lu}",
                         deviceId, eventName(event.type), finiteOrZero(event.temperatureC),
                         finiteOrZero(event.humidity), finiteOrZero(event.targetC),
                         static_cast<unsigned long>(ageSec));
  return lengthOrZero(n, capacity);
}

size_t buildTopic(char* out, size_t capacity, const char* prefix, const char* deviceId, const char* leaf) {
  return lengthOrZero(snprintf(out, capacity, "%s/%s/%s", prefix, deviceId, leaf), capacity);
}

bool parseTarget(const char* json, float& targetC) {
  static const char kKey[] = "\"target\":";
  const char* found = strstr(json, kKey);
  if (found == nullptr) return false;
  const char* start = found + sizeof(kKey) - 1;
  char* end = nullptr;
  const float value = strtof(start, &end);
  if (end == start || !Thermostat::isValidTarget(value)) return false;
  targetC = value;
  return true;
}

}  // namespace core
