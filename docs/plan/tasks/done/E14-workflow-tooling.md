# E14 — WCR fixture ownership and merge candidate preparation

After P2a2, make the changed-test and review tools recognize the same component files. Align the integration
command with the candidate review procedure in [INTEGRATION.md](../../INTEGRATION.md).

- Fix WCR reference and neutral case input names in `scripts/changed-scope.mjs`. Reuse component ownership in
  `scripts/integrate.mjs` and retain its review-specific paths.
- Require one explicit local source branch for `merge`. Prepare its uncommitted candidate in a separate
  reviewer worktree based on local `main`. Keep scope checks, visible conflicts and manual reviewer verification.
  Read milestone merge evidence from Git after the candidate is promoted.
- Update `docs/plan/INTEGRATION.md`. Cover test selection in `tests/test-changed-scope.spec.ts` and
  candidate preparation in `tests/integrate-candidate.spec.ts`. Exercise the Git workflow in a disposable repo.
- Follow the shared-tool verification budget, including generate, typecheck, registry build, scoped tests,
  smoke, and one full main and Storybook run. Keep the build and test logs in the worktree.
