# X12 — List extension contract

Implement full T1 for `list` after [P3b](../../returns/done/P3b.md), under the
[approved extension contract](../../../extension-contract.md). Review and
integrate before X13 starts. P1 can run in parallel within its own scope.

## Scope

- Read installed UI5 2.28 List, ListItem, ListItemStandard, ListItemCustom
  and group implementations, templates and generated CSS. Use the
  installed selection, navigation and announcement behaviour as the reference.
- Document typed `classNames` and stable part selectors on List and its
  exported item/group parts. Cover the owning root, list, header/footer,
  growing, empty and loading parts, and the item content, indicators and
  standard text/icon parts. Preserve existing `className`, slots and
  native prop routing, including accessible names, descriptions and refs.
- Preserve controlled and uncontrolled selection, cancellation, item
  activation, delete, growing and move callbacks, focus and F7. Keep
  text aliases, provider precedence, locale and RTL. Keep transient navigation
  state internal. Cover a real order-review consumer using the existing
  compound parts, controlled selection and component text overrides.
- The inventory's Items, Item, Group and NoData keys are candidates.
  Existing custom content and grouping are the first choice. Add a T2 or
  T3 API only if the consumer demonstrates a fork boundary and proves its
  protected semantics. Report unused candidates in the return.
- Own only `list` paths, `docs/spikes/list-extension/installed.mjs` and
  `docs/plan/returns/X12.md`. List's existing sharing with Tree and
  UploadCollection must retain its default behaviour. Touch shared
  dependencies and test helpers only when explicitly named by the card.

## Acceptance

- Compare every original List fixture to the starting Petalo version
  and pinned SAP. Keep exact default pixels, dimensions, accessible tree,
  focus and interactions. Add paired neutral customization cases in both
  directions. Keep the existing pixel tolerance and ratchet records.
- Verify class merging, native prop targets and owned roles, IDs, selected
  state, descriptions, announcements, roving tabindex and keyboard results.
  Attempt hostile semantic properties on the new customization surface
  and check development warnings and each owning value. Verify locale
  and RTL, the four themes, and axe.
- Add a Customise section and styled/controlled story with the experimental
  status, slot and state table and an upgrade example. Independently
  install only `@petalo/list`, import the public API from its item entry,
  and build and exercise the consumer headlessly.
- Run Tier 2, plan-check and separate integration verification. If P1
  changes Button, repeat affected List checks on the candidate containing
  both changes. Follow the repository verification and return limits.
