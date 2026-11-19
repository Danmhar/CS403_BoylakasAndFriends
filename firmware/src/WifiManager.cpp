#include "WifiManager.h"

#include <WiFi.h>

WifiManager::WifiManager(const char* ssid, const char* password) : ssid_(ssid), password_(password) {}

void WifiManager::begin(uint32_t timeoutMs) {
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(ssid_, password_);

  Serial.print("Connecting to Wi-Fi");
  const uint32_t startMs = millis();
  while (!connected() && millis() - startMs < timeoutMs) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();

  if (connected()) {
    Serial.print("Connected, IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("Wi-Fi not connected yet: running offline, will keep retrying");
  }
}

void WifiManager::maintain(uint32_t nowMs, uint32_t retryIntervalMs) {
  if (connected() || nowMs - lastTryMs_ < retryIntervalMs) return;
  lastTryMs_ = nowMs;
  WiFi.disconnect();
  WiFi.begin(ssid_, password_);
}

bool WifiManager::connected() const {
  return WiFi.status() == WL_CONNECTED;
}
