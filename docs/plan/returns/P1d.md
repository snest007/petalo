# P1d — Input and TextArea parity

Independent review returned `codex/P1d` at `41b1a93b`. Its implementation,
author evidence and checked author handoff stay in `.worktrees/P1d`; the
Backlog on local main remains unchecked. See the
[P1db follow-up](../tasks/P1db-input-keyboard-parity.md).

[P1d card](../tasks/P1d-parity-input-textarea.md). Worktree `.worktrees/P1d`,
branch `codex/P1d`, starting base `608efa72`.

## Native behavior and accessibility

- `InputTemplate.js` and `Input.js:ariaValueStateHiddenText` link the default
  state type and message to the native field before and after focus. Positive
  has a state type and no default popup body. Existing explicit message strings
  and caller-supplied description composition retain the caller's wording and
  links. The scoped checks exercise ColorPicker's invalid Hex and Slider's
  separately linked tooltip error type.
- `Input.js:_handleEscape` and `Keys.js:isEscape` restore the editing value on
  plain Escape. A controlled value set outside a native input event becomes the
  confirmed value. AnalyticalTable uses that path when its clear button resets
  the header filter. Input's number input takes the native `step="any"` default
  and retains explicit bounds and step values supplied by consumers.
- `InputIconTemplate.js` and `InputIcon.js` supply the accessible name, focus
  stop and Enter/Space action. An existing unnamed InputIcon can still wrap a
  separate custom button. `Input.js:_clear` supplies the clear action's value
  update and return focus. SAP attaches the localized text to a decorative Icon
  and uses a pointer-only wrapper. React exposes a named button reachable by
  Tab. The exact tree allowance asserts both shapes and still compares the field.
- `TextAreaTemplate.js` keeps the native field's external labels, descriptions
  and value-state text. `TextArea.js:_oninput` selects the portion over the
  limit after paste. `formValidityMessage` supplies required and too-long
  messages through a separate validation channel. Tests compare German, Simplified
  Chinese and Arabic counters, constraint messages, descriptions and editing.
- `TextArea.js:ariaLabelText` appends the changing count to the accessible name.
  React keeps the existing stable label and links the same count as a description.
  Exact allowances verify the label, count and reference on the paired textbox.
  Chromium exposes native `setCustomValidity` as invalid on React's textbox.
  UI5 tracks required and length constraints on the form-associated host while
  setting the shadow textarea's invalid state only for a Negative value state.
  The two affected paired fixtures assert those channels before comparing.
- The textarea Positive message, decorative Icon modes and Popover resize
  controls are unreachable through `TextArea.js:hasValueState` and
  `TextAreaPopoverTemplate.js`. Localization audit rows record those native
  guards. The exported text types keep the former required keys and add optional
  overrides.

## Consumers and ownership

- The concrete `Input` and `InputIcon` consumers found through imports and JSX
  were AdaptFiltersDialog, AnalyticalTable, ColorPicker, ComboBox, DynamicDateRange,
  FilterBar, MultiComboBox, MultiInput, Search, SelectDialog, Slider and RangeSlider,
  TimePicker, UserSettingsDialog, ValueHelpDialog, VariantManagement and the
  ListReport, MasterDetail, ObjectPageFloorplan and WizardPage blocks.
  ObjectPageFloorplan also renders TextArea.
- The shared text hook also reaches CheckBox, FileUploader, NumericInput,
  PickerField, ProgressIndicator and RadioGroup. DatePicker, DateRangePicker,
  DateTimePicker and TimePicker supply coverage for PickerField. Form, Toolbar,
  F6 navigation, phone popups, responsive popover and Wizard cover exercised
  demos and shared interactions.
- The tree baseline removes 411 P1d records. All 12,888 other-owner fingerprints
  and their order match `608efa72`. Only Input and TextArea records change in
  the two audit ratchets and the audit Markdown. Both owned audit gap counts
  are zero. The locale generator rebuilt 48 packs with identical tracked files.
- Shared changes are restricted to the owned rows in `scripts/a11y-audit.mjs`
  and `scripts/i18n-audit.mjs`, the Input and TextArea case types and narrowly
  guarded comparisons in `docs/src/fixture-types.ts` and
  `tests/a11y-tree-normalize.ts`, and the two owners in the RTL selection in
  `tests/a11y-tree.spec.ts`. Storybook had no owner-specific known-issue markers.

## Scoped verification

- Node 24.12.0 and pnpm 10.26.2. Frozen installation, generation, typecheck,
  Registry build, audit ratchet and plan validation completed. The scoped
  preflight identified the shared-file fallback. Logs are in `.integration/p1d/`.
- The native visual matrix passed all nine axes. Input compared 171 cells at a
  worst difference of 1.307 percent and TextArea compared 234 at 1.232 percent.
  Every paired size matched. Reports are under `.integration/p1d/pixels-preflight/`.
- Scoped Storybook passed 166 checks, with 0 failures, 0 flakes and 0 skips in
  204.6 seconds. See `test-results/summary-2026-12-02T09-18-14-763Z-83164.log`.
- The first consumer and tooling run passed 903 checks with 11 failures, 0 flakes
  and 0 skips. Five ColorPicker modifier-key tests exposed an overly broad
  Escape condition. The AnalyticalTable clear test exposed a stale confirmed
  value. The desktop LTR tree and four AnalyticalTable axe scans timed out while
  the scoped suites ran concurrently. The failure log is
  `test-results/summary-2026-12-02T09-14-56-588Z-79103.log`.
- The serial recheck on the corrected source passed 184 checks, with 0 failures,
  0 flakes and 0 skips in 823.8 seconds. It covered all 11 preceding failures,
  the owned behavior specs, focus, phone interactions and other consumers.
  The complete Web Component captures compared 1,153 trees including 90 P1d
  trees with zero capture, allowance or ratchet errors. See
  `test-results/summary-2026-12-02T09-35-19-645Z-4345.log` and
  `.integration/p1d/tree-preflight/`.

## Tier 2 candidate

- Merged local main `96bd47a5` into `codex/P1d` as `ee127633`. The P1e return,
  its backlog status and the P1eb follow-up match that base. Frozen install,
  generation, typecheck, locale pack regeneration, Registry build and the
  audit ratchets passed. The tracked pack files were identical. The ownership
  check again preserved all 12,888 other-owner entries and removed the same
  411 P1d entries. See `.integration/p1d/tier2-build.log`.
- The merged consumer matrix passed 789 checks and failed one, with zero flakes
  or skips in 334.2 seconds. It included Slider, ComboBox, the remaining direct
  and shared-hook consumers, and the locale audit. Whole-grid AnalyticalTable
  axe scans are part of the unfiltered main gate. The Arabic TextArea native
  validation updated before the counter rendered. The test now waits for both
  exact translated values before asserting the name and description.
- The first focused invocation could not load JSON module imports in Playwright
  and executed zero tests. Reading the packs through the existing test loader
  pattern fixed discovery. A three-locale, three-repeat check then passed all
  nine tests, with zero failures, flakes or skips in 13.0 seconds. Typecheck
  passed for the test-only change in `800d9dfb`. Logs are
  `test-results/summary-2026-12-02T09-55-46-247Z-35058.log`,
  `test-results/summary-2026-12-02T10-02-06-245Z-43089.log` and
  `test-results/summary-2026-12-02T10-02-46-989Z-43681.log`.

- Unfiltered main on `800d9dfb` passed **2,332 checks, 0 failed, 0 flaky,
  0 skipped** in 1239.8 seconds with four workers on ports 4760 and 4762.
  This covered the regenerated Registry, all affected consumers and the
  corrected Arabic counter test. See
  `test-results/summary-2026-12-02T10-03-36-132Z-44456.log`.
- The main capture has all 1,386 declared trees across six matrices and
  10 auxiliary captures from other specs. The declared matrix comparison
  reports zero capture, allowance or ratchet errors. All 92 owned desktop
  and phone trees have zero differences after the exact allowances. The
  405 owned pixel comparisons match the dimensions in every cell. Worst
  differences are 1.307 percent for Input and 1.232 percent for TextArea.
  See `.integration/p1d/tree-tier2/`,
  `.integration/p1d/tier2-tree-summary.json` and
  `.integration/p1d/pixels-tier2/`.

- A fresh Storybook build and the unfiltered Storybook run on `800d9dfb`
  passed **4,826 checks, 0 failed, 0 flaky, 0 skipped** in 1240.1 seconds
  with four workers on port 4761. See
  `test-results/summary-2026-12-02T10-24-50-427Z-69762.log`.

- The smoke gate passed in 131.7 seconds. Main passed **13 checks, 0 failed,
  0 flaky, 0 skipped** in 60.1 seconds. Storybook passed **35 checks, 0
  failed, 0 flaky, 0 skipped** in 32.5 seconds. The docs route rendered
  without console errors. See `.integration/p1d/tier2-smoke.log`,
  `test-results/summary-2026-12-02T10-45-35-978Z-88495.log` and
  `test-results/summary-2026-12-02T10-47-10-323Z-88802.log`.
- Tier 2 ran one unfiltered main suite and one unfiltered Storybook suite,
  followed by smoke. Chromium ran headless on the assigned ports. GitHub
  pushes and remote CI runs were both zero. `plan-check` reported zero errors
  before the acceptance tick and two placement errors after it, for the card
  and return note awaiting reviewer archival. See
  `.integration/p1d/tier2-plan-check.log`.

P1d authorship is complete and the clean branch is ready for independent
review. The card and this note stay in their active folders for the reviewer.


## Independent review and return

Reviewer staged `41b1a93b` over local main `96bd47a5`, index tree
`1ce09893b1ae34aa622099b038880c7093488abf`. Fresh builds and 2,810 scripted
scoped and smoke checks passed with zero failures, flakes or skips. This
covered 405 pixel pairs, all 92 Input and TextArea tree captures, the actual
shared Input consumers and scoped Storybook. The reviewer independently
verified that all 12,888 other-owner tree entries kept their original order
and fingerprints.

Two extra paired keyboard probes reproduced differences against pinned UI5
2.28. Both block integration.

- A named InputIcon activates on Shift+Enter, Control+Space, Alt+Enter and
  Meta+Space in LTR and RTL. Native `InputIcon.js:_onkeydown/_onkeyup`
  references the modifier guards in `Keys.js`; all four combinations leave
  the native activation count unchanged. Unmodified Enter and Space work
  on both sides.
- On a standalone Input with both Clear and a linked value-state message,
  Shift+Tab from the first link focuses Clear. Native
  `Input.js:_addLinksEventListeners` and
  `valueStateNavigation.js:attachListeners` return focus to the field.

Keep both worktrees and the staged reviewer index. The independent report and
raw probes are `.worktrees/review-P1d/.integration/P1d-review/REPORT.md`,
`input-icon-modifier-probe.log` and `input-link-focus-probe.log` in that
directory. No implementation or baseline was integrated. GitHub pushes and
remote CI runs were zero.
