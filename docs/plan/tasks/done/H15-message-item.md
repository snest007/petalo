# H15 — MessageItem

Deliver the message row for [Issue #1, item 4](../../issue-1-closeout.md#high-priority) after H0, E4 and E5. H17 can
prepare and verify its standalone button in parallel. Use the [Wave H schedule](../../issue-1-closeout.md#integration-schedule).

## Source and contract

- Read installed `@ui5/webcomponents-react@2.28.2` under `dist/components/MessageItem/` (`index.js`, declaration and
  `MessageItem.module.css.js`), the `MessageView/` context and `utils.js` it uses, and the referenced UI5 2.28.1
  ListItemCustom, Icon and Label sources under rule 1.
- Own the `@petalo/message-item` install entry and the named `MessageItem` export at `@/components/ui/message-item`.
  Give H16 the typed row props and selection handoff. Agree on a stable identity per message, severity, title,
  optional subtitle, count, group name and detail content. The row owns its interactive semantics and signals
  selection once with the identity and data H16 needs to open details. Exercise that interface in a minimal List host.
- Render the reference severity icon and accessible severity/count, with optional subtitle and counter. Activate
  details when there is detail content or the title overflows. A short title without details stays inactive. Compare
  pointer and keyboard behavior with the installed reference, including Enter, overflow after resizing and title
  links where supported. Preserve List keyboard navigation and use owned semantics for content customizations.

## Scope and acceptance

- Own `registry/ui/message-item.tsx`, `registry/items/message-item.json`, its optional component CSS, fixture set
  (`message-item.tsx`, `.wcr.tsx` and neutral cases), demo, `tests/message-item.spec.ts` and its Overlays stories.
  Shared registrations and generation follow the [message-card checks](../../issue-1-closeout.md#message-card-checks).
- Pair the four severities, applicable neutral mapping, with/without subtitle and count, details, and short/long
  title at constrained widths. Verify the accessible row, name, count and state, LTR/RTL navigation and one
  selection per activation. Test hostile customization props against the owned host. The details page belongs to H16.
- Add the T1 Customise example and install only `@petalo/message-item` in a fresh consumer. Build and run a minimal
  list using the installed item and its declared dependencies. Return the tested import path and selection contract
  with the commit and evidence so H16 can consume the reviewed implementation.
- Complete the shared message-card checks and Tier 2, tick H15 and hand back for review. Default verification budget,
  zero pushes in the card session.
