# P1g — StepInput accessibility and localization parity

Split from P1 with owner approval on 2026-12-02. Own `step-input`
and `docs/plan/returns/P1g.md`. Start from local main after E4 and E5.

UI5 StepInput delegates to NumericInput and uses NUMBERINPUT
keys. Review the rendered and announced numeric channels, invalid draft
behavior, limits and step controls. Scope Petalo changes to StepInput.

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
- `docs/src/fixture-types.ts` and `tests/a11y-tree-normalize.ts` may declare
  and verify the exact StepInput-only accessibility comparison for the
  existing public spinbutton and named controls against the native textbox
  and step icons. Limit the comparison to the paired StepInput fixtures.
- In `scripts/a11y-audit.mjs` and `scripts/i18n-audit.mjs`, register the
  StepInput-specific native proof and inherited keys whose render paths
  StepInput leaves disabled. Preserve other owners' records and proofs.
- Require zero owned gaps except documented absent native features and exact
  source-backed differences. Run tier 2 and respect the verification and
  return budget. Independent review is required before integration.
