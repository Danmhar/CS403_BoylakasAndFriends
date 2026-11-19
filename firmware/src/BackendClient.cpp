#include "BackendClient.h"

#include <HTTPClient.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include "Config.h"
#include "Payload.h"

BackendClient::BackendClient(const char* baseUrl, const char* apiKey, const char* deviceId)
    : baseUrl_(baseUrl), apiKey_(apiKey), deviceId_(deviceId) {}

int BackendClient::post(const char* path, const char* body, String* response) {
  if (WiFi.status() != WL_CONNECTED) return -1;

  WiFiClientSecure client;
  client.setInsecure();          // skips certificate checking: acceptable for a class project
  HTTPClient http;
  http.setConnectTimeout(config::kHttpConnectTimeoutMs);
  http.setTimeout(config::kHttpTimeoutMs);
  if (!http.begin(client, String(baseUrl_) + path)) return -1;

  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", apiKey_);
  const int status = http.POST(body);
  if (status > 0 && response != nullptr) *response = http.getString();
  http.end();
  return status;
}

ReadingReply BackendClient::sendReading(float temperatureC, float humidity, bool fanOn, float targetC) {
  ReadingReply reply;
  char body[160];
  if (core::buildReadingJson(body, sizeof(body), deviceId_, temperatureC, humidity, fanOn, targetC) == 0) {
    return reply;
  }

  String response;
  const int status = post("/api/readings", body, &response);
  Serial.printf("POST /api/readings -> %d\n", status);
  if (status != 200) return reply;

  reply.ok = true;
  reply.hasTarget = core::parseTarget(response.c_str(), reply.targetC);
  return reply;
}

SendResult BackendClient::sendEvent(const core::Event& event, uint32_t nowMs) {
  char body[192];
  if (core::buildEventJson(body, sizeof(body), deviceId_, event, nowMs) == 0) return SendResult::Rejected;

  const int status = post("/api/events", body, nullptr);
  Serial.printf("POST /api/events (%s) -> %d\n", core::eventName(event.type), status);
  if (status == 200) return SendResult::Ok;
  if (status == 400) return SendResult::Rejected;
  return SendResult::Failed;
}
