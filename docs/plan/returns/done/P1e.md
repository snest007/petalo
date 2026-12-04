# P1e — Choice controls parity

Returned from `codex/P1e` at `ca04d3fc`. The implementation stays in
`.worktrees/P1e`. See [P1eb](../../tasks/done/P1eb-choice-controls-variant-management.md) for the follow-up.

## Implementation

- **Checkbox.** `CheckBoxTemplate.js` and `CheckBox.js:ariaLabelledBy` give the inline label its own reference. The React checkbox keeps explicit names and description references on its button, preserves the mixed state and Space/Enter activation, and exposes the same clipped validation text. `CheckBox.js:valueStateText` has no default Information message. An explicit `valueStateText` still works in that state.
- **RadioGroup.** `RadioButton.js:effectiveAriaDisabled` announces read-only radios as disabled while `RadioButtonGroup.js` lets arrows focus them. React preserves that distinction and keeps disabled radios out of the roving sequence. The native fixtures wrap real radio elements in the same consumer radiogroup semantics. The named form fixture checks arrow navigation, selection and submission in both directions.
- **Switch.** `Switch.js:_textAriaHidden` suppresses track labels only when both repeat the localized On and Off state. Custom track text remains exposed. Existing explicit labels and `readOnlyText` remain supported, and the read-only description remains referenced.
- `CheckBox.js:formValidityMessage`, `RadioButton.js:formValidityMessage`, and `Switch.js:formValidityMessage` supply the required messages. `texts.valueMissing` and the optional SAP packs localize the actual Radix-backed form inputs. The paired tests compare those messages and localized descriptions for de-DE, zh-CN and ar-EG.

## Tree parity and inventories

- Compared 57 fixture cases in each direction. The 114 Chromium captures have zero differences after the fixture allowances and zero capture or allowance errors. Pruned 388 P1e records after checking every recorded case against the captures. The other 12,911 tree records retain their original identities, order and fingerprints.
- Exact paths unwrap the inert box or track wrappers and UI5's `LabelTemplate.js` wrapper while retaining label text and its relationship. The guards check UI5's resolved external names, implicit invalid defaults on native buttons, the extra Petalo negative-state announcement, the disabled RadioButton's native `tabindex="-1"` AX focusable flag, and Switch's CSS uppercasing of the English read-only description. DOM and behavioral tests separately verify the source-backed relations and disabled/focus behavior.
- Accessibility gaps and unverified counts reached zero for Checkbox (9), RadioGroup (7), and Switch (6). Localization gaps reached zero from 7, 2, and 5. The audit retains nonrendered icon metadata, optional label colons, and Checkbox's `accessibilityInfo` metadata used by UI5 composite announcements. The standalone React control exposes equivalent role and checked state through ARIA.
- Regenerated 48 language packs with `FORM_CHECKABLE_REQUIRED`, `FORM_SELECTABLE_REQUIRED2`, `SWITCH_ON` and `SWITCH_OFF`. No P1e Storybook known-issue markers existed. The existing pixel threshold and test configuration were used.

## Author verification

Evidence lives in `.integration/P1e/` inside the P1e worktree. Focused behavior passed 28 tests, and the paired capture is `scoped-ax/a11y-tree-report.json`. The first development-server run preceded the fixture locale providers and captured a reload during the compact visual pass. The final fixture harness supplies the requested language pack, and the author suite uses the built preview.

Full main ran once against `b697c47` on ports 4750 and 4751. It passed all nine static Web Component pixel passes and both Web Component AX matrices. Its summary was **2,329 passed, 3 failed, 0 flaky, 0 skipped**. The full log is `test-results/summary-2026-12-02T09-11-48-335Z-75903.log` and the capture is `test-results/a11y-capture-2026-12-02T09-11-48-335Z-75903/a11y-tree-report.json`.

Full Storybook ran once on port 4752 after a fresh build. Its summary was **4,817 passed, 0 failed, 0 flaky, 0 skipped**. The full log is `test-results/summary-2026-12-02T09-31-36-227Z-99060.log`.

Smoke passed with **13 main and 35 Storybook tests, 0 failed, 0 flaky, 0 skipped** in both runs. The docs route rendered without console errors. The test logs are `test-results/summary-2026-12-02T09-49-49-924Z-24901.log` and `test-results/summary-2026-12-02T09-51-26-099Z-28559.log`. Frozen installation, generation, typecheck, Registry build and audit checks passed. Browser tests used headless Chromium. Remote CI ran zero times.

The native RadioGroup fixture's ARIA wrapper added a Tab stop ahead of the radio. This caused the Morning Horizon and High Contrast Black `radio-group-text` interaction tests to fail at keyboard focus. The fixture now uses `tabindex="-1"` on that wrapper so native radios own the Tab sequence. Both interaction tests and both RadioGroup tree directions passed the focused recheck with **4 passed, 0 failed, 0 flaky, 0 skipped**. The full recheck log is `test-results/summary-2026-12-02T09-52-09-193Z-29403.log`.

## Open return

The OpenUI5 matrix reports 11 changed P6 fingerprints across `variant-management-roles-open`, `variant-management-save-contexts`, `variant-management-save-duplicate` and `variant-management-save-options`. These existing `extra-node` fingerprints serialize the whole React checkbox subtree in each dialog. The new inline label relation and label wrapper change that subtree while retaining its name, checked state and role. The OpenUI5 content remains nested under a separate dialog branch in those captures. P6's entries and fingerprints remain byte-for-byte unchanged.

Proposed P1eb scope for review with the P6 owner. Pair the VariantManagement dialog choice subtrees and review the 11 changed fingerprints in `.integration/P1e/P6-variant-management-fingerprints.log`. Rerun the author main suite after that scope is settled. P1e stays unchecked pending the required green gate.
