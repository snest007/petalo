# P2a2 — Accessibility and localization parity for DateRangePicker and DateTimePicker

The owner split these two components out of P2a on 2026-12-01. Start after P2a merges.
E4 and E5 supply the baselines and locale provider. H6 touches both pickers and follows this card.
Follow the [Backlog](../../README.md#status-updated-at-each-milestone) for sequence.

## Scope

Own `date-range-picker` and `date-time-picker` and their prefixed fixtures, tests, stories and audit rows.
The split transfers 441 DateRangePicker and 566 DateTimePicker tree records. Preserve their identities
and fingerprints until each difference has source-backed evidence. Accessibility gap/unverified counts start
at 13 for DateRangePicker and 14 for DateTimePicker. Localization gaps start at 35 and 34 respectively.

Use the [P2a parity workflow](P2a-parity-calendar-date-pickers.md#how) with owner `P2a2`. Work one
component at a time. Read the installed picker implementation, templates and dependencies for each
difference. Cover the actual desktop and phone dialogs, focus and selection, announced messages,
localized text and RTL behavior. Use exact, source-backed allowances for documented UI5 bugs and
eligible structural differences. Record absent features in the audit. Shared picker changes need a
named scope and regression coverage for their consumers.

## Acceptance

- Meet the [definition of done](../../../../AGENTS.md#definition-of-done-every-card) and verification budget.
- Capture all six accessibility matrices. Prune only the card's resolved entries with
  `node scripts/a11y-baseline.mjs --prune P2a2`. Finish with zero owning tree records and zero
  accessibility and localization gaps apart from documented absent features and justified allowances.
- Pass affected interactions and UI5 visual comparisons, both audit ratchets and two Storybook verification runs.
