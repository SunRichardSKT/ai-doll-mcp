#include <cassert>
#include "../firmware/src/event_clock.h"

int main() {
  EventClock clock;
  const uint64_t utc = 1797931310000ULL;
  assert(clock.at(1000) == 0);
  clock.observe(1000, utc);
  assert(clock.at(1000) == utc);
  const auto press = clock.at(2000);
  clock.observe(2100, utc - 1000); // A backwards server clock sample during a press.
  auto previous = press;
  for (uint64_t uptime = 2100; uptime <= 3600; ++uptime) {
    const auto time = clock.at(uptime);
    assert(time >= previous);
    previous = time;
  }
  assert(clock.at(3600) > press);
  clock.observe(4000, utc + 10000);
  const auto before = clock.at(4000);
  assert(clock.at(5000) > before);
}
