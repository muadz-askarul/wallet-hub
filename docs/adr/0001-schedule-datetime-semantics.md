# Schedule clock time and end-day semantics

A schedule carries a clock time as part of the schedule itself: every occurrence keeps the time of day it was created with, instead of being re-based to midnight. The optional end day is inclusive of the whole local day — the schedule may still fire at 09:00 on its final day — so end days are compared against local end-of-day rather than against a UTC-midnight parse of `YYYY-MM-DD`.

## Considered options

- **Time reset to midnight on advance (previous behaviour).** Simpler to reason about, but it silently discards the time the user picked, so reminders created for 09:00 drift to 00:00 after the first completion.
- **End day as local midnight.** Makes "until 31 Dec" exclude 31 Dec's own occurrence whenever the schedule's time is after 00:00, which is the opposite of what a user picking an end date expects.
- **End day as whole local day (chosen).** Keeps the end date inclusive regardless of the schedule's clock time.

## Consequences

- Existing schedules that sit at 00:00 stay there; there is no backfill, because midnight is a legitimate choice and moving someone's schedule silently is worse than leaving it.
- Stored `endDate` values written by earlier versions were parsed as UTC midnight; comparisons use end-of-day on the local date, so an end date is now inclusive in every timezone.
