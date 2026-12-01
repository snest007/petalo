# X13 — Tree extension contract

Implement full T1 for `tree` after [P3b](../../returns/done/P3b.md) and
after [X12](../../returns/done/X12.md) is accepted and integrated. Follow the
[approved extension contract](../../../extension-contract.md).

## Scope

- Read installed UI5 2.28 Tree, TreeItemBase, TreeItem, TreeItemCustom and
  inherited List implementations, templates and generated CSS before coding.
- Add typed `classNames` and stable part selectors to Tree, TreeItem and
  TreeItemCustom. Cover the root, tree body, header/footer, empty content,
  item host, group, toggle, selection indicator, content and standard text
  and icon parts. Preserve existing slot names, native prop targets and refs.
- Keep controlled/uncontrolled selection and expansion, lazy loading,
  toggle/delete actions, browser/provider resolution, texts and text
  aliases. Preserve recursive position/size, group ownership, names,
  descriptions, announcements and UI5's physical expansion arrows in RTL.
  Use an installed hierarchy consumer with controlled selection and expansion.
- Nodes, Node and Toggle are inventory candidates. Use the existing
  TreeItemCustom content and expansion state first. Add a T2 or T3 API
  only for a demonstrated fork boundary with ownership proof. Report
  unused candidates in the return.
- Own only `tree` paths, `docs/spikes/tree-extension/installed.mjs` and
  `docs/plan/returns/X13.md`. Reuse X12's conventions and the inherited
  List API. Coordinate any needed shared change before widening scope.

## Acceptance

- Compare every original fixture to the post-X12 Petalo baseline and
  pinned SAP. Preserve exact default pixels, sizes, tree, focus and
  keyboard behaviour. Add paired neutral styling in LTR and RTL. Do not
  widen tolerances or add ratchet records.
- Test owned roles, level, position, size, expansion, selection, group IDs
  and relationships as well as announcements, focus entry and return.
  Exercise untrusted customization values, merging, warnings and both
  directions. Verify locale, four themes and axe.
- Add a Customise section and styled/controlled story with experimental
  status, the slot and state table and an upgrade example. Install only
  `@petalo/tree` in an independent consumer, import the new public
  surface from its entry, build and exercise controlled expansion and
  selection headlessly.
- Run Tier 2, plan-check and independent integration verification. Follow
  the repository verification and return limits.
