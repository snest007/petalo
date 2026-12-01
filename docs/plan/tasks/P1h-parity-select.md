# P1h — Select accessibility and localization parity

Split from P1 with owner approval on 2026-12-02. Own `select`
and `docs/plan/returns/P1h.md`. Start from local main after E4 and E5.

## Phone Select tree capture

The H2d merge review found a load-dependent fingerprint change at `phone/ltr/select-phone`,
`/ax/0/children/0`. The fixture's snapshot contains `Germany List item 3 of 4`, then
`registry/ui/select.tsx` clears the live message after 3000 ms and the CDP AX capture sees the
same alert with no text child. A browser-clock probe on the source matching clean main `c12684c`
reproduced both states. Capture the intended announcement at a deterministic point in its lifecycle.
Keep the real clear behavior and the exact tree ratchet. The review log is under
`.worktrees/review-h2-h9/.integration/review-h2d/`.

In a separate H9c full-suite run, the pinned native phone Select kept “Shipping country” after the
test's label update to “Billing country” at `tests/select.spec.ts:159`. The unchanged test passed
12/12 isolated H9c runs, 16/16 on clean main and the full confirmation. See
`.worktrees/review-h2-h9/.integration/review-h9c/native-select-main.log`. Check that the label click
and native observer have completed after the preceding dialog dismissal.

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
