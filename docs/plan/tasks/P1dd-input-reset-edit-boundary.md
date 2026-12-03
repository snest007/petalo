# P1dd — Preserve Input edit behavior after native form reset

Queued for separate scheduling. Continue on `codex/P1d` in `.worktrees/P1d`
from `185dda33` and merge then-current local `main` first. See the
[P1dc return](../returns/P1dc.md#independent-review-and-return) and
[approved reset rules](../decisions.md#2026-12-03--make-a-successful-native-reset-the-input-edit-boundary).
Budget: two local hypotheses per failing check, about two hours, zero pushes.

## Scope

Own the reset behavior of Input, its fixtures, and consumer-facing regression
tests. The returned implementation only synchronizes Clear while the feature
is enabled. It leaves the Escape revert value and the next edit's event
tracking tied to the pre-reset value. Replay the review's declarative React
consumer and `reset-probe.log` and `reset-supplement.log` before changing source.

## Acceptance

1. **Escape after focused reset.** With an empty default, enter `Confirmed`
   and confirm it with Enter. Keep Input focused and call native `form.reset()`.
   The actual field value is empty and remains empty on Escape, with no edit
   notification. The post-reset value is the new revert point.
2. **Clear hidden during reset.** With an empty default, type `Supplier`,
   disable `showClearIcon`, activate a native Reset button and enable Clear
   again. Confirm the value is empty and Tab moves to the trailing Value help
   button. A populated restored value makes Clear visible and keyboard reachable.
3. **Repeated edit after reset.** With an empty default, type `x`, reset and
   type `x` again. With a populated default, activate Clear by keyboard, reset
   and activate Clear by keyboard again. Assert the callback counts and values
   for each real edit. Reset emits only the reset notification and each real
   edit emits `onChange` and `onValueChange` once, including the repeat.
   The plain React comparison reproduces the missed change without removing
   this expectation for Petalo.

Run these consumer operations before the full suites. Retain both original
P1dc native Reset paths, cancellation, external form ownership, controlled
values, FormData, and P1db's two keyboard repairs. Recheck actual Input
consumers, the owned native comparisons and the author gate. Require
independent review against the latest integration candidate before ticking
P1d, P1db, P1dc and P1dd.
