# P1eb — VariantManagement choice controls

The candidate pairs the 12 real checkboxes and the Select Roles group in the four
[follow-up fixtures](../tasks/P1eb-choice-controls-variant-management.md) against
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

The candidate retains the P6 baseline pending independent ownership review.
The before capture reproduces all 11 changed fingerprints. The paired dialog
pixels pass the existing thresholds in all four themes and both densities.
The raw before/after trees, manifests and logs are indexed in
`.worktrees/P1e/.integration/P1eb/REPORT.md`.

The branch merges local main at `e2b622a6` and uses its Input implementation.
The P1db return and E15 remain open. P1e and P1eb await independent review and
the final verification gate.

## Checkpoint checks

- Frozen install, generation, typecheck and Registry build passed.
- All four paired keyboard checks passed in the combined consumer run. The single
  fixture metadata parse failure was fixed before repeating the OpenUI5 matrix.
- The repeated matrix and interaction run reported 42 passed and 1 failed. Its only
  failure is the 11 exact stale P6 records awaiting ownership review. Morning Horizon
  and High Contrast Black RadioGroup interaction checks passed. The paired pixel
  reports match the before run across all 32 dialog cells.
