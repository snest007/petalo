# P1ed — Complete the choice controls full Main gate

Queued for the next scheduled Tier 3 verification. Continue with `codex/P1e`
at `b822e6bf`, using a separate integration worktree based on then-current
local `main`. See the [P1ec return](../../returns/done/P1ec.md#independent-review-and-return).
This is a verification follow-up. No remote CI or pushes.

## Review finding

The author unfiltered Main run passed 2,339 checks and hit the 300-second
limit while capturing the Web Component LTR accessibility matrix at seven
workers. It completed 889 of 901 LTR cases. The one-worker replay completed
all 901 and matched the available comparisons. Both independent scoped
rounds, the choice-control behavior probes, the four VariantManagement
dialogs and the P6 ownership check passed. The original unfiltered run
remains failed.

## Acceptance

- Preserve the reviewed source, existing P6 adjudication and test coverage.
  If the base moved, compare the staged source with the reviewed candidate
  and independently revalidate any affected product behavior.
- Use the [Tier 3 procedure](../../INTEGRATION.md#6-milestone-and-publishing)
  for a clean unfiltered result. Record the worker count, suite logs and full
  tree capture counts. Use the runner's worker-count option for local load
  control without changing test time limits, retries or coverage. Keep the
  prior failed run and the LTR replay in the record.
- Review the resulting candidate and integrate and archive P1e, P1eb, P1ec
  and P1ed only after the remaining gate passes. On failure, retain the exact
  candidate and return with evidence under the existing verification budget.
