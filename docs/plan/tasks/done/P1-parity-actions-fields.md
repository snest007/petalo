# P1 — Close out SegmentedButton, Label, SplitButton and ButtonBadge

Continue on `codex/P1` in `.worktrees/P1`. Merge local main with the approved
[P1 split](../../decisions.md#2026-12-02--split-the-p1-parity-work-by-component-group)
before final checks. Keep the SegmentedButton and Label commits and verify
SplitButton and ButtonBadge's zero gaps. P1 owns exactly those four components.

## Scope

- The owned files and evidence for `segmented-button`, `label`,
  `split-button` and `button-badge`.
- `tests/a11y-tree-baseline.json` and `tests/a11y-audit-baseline.json` retain the
  original P1 proof and removals. `docs/plan/a11y-audit.md` retains the Label audit.
- Shared proof changes already made on this branch are limited to
  `docs/src/fixture-types.ts`, `tests/a11y-tree-normalize.ts`,
  `tests/a11y-tree-normalize.spec.ts` and `scripts/a11y-audit.mjs`.
  `docs/plan/returns/P1.md` records the closeout. Remaining components follow
  their new owner in the Backlog.

## Acceptance

- Generate, typecheck and build the Registry. Run full main and full Storybook
  once and run smoke with zero failures and flakes. Verify zero tree, accessibility
  and localization gaps for the four components. Keep every transferred
  record and fingerprint. Explain any native absent feature in the return.
- Perform independent candidate verification in a separate worktree.
  Integrate and archive P1, then start P1b.

## SegmentedButton verification note

`tests/segmented-button.spec.ts` › `<root|item> <channel> reaches the UI5 owning element` (8 tests) opens a second page
on the full `/ui5.html` reference to read one fixture; on a loaded or slower machine they time out. While touching
SegmentedButton, load only the fixture each test reads (the `&only=<id>` page option the phone tests use) instead of
the whole page. Don't raise timeouts.
