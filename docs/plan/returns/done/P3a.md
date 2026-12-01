# P3a — ObjectStatus OpenUI5 localization acceptance

`codex/P3a` uses local main `845c8ee`. [P3a card](../../tasks/done/P3a-object-status-localization.md)

## Localization and behavior

- ObjectStatus uses the pinned OpenUI5 value states, indication labels, title punctuation, inactive role text, active role description and fallback icon name. The English fallback follows `sap.m/messagebundle_en.properties`, including `Status Icon`.
- Generated packs add `openui5:` aliases for `LABEL_COLON` and the four value-state keys. A caller's explicit ObjectStatus texts take precedence. Old and custom providers still work through the raw keys when an alias is absent. The German pack gives `VALUE_STATE_WARNING` as `Warnung ausgegeben` and `openui5:VALUE_STATE_WARNING` as `Warnung liegt vor`.
- The active root follows `ObjectStatusRenderer.render` and `_generateSelfLabellingIds`. Paired native tests cover English, German, Simplified Chinese and Arabic, with every shipped announced state, accessible name and role description, fallback icon, Enter and Space, Escape cancellation, pointer activation and the non-clickable title. The Arabic pair runs in RTL. Explicit prop and legacy-provider tests cover the override order.
- The audit goes from 26 localization gaps to 12. The remaining keys belong to the optional OpenUI5 empty indicator and indication colors 11–20. These features stay listed as `absent-feature`. The 48 JSON and TypeScript pack pairs add the same 18 ObjectStatus entries and preserve every prior value. Audit and pack integrity reports are in `.integration/P3a/`.

## Pixels

All 64 full-control pairs use OpenUI5 1.154.0 and its local Horizon fonts, four themes, two densities and both directions. The localized inactive title, active title, icon-only information status and keyboard-focused active status have identical dimensions and 0% differing pixels. The focus mark follows the theme on the native root's link surface. The shared helper `tests/object-display-native.ts` adds the ObjectStatus fixture and waits for the requested keyboard focus. It keeps the existing exact-dimensions and 2% threshold for all controls.

The old normal icon box was 16×19 versus OpenUI5's 20×18. It now matches. The diagnostic `sys-enter-2` glyph still differs by 10–12 pixels across the full 20×18 control, all inside its glyph crop. The pinned generator, package and Icon renderer match `845c8ee`. The Petalo crop before and after the geometry fix is byte-identical. Information, error and alert diagnostics matched exactly across all four themes. The old inverted badge padding and large text line-height differences are recorded as existing variant issues in `.integration/P3a/probe-before.log`. They are outside the localization proof. The existing E4 contrast record for indication5 remains in Storybook.

## Verification

- Frozen install, generate, typecheck and Registry build passed.
- Focused native, provider and audit coverage passed 15 checks. The expanded keyboard-focus pixel proof passed separately, including all 64 pairs. See `test-results/summary-2026-12-01T13-02-11-979Z-19853.log` and `test-results/summary-2026-12-01T13-06-15-718Z-24491.log`.
- Full main ran once with 2,180 passed, 3 failed, 0 flaky and 0 skipped. The ObjectStatus demo assertion still expected the previous English word “Success” and queried the old inner button. Its follow-up checks the exact OpenUI5 announcement and the named active root. The phone Select alert had cleared before capture. Its 3-second timer and focused Germany option were identical to main, whose capture retained the announced text. ObjectPage's keyboard scroll landed 2 px below the sticky bar in the full run. A separate comparison of both built versions measured the same status and layout geometry, and both keyboard scroll offsets were 0 px. The exact serial follow-up passed all three checks without retries. The 1,299 full fixture captures and this exact Select recapture match all 15,190 ratchet records. The raw full capture is preserved. See `test-results/summary-2026-12-01T13-08-59-335Z-27441.log`, `test-results/summary-2026-12-01T13-52-17-553Z-75853.log` and `.integration/P3a/tree-full-plus-focused.log`.
- Full Storybook ran once with 4,784 passed, 0 failed, 0 flaky and 0 skipped. See `test-results/summary-2026-12-01T13-47-26-980Z-71060.log`.
- Final smoke passed 13 main and 35 Storybook checks, with zero failures, flakes or skips. The docs route loaded without console errors. The post-demo typecheck passed. See `test-results/summary-2026-12-01T14-21-38-108Z-5578.log` and `test-results/summary-2026-12-01T14-23-15-867Z-7387.log`.
- Zero CI pushes. The integration reviewer archives the ticked card and this note.

The scope tool matches literal filenames and lists the individual generated locale packs. Those files are covered by the card's locale-pack scope. The shared i18n spec verifies that the new pack aliases are genuine audited keys while the raw value remains available to other consumers.

## Independent integration verification

The independent review staged `25aa6d5` and passed 89 main checks, the exact
P1 Select phone check, 79 scoped Storybook checks and 48 smoke checks. The
native ObjectStatus comparisons covered all 64 supplied states with equal
dimensions and 0% difference. All 48 generated JSON and TypeScript pairs
preserved every prior value. The German legacy and OpenUI5 keys retained
their distinct outputs.

After H6b advanced local main, the candidate was prepared again over
`db915a3`. Every previously verified P3a source, test and package file was
byte-identical. Fresh generation, typecheck, registry build and eight
ObjectStatus tests passed on the final base. All independent runs had zero
failures, flakes or skips.
