# P1eb — VariantManagement choice controls

The candidate pairs the 12 real checkboxes and the Select Roles group in the four
[follow-up fixtures](../../tasks/done/P1eb-choice-controls-variant-management.md) against
OpenUI5 1.154.0. It preserves each checkbox's focusable role, name, valid inline
label reference and checked state. The paired browser tests verify Tab order, reverse Tab from Save and Space
toggling with focus retained.
The duplicate-name dialog uses the same option order as the regular Save View.

The React controls are inline under their dialog. OpenUI5
`DialogRenderer.js` and `GridRenderer.js` place the actual `sap.m.CheckBox`
elements inside the dialog's Content region. The comparison verifies the exact
nodes on both sides before accounting for the 11 positional React AX differences.
The helper verifies the implicit button validity default and the native
checkmark glyph as part of the expected source shapes. Other accessibility
channels and the remaining P6 comparisons keep their existing checks.

The before capture reproduces all 11 changed fingerprints. The P6 reviewer
approved their removal in `f0da7e9e`. The author applied that verified patch as
`cf0023fc`, with the remaining 12,900 records unchanged in value and order.
The paired dialog pixels pass the existing thresholds in all four themes and
both densities.
The raw before/after trees, manifests and logs are indexed in
`.worktrees/P1e/.integration/P1eb/REPORT.md`.

The branch merges local main at `e2b622a6` and uses its Input implementation.
The P1db return and E15 remain open. The author gate is complete. P1e and P1eb
remain unchecked after the card-level independent review. The P6 review
covered the four dialog fixtures and the 11 existing records.

## Checkpoint checks

- Frozen install, generation, typecheck and Registry build passed.
- All four paired keyboard checks passed in the combined consumer run. The single
  fixture metadata parse failure was fixed before repeating the OpenUI5 matrix.
- The repeated matrix and interaction run reported 42 passed and 1 failed. Its only
  failure was the 11 exact stale P6 records before the ownership review. Morning Horizon
  and High Contrast Black RadioGroup interaction checks passed. The paired pixel
  reports match the before run across all 32 dialog cells.

## Final author verification

Browser checks used headless Chromium with zero retries. Main and Storybook
ran once each in sequence, followed by smoke. Remote CI ran zero times.

| Check | Passed | Failed | Flaky | Skipped | Full log |
| --- | ---: | ---: | ---: | ---: | --- |
| Scoped behavior, pixels and OpenUI5 tree | 233 | 0 | 0 | 0 | `test-results/summary-2026-12-03T03-45-44-473Z-91629.log` |
| Full Main | 2,336 | 0 | 0 | 0 | `test-results/summary-2026-12-03T03-56-20-379Z-95972.log` |
| Full Storybook | 4,817 | 0 | 0 | 0 | `test-results/summary-2026-12-03T04-11-49-081Z-7530.log` |
| Main smoke | 13 | 0 | 0 | 0 | `test-results/summary-2026-12-03T04-28-20-319Z-22036.log` |
| Storybook smoke | 35 | 0 | 0 | 0 | `test-results/summary-2026-12-03T04-29-55-981Z-22394.log` |

All 1,416 full accessibility captures passed with zero capture, allowance or
ratchet errors. The 20 OpenUI5 captures and their residual comparison lines
match the scoped run. The smoke docs route rendered without console errors.
The verified code tree is `cf0023fc5f9cf49976bd47b09075df8ebfcf7c6c`.

## Independent review and return

Returned `722b8816f4e4ff33f66fb35ce5e38334c15569e8` against
`e2b622a61039ae4109e7e3ff0c07231f8e7547ab`. The merge candidate remains staged
in the independent worktree at index tree
`407e635bc34d24ada83917ab4ac20f590db871f1`. P1e and P1eb stay open and their
implementation stays on `codex/P1e`.

The two scoped Main runs passed 522 checks each, the two scoped Storybook runs
passed 859 each, and smoke passed 13 Main and 35 Storybook checks. All 2,810
scripted checks passed with zero failures, flakes or skips. Each tree capture
run covered 1,195 cases including all 114 owned Web Component trees and all 20
OpenUI5 cases. The four VariantManagement dialogs passed their native tree,
keyboard and 32 pixel comparisons, with a maximum pixel difference of 1.3289%.
The reviewer confirmed the 388 P1e and 11 separately approved P6 removals and
the unchanged order and fingerprints of the other 12,900 records. The reviewer
ran zero full suites, pushes or remote CI jobs.

The additional composition probe reproduced a new validation override gap.
When a child-only render mounts the first option in a required RadioGroup,
submitting before interacting with it emits Chromium's default validation
text. The configured `texts.valueMissing` appears for a static option or
after clicking the late input. The pinned native control localizes its
validation message for a late-mounted radio.

Three keyboard differences also reproduce on the base. Shift+Enter selects an
unchecked Checkbox or RadioGroupItem, and Escape during held Space fails to
cancel a Switch toggle. The corresponding UI5 controls leave their state
unchanged for all three sequences.

Follow-up [P1ec](../../tasks/done/P1ec-choice-control-form-keyboard.md) covers those
paths. The full report, runnable headless probe, raw observations and logs
are in `/Users/qiang/orca/workspaces/Shadcn-Fiori/review-P1eb/.integration/P1eb-review/`.
See `REPORT.md`, `choice-composition.log` and `choice-probe.mjs`.
