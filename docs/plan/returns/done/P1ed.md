# P1ed — Choice controls full Main acceptance

The P1e, P1eb, P1ec and P1ed chain passed the local Tier 3 gate on macOS.
The first parent was `6552a99f94e9e877f23eca47d5a9d3c7b6c0658e` with T6.
The reviewed author tip was `b822e6bf52e1fbebd228202f72e8cf93858f57a8`.
The tested combined tree was `d11c9d60f27270ad597ccdbfd0bb4952282333a3`.
Only the plan archive and this acceptance note changed after testing.

`pnpm test:milestone --workers=3` ran once with zero retries and no filters.
Frozen install, generation, typecheck, Registry and fresh Storybook builds passed.

| Full suite | Passed | Failed | Flaky | Skipped |
| --- | ---: | ---: | ---: | ---: |
| Main | 2,340 | 0 | 0 | 0 |
| Storybook | 4,817 | 0 | 0 | 0 |

The previously timed-out LTR matrix completed all 901 cases in 2.4 minutes.
The consolidated report covered 1,416 completed captures with zero capture,
allowance or ratchet errors. Six additional X13 capture shards passed.
The prior 2,339 passes and one timeout plus the separate 901-case recovery
remain documented in the [P1ec return](P1ec.md).

The 114 owned choice-control trees match after the existing exact allowances.
The four VariantManagement dialogs passed their native trees and keyboard paths.
All 32 dialog cells match the earlier review measurements, with a maximum
difference of 1.3289%. The 388 P1e removals and exactly 11 approved P6 removals
retain the other 12,900 records in their original order and with identical
values. The T6 package payloads match the previously accepted bytes.
One Evening Horizon Cozy Switch cell measured 0.0801% in the full grid
and 0% in isolation. The T6-only full grid measured the same difference,
and temporarily omitting the T6 tokens in the probe left the images identical.
The separate existing Switch Shift cancellation gap remains in the P1ec record.

The exact test logs, hashes, axes and shared-consumer comparisons are in
`/Users/qiang/orca/workspaces/Shadcn-Fiori/review-P1ed/.integration/P1ed-review/REPORT.md`.
The dated milestone report is in `.integration/milestone-2026-12-04/REPORT.md`
in the same worktree. GitHub pushes and remote CI runs were both zero.
