#include "MqttLink.h"

#include <WiFi.h>
#include "Config.h"
#include "Payload.h"

MqttLink* MqttLink::instance_ = nullptr;

MqttLink::MqttLink(const char* host, uint16_t port, const char* username, const char* password, const char* deviceId)
    : host_(host), port_(port), username_(username), password_(password), deviceId_(deviceId),
      client_(config::kMqttBufferBytes) {
  core::buildTopic(readingTopic_, sizeof(readingTopic_), config::kTopicPrefix, deviceId_, "reading");
  core::buildTopic(eventTopic_, sizeof(eventTopic_), config::kTopicPrefix, deviceId_, "event");
  core::buildTopic(statusTopic_, sizeof(statusTopic_), config::kTopicPrefix, deviceId_, "status");
  core::buildTopic(targetTopic_, sizeof(targetTopic_), config::kTopicPrefix, deviceId_, "target");
}

void MqttLink::begin() {
  instance_ = this;
  net_.setInsecure();                                   // skips certificate checking: acceptable for a class project
  client_.begin(host_, port_, net_);
  client_.setKeepAlive(config::kMqttKeepAliveS);
  client_.setTimeout(config::kMqttTimeoutMs);
  client_.setWill(statusTopic_, "offline", true, 1);    // the broker publishes this if the ESP32 disappears
  client_.onMessage(&MqttLink::handleMessage);
}

void MqttLink::loop(uint32_t nowMs) {
  client_.loop();
  if (client_.connected() || WiFi.status() != WL_CONNECTED) return;
  if (hasAttempted_ && nowMs - lastAttemptMs_ < config::kMqttRetryIntervalMs) return;
  hasAttempted_ = true;
  lastAttemptMs_ = nowMs;
  connectToBroker();
}

bool MqttLink::connected() { return client_.connected(); }

bool MqttLink::connectToBroker() {
  Serial.print("Connecting to the MQTT broker...");
  if (!client_.connect(deviceId_, username_, password_)) {
    Serial.println(" failed (check the host, username and password)");
    return false;
  }
  client_.subscribe(targetTopic_, 1);
  client_.publish(statusTopic_, "online", true, 1);
  Serial.println(" connected");
  return true;
}

bool MqttLink::publishReading(float temperatureC, float humidity, bool fanOn, float targetC) {
  char body[160];
  if (!client_.connected()) return false;
  if (core::buildReadingJson(body, sizeof(body), deviceId_, temperatureC, humidity, fanOn, targetC) == 0) return false;
  const bool ok = client_.publish(readingTopic_, body, false, 1);
  Serial.printf("MQTT reading: %s\n", ok ? "sent" : "failed");
  return ok;
}

bool MqttLink::publishEvent(const core::Event& event, uint32_t nowMs) {
  char body[192];
  if (!client_.connected()) return false;
  if (core::buildEventJson(body, sizeof(body), deviceId_, event, nowMs) == 0) return false;
  const bool ok = client_.publish(eventTopic_, body, false, 1);
  Serial.printf("MQTT event %s: %s\n", core::eventName(event.type), ok ? "sent" : "failed");
  return ok;
}

bool MqttLink::takeTarget(float& targetC) {
  if (!targetPending_) return false;
  targetPending_ = false;
  targetC = pendingTargetC_;
  return true;
}

void MqttLink::handleMessage(String& topic, String& payload) {
  if (instance_ != nullptr) instance_->onMessage(topic, payload);
}

// Runs inside client_.loop(): only remember the value here; main applies it.
void MqttLink::onMessage(const String& topic, const String& payload) {
  if (!topic.equals(targetTopic_)) return;
  float target = 0.0f;
  if (core::parseTarget(payload.c_str(), target)) {
    pendingTargetC_ = target;
    targetPending_ = true;
  }
}
