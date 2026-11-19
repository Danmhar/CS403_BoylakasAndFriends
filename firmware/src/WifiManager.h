#pragma once

#include <Arduino.h>

class WifiManager {
 public:
  WifiManager(const char* ssid, const char* password);

  /** Tries to connect for up to timeoutMs, then carries on (the thermostat works offline). */
  void begin(uint32_t timeoutMs);

  /** Call from loop(): retries the connection when it has been lost. */
  void maintain(uint32_t nowMs, uint32_t retryIntervalMs);

  bool connected() const;

 private:
  const char* ssid_;
  const char* password_;
  uint32_t lastTryMs_ = 0;
};
