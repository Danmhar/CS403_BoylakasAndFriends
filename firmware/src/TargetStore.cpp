#include "TargetStore.h"

namespace {
const char* const kNamespace = "thermostat";
const char* const kKey = "target";
}  // namespace

void TargetStore::begin() { prefs_.begin(kNamespace, false); }

float TargetStore::load(float fallbackC) { return prefs_.getFloat(kKey, fallbackC); }

void TargetStore::save(float targetC) { prefs_.putFloat(kKey, targetC); }
