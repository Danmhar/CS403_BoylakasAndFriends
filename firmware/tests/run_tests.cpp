// Build and run on a PC (no ESP32 needed):
//   g++ -std=c++11 -Wall -Wextra -I../lib/ThermostatCore run_tests.cpp ../lib/ThermostatCore/*.cpp -o run_tests && ./run_tests
#include <math.h>
#include <stdio.h>
#include <string.h>
#include "EventQueue.h"
#include "Payload.h"
#include "Thermostat.h"

static int failures = 0;
static int checks = 0;
#define CHECK(cond) do { checks++; if (!(cond)) { failures++; printf("FAIL line %d: %s\n", __LINE__, #cond); } } while (0)

using namespace core;

static void testThermostat() {
  Thermostat t(1.0f, 30.0f);
  CHECK(!t.fanOn());

  Thermostat::Update u = t.update(30.9f);                 // inside the band: nothing happens
  CHECK(!u.fanChanged && !u.targetReached && !t.fanOn());

  u = t.update(31.5f);                                    // above target + hysteresis: fan on
  CHECK(u.fanChanged && !u.targetReached && t.fanOn());

  u = t.update(31.8f);                                    // still hot: no new change
  CHECK(!u.fanChanged && t.fanOn());

  u = t.update(30.5f);                                    // cooling, not at target yet
  CHECK(!u.fanChanged && !u.targetReached && t.fanOn());

  u = t.update(30.0f);                                    // reached the target: reported once
  CHECK(!u.fanChanged && u.targetReached && t.fanOn());
  u = t.update(29.8f);
  CHECK(!u.targetReached);                                // not reported again

  u = t.update(28.9f);                                    // below target - hysteresis: fan off
  CHECK(u.fanChanged && !t.fanOn());

  t.update(31.5f);                                        // second cycle reports again
  u = t.update(29.5f);
  CHECK(u.targetReached);

  t.setTarget(25.0f);                                     // a new target restarts the report
  CHECK(t.target() == 25.0f);
  u = t.update(24.0f);
  CHECK(u.targetReached);

  CHECK(Thermostat::isValidTarget(10.0f) && Thermostat::isValidTarget(40.0f));
  CHECK(!Thermostat::isValidTarget(9.9f) && !Thermostat::isValidTarget(40.1f));
}

static Event makeEvent(EventType type, uint32_t atMs) {
  Event e = {type, 31.4f, 66.0f, 30.0f, atMs};
  return e;
}

static void testEventQueue() {
  EventQueue q;
  CHECK(q.empty());
  q.push(makeEvent(EventType::Boot, 1));
  q.push(makeEvent(EventType::FanOn, 2));
  CHECK(q.size() == 2 && q.front().type == EventType::Boot);
  q.pop();
  CHECK(q.front().type == EventType::FanOn);
  q.pop();
  q.pop();                                                // popping an empty queue is harmless
  CHECK(q.empty());

  for (uint32_t i = 1; i <= EventQueue::kCapacity + 3; i++) q.push(makeEvent(EventType::FanOff, i));
  CHECK(q.size() == EventQueue::kCapacity);
  CHECK(q.front().atMs == 4);                             // the 3 oldest were dropped
}

static void testPayload() {
  char buf[200];
  size_t n = buildReadingJson(buf, sizeof(buf), "esp32-01", 30.54f, 65.4f, false, 28.0f);
  CHECK(n > 0);
  CHECK(strcmp(buf, "{\"deviceId\":\"esp32-01\",\"temp\":30.5,\"hum\":65,\"fan\":false,\"target\":28.0}") == 0);

  n = buildReadingJson(buf, sizeof(buf), "esp32-01", NAN, NAN, true, 30.0f);   // NaN must never reach the JSON
  CHECK(n > 0 && strstr(buf, "nan") == nullptr && strstr(buf, "\"temp\":0.0") != nullptr);

  char tiny[10];
  CHECK(buildReadingJson(tiny, sizeof(tiny), "esp32-01", 30.0f, 60.0f, true, 30.0f) == 0);   // too small

  Event e = {EventType::FanOn, 31.4f, 66.0f, 30.0f, 1000};
  n = buildEventJson(buf, sizeof(buf), "esp32-01", e, 31000);
  CHECK(strcmp(buf, "{\"deviceId\":\"esp32-01\",\"type\":\"FAN_ON\",\"temp\":31.4,\"hum\":66,\"target\":30.0,\"ageSec\":30}") == 0);

  e.atMs = 4294967000u;                                   // millis() rollover: age is still small
  buildEventJson(buf, sizeof(buf), "esp32-01", e, 700);
  CHECK(strstr(buf, "\"ageSec\":0}") != nullptr);

  char topic[64];
  CHECK(buildTopic(topic, sizeof(topic), "thermostat", "esp32-01", "reading") > 0);
  CHECK(strcmp(topic, "thermostat/esp32-01/reading") == 0);
  char tinyTopic[8];
  CHECK(buildTopic(tinyTopic, sizeof(tinyTopic), "thermostat", "esp32-01", "reading") == 0);

  float target = 0;
  CHECK(parseTarget("{\"ok\":true,\"target\":31.5}", target) && target == 31.5f);
  CHECK(parseTarget("{\"ok\":true,\"target\": 28}", target) && target == 28.0f);
  CHECK(parseTarget("{\"target\":31}", target) && target == 31.0f);          // the message the backend publishes
  CHECK(!parseTarget("{\"ok\":true}", target));
  CHECK(!parseTarget("{\"target\":99}", target));
  CHECK(!parseTarget("{\"target\":\"abc\"}", target));
  CHECK(!parseTarget("", target));
}

int main() {
  testThermostat();
  testEventQueue();
  testPayload();
  printf("%d checks, %d failed\n", checks, failures);
  return failures == 0 ? 0 : 1;
}
