#pragma once

#include <Arduino.h>
#include "Events.h"

enum class SendResult {
  Ok,         // the backend stored it
  Rejected,   // the backend refused it (HTTP 400): do not retry
  Failed      // no connection, timeout, server error: try again later
};

struct ReadingReply {
  bool ok = false;
  bool hasTarget = false;
  float targetC = 0.0f;       // the target currently set on the dashboard
};

/** Talks to the Node.js backend over HTTPS. */
class BackendClient {
 public:
  BackendClient(const char* baseUrl, const char* apiKey, const char* deviceId);

  ReadingReply sendReading(float temperatureC, float humidity, bool fanOn, float targetC);
  SendResult sendEvent(const core::Event& event, uint32_t nowMs);

 private:
  int post(const char* path, const char* body, String* response);

  const char* baseUrl_;
  const char* apiKey_;
  const char* deviceId_;
};
