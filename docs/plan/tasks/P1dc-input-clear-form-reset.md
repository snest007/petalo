# P1dc — Synchronize Input Clear after native form reset

Continue on `codex/P1d` in `.worktrees/P1d` from `fd37c973`, merging local
main first. See the [P1db return](../returns/P1db.md). Budget: two local
hypotheses per failing check, about two hours, zero pushes.

## Review finding

A native form reset restores the uncontrolled Input value without firing an
input event. `registry/ui/input.tsx` derives Clear availability from a value
cache updated by input events. Starting with `SAP SE`, activate Clear and
then Reset. The value returns while Clear stays hidden. Starting with an
empty default, type `Draft` and activate Reset. The value is empty while
Clear stays visible and focusable.

Replay `form-reset-probe.log` and its declarative consumer under the exact
reviewer worktree at
`/Users/qiang/orca/workspaces/Shadcn-Fiori/review-P1db/.integration/P1db-review/`.
The native SAP fixture keeps Clear consistent with its actual field value
after Reset.

## Acceptance

Prove both initial-value cases with a native Reset button. Synchronize
Clear with successful resets while preserving native reset behavior,
controlled values and consumer events. Rerun the P1db keyboard pairs,
including the validation link with Clear, and the affected Input consumers.
Pass the required author gate and independent review against the latest
candidate before ticking P1d, P1db and P1dc.
