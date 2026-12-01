# P1c — Button and ToggleButton accessibility and localization parity

Split from P1 with owner approval on 2026-12-02. Own `button`, `toggle-button`
and `docs/plan/returns/P1c.md`. Start from local main after E4 and E5.

## Cross-owner Button evidence

UI5 `Button.js:ariaDescriptionText` appends a semantic design description
for Emphasized, Attention, Positive and Negative. Petalo currently resolves
this channel under a provider or explicit texts. Retained raw tree captures
and native probes show the shared default change reaches these fixtures.

| Baseline owner | Affected fixtures |
| --- | --- |
| P2 | `color-picker-palette-dialog` |
| P5 | `illustrated-message-dialog`, `illustrated-message-scene` |
| P6 | `dynamic-page-expanded`, `dynamic-page-footer`, `dynamic-page-no-pin`, `dynamic-page-snapped-footer`, `dynamic-page-snapped` |

Before changing Button, compare each fixture with the pinned native source
and the unmodified build. Document the affected nodes, channels and
fingerprints separately for each owner. Route any baseline edit through its
owner and keep unrelated records. Mark the optional unimplemented UI5
`Button.loading` path explicitly if it remains out of scope. Include Button's
OpenUI5 fixtures and the Shared Button consumers in the integration impact
review. On the latest integration candidate containing the actual Button
change, run List's behavior, native visual and relevant Storybook checks,
including the detail action. Preserve the results in the return.

## Scope and acceptance

- Work one component at a time from pinned UI5 source and the existing
  accessibility and localization inventories. Fix the owned semantic and
  translation gaps and prove the counterpart with paired pixels, trees,
  behavior and announcements. Preserve existing APIs and default extension points.
- Edit the components' owned files and only their records in
  `tests/a11y-tree-baseline.json`, `tests/a11y-audit-baseline.json`,
  `tests/i18n-audit-baseline.json`, `docs/plan/a11y-audit.md` and
  `docs/plan/i18n-audit.md`. Regenerate locale packs for verified keys.
  Remove only these components' fixed markers in `tests-storybook/known-issues.ts`.
- Require zero owned gaps except documented absent native features and exact
  source-backed differences. Run tier 2 and respect the verification and
  return budget. Independent review is required before integration.
