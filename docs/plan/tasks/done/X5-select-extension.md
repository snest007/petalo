# X5 — Select extension contract

Implement full T1 for `select` after [P1h](../../returns/done/P1h.md) under the
[approved extension contract](../../../extension-contract.md). Start from
`b3906ff` on `codex/X5` in `.worktrees/X5`.

## Scope

- Read installed UI5 Select, Option, OptionGroup and SelectPopoverTemplate
  sources, templates and theme CSS. Document typed experimental
  `classNames` and stable parts for the field wrapper, trigger, value, icon,
  state message, desktop popup and viewport, phone dialog and owned list,
  plus options, group, label, separator and empty state.
- Preserve native prop and ref targets, legacy styling props, controlled
  and uncontrolled value/open and transition callbacks, form validity, focus,
  keyboard, announcements, P1h description relations and translated texts.
  Keep device and transient navigation state internal. Keep the existing
  owned ARIA and keyboard implementation for desktop and phone.
- Use a controlled shipment destination picker as a consumer. Reuse the
  existing grouped compound parts and text props. Trigger, Content, Item
  and Group replacements are candidates under the inventory ceiling.
  Add T2 or T3 only for a consumer with a demonstrated fork boundary.
- Own `select` source, registry item, docs, tests, Storybook and paired
  desktop/phone fixtures, `docs/spikes/select-extension/installed.mjs`,
  and `docs/plan/returns/X5.md`. Register Select's new root styling proof in
  `tests/a11y-tree-customizations.spec.ts` and its row in
  `docs/plan/a11y-audit.md`.

## Acceptance

- Check exact default Select pixels, sizes and trees against the starting
  Petalo build, and use the existing pinned SAP desktop and phone checks.
  Add neutral styled parity cases covering both directions, with the
  existing 2% ceiling and intact ratchets. Verify all four themes.
- Exercise supported styling props, legacy classes, refs and class-merging
  precedence. Reject hostile class map keys and non-string class values
  with development warnings. Test owned IDs, roles, ARIA, focus and
  announcements, form validation, controlled changes, locales and RTL.
- Add a Customise section with the parts, state selectors and an upgrade
  example, a corresponding story and an installed consumer importing
  only from the public `@petalo/select` entry. Verify keyboard and axe.
- Run Tier 2, plan-check and separate integration verification. Use the
  repository verification/return budget and deliver locally.
