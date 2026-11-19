#pragma once

#include <Arduino.h>
#include <DHT.h>

/** Hardware pins and behaviour settings (nothing secret here). */
namespace config {

constexpr uint8_t kDhtPin = 4;
constexpr uint8_t kDhtType = DHT11;
constexpr uint8_t kRelayPin = 26;
constexpr bool kRelayActiveLow = false;       // set to match YOUR relay module

constexpr float kHysteresisC = 1.0f;
constexpr float kDefaultTargetC = 30.0f;

constexpr uint32_t kReadIntervalMs = 2000;    // sensor + control loop
constexpr uint32_t kSyncIntervalMs = 15000;   // talk to the backend

constexpr uint32_t kWifiConnectTimeoutMs = 20000;
constexpr uint32_t kWifiRetryIntervalMs = 30000;
constexpr uint32_t kHttpConnectTimeoutMs = 5000;
constexpr uint32_t kHttpTimeoutMs = 6000;

}  // namespace config
