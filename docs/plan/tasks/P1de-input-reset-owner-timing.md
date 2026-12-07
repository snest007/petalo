# P1de — Honor Input reset when form ownership or event timing changes

Queued for separate scheduling. Continue on `codex/P1d` in `.worktrees/P1d`
from `0a1314c4` and merge then-current local `main` first. Use the
[P1dd review](../returns/P1dd.md#independent-review-and-return) and the
[approved reset rules](../decisions.md#2026-12-03--make-a-successful-native-reset-the-input-edit-boundary).
Budget: two local hypotheses per failing check, about two hours, zero pushes.

## Review findings

- The capture listener checks `field.form` before the native default action.
  When an `onReset` handler reassigns the same external Input to the form
  being reset, the browser resets the field but the component misses it.
  Moving out of the form leaves the value intact while the component adopts it
  as the Escape revert point. Replay `reset-boundaries.mjs` and the saved
  candidate and base traces in the P1dd independent review worktree.
- The public Escape handler can call `form.reset()` as part of a trusted key
  event. When it returns, Input's own handler restores a pre-reset value
  before the deferred reset update. This adds an edit to a successful reset.
- A synthetic reset notification leaves the native value intact. The P1dd
  handler still uses it to update the revert point.

## Acceptance

- Reassign an uncontrolled Input into and out of the resetting form during
  `onReset`. Check real value, FormData, focus, Clear and Tab, Escape, and the
  first repeated edit's `onChange` and `onValueChange`. A field the browser
  resets uses the restored value. A field that moves away keeps its previous
  edit state.
- On one trusted Escape key event, let the public handler invoke native
  `form.reset()` while the field is focused. Check the actual reset value and
  FormData, retained focus, and exactly one reset notification with no edit.
- Confirm that dispatching a notification alone preserves the current value
  and its last confirmed Escape revert point. Retain canceled reset, stable
  controlled values, ordinary external forms and FormData behavior. Preserve
  all three P1dd paths and both P1db keyboard repairs.
- Run the focused browser replays before broader checks. Verify actual Input
  consumers, including the choice-control integration in VariantManagement,
  and complete the author gate and independent review. Tick P1d, P1db, P1dc,
  P1dd and P1de only after acceptance.
