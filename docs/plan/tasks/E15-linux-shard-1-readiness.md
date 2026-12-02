# E15 — Diagnose Linux shard 1 readiness and scan failures

Start on `codex/E15` in `.worktrees/E15` from release `b3906ff`. Use the
[E13b Linux environment](../returns/done/E13b.md). Limit investigation to two
local hypotheses per failing check and about two hours. This card is local
only with zero pushes and no third GitHub run for the release commit.

## Evidence

[CI attempt 1](https://github.com/snest007/petalo/actions/runs/46800928691/attempts/1)
reported fourteen failures in the non-visual phase of shard 1.
[CI attempt 2](https://github.com/snest007/petalo/actions/runs/46800928691/attempts/2)
reported four. The whole-document axe checks timed out in Morning, Evening
and High Contrast Black. The Morning cozy LTR ActionSheet phone case timed out
waiting for the WCR page's ready marker. The two attempts' logs and artifacts
are in `.worktrees/release-605e02d/.integration/release/`.

## Scope and acceptance

- Use the pinned Playwright Linux image, four container CPUs, three
  Playwright workers and zero retries. Separate document navigation/readiness,
  axe scan and reporting, and ActionSheet WCR readiness timings. Record
  fixture inventories and actual failure stages. Use the original assertions
  to establish whether a failure reproduces.
- Restrict repairs to the measured cause in `tests/a11y.spec.ts`,
  `tests/action-sheet.spec.ts` and the relevant reference fixture setup.
  Keep document coverage, axe rules and violations, all ActionSheet
  comparisons, and the 2% pixel limit. Any shared fixture-entry edit must
  preserve default fixture coverage and be called out with verification.
- Recheck the original failure cases on Linux after the narrow repair and
  run the applicable local verification tier. Record exact environment,
  before/after results, attempts and any unresolved checks in
  `docs/plan/returns/E15.md`. If the limit is reached without a supported
  fix, return with the evidence and leave the card open.
