/*
  ESP32 IoT Smart Thermostat (MQTT)

  main.cpp only wires the parts together:
    Hardware     - DHT11 sensor and relay
    Thermostat   - the control decision (lib/ThermostatCore, testable on a PC)
    EventQueue   - events waiting to be published
    WifiManager  - Wi-Fi connection
    MqttLink     - MQTT connection to the broker (readings, events, status, target)
    TargetStore  - target temperature saved in flash

  The thermostat keeps working when the Wi-Fi or the broker is down.
*/

#include <Arduino.h>
#include "Config.h"
#include "EventQueue.h"
#include "Hardware.h"
#include "MqttLink.h"
#include "Secrets.h"
#include "TargetStore.h"
#include "Thermostat.h"
#include "WifiManager.h"

namespace {

Hardware hardware(config::kDhtPin, config::kDhtType, config::kRelayPin, config::kRelayActiveLow);
TargetStore targetStore;
WifiManager wifi(secrets::kWifiSsid, secrets::kWifiPassword);
MqttLink mqtt(secrets::kMqttHost, secrets::kMqttPort, secrets::kMqttUsername, secrets::kMqttPassword,
              secrets::kDeviceId);
core::Thermostat thermostat(config::kHysteresisC, config::kDefaultTargetC);
core::EventQueue events;

float lastTemperatureC = NAN;
float lastHumidity = NAN;
uint32_t lastReadMs = 0;
uint32_t lastPublishMs = 0;
uint32_t eventRetryAtMs = 0;
bool eventBackoff = false;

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

  Serial.printf("Temp: %.1f C  Hum: %.0f %%  Target: %.1f  Fan: %s  Wi-Fi: %s  MQTT: %s\n",
                lastTemperatureC, lastHumidity, thermostat.target(), thermostat.fanOn() ? "ON" : "OFF",
                wifi.connected() ? "OK" : "down", mqtt.connected() ? "OK" : "down");
}

/** A new target arrived from the dashboard: use it and keep it in flash. */
void applyDashboardTarget() {
  float target = 0.0f;
  if (!mqtt.takeTarget(target)) return;
  if (fabsf(target - thermostat.target()) <= 0.01f) return;
  thermostat.setTarget(target);
  targetStore.save(target);
  Serial.printf("Target updated from dashboard: %.1f C\n", target);
}

void publishReading() {
  if (!mqtt.connected() || isnan(lastTemperatureC)) return;
  mqtt.publishReading(lastTemperatureC, lastHumidity, thermostat.fanOn(), thermostat.target());
}

/** Publish queued events in order; after a failure wait a little before trying again. */
void flushEvents(uint32_t now) {
  if (events.empty() || !mqtt.connected()) return;
  if (eventBackoff && static_cast<int32_t>(now - eventRetryAtMs) < 0) return;
  eventBackoff = false;
  while (!events.empty()) {
    if (!mqtt.publishEvent(events.front(), now)) {
      eventBackoff = true;
      eventRetryAtMs = now + config::kEventRetryMs;
      return;
    }
    events.pop();
  }
}

}  // namespace

void setup() {
  Serial.begin(115200);

  hardware.begin();
  targetStore.begin();
  const float savedTarget = targetStore.load(config::kDefaultTargetC);
  if (core::Thermostat::isValidTarget(savedTarget)) thermostat.setTarget(savedTarget);

  wifi.begin(config::kWifiConnectTimeoutMs);
  mqtt.begin();
  queueEvent(core::EventType::Boot);
}

void loop() {
  const uint32_t now = millis();

  mqtt.loop(now);
  applyDashboardTarget();

  if (now - lastReadMs >= config::kReadIntervalMs) {
    lastReadMs = now;
    runControlCycle();
  }
  if (now - lastPublishMs >= config::kPublishIntervalMs) {
    lastPublishMs = now;
    publishReading();
  }
  flushEvents(now);
  wifi.maintain(now, config::kWifiRetryIntervalMs);
}
