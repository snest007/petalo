# E13b — Resolve AnalyticalTable scan timeouts

Continue on `codex/E13` in `.worktrees/E13` from the [E13 return](../returns/E13.md).
Use at most two local hypotheses per failing check, a two-hour stop and zero
pushes. Work on the eight `fixtures axe` cases across four themes and both
directions before P2a.

## Review findings

- GitHub CI on `9caddad` timed out in five of eight axe scans and in three
  lookups of the reported WCR product cells, with three workers per shard.
  A single local Linux worker passed the Morning LTR baseline case.
- Axe can report a path that starts at `data-fixture-slot`. Its HTML snippet
  can truncate the cell's label references. The first two locator candidates
  could not use those strings as cell identifiers.
- Both fixture pages mount other component families before the axe inclusion
  selector limits its audit to AnalyticalTable. Measure readiness, scan and
  lookup separately to verify how much time each phase takes.

## Files and acceptance

Start with `tests/analytical-table.spec.ts`. If mounting unrelated fixtures is
a measured bottleneck, a fixture-set filter may be added to
`docs/src/main.tsx` and `docs/src/wcr-main.tsx`. Verify that the filtered
fixture IDs match the existing audit scope and the default routes still
serve their complete sets.

Keep both scans, the axe tags, the exact violation rule and node counts, and
the five product rows per pop-in mode. Preserve the original test budget.
Run all eight cases in the pinned Linux image with three workers and zero
retries. Recheck on macOS, then run the full main and Storybook suites once
for the shared helper retained from E13. Store the reproduction timings and
remaining evidence in the card handoff.
