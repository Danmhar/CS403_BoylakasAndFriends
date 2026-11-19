#pragma once

#include <stddef.h>
#include <stdint.h>
#include "Events.h"

namespace core {

/* Each builder returns the JSON length, or 0 if the buffer was too small. */
size_t buildReadingJson(char* out, size_t capacity, const char* deviceId,
                        float temperatureC, float humidity, bool fanOn, float targetC);

size_t buildEventJson(char* out, size_t capacity, const char* deviceId,
                      const Event& event, uint32_t nowMs);

/** Finds "target":<number> in the backend reply. False if missing or out of range. */
bool parseTarget(const char* json, float& targetC);

}  // namespace core
