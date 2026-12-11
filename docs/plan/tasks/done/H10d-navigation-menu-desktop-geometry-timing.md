# H10d — Measure NavigationMenu after desktop popup positioning settles

Follow [H10b's desktop geometry acceptance](H10b-navigation-menu-built-parity.md) from local `main`
on `codex/H10d`. The [third release CI return](../../returns/done/H19.md#round-3-navigationmenu) records the
failure and the controlled font-loading counterexample. This follow-up unblocks H19's release checks.

## Scope

- Change the live desktop LTR and RTL geometry path in `tests/navigation-menu.spec.ts`. After the
  popup opens, wait for its fonts and geometry to settle before taking related position measurements.
- Keep keyboard assertions, all six comparisons, the 1px threshold, and all other test cases.

## Acceptance

- Reproduce the third-round mismatch by controlling the real 72-Bold response on the original
  production pages. Verify the original comparison can fail and the same scenario passes after
  fonts and popup geometry have settled. Preserve the raw result, geometry and exact test inputs.
- Run the original desktop tests in both directions and the affected NavigationMenu spec through
  the normal headless production runner. Verify no coverage, tolerance, timeout or retry changes.
- Obtain an independent local verdict on the exact candidate. The owner authorized one additional
  GitHub main push after that verdict. Record the matching GitHub x64 CI, including shard 3, and
  Pages results. H19 handles public verification and the coordinated Issue reply.
