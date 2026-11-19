/*
  ESP32 IoT Smart Thermostat

  main.cpp only wires the parts together:
    Hardware       - DHT11 sensor and relay
    Thermostat     - the control decision (lib/ThermostatCore, testable on a PC)
    EventQueue     - events waiting to be sent
    WifiManager    - Wi-Fi connection
    BackendClient  - HTTPS calls to the Node.js backend
    TargetStore    - target temperature saved in flash

  The thermostat keeps working when the Wi-Fi or backend is down.
*/

#include <Arduino.h>
#include "BackendClient.h"
#include "Config.h"
#include "EventQueue.h"
#include "Hardware.h"
#include "Secrets.h"
#include "TargetStore.h"
#include "Thermostat.h"
#include "WifiManager.h"

namespace {

Hardware hardware(config::kDhtPin, config::kDhtType, config::kRelayPin, config::kRelayActiveLow);
TargetStore targetStore;
WifiManager wifi(secrets::kWifiSsid, secrets::kWifiPassword);
BackendClient backend(secrets::kBackendUrl, secrets::kApiKey, secrets::kDeviceId);
core::Thermostat thermostat(config::kHysteresisC, config::kDefaultTargetC);
core::EventQueue events;

float lastTemperatureC = NAN;
float lastHumidity = NAN;
uint32_t lastReadMs = 0;
uint32_t lastSyncMs = 0;

void queueEvent(core::EventType type) {
  events.push({type, lastTemperatureC, lastHumidity, thermostat.target(), static_cast<uint32_t>(millis())});
}

/** Read the sensor, decide, switch the relay, and queue the resulting events. */
void runControlCycle() {
  const SensorReading reading = hardware.readSensor();
  if (!reading.valid) {
    Serial.println("DHT11 read failed");
    return;
  }
  lastTemperatureC = reading.temperatureC;
  lastHumidity = reading.humidity;

  const core::Thermostat::Update update = thermostat.update(reading.temperatureC);
  if (update.fanChanged) {
    hardware.setFan(thermostat.fanOn());
    queueEvent(thermostat.fanOn() ? core::EventType::FanOn : core::EventType::FanOff);
  }
  if (update.targetReached) queueEvent(core::EventType::TargetReached);

  Serial.printf("Temp: %.1f C  Hum: %.0f %%  Target: %.1f  Fan: %s  Wi-Fi: %s\n",
                lastTemperatureC, lastHumidity, thermostat.target(),
                thermostat.fanOn() ? "ON" : "OFF", wifi.connected() ? "OK" : "down");
}

/** Send queued events; stop at the first failure and retry at the next sync. */
void flushEvents() {
  while (!events.empty()) {
    if (backend.sendEvent(events.front(), millis()) == SendResult::Failed) return;
    events.pop();
  }
}

/** Send the latest reading and adopt the target that was set on the dashboard. */
void syncWithBackend() {
  if (isnan(lastTemperatureC)) return;

  const ReadingReply reply =
      backend.sendReading(lastTemperatureC, lastHumidity, thermostat.fanOn(), thermostat.target());
  if (!reply.ok) return;

  if (reply.hasTarget && fabsf(reply.targetC - thermostat.target()) > 0.01f) {
    thermostat.setTarget(reply.targetC);
    targetStore.save(reply.targetC);
    Serial.printf("Target updated from dashboard: %.1f C\n", reply.targetC);
  }
  flushEvents();
}

}  // namespace

void setup() {
  Serial.begin(115200);

  hardware.begin();
  targetStore.begin();
  const float savedTarget = targetStore.load(config::kDefaultTargetC);
  if (core::Thermostat::isValidTarget(savedTarget)) thermostat.setTarget(savedTarget);

  wifi.begin(config::kWifiConnectTimeoutMs);
  queueEvent(core::EventType::Boot);
}

void loop() {
  const uint32_t now = millis();

  if (now - lastReadMs >= config::kReadIntervalMs) {
    lastReadMs = now;
    runControlCycle();
  }
  if (now - lastSyncMs >= config::kSyncIntervalMs) {
    lastSyncMs = now;
    syncWithBackend();
  }
  wifi.maintain(now, config::kWifiRetryIntervalMs);
}
