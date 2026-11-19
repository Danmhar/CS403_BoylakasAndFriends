#pragma once

#include <stddef.h>
#include "Events.h"

namespace core {

/** Fixed-size FIFO. When it is full the oldest event is dropped. */
class EventQueue {
 public:
  enum { kCapacity = 8 };

  void push(const Event& event);
  void pop();
  bool empty() const { return count_ == 0; }
  size_t size() const { return count_; }
  const Event& front() const { return items_[head_]; }

 private:
  Event items_[kCapacity];
  size_t head_ = 0;
  size_t count_ = 0;
};

}  // namespace core
