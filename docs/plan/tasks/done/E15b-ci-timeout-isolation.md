# E15b — Isolate Linux CI timeout workloads

Use `codex/E15b` in `.worktrees/E15b` from local main `684c6a09`.
Keep the original [E15 investigation](../../returns/E15.md) open. This card
covers the two timeouts in [CI 47747042702](https://github.com/snest007/petalo/actions/runs/47747042702).
Use [CI 47727593941](https://github.com/snest007/petalo/actions/runs/47727593941) as
the same-code passing control.

## Scope and acceptance

Planning files for this repair are `docs/plan/tasks/done/E15b-ci-timeout-isolation.md`,
`docs/plan/returns/done/E15b.md` and the card entry in `docs/plan/README.md`.

- Measure whole-document navigation, readiness and axe analysis on the pinned
  Linux browser image with concurrent and serial workers. Account for the
  remaining test wall time. Preserve the axe rules, assertions, themes, route
  and contrast tests.
- Compare job setup, non-visual tests and serial visual comparisons in both
  original CI runs. Use the timings to justify changes to
  `.github/workflows/ci.yml` and the CI grouping of `tests/a11y.spec.ts`.
- Verify the before and after Playwright case inventories, including multiplicity,
  and preserve the four serial pixel suites, Storybook and zero retries.
- Verify the candidate locally and independently, then confirm the full PR
  workflow at the reviewed revision. Record local and GitHub timings and
  remaining budget in the [return note](../../returns/done/E15b.md).
- Limit investigation to two local hypotheses per failing check, about two
  hours, and two authorized repair-branch pushes. Leave merging main and
  publishing to the owner.
