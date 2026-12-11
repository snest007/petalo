# H19 — Verify Issue #1 public delivery evidence

Reconcile the [22-item ledger](../../issue-1-closeout.md) after H15–H18 are reviewed and integrated. The reviewer owns
the release candidate and the milestone under [INTEGRATION.md](../../INTEGRATION.md#6-milestone-and-publishing).
Publication follows that procedure with owner authorization. This card verifies evidence and updates planning docs.

## Evidence to collect

1. Before release, read the reviewed H15–H18 returns and confirm the full installed footer workflow and runnable
   quarter example. Confirm all three new item entries, exported types/components and dependency closure on the
   merged candidate. Record the release candidate SHA and the reviewer's Tier 3 result.
2. After release, identify the exact deployed SHA and the matching CI and Pages runs. Read back the public
   Registry index, item payloads, exports and docs/Storybook links. Verify payloads against a fresh build of that
   deployed SHA. A green PR head, local candidate or unrelated deployment provides its own evidence only.
3. Exercise the public #4 form footer and test the published install in a fresh consumer. Open, filter by severity,
   drill into a detail, go Back and close with focus on the trigger. Read back the localized counts and accessibility
   evidence. Exercise public #7 `Last 7 Days` and configured `This Quarter` by typing and selection, with the
   installed example and fixed date proofs from H18. Check the public link exposes the example and its configuration.
4. For the 15 existing rows, confirm their live install owner and user entry plus the referenced behavior evidence.
   Spell out actual API and composition boundaries, especially #17, #19 and #22. Recheck the five owner-approved
   deferrals and their replacement or restart conditions. Read the current Issue and comments before handoff.

## Acceptance

- Record the SHA, CI/Pages results, readable links and row-level dispositions in the ledger or H19 return, with
  evidence for 4 high + 11 medium + 7 low items. Verify the four already-matched appendix entries are outside
  the count. Missing release, stale payload, broken user path or unresolved evidence keeps the relevant row and
  H19 pending. Route implementation findings back to the owning card.
- Text/evidence verification for this card is `git diff --check`, `node scripts/plan-check.mjs`, a 22-row count and
  the public checks above. The reviewer milestone covers the implementation suites. Tick H19 when the ledger is
  complete and hand it to the coordinator to arrange the single English GitHub reply. This card ends at that
  handoff. Issue closure would be a separate owner decision.
