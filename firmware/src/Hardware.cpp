#include "Hardware.h"

Hardware::Hardware(uint8_t dhtPin, uint8_t dhtType, uint8_t relayPin, bool relayActiveLow)
    : dht_(dhtPin, dhtType), relayPin_(relayPin), relayActiveLow_(relayActiveLow) {}

void Hardware::begin() {
  setFan(false);                 // set the "off" level before the pin becomes an output
  pinMode(relayPin_, OUTPUT);
  dht_.begin();
}

SensorReading Hardware::readSensor() {
  const float temperatureC = dht_.readTemperature();
  const float humidity = dht_.readHumidity();
  return {!isnan(temperatureC) && !isnan(humidity), temperatureC, humidity};
}

void Hardware::setFan(bool on) {
  digitalWrite(relayPin_, (on != relayActiveLow_) ? HIGH : LOW);
}
