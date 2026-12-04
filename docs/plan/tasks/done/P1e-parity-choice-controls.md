# P1e — Checkbox, RadioGroup and Switch accessibility and localization parity

Split from P1 with owner approval on 2026-12-02. Own `checkbox`, `radio-group`, `switch`
and `docs/plan/returns/P1e.md`. Start from local main after E4 and E5.

Review checked, mixed, selected, required and disabled semantics,
name/description relationships, group roving focus and RTL.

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
