# P1eb — Reconcile choice controls in VariantManagement

Continue on `codex/P1e` in `.worktrees/P1e` from `ca04d3fc`, merging local
main first. See the [P1e return](../../returns/done/P1e.md). Budget: two local
hypotheses per failing check, about two hours, zero pushes.

## Review findings

The full OpenUI5 tree run identifies 11 changed P6 fingerprints across
`variant-management-roles-open`, `variant-management-save-contexts`,
`variant-management-save-duplicate` and `variant-management-save-options`.
The existing records serialize an entire unmatched checkbox subtree. P1e adds
an inline label relation and wrapper to that subtree. The native control is
nested inside a different dialog branch.

Start from the raw before/after React and OpenUI5 trees under
`.worktrees/P1e/.integration/P1e/`, especially
`P6-variant-management-fingerprints.log`, and the paths in the return.
Pair the actual dialog choice controls and preserve their name, label
relationship, role, checked state, keyboard focus and default pixels.
Review P6 ownership before any baseline change. Leave unrelated records intact.

## Acceptance

Revalidate all four VariantManagement trees against OpenUI5, including their
checkbox names, values and focus. Recheck the RadioGroup interaction fix in
Morning Horizon and High Contrast Black. Complete the P1e test gate and
independent review on the latest candidate before ticking P1e and P1eb.
