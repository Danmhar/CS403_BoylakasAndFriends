#pragma once

#include <Arduino.h>
#include <MQTT.h>
#include <WiFiClientSecure.h>
#include "Events.h"

/**
  The ESP32's connection to the MQTT broker.
    publishes  thermostat/<id>/reading  and  /event   (QoS 1)
    publishes  thermostat/<id>/status   "online" (retained); the broker sends "offline" (Last Will)
    subscribes thermostat/<id>/target   target temperature from the dashboard
*/
class MqttLink {
 public:
  MqttLink(const char* host, uint16_t port, const char* username, const char* password, const char* deviceId);

  void begin();
  void loop(uint32_t nowMs);               // call every loop(): keeps the link alive and reconnects
  bool connected();

  bool publishReading(float temperatureC, float humidity, bool fanOn, float targetC);
  bool publishEvent(const core::Event& event, uint32_t nowMs);

  /** True once for each new target received from the dashboard. */
  bool takeTarget(float& targetC);

 private:
  static void handleMessage(String& topic, String& payload);
  void onMessage(const String& topic, const String& payload);
  bool connectToBroker();

  const char* host_;
  uint16_t port_;
  const char* username_;
  const char* password_;
  const char* deviceId_;

  char readingTopic_[64];
  char eventTopic_[64];
  char statusTopic_[64];
  char targetTopic_[64];

  WiFiClientSecure net_;
  MQTTClient client_;

  uint32_t lastAttemptMs_ = 0;
  bool hasAttempted_ = false;
  bool targetPending_ = false;
  float pendingTargetC_ = 0.0f;

  static MqttLink* instance_;
};
