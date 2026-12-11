# H19b — Isolate in-process Vite test builds

Start after the owner authorizes the follow-up. Use a separate worktree on `codex/H19b` and start from
the reviewed local `main`. Budget one additional GitHub x64 CI round after independent local review.
The [H19 return](../../returns/done/H19.md) records the two earlier rounds and their raw evidence.

## Scope

- Remove the Playwright worker-wide development default. Keep Vite's in-process build from leaking
  `NODE_ENV` to later tests in that worker. Preserve the caller's explicit mode and restore a missing
  key after the build. If using a shared environment guard for concurrent builds, restore only after
  all builds in its scope have settled, including on failure.
- Limit the patch to the Playwright configuration and affected test build calls or their helper. Keep
  the ActionSheet fixture selection, component implementation, test assertions, coverage, retries,
  timeouts and comparison thresholds.

## Acceptance

- Prove the existing F6 and i18n SSR checks pass when React loads before the Vite build, with no initial
  `NODE_ENV` and with explicit production. Exercise the actual build order, including same-worker use.
- Run the seven original AnalyticalCardHeader, AnalyticalTable and RadioGroup regressions in their
  existing harnesses and verify they render and complete their original assertions. Verify the runner
  still provides the production preview and ActionSheet still passes its 20 checks and 45 pixel pairs.
- Record the exact local candidate, independent verdict and source changes. Run the authorized third
  GitHub x64 CI round on that candidate and verify all 17 jobs, including shards 1, 2 and 3. Verify
  the Pages run and deployed SHA before H19 records final public delivery and the coordinator replies.
