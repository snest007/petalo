# P1g — StepInput parity

[P1g card](../../tasks/done/P1g-parity-step-input.md). Worktree `.worktrees/P1g`,
branch `codex/P1g`, base `ba1a766`. Implementation `66e8fda`.

## Native behavior and owned changes

- `StepInputTemplate.js` delegates to `NumericInputTemplate.js` and its inner
  `Input`. Direct and external names reach the actual field. State type and
  message remain linked while the popup is closed. The open popup is a named
  region and retains Petalo's polite, atomic updates.
- `StepInput.js:formValidityMessage` reports precision before range. Paired
  German, Simplified Chinese and Arabic tests verify typed decimals, localized
  step controls, all three validity messages and focused-popup open and close.
  Native integer formatting restores grouping and the Arabic sign direction
  mark, while invalid precision and fractional input retain their typed form.
- The popup anchors at the inner input's bottom edge in every theme and density.
  `ValueStateMessage.css.js` keeps the icon on the physical left. The native
  `Popover.js:_applyPosition` rounds its left coordinate. The RTL CSS preserves
  that alignment without resizing the popup.
- Existing React API and semantics keep the spinbutton, numeric value/bounds,
  and named step buttons. The pinned UI5 tree exposes a textbox and focusable
  generic icon hosts. The comparator verifies both exact shapes before
  comparing shared channels. Petalo retains its existing translated Positive
  message alongside the state-type description. UI5's default Positive
  description contains the type alone. The allowance verifies both exact
  descriptions and their IDREFs.

## Inventories and evidence

- Removed the 398 stale P1g accessibility-tree records after 20 captures
  reported zero differences and zero allowance errors. All 13,861 other tree
  records retain their original order and fingerprints. Accessibility audit
  gaps went from 5 to 0. Localization audit gaps went from 25 to 0, with 21
  inherited keys explicitly classified as unrendered and four state-type keys
  linked to the component. Regeneration produced identical language packs.
- The 48 open popup screenshot pairs all have the same dimensions and position.
  The worst pixel difference was 1.67% in High Contrast Black RTL warning.
  The permanent compact Morning LTR and RTL checks retain the 2% threshold.
  The earlier comparison localized the offset below the field and the RTL
  icon displacement. An intermediate stylesheet build lowered the direction
  selector to language matching, which missed English RTL. The final source
  scope follows the explicit document direction. Logs and all screenshot
  sides and diffs are in `.integration/P1g/` in the retained worktree.

## Local verification

- The frozen install, generation, typecheck and Registry build passed on Node
  24.12.0 and pnpm 10.26.2. `test:changed` identified shared comparator and
  audit changes, so the card used one unfiltered main and Storybook run.
- The final focused run passed 27 checks (19 persistent and eight matrix
  probes), with zero failures, flakes or skips. The paired-tree capture
  and focused pixel matrix are in `paired-tree-final.json`,
  `focused-pixels-final-summary.log` and `focused-pixels-rounded/`.
- The unfiltered main run passed 2,292 tests, with zero failures, flakes or
  skips. See `test-results/summary-2026-12-02T04-14-52-112Z-45020.log`.
  All 90 closed StepInput cells matched dimensions, with 1.571% as the
  worst difference (`closed-pixels-final.json`). The earlier scoped run
  reached eight visual passes and timed out waiting for the Evening cozy
  reference page while a second preview rebuilt the same `dist/` directory.
  The final unfiltered suite passed that exact visual check on stable output.
- The fresh Storybook build and its one unfiltered suite passed. Storybook
  reported 4,805 passed, zero failed, zero flaky and zero skipped. Both
  full suites used three workers and zero retries. See
  `test-results/summary-2026-12-02T04-49-46-014Z-78812.log` and
  `.integration/milestone-2026-12-02/REPORT.md` in the worktree.
- `pnpm test:smoke` passed 13 main checks and 35 Storybook checks plus the
  docs-console probe, with zero failures, flakes or skips. See `smoke.log`.
  GitHub CI pushes were zero. The finished branch is ready for independent
  verification of the combination with current local `main`.
- `plan-check` reported the two pre-archive locations for the checked task
  and its handoff. Both stay in their active folders for the reviewer to
  archive after independent verification, as required by AGENTS.md.

## Independent integration verification

The review worktree staged `a983108` over `a429441`, including the integrated
X5 Select change. It verified generation, typecheck, the Registry build and
the accessibility audit. The timed runs passed 69 main and tree checks,
nine localization checks, nine SAP visual checks, 97 Storybook checks and
48 smoke checks plus the docs route. StepInput and NumericInput both ran
in the scoped main, visual and Storybook checks. All had zero failed, flaky
or skipped checks and no retries.

Independent inventory comparison confirmed exactly 398 P1g tree records
removed and all 13,861 survivors identical in their original order.
Only StepInput's audit records changed. Restaging `ed6dac3b` and archiving
kept the verified implementation, fixture and test blobs identical.
Logs are in `.worktrees/review-P1g/.integration/P1g/`.
