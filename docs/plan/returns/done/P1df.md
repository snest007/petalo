# P1df independent review follow-up

The [P1df card](../../tasks/done/P1df-input-table-suggest.md) continues the local candidate
`957d6d9621e221192d7fd62c354d7ee411aec8fb` on `snest007/input-table-suggest`.
The original delivery and independent captures remain recorded in their source worktrees.

The follow-up owns native form reset synchronization, phone geometry and focus, accessible description composition,
validation-link navigation, and protected input props and keyboard handling within Input Table Suggest. The
OpenUI5 reference initializes RTL before the table library loads. The visual harness uses the locked font files
and adds LTR and RTL keyboard-preview and validation comparisons at the existing 2% threshold. The whole-tree
captures retain P1d's existing structural fingerprint inventory.

The exact revision, raw logs, consumer reproduction and paired screenshots are in
`.integration/input-table-suggest-return/REPORT.md` in the author worktree.

The second follow-up starts from `cb93c4ccad3349c8133e7e52d99b76fd2b45e9cf`. It adds the full phone viewport
comparison, capture callback composition, disabled ownership and the Chinese story check. Exact revisions, raw
captures, scoped checks and the independent install are in `.integration/input-table-suggest-round2/REPORT.md`.

## Independent local review

The phone editor could close before the ordinary Enter observer ran when a capture observer was present.
Revision `5de948f2195f3ae57e52205cac3f16195e52aff3` passed independent review. The installed field
committed SUP-052 once, delivered each observer once with a connected input and restored focus on close.
Controlled editors that stayed open or closed later also delivered each observer once.

Local checks passed for 142 scoped Main tests, 114 Storybook tests and 48 smoke tests. All 32 phone
viewports and 128 desktop pairs met the 2% limit. The 366 P1d structural fingerprints were unchanged.
Browser accessibility checks covered DOM and Chromium AX. The review worktree retains the results in
`.integration/input-table-suggest-review-enter/REPORT.md`.
