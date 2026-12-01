# H6a — Close H6 default Calendar and phone date-picker verification

Continue [H6](H6-calendar-extension-points.md) on `codex/H6` in
`.worktrees/H6`. Merge current local main first. The owner authorized this
follow-up on 2026-12-01 after H6 reached its comparison budget. H6b starts
after H6 is accepted and merged.

## Review findings

The previous exact proof matched all 768 accessible trees and 765 screenshots.
Three phone screenshots differed under the following conditions.

| Fixture | Theme, density and direction | Pixels |
|---|---|---:|
| `date-range-picker-phone-negative` | Morning, cozy, LTR | 2 |
| `date-picker-phone` | Evening, compact, LTR | 13 |
| `date-picker-phone` | Evening, compact, RTL | 21 |

The same-build control reproduced small differences on the pre-H6 build.
Waiting for consecutive equal frames reduced the failures but left the three
cases above. Isolate the remaining cases, compare same-build controls and
before/after outputs, and trace differing pixels to the painted elements.
Use equivalent inputs and retain exact pixel and tree assertions.

## Acceptance

- Exact default comparison of the full H6 inventory, including the three
  phone cases, against the pre-H6 build. Use H6's existing files and
  `docs/spikes/calendar-composition/default-identity.mjs`.
- Perform the remaining H6 acceptance checks on the final source, including
  full main and Storybook where the shared-file budget applies, smoke,
  protected custom names, label precedence and real Registry installation.
- Return with the scope, counts and any test evidence. Tick both H6 and
  H6a after acceptance. The reviewer verifies and archives both.

Use the AGENTS.md local attempt limits for this follow-up. CI pushes are zero.
