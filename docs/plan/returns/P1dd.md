# P1dd author handoff

**Author PASS.** The [P1dd card](../tasks/P1dd-input-reset-edit-boundary.md)
was submitted for independent review. The runtime `19e1a462cb79491433e5dba039452208c94de3c9`
on `codex/P1d` was verified headless against local Main
`4ed6c114aa49db0d7c78acc4f4d3452cb06e57ca`. Merge
`c64bbcae84035523c6dd946c5d4f3e651b91e79a` preserves both parents, the
reviewed [P1dc return](P1dc.md) and Main's backlog. The author handoff note is the only
change from the tested runtime to the author candidate.

The production React consumer reproduced the three owner-approved failures
on the merged baseline. After the fix, a focused native reset sets the
Escape restore point, Clear and its Tab stop follow the restored value,
and the next real keystroke or keyboard Clear emits `onInput`, `onChange`
and `onValueChange` once each in that order with the actual value. Reset
emits only the reset event. The consumer also covers both original defaults,
cancellation, external and reassigned forms, controlled values, FormData
and changes to a pristine native default following reset. The React DOM
value tracker is synchronized only after successful reset, preserving
native default behavior and React's existing event dispatch.

This pass updates the shared `registry/ui/input.tsx`, the owning
`tests/input.spec.ts` and its declarative form consumer
`tests/input-reset-form.tsx`. Focused checks preserve the paired P1db key
paths. Scoped checks cover VariantManagement Save As and Manage with the
choice controls, Slider, ComboBox, TextArea and other actual importers,
paired pixels, axe, localization and RTL.

| Gate | Passed | Failed | Flaky | Skipped |
|---|---:|---:|---:|---:|
| Focused Reset and P1db keys | 18 | 0 | 0 | 0 |
| Scoped consumers and parity | 596 | 0 | 0 | 0 |
| Full Main | 2,365 | 0 | 0 | 0 |
| Full Storybook | 4,835 | 0 | 0 | 0 |
| Smoke Main / Storybook | 13 / 35 | 0 | 0 | 0 |

Frozen install, generation, typecheck, Registry build and plan check
passed. One unfiltered run per suite used three workers, sequentially.
All Playwright gates used zero retries. All 414 owned pixel pairs matched
dimensions and stayed below 2%. The six AX matrices captured 1,454 pairs.
All 94 owned cases matched after the existing allowances. Exactly 411
P1d fingerprints were removed from current Main. The 12,489 survivors,
including the 3,403 P6 entries, and Main's P1e audit records are intact.

Full evidence, raw captures, baseline and runtime replays, and the clean
candidate SHA are in `.integration/p1dd/REPORT.md` in the author worktree.
Ports 4760–4762 were released. Zero pushes and remote CI runs. P1d,
P1db, P1dc, P1dd and E15 stay open.

## Independent review and return

Returned `0a1314c4232842450196f498bc55a225914069a8` against local `main`
`4ed6c114aa49db0d7c78acc4f4d3452cb06e57ca`. The review checkout retains exact
staged tree `e8ffbd3225a0bd90d504ec2f450c3445ecde05d6`. The candidate remains
on `codex/P1d` and P1d through P1dd stay open.

The original reset and P1db keyboard replays passed. The reviewer recorded
3,022 scripted passes with zero failures, flakes, skips or retries, plus
1,454 captured accessibility trees and 414 owned pixel pairs. The exact 411
P1d removals and all 12,489 surviving records were verified. Reviewer full
suite runs, pushes and remote CI runs were zero.

A native reset can change form ownership mid-event. When a real `onReset`
moves an Input into the resetting form, Chromium resets its value to empty
and FormData reflects the empty value. Clear still receives Tab, Escape can
restore the old confirmed value, and the next repeated edit misses change
and value callbacks. If `onReset` moves the Input out of the resetting form,
its draft value survives. The candidate overwrites its prior Escape revert
point as if the browser had reset it. These replays exercise the same mounted
input and verify the actual form owner and focus.

A public `onKeyDown` Escape handler can call native `form.reset()` on the
focused field. The component's handling of the same trusted key restores
the old value before its deferred reset bookkeeping runs and emits an edit.
A synthetic reset notification leaves the DOM value intact but changes the
candidate's Escape revert point. Stable controlled inputs passed. A
controlled-to-uncontrolled change inside `onReset` was diagnostic because
React requires stable controlled mode.

The full report, candidate and merged-base traces, and minimal production
consumer are in
`/Users/qiang/orca/workspaces/Shadcn-Fiori/review-P1dd/.integration/P1dd-review/`.
See `REPORT.md`, `reset-boundaries.log`, `reset-boundaries-base.log` and
`reset-boundaries.mjs`. [P1de](../tasks/P1de-input-reset-owner-timing.md) tracks
these event boundaries under the approved reset contract.
