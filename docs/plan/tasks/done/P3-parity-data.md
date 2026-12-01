# P3 — Accessibility and localization parity: data

**Goal:** close accessibility and localization parity for `timeline`,
`object-number` and `object-identifier`. Depends on E4 and E5 merged.

The owner approved moving List, Tree, Table, DataTable and UploadCollection
to [P3b](../P3b-parity-list-tree-tables-uploads.md). ObjectStatus follows
[P3a](../P3a-object-status-localization.md) and retains its P3 audit ownership.

## Review findings

The first P3 run verified OpenUI5 names, descriptions, keyboard and locale
for ObjectIdentifier and ObjectNumber. Its Web Components visual filter
did not contain either component. Complete the paired OpenUI5 pixel check
for the two components and retain the Timeline tree, audit and Storybook
evidence. See the existing P3 return note on `codex/P3`.

## How

1. Start from the data, not from memory: `node scripts/a11y-baseline.mjs --list P3` (or filter the JSON by
   `owner`), the audit rows for these components in `docs/plan/a11y-audit.md` and `docs/plan/i18n-audit.md`
   (including their triage: `absent-feature`, `delegation`, `owner-review`, …), and the announcement inventory
   entries marked `owner: P3`.
2. Work **one component at a time**, one commit each (`P3: <component> — <what>`). For each entry, read the UI5
   source the entry cites (rule 1) and decide:
   - **Port it** — the usual case: make our tree / text / announcement match UI5 (rules 9 and 10), with a fixture on
     both sides if the state has none, and a behaviour test for keyboard paths and announcements.
   - **Permanent deviation** — only for a documented UI5 bug, an inert wrapper, or rule 5 over UI5: an `a11yDiff`
     entry with a concrete reason quoting the UI5 line. Never for "not ported yet".
   - **Absent feature** — UI5 has a feature we don't (e.g. a property we never built): don't build features here.
     Record it in the audit as `absent-feature` with the UI5 property, and list it in your final message so the owner
     can plan it. Its entries leave the baseline only if the component legitimately doesn't render that state.
3. After each component: `node scripts/a11y-baseline.mjs --prune P3` and lower the i18n baseline counts, in the
   same commit as the fix (the ratchet fails otherwise).
4. Component defects that S-cards marked `fixed by E4-followup` for these components are yours too: fix them and
   remove the marker.

## Rules

- No new features, no API removals (rule 7); additive props only where UI5 has an equivalent property.
- Don't touch other groups' components, the baseline entries of other owners, or the comparison harness (changes to
  `tests/a11y-tree*.ts` or the normaliser need a concrete harness bug, called out in the commit message).
- Pixel parity still holds (rule 4): run `tests/visual.spec.ts` for every component you change.

## Files

The listed components' own files (rule 3); `tests/a11y-tree-baseline.json`, `tests/a11y-audit-baseline.json`,
`tests/i18n-audit-baseline.json` (only this card's entries); `docs/plan/a11y-audit.md`, `docs/plan/i18n-audit.md`
(only these components' rows); `tests-storybook/known-issues.ts` (remove markers only); and, for new text keys, the
generated language packs (`registry/i18n/**`, regenerate — don't hand-edit).

## Acceptance

Follow the AGENTS.md definition of done. Tree and audit gaps for the three
components reach zero, apart from documented absent features and exact
source-backed differences. Include native OpenUI5 pixel evidence for both
object display controls and paired Web Components pixel evidence for Timeline.
Verify Storybook within the applicable tier and record final counts.
