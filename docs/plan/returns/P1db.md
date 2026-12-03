# P1db — Input keyboard parity

Branch `codex/P1d` in `.worktrees/P1d`. Merged local main `d7a21582` as
`3ea4c6ac`, keeping the main versions of the Backlog and complete P1d return.
See the [P1db card](../tasks/P1db-input-keyboard-parity.md) and [P1d review return](P1d.md).

## Keyboard behavior

- `InputIcon.js:_onkeydown/_onkeyup` and `Keys.js:isEnter/isSpace` gate both
  keyboard phases. The paired `input-action` test in LTR and RTL verifies one
  click each from plain Enter and Space, and zero clicks or key-down
  cancellation from Shift+Enter, Control+Space, Alt+Enter and Meta+Space.
- `Input.js:_addLinksEventListeners` and `valueStateNavigation.js:attachListeners`
  send Shift+Tab from the first validation link to the Input. The paired
  `input-clear-validation-link` test opens the message, uses the platform F8
  shortcut, checks focus on the link, and verifies return to the populated
  field. It then checks native pointer Clear and the React forward/reverse Tab
  path to the named Clear button, keyboard activation, empty value and return
  focus. The suggestions branch delegates to its own keyboard handler.
- Before runtime edits the paired command produced **1 passed, 3 failed, 0
  flaky, 0 skipped**. UI5 passed every assertion. React canceled and activated
  on all four modified chords in both directions and focused Clear on reverse
  Tab. See `.integration/p1db/pre-fix-paired.log` and
  `test-results/summary-2026-12-03T02-00-30-423Z-21528.log`.
- The combined case has a Storybook story and two desktop tree comparisons.
  The shared normalizer reuses the Clear guard for the exact new case. It
  checks UI5's pointer-only wrapper and both clipped texts before matching
  their order, while still comparing the textbox and both description refs.
  The initial pixel/tree preflight passed all nine visual axes and exposed
  the native wrapper and text-order differences in two trees. The recheck
  passed **46 checks, 0 failed, 0 flaky, 0 skipped** in 34.3s. See
  `.integration/p1db/combined-fixture.log`,
  `.integration/p1db/combined-tree-recheck.log` and
  `test-results/summary-2026-12-03T02-02-48-997Z-22182.log`.

## Author verification

Tested `b8bb1ccc2502d68f8422f9b0b58a28df0dbf0924` with Node 24.12.0,
pnpm 10.26.2 and headless Chromium. The docs, Storybook and OpenUI5 previews
used ports 4760, 4761 and 4762 and released them after the sequential runs.
Frozen install, generation, typecheck, Registry build, fresh Storybook build,
locale generation, audit ratchets and plan validation passed. `plan-check`
reported zero errors. See `.integration/p1db/prepare.log`,
`.integration/p1db/build-and-ownership.log` and
`.integration/p1db/storybook-build.log`.

`test:changed` identified the shared-file fallback, so Tier 2 ran one
unfiltered main suite, one unfiltered Storybook suite and smoke. The scoped
passes ran first. GitHub pushes and remote CI runs were both zero.

| Gate | Passed | Failed | Flaky | Skipped | Time | Full log under `test-results/` |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Scoped main and owned pixels | 1,066 | 0 | 0 | 0 | 850.9s | `summary-2026-12-03T02-04-02-702Z-23129.log` |
| Scoped Input and TextArea Storybook | 169 | 0 | 0 | 0 | 43.1s | `summary-2026-12-03T02-18-48-658Z-29606.log` |
| Full main | 2,335 | 0 | 0 | 0 | 1196.8s | `summary-2026-12-03T02-19-32-544Z-30254.log` |
| Full Storybook | 4,829 | 0 | 0 | 0 | 1189.4s | `summary-2026-12-03T02-39-30-327Z-38885.log` |
| Smoke main | 13 | 0 | 0 | 0 | 58.5s | `summary-2026-12-03T02-59-25-130Z-54057.log` |
| Smoke Storybook | 35 | 0 | 0 | 0 | 33.5s | `summary-2026-12-03T03-00-56-965Z-54635.log` |

Smoke also rendered the Button docs route without console errors. The exact
commands and run summaries are in `.integration/p1db/scoped-main.log`,
`.integration/p1db/scoped-storybook.log`, `.integration/p1db/tier2-main.log`,
`.integration/p1db/tier2-storybook.log` and `.integration/p1db/tier2-smoke.log`.
All accepted runs used zero retries.

### Coverage and ownership

- Scoped specs executed 42 files. The Input and InputIcon consumers included
  AdaptFiltersDialog, AnalyticalTable, ColorPicker, ComboBox, DynamicDateRange,
  FilterBar, MultiComboBox, MultiInput, Search, SelectDialog, Slider and
  RangeSlider, TimePicker, UserSettingsDialog, ValueHelpDialog, VariantManagement,
  ListReport, MasterDetail, ObjectPageFloorplan and WizardPage.
- Shared text and composition paths included CheckBox, FileUploader,
  NumericInput, ProgressIndicator, RadioGroup, and PickerField through
  DatePicker, DateRangePicker, DateTimePicker and TimePicker. Form, Toolbar,
  F6 navigation, phone popups, responsive popover, Wizard, customizations
  and localization also ran. Actual counts per spec are in
  `.integration/p1db/consumer-coverage.json`.
- The full main report verified 1,388 declared trees across six matrices,
  including 94 Input and TextArea trees with zero differences after the
  exact allowances. Capture, allowance and ratchet errors were all zero.
  See `.integration/p1db/tree-summary.json` and
  `test-results/a11y-capture-2026-12-03T02-19-32-544Z-30254/a11y-tree-report.json`.
- All 414 owned pixel pairs matched in dimensions. Input compared 180 cells
  at a worst difference of 1.307%, TextArea compared 234 at 1.232%, and the
  nine new combined cases reached at most 0.241%. See
  `.integration/p1db/pixel-summary.json` and `.integration/p1db/pixels/`.
- The ownership check compared ordered baseline records to `d7a21582`.
  It verified all 12,888 other-owner entries and the 411 existing P1d
  removals, plus the unchanged locale pack and Storybook issue inventories
  relative to `3ea4c6ac`. Scope validation accounted for the shared
  `tests/a11y-tree-normalize.ts` edit. See
  `.integration/p1db/build-and-ownership.log`.

## Independent review and return

Returned exact handoff `fd37c973` against `d7a21582`. The reviewer kept the
candidate staged at index tree `72eb9b583be3055ed6e2f5ef18eb6633f5946212`.
Both P1db keyboard repairs and all 2,664 scripted reviewer checks passed.
The reviewer independently confirmed preservation of all 12,888 other-owner
fingerprints and checked 414 owned pixel pairs and 94 owned trees.

The additional reviewer probes found that native form reset updates an
uncontrolled Input without firing an input event. After Reset restores
`SAP SE`, Clear remains hidden. After Reset restores an empty default,
Clear remains visible and focusable. This is in the P1d Clear implementation.
The new follow-up is [P1dc](../tasks/P1dc-input-clear-form-reset.md). P1d and
P1db stay open and their runtime stays on `codex/P1d`.

Full reviewer report and the fixture and declarative reproductions are in
`/Users/qiang/orca/workspaces/Shadcn-Fiori/review-P1db/.integration/P1db-review/`.
See `REPORT.md`, `form-reset-probe.log` and `keyboard-probe.log`.
