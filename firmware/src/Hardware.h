#pragma once

#include <Arduino.h>
#include <DHT.h>

struct SensorReading {
  bool valid;
  float temperatureC;
  float humidity;
};

/** The only place that touches the sensor and the relay pin. */
class Hardware {
 public:
  Hardware(uint8_t dhtPin, uint8_t dhtType, uint8_t relayPin, bool relayActiveLow);

  void begin();
  SensorReading readSensor();
  void setFan(bool on);

 private:
  DHT dht_;
  uint8_t relayPin_;
  bool relayActiveLow_;
};
