# P1dc author handoff

**Author PASS.** See the [P1dc task card](../tasks/P1dc-input-clear-form-reset.md) and independent return below.
The clean runtime commit on `codex/P1d` is
`dcd338fdcd05af0dc98602cf8a6a2b00fc4b12a4`, based on main
`b4e25762f0d90fe0f1cb742a87f26adeb1174f95` through merge `4c55763c`.
The author handoff note is the only change from the tested runtime to the author candidate.

Both native Reset button failures reproduced in a declarative consumer.
Keyboard Clear followed by Reset now restores `SAP SE` and a visible,
keyboard-reachable Clear button. Typing `Draft` into an initially empty
field and pressing Reset restores empty and skips Clear in Tab order.
Pinned UI5 2.28.1 `Input.js:onBeforeRendering` derives Clear from the live
value. React now reads its browser-restored value after the cancelable
Reset event. The probe verified external form ownership, `FormData`,
an updated native default, cancellation, current controlled values, and
consumer events. Successful Reset emits no input or change event.

Fresh frozen install, generation, typecheck, Registry build and plan check
passed. The expected shared-file fallback led to one unfiltered main run
and one unfiltered Storybook run. All checks ran headless with zero retries,
failures, flakes or skips.

| Gate | Passed |
|---|---:|
| Focused reset and P1db keyboard pairs | 11 |
| Scoped main, including actual consumers, localization and pixels | 1,068 |
| Paired accessibility trees | 52 |
| Scoped Storybook | 169 |
| Full main | 2,337 |
| Full Storybook | 4,829 |
| Smoke main / Storybook | 13 / 35 |

The six AX matrices covered 1,388 pairs and found zero differences in the
94 owned cases. All 414 owned pixel pairs matched dimensions and stayed
below 2%. The 411 P1d-owned removals are preserved, as are the ordered
12,888 non-owned entries and their fingerprints. No new exclusions or
allowances. Full evidence is in `.integration/p1dc/REPORT.md` in the
author worktree.

P1d, P1db and P1dc were still open at author handoff. Ports 4760–4762 were
released. Zero pushes and zero remote CI runs.

## Independent review and return

Returned the P1d, P1db and P1dc candidate `185dda3347e2f8333316ef0f548ab6b76f31ee2d`
against `b4e25762f0d90fe0f1cb742a87f26adeb1174f95`. The independent workspace
retains staged index tree `2f6ce76fb3cc450fbfd9650ce59f565d1d7d63c5`. The
implementation remains on `codex/P1d`, and all three cards remain open.

Both original native Reset paths and both P1db keyboard repairs passed.
Independent scripted verification passed 2,668 checks with zero failures,
flakes, skips or retries. The reviewer compared 414 owned pixel pairs below
2% and 94 owned accessibility cases with zero differences after exact
allowances. All 411 P1d deletions and the ordered 12,888 other-owner records
were verified. The reviewer ran zero unfiltered suites, pushes or remote CI.

Separate declarative consumer probes reproduced three remaining problems:

1. Typing into an empty-default field, disabling `showClearIcon`, resetting
   and re-enabling Clear leaves an empty field with a stale Clear Tab stop.
   The callback only listens while `showClearIcon` is enabled. The consumed
   value cache can outlive the reset.
2. Repeating the same user edit after native Reset fires `onInput` but misses
   `onChange` and `onValueChange`. The sequence also reproduces with keyboard
   Clear, Reset, and keyboard Clear. A plain React input reproduces the same
   lost change event. The standalone Petalo value callback is routed through
   the React change event. Reset itself emits none of these edit callbacks.
3. After committing `Confirmed` with Enter, a native `form.reset()` while
   the field remains focused restores empty. Escape then writes `Confirmed`
   and emits input because the confirmation cache still holds the pre-reset
   value. The previous-value cache is owned by the P1d keyboard behavior.

The full report, replay consumers and logs are preserved under
`/Users/qiang/orca/workspaces/Shadcn-Fiori/review-P1dc/.integration/P1dc-review/`.
See `REPORT.md`, `reset-probe.log` and `reset-supplement.log`.

Reset-related state returned twice. The owner approved the
[reset and consumer-event contract](../decisions.md#2026-12-03--make-a-successful-native-reset-the-input-edit-boundary).
[P1dd](../tasks/P1dd-input-reset-edit-boundary.md) is queued for separate
scheduling. P1ec proceeds on current local `main`.
