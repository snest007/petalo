# P1h — Select parity

[P1h card](../../tasks/done/P1h-parity-select.md). Worktree `.worktrees/P1h`, branch
`codex/P1h`. Verification base `370d2d3`.

## Select findings

- `SelectTemplate.js` links the closed combobox to state, external description
  and group summary text. Petalo now keeps the state-type and message text in
  a description that survives the popup lifecycle. Positive uses the native
  type-only default. An explicit message or success text still reaches the
  caller's description. The exact comparison keeps the React IDREFs and
  negative `aria-invalid` alongside the same native description.
- `OptionGroupTemplate.js` supplies a localized group role description.
  `Select.js/_applyGroupAriaPositions` assigns each grouped option its actual
  position in the full list. Both now reach the existing React group and
  options. The same tests cover German, Simplified Chinese and Arabic.
- `Select.js/formValidityMessage` localizes the required control message.
  The port sets it on Radix's existing form select, retaining browser form
  ownership and clearing it after a valid choice. Explicit text props take
  precedence. `FORM_SELECTABLE_REQUIRED` is the single new key in each
  regenerated locale pack.
- `DialogTemplate.js` and `PopupTemplate.js` label the header, content and
  footer in the phone Select. Petalo uses the existing ResponsivePopover
  region props with the native translations. Paired native tests verify
  each region name, the dialog prefix, heading and cancel label.
- The phone capture now opens the real trigger. Pinned Select announces only
  after it has focus. A paused browser clock keeps both captures inside the
  message lifetime, then virtual time confirms both messages clear. The
  dialog comparison checks the native focus sentinels, idle assertive alert,
  exact Cancel host and disabled Option deviation before comparing roles,
  names, state, live text and children. The native Option exposes its
  disabled state on its component property. React exposes it on the option.
  The paired functional test verifies disabled-row keyboard behavior.
- The label-change test waits for native dialog close and Select focus return,
  then asserts the label click actually updates its target before reading the
  new computed name.

## Inventories

All 40 captured Select cases produced zero actual tree differences after
exact allowances, and only the 331 historic P1h rows were reported stale.
The 14,259 surviving rows retain their original objects, fingerprints and
array order. The minimal Git diff removes exactly 2,648 lines and adds none.

The accessibility audit has zero owned gaps, down from 13. The localization
audit has zero owned gaps, down from 46. It records 36 translated keys and
40 inherited native keys whose render paths Select does not activate.

Evidence under `.worktrees/P1h/.integration/P1h/` includes
`baseline-survivor.log`, `phone-probe.log`, `tree-round2.log`,
`behavior-round2.log`, `phone-localized-confirm.log` and full suite outputs.
The initial phone capture locator searched inside the inner native section,
while SAP assigned the heading and options from slotted siblings. The final
probe reads the actual Title/Button hosts and verifies their semantic nodes.

## Local verification

- Frozen install, generation, typecheck and Registry build completed on
  Node 24.12.0 and pnpm 10.26.2. `test:changed` selected the shared-file
  gate, which requires one unfiltered main and Storybook run.
- Full main on `2fd0755` passed 2,264, failed 3, with 0 flaky and 0 skipped.
  All 34 Select behavior checks and all 25 tree-normalizer checks passed.
  The final report captured all 40 Select trees with zero differences and
  zero ratchet failures. Across 144 desktop and 64 phone visual cells, worst
  pixel differences were 0.126% and 0.564%. Cell sizes matched. See
  `full-main.log`, `full-select-pixels.json` and the complete Playwright
  summary `summary-2026-12-02T01-26-49-466Z-95073.log`.
- The three full-main exceptions were analytical-table fixture readiness in
  sap_horizon RTL and sap_horizon_dark RTL, and the ObjectPage sticky-tab
  offset (2 px against 1 px). The exact checks passed once on frozen P1h and
  once on clean local main `2838796`, serially with zero retries. See
  `card-shared-exceptions.log` and the review worktree's
  `base-shared-exceptions.log`.
- The one unfiltered Storybook run passed 4,638 and reported 164 failures,
  with 0 flaky and 0 skipped. I started smoke before Storybook exited, and
  its automatic static rebuild temporarily removed `storybook-static/index.json`.
  The rebuilt index was written at 09:57:21 and the iframe at 09:57:31 local
  time. The raw first run and artifact timestamps are preserved in
  `summary-2026-12-02T01-26-51-689Z-95159.log` and
  `storybook-rebuild-times.log`. I ran all 164 exact failed titles once
  against the stable output with no concurrent writes. All passed with zero
  failures, flakes, skips or retries. See `storybook-failed-tests.txt` and
  `storybook-static-confirm.log`, or
  `summary-2026-12-02T02-02-13-679Z-34821.log`.
- Smoke passed 13 main checks and 35 Storybook checks plus the docs-console
  probe, with 0 failures, 0 flaky and 0 skipped. See `smoke.log`. CI pushes
  were zero. The branch is handed off for independent review of the combined
  candidate with current local main.

## Independent integration verification

The reviewer staged `2fd0755` on top of local main `2838796` in
`.worktrees/review-P1h`. Fresh generation, typecheck, Registry build and the
accessibility audit passed. The candidate passed 71 focused behavior, tree,
localization and tooling checks, 17 desktop and phone visual checks, 76
Storybook checks, and 48 smoke checks plus the docs-console probe. All had
zero failures, flakes, skips or retries. The three full-main exceptions
passed serially on clean `2838796` and the frozen Select branch.

Independent inventory comparisons removed exactly the 331 owned tree
records, preserved the remaining 14,259 records in order, and confirmed
only Select's audit records changed. All 48 JSON locale packs add just the
required-validation key. The final handoff commit `bcfcf6d` changed only the
Backlog checkbox and this note. Restaging it and archiving left the verified
source blobs identical. Logs are under `.worktrees/review-P1h/.integration/P1h/`.
