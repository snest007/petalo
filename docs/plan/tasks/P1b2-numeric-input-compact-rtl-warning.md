# P1b2 — NumericInput compact RTL warning pixels

Continue [P1b](P1b-numeric-input-popup.md) from `a17eafb` on `codex/P1b` in
`.worktrees/P1b`. Sync local main before implementation. Keep NumericInput's
existing ownership, scope, API and localization. Budget: at most two local
hypotheses per failing check, at most four attempts, about two hours and zero
pushes.

## Review findings

The fourth P1b run passed 23 checks and returned two visual failures.
The critical/warning popup in compact RTL differed by 2.2206% in Morning
Horizon and 2.0590% in Evening Horizon. Both cases passed their size, anchor,
role, text, description and focus checks before comparing pixels. See
`docs/plan/returns/P1b.md` on the return branch for the log.

## Acceptance

- Save React, SAP UI5 and diff PNGs for each failing cell before editing the
  implementation. Use the existing real keyboard focus and in-place UI5
  popup treatment and identify the differing element against the installed
  NumericInput, Input and Popover sources.
- Fix the owning NumericInput source or fixture as supported by that evidence.
  Match exact cell dimensions and stay within the existing 2% threshold.
  Keep the LTR/RTL matrix, keyboard and locale checks and prior ratchets.
- Complete P1b's generation, typecheck, Registry build, scoped accessibility
  and localization checks, tier 2 and smoke. Write
  `docs/plan/returns/P1b2.md`, tick both cards only after acceptance, and
  repeat the scoped candidate checks independently before local integration
  and archival.
