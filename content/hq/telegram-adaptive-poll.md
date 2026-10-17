# Adaptive Telegram poll intervals — deferred

**Status:** Spec only. Do **not** change live timers until laptop + bot are up and RAWI green-lights. Current poll stays 15 min (+ inbound currently broken — separate).

Timezone: America/Toronto (Eastern).

## Desired automation

Poll interval adapts to **activity** and **time of night/day**:

| Condition | Interval |
| --- | --- |
| Actively receiving / processing messages | **5 min** |
| Quiet check (no new messages), night after **~12:00 AM** | **2 hours** |
| Around **~5:00 AM** (still quiet) | **30 min** |
| Around **~7:00 AM** | **15 min** (daytime baseline) |
| Daytime quiet after a hit streak cools down | step toward **30 min** (via **5 min** after empty checks — see below) |

### Activity rule (always)

1. When messages are coming in → shorten to **5 min**.
2. When a check finds **nothing new** → set **5 min** for the next window, then **lengthen** again toward the schedule ceiling (e.g. toward 30 min daytime, or 2h deep night) until activity returns.

Implement as automation (timer resubscribe / cron ladder / small scheduler script on PC) — pick approach when executing.

## Note

Inbound Zapier gap is separate ([diagnosis](/cursor/stores/self/docs/telegram-inbound-diagnosis.md)); adaptive polling only helps once receive works.
