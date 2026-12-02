# P1b — NumericInput focused popup return

[P1b card](../../tasks/done/P1b-numeric-input-popup.md). Branch `codex/P1b`,
worktree `.worktrees/P1b`, base `9bc7818`. The original return below was
closed by [P1b2](P1b2.md) and integrated with it into local main.

## Implemented and verified

- The popup now uses the inner Input host's block-end and logical start,
  accounting for the outer margin and high-contrast borders in
  `NumericInput.css.js`. Its named region follows UI5's `InputPopoverTemplate.js`
  and `PopupTemplate.js`. Explicit polite and atomic attributes preserve
  Petalo's previous status announcement behavior.
- The paired fixtures focus the real textbox with Tab. The native screenshot
  pins the actual open UI5 popover with `placeInPlace`, preserving its measured
  size and position. The behavioral comparison leaves it in the top layer.
  The Storybook story opens the React popup by tabbing to the textbox.
- The final focused run passed 23 tests, including 14 matrix rows, three
  localized popup behaviors (de-DE, zh-CN, ar-EG), and six existing NumericInput
  tests. Passing matrix rows included all three message states, exact popup
  dimensions, region names and textbox description checks. For the Information
  fixture, `NumericInputTemplate.js` forwards a slot whose empty `textContent`
  is read by `Input.js`; the original text remains visible in both popups.
  Petalo retains that original text in the textbox's accessible description.
  No ratchet files or shared runtime files changed.

## Verification and return condition

1. The first focused run passed six and flagged native text extraction and
   high-contrast anchor assertions. The native section distributes its header
   through slots. The updated check reads the composed text.
2. The second run passed nine including all three locale/blur tests. It
   exposed native RTL pixel rounding, the high-contrast anchor offset and a
   screenshot in which the geometry was captured but the native popup was
   missing. Diagnostics are in `.integration/P1b/geometry.log` with screenshots.
3. The third run passed nine. It exposed a unitless zero inside the positioning
   calculation and showed why removing the popup attribute alone was
   insufficient. The native NumericInput host also clips overflow.
4. The fourth run fixed those issues and passed 23 with 2 failed, 0 flaky,
   0 skipped. The two failures were the critical/warning surface in RTL compact
   at `sap_horizon` (2.2206%) and `sap_horizon_dark` (2.0590%), above the
   unchanged 2% pixel limit. Geometry, name and description assertions passed
   before both pixel failures. The ratio log is
   `test-results/summary-2026-12-02T01-07-30-408Z-78187.log`. All four focused
   run logs are under `.integration/P1b/focused-*.log`.

The next bounded attempt on this branch should isolate those two warning
cells and save their actual React, native and diff PNGs on disk. Compare the
warning-specific content and pixel alignment with `InputPopoverTemplate.js`,
`Input.css.js` and `Popover.js`, keeping the same fixture frame, actual focus
and threshold. Then run the full component matrix, tier 2 and independent
merge-candidate checks.

Frozen install and initial generation passed. Final typecheck, Registry build,
scoped tree/audit ratchets, Storybook and smoke remain for the next attempt.
There were zero full-suite runs and zero CI pushes. The Backlog entry is open.
