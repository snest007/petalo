# P1db — Finish Input keyboard parity

Continue on `codex/P1d` in `.worktrees/P1d` from `41b1a93b`, merging local
main first. See the [P1d return](../returns/P1d.md). Budget: two local
hypotheses per failing check, about two hours, zero pushes. Own these two
Input behaviors, their paired checks and `docs/plan/returns/P1db.md`.

## Review findings

1. `registry/ui/input.tsx` InputIcon key-down and key-up handle modified
   Enter and Space as plain activation. Reproduce in both directions using
   the `input-action` fixture. Match the modifier guards in
   `InputIcon.js:_onkeydown/_onkeyup` and `Keys.js`. Verify plain Enter and
   Space each activate once and Shift+Enter, Control+Space, Alt+Enter and
   Meta+Space never activate.
2. Standalone Input with Clear and a linked value-state message sends
   Shift+Tab from the first link to Clear. Match
   `Input.js:_addLinksEventListeners` and
   `valueStateNavigation.js:attachListeners`. Pair the combined configuration.
   Use the platform shortcut to focus the first link and check that reverse
   Tab returns to the field. Keep the usual Clear navigation and test both.

Evidence is under `.worktrees/review-P1d/.integration/P1d-review/` in
`REPORT.md`, `input-icon-modifier-probe.log` and `input-link-focus-probe.log`.

## Acceptance

Pass both paired regressions, preserve public APIs and other owners'
fingerprints, and recheck the consumers that use the affected Input and
InputIcon paths. Complete the P1d test gate and independent review on the
latest candidate before ticking P1d and P1db.
