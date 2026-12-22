#pragma once
#include <stdint.h>

// Map monotonic uptime to UTC. A new clock sample may change the target
// offset, but it must not move an already running event timeline backwards.
class EventClock {
 public:
  bool synced() const { return initialized; }

  void observe(uint64_t uptime, uint64_t utc) {
    if (!initialized) {
      initialized = true;
      offset = static_cast<int64_t>(utc) - static_cast<int64_t>(uptime);
      lastAdjustment = uptime;
    } else {
      at(uptime);
    }
    target = static_cast<int64_t>(utc) - static_cast<int64_t>(uptime);
  }

  uint64_t at(uint64_t uptime) {
    if (!initialized) return 0;
    // Slew at most 1/8 ms per elapsed ms, keeping sub-step time for the next read.
    const int64_t limit = static_cast<int64_t>((uptime - lastAdjustment) / 8);
    if (limit > 0) {
      const int64_t delta = target - offset;
      offset += delta < -limit ? -limit : delta > limit ? limit : delta;
      lastAdjustment += static_cast<uint64_t>(limit) * 8;
    }
    return static_cast<uint64_t>(static_cast<int64_t>(uptime) + offset);
  }

 private:
  bool initialized = false;
  uint64_t lastAdjustment = 0;
  int64_t offset = 0;
  int64_t target = 0;
};
