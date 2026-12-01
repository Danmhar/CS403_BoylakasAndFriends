#pragma once

#include <Arduino.h>
#include <DHT.h>

/** Hardware pins and behaviour settings (nothing secret here). */
namespace config {

constexpr uint8_t kDhtPin = 4;
constexpr uint8_t kDhtType = DHT11;
constexpr uint8_t kRelayPin = 26;
constexpr bool kRelayActiveLow = true;        // set to match YOUR relay module

constexpr float kHysteresisC = 1.0f;
constexpr float kDefaultTargetC = 30.0f;

constexpr uint32_t kReadIntervalMs = 2000;    // sensor + control loop
constexpr uint32_t kPublishIntervalMs = 10000; // how often a reading is published

constexpr uint32_t kWifiConnectTimeoutMs = 20000;
constexpr uint32_t kWifiRetryIntervalMs = 30000;

constexpr const char* kTopicPrefix = "thermostat";   // topics: thermostat/<deviceId>/reading|event|status|target
constexpr uint32_t kMqttRetryIntervalMs = 5000;
constexpr uint32_t kEventRetryMs = 2000;
constexpr int kMqttKeepAliveS = 30;
constexpr int kMqttTimeoutMs = 5000;
constexpr int kMqttBufferBytes = 512;

}  // namespace config
