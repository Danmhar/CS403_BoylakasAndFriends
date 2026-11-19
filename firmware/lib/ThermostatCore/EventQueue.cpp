#include "EventQueue.h"

namespace core {

void EventQueue::push(const Event& event) {
  if (count_ == kCapacity) pop();                       // drop the oldest
  items_[(head_ + count_) % kCapacity] = event;
  count_++;
}

void EventQueue::pop() {
  if (count_ == 0) return;
  head_ = (head_ + 1) % kCapacity;
  count_--;
}

}  // namespace core
