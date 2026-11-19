#pragma once

#include <Preferences.h>

/** Keeps the target temperature in flash so it survives a reboot. */
class TargetStore {
 public:
  void begin();
  float load(float fallbackC);
  void save(float targetC);

 private:
  Preferences prefs_;
};
