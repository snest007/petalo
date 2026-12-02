# P1i — Form parity acceptance

## SAP references and behaviour

- `FormTemplate.js` names the root form or region. It names the group in Edit
  and its definition list in Display. Explicit naming reaches those owners in
  Petalo. Consumers that supply a wrapper role retain its name and description.
- `Form.js:effectiveAccessibleName` and
  `FormGroup.js:getEffectiveAccessibleName` resolve external IDs to a string
  on the shadow host. Petalo retains native `aria-labelledby` relationships.
  The paired capture checks resolved names and valid references at the exact
  affected nodes.
- UI5 `Form.js:setItemsState` applies Edit to direct children and does not
  propagate it into grouped FormItems. The pinned grouped reference therefore
  retains `term` and `definition` roles. The exact edit fixture allowance
  checks the role, label content, linked name, focusability, required state and
  value before reconciling those nodes with Petalo's existing Edit semantics.
- Paired focus tests activate the required field through its label and follow
  Tab and Shift+Tab across groups in LTR and RTL. Existing F6 metadata and
  consumer field APIs are preserved.
- `Form.texts` overrides the two fallback names with English defaults and SAP
  locale packs. German, Simplified Chinese and Arabic are compared to UI5 and
  checked with explicit text overrides.

## Inventories

- Pruned 376 stale Form-only tree records from 18 LTR/RTL captures. Other
  owners' identities, fingerprints and ordering are identical.
- Form's seven unverified accessibility rows now have runtime proof. The
  localization audit retains both verified SAP keys and zero gaps.
- Fixture paths unwrap only exact inert wrappers or verified duplicate Input
  form hosts. The existing pixel threshold remains 2%.

## Card verification

The frozen final candidate was `b9f85485`, based on `acac3ae1`. Generation,
typecheck, Registry and the fresh Storybook build passed. The shared-file
gate selected one completed full main and one completed full Storybook run.
A preliminary main run was interrupted after independent review identified
the explicit wrapper-role regression. The focused recheck of the final
candidate includes that regression and the default role when omitted.

| Check | Passed | Failed | Flaky | Skipped |
| --- | ---: | ---: | ---: | ---: |
| Form behaviour and both paired tree matrices | 12 | 0 | 0 | 0 |
| Full main | 2,303 | 0 | 0 | 0 |
| Full Storybook | 4,808 | 0 | 0 | 0 |
| Main smoke | 13 | 0 | 0 | 0 |
| Storybook smoke | 35 | 0 | 0 | 0 |

The docs-route console probe passed. All browser runs were headless. Test
summaries and capture paths are under `.worktrees/P1i/.integration/P1i/`,
including `compatibility-and-paired.log`, `main.log`, `storybook.log` and
`smoke.log`. GitHub pushes and remote CI runs were zero.

## Independent integration verification

The reviewer staged `b9f85485` over `acac3ae1` and independently verified the
fresh builds, 176 focused main checks, nine visual batches and 83 Storybook
checks. All passed with zero failures, flakes, skips and retries. All 81
Form pixel comparisons matched exactly in size and pixels. All 18 Form
LTR and RTL accessibility trees passed. Independent inventory comparison
confirmed exactly 376 Form entries removed and 13,485 entries preserved in
their original order with the same fingerprints.

The review caught and verified preservation of caller-supplied wrapper names
and descriptions and the default group role when omitted. Restaging the final
handoff `f6ada608` and archiving preserved the reviewed source blobs.
Review logs are under `.worktrees/review-P1i/.integration/P1i/`.
