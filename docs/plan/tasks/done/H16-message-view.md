# H16 — MessageView

Deliver grouped form messages, filtering and details for [Issue #1, item 4](../../issue-1-closeout.md#high-priority).
Prepare reference captures and neutral cases while H15 runs. Start implementation against the reviewed, integrated
H15 typed interface and usable `@petalo/message-item` entry. The list can be built and verified with its own host
while H17 develops the footer trigger.

## Source and behavior

- Read installed `@ui5/webcomponents-react@2.28.2` `dist/components/MessageView/` (`index.js`, declaration,
  `utils.js` and `MessageView.module.css.js`), the context, i18n and animation/focus helpers it uses, and rule 1
  sources for the UI5 2.28.1 primitives it renders. Use H15's MessageItem contract for selection and render the
  actual registered component in the list.
- Port the All and severity controls, localized counts and labels, optional grouping, empty state and details
  drill-down. Compare order, grouping, the neutral/information mapping and filter visibility for zero or a single
  populated severity. Assert that All restores the collection. Cover filter disappearance, removal of the selected
  message and repeated titles with stable row identities. Read the reference before specifying single-row behavior
  or any default detail header. Support the reference's consumer-controlled return path when the header is omitted.
- On drill-down and Back, verify the reference focus target and localized details announcement. With the detail
  header enabled, exercise the labeled Back button and restore focus to the originating row when it remains.
  Keep focus usable when that row disappears. Cover keyboard filter navigation, reduced/no animation and RTL
  directional keys. Compare the pinned implementation for exact behavior and document any rule 9 allowance.

## Scope and acceptance

- Own `registry/ui/message-view.tsx`, `registry/items/message-view.json`, its optional component CSS, fixture set
  (`message-view.tsx`, `.wcr.tsx` and neutral cases), demo, `tests/message-view.spec.ts` and its Overlays stories.
  Shared registrations and generation follow the [message-card checks](../../issue-1-closeout.md#message-card-checks).
- `@petalo/message-view` depends on `@petalo/message-item`. Export `MessageView` and re-export the actual
  `MessageItem` from the View entry `@/components/ui/message-view`. H15 owns the Item implementation. The app owns
  validation rules, message production and business field navigation.
- Pair empty, single, mixed, grouped, filtered and detail/return states. Test the focus and announcement path,
  locale overrides, T1, keyboard and visible filter state both ways. In a fresh consumer, request only
  `@petalo/message-view`, build from the installed View and Item exports and exercise filter, detail and Back.
- Complete the shared message-card checks and Tier 2, tick H16 and hand back for review. Include the install
  receipt and working View integration path for H17. Default verification budget, zero pushes in the card session.
