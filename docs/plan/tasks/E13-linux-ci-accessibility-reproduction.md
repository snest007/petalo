# E13 — Diagnose Linux CI accessibility failures

Start on `codex/E13` in `.worktrees/E13` from local `main`. Give the first
diagnostic pass 30–60 minutes. Follow the repository limits on hypotheses and
the card's two-hour stop. Zero pushes.

## Evidence

[Linux CI 45936975109](https://github.com/snest007/petalo/actions/runs/45936975109)
ran on `9caddad` and failed 28 tests. The macOS Tier 3 run passed on the same
revision. Pages and the published Registry install check passed.

- Seven AnalyticalTable accessible-name assertions failed. The responsive
  pop-in cell omitted its column header. Six Storybook examples exposed
  empty cell names. Three grouping examples also failed in
  [the preceding CI run](https://github.com/snest007/petalo/actions/runs/45325281823).
- Eight AnalyticalTable axe comparisons timed out. The first report stopped
  while resolving an axe target on the UI5 React reference page.
- Eight SegmentedButton and five Select checks timed out. The first log
  repeatedly stopped while waiting for the reference page's ready marker.

## Work and scope

1. First reproduce the AnalyticalTable name assertions in the pinned
   Playwright Linux container. Capture the failing cell, its computed name
   and each label reference. Check the reference and determine whether the
   shipped component or the assertion is responsible.
2. Reproduce the two timeout paths separately and record the last awaited
   state. Inspect the exact failing case before changing any harness code.
3. Fix a confirmed user-facing naming defect within the card budget. Scope
   production edits to AnalyticalTable and its owned tests, fixtures and
   stories. Scope proven harness repairs to the affected assertions or
   fixture readiness. Preserve the reference comparisons and existing
   thresholds. Record any broader harness repair as follow-up work.

The delivered test changes are in `tests/analytical-table.spec.ts`,
`tests/segmented-button.spec.ts`, `tests/select.spec.ts`,
`tests-storybook/accessibility.ts` and `tests-storybook/named-controls.spec.ts`.
The first-pass findings are in `docs/plan/returns/E13.md`. Continue the
remaining scan checks in [E13b](E13b-analytical-table-axe-timeouts.md).

## Acceptance

Record the exact revision, image architecture, commands, failure locations
and reproduction counts. Compare the repeated Linux names against the
installed UI5 React source and the captured MAC milestone where relevant.
For a confirmed repair, rerun the original failing checks headless on Linux
with zero retries, preserve LTR/RTL behavior and run the card's local
verification tier. Preserve evidence for unreproduced or unresolved cases in
a return note for the next review.
