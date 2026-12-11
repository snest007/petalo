# Issue #1 closeout ledger

The owner approved 15 existing use cases, delivery of the message family and a current-quarter consumer example,
and five deferrals. The tables keep the Issue order and record the verified dispositions for the final release. The Issue's already-matched ObjectPage, ObjectStatus, FilterBar and VariantManagement
are an appendix outside the 22 rows. [Issue](https://github.com/snest007/petalo/issues/1) · [Original roadmap reply](https://github.com/snest007/petalo/issues/1#issuecomment-6934960834) · [Current namespace and site](https://github.com/snest007/petalo/issues/1#issuecomment-6943910842)

Planning baseline is the published `main` revision `c1b4001707ca5fd3807362054cdf091a290af621`. The December 10
planning review matched 16 live Registry entries to that revision and opened their Docs routes. The rows below
link the published owners and behavior evidence. References
are WCR 2.28.2 and UI5 Web Components/Fiori 2.28.1. [Baseline revision](https://github.com/snest007/petalo/commit/c1b4001707ca5fd3807362054cdf091a290af621) · [Public Registry](https://snest007.github.io/petalo/r/registry.json)

## Final verification

The December 11 release at `9dfabff73531142bafea0f3475869cf3b7381ec4` passed 17 CI jobs and
three Pages jobs. A separate public readback matched 115 URLs to the deployment artifact, passed
16 browser checks and verified 278 Registry files. The evidence covers 15 existing capabilities,
two deliveries and five approved deferrals. The two delivered examples were replayed on the
published site and in fresh installations matched by Registry and example hashes.
[H19 acceptance](returns/done/H19.md#final-release-acceptance) · [CI](https://github.com/snest007/petalo/actions/runs/48713317582) · [Pages](https://github.com/snest007/petalo/actions/runs/48713317526)

## High priority

| # | Issue request | Approved disposition and coverage | Evidence or action |
|---:|---|---|---|
| 1 | AnalyticalTable | Existing `@petalo/analytical-table`. Column resizing, ordering, visibility, freezing, per-column filtering, sorting, grouping and aggregation, tree/expansion, selection, sub-row rendering, virtualization and infinite loading. Extend via the TanStack instance, controlled state and content slots. WCR `tableHooks` and related options require an API mapping. | [Docs](https://snest007.github.io/petalo/#/analytical-table) · [Item](https://snest007.github.io/petalo/r/analytical-table.json) · [H5 consumer and behavior](returns/done/H5.md) |
| 2 | Input suggestions, SuggestionItem, SuggestionItemGroup | Existing in `@petalo/input`. Named suggestion child exports, grouped typeahead, keyboard preview and selection. `showSuggestions` leaves unmatched free text available. | [Docs](https://snest007.github.io/petalo/#/input) · [Item](https://snest007.github.io/petalo/r/input.json) · [H7](returns/done/H7.md) |
| 3 | MessageBox | Existing `@petalo/message-box`. Standard confirmation, warning, error, information and success with preset actions, initial focus, emphasis and result. `useMessageBox()` requires rendering its returned `box` in the tree. The general static Modals API is item 11. | [Docs](https://snest007.github.io/petalo/#/message-box) · [Item](https://snest007.github.io/petalo/r/message-box.json) · [H7](returns/done/H7.md) |
| 4 | MessageView, MessageItem, MessageViewButton | Released and verified. Three Registry entries provide grouped form messages, severity filtering, details and return, and a footer trigger with highest severity and count. The combined install uses `@petalo/message-view` and `@petalo/message-view-button`, with MessageItem included by MessageView. | [Docs and copyable example](https://snest007.github.io/petalo/#/message-view-button) · [Storybook](https://snest007.github.io/petalo/storybook/?path=/story/overlays-message-view-button--form-footer) · [H17](returns/done/H17.md) |

## Medium priority

| # | Issue request | Approved disposition and coverage | Evidence or action |
|---:|---|---|---|
| 5 | SplitButton | Existing `@petalo/split-button`. Primary action plus a dropdown trigger for app-provided secondary actions, with keyboard and high-contrast coverage. | [Docs](https://snest007.github.io/petalo/#/split-button) · [Item](https://snest007.github.io/petalo/r/split-button.json) · [H8](returns/done/H8.md) |
| 6 | SplitterLayout, SplitterElement | Existing `@petalo/splitter-layout` with both exports. Draggable and keyboard-operable dividers, min sizes, fixed and automatic panes. Use Petalo's pane props and resizing contract. | [Docs](https://snest007.github.io/petalo/#/splitter-layout) · [Item](https://snest007.github.io/petalo/r/splitter-layout.json) · [H9](returns/done/H9.md) |
| 7 | DynamicDateRange | Existing `@petalo/dynamic-date-range` accepts `Last 7 Days`. Released and verified a copyable `This Quarter` example via `customOptions` for the complete calendar quarter. The built-in Last/Next Quarters end/start today. The example supplies its own option and locale text. | [Docs](https://snest007.github.io/petalo/#/dynamic-date-range) · [Item](https://snest007.github.io/petalo/r/dynamic-date-range.json) · [H9e](returns/done/H9e.md) · [Current-quarter story](https://snest007.github.io/petalo/storybook/?path=/story/dates-dynamic-date-range--this-quarter) · [H18](returns/done/H18.md) |
| 8 | ButtonBadge | Existing `@petalo/button-badge`. Button's `badge` prop supports counts, inline text and an indicator dot. The text/count also contributes to the button's accessible name. | [Docs](https://snest007.github.io/petalo/#/button-badge) · [Item](https://snest007.github.io/petalo/r/button-badge.json) · [H8](returns/done/H8.md) |
| 9 | NumericInput | Existing experimental `@petalo/numeric-input`, following the UI5 status. Localized display and parsing, range/precision validation and value-state popup. Retain the experimental label in the handoff. | [Docs](https://snest007.github.io/petalo/#/numeric-input) · [Item](https://snest007.github.io/petalo/r/numeric-input.json) · [H8](returns/done/H8.md) · [P1b2](returns/done/P1b2.md) |
| 10 | SelectDialog | Existing `@petalo/select-dialog`. Searchable single or multi-select list, selected count, confirm and cancel. Search can be local or application-owned. ValueHelpDialog serves a separate, richer workflow. | [Docs](https://snest007.github.io/petalo/#/select-dialog) · [Item](https://snest007.github.io/petalo/r/select-dialog.json) · [H9c](returns/done/H9c.md) |
| 11 | Imperative Modals API | **Deferred by owner.** Use `useMessageBox()` for queued message boxes and controlled Dialog/Toast for app-owned overlays. Reopen for a consumer that needs a common event-handler API for dialog, toast and message box, with agreed host and lifecycle semantics. | [MessageBox](https://snest007.github.io/petalo/#/message-box) · [Dialog](https://snest007.github.io/petalo/#/dialog) · [Toast](https://snest007.github.io/petalo/#/toast) · [WCR Modals API](https://cdn.jsdelivr.net/npm/@ui5/webcomponents-react@2.28.2/dist/components/Modals/index.d.ts) |
| 12 | FlexBox | **Deferred by owner.** Use CSS/Tailwind `flex`, `flex-wrap`, `gap`, sizing and semantic tags. Reopen for a real consumer needing a shared layout prop contract, such as fit-container and common tokenized gaps across migrated screens. | [Petalo Tailwind setup](../../README.md#install-into-an-app) · [WCR FlexBox API](https://cdn.jsdelivr.net/npm/@ui5/webcomponents-react@2.28.2/dist/components/FlexBox/index.d.ts) |
| 13 | Grid | **Deferred by owner.** Use CSS/Tailwind grid with 12 columns, responsive spans and offsets for general content. Reopen for a real screen that needs reusable SAP S/M/L/XL span/indent conventions and `data-layout-span` overrides across arbitrary children. Form's container layout serves item 14. | [Petalo Tailwind setup](../../README.md#install-into-an-app) · [WCR Grid source](https://cdn.jsdelivr.net/npm/@ui5/webcomponents-react@2.28.2/dist/components/Grid/index.js) |
| 14 | ResponsiveGridLayout | Existing through `@petalo/form`. Use `layout` for columns by container breakpoint, `labelSpan` for labels beside or above fields, and group spans. The WCR wrapper is deprecated. Install Form for this behavior. | [Docs](https://snest007.github.io/petalo/#/form) · [Item](https://snest007.github.io/petalo/r/form.json) · [P1i](returns/done/P1i.md) · [WCR deprecation](https://cdn.jsdelivr.net/npm/@ui5/webcomponents-react@2.28.2/dist/components/ResponsiveGridLayout/index.d.ts) |
| 15 | ThemeProvider | **Deferred by owner.** `@petalo/fiori-theme` and `data-theme`/`data-density` switch themes and density, including on a subtree. The app can manage system preference and persistence. Reopen for a consumer needing a shared React context/`useTheme()` and defined preference precedence across routes, server rendering and popups. | [Theme usage](../../README.md#install-into-an-app) · [Item](https://snest007.github.io/petalo/r/fiori-theme.json) · [WCR provider](https://cdn.jsdelivr.net/npm/@ui5/webcomponents-react@2.28.2/dist/components/ThemeProvider/index.js) |

## Low priority

| # | Issue request | Approved disposition and coverage | Evidence or action |
|---:|---|---|---|
| 16 | AnalyticalCardHeader, NumericSideIndicator | Existing `@petalo/analytical-card-header` with both exports. KPI value, unit, trend and side metrics. App supplies data and handles actions. | [Docs](https://snest007.github.io/petalo/#/analytical-card-header) · [Item](https://snest007.github.io/petalo/r/analytical-card-header.json) · [H11](returns/done/H11.md) |
| 17 | CalendarLegend, SpecialCalendarDate | Existing via `@petalo/calendar`. Render `CalendarLegend` and `CalendarLegendItem`; supply special days as `specialDates: SpecialDate[]` with `date`, `type` and optional `tooltip`. The data shape is the equivalent for WCR's SpecialCalendarDate child element. | [Docs](https://snest007.github.io/petalo/#/calendar) · [Item](https://snest007.github.io/petalo/r/calendar.json) · [H9](returns/done/H9.md) · [H6c](returns/done/H6c.md) |
| 18 | NavigationMenu | Existing `@petalo/navigation-menu`. Items with `href` keep native links and `target`; the keyboard and RTL submenu behavior was verified in an installed consumer. | [Docs](https://snest007.github.io/petalo/#/navigation-menu) · [Item](https://snest007.github.io/petalo/r/navigation-menu.json) · [H10c](returns/done/H10c.md) |
| 19 | UserSettingsDialog and sub-parts | Existing `@petalo/user-settings-dialog`. The UserMenu example opens Settings with General, Account, Appearance and Help. The separate UserSettingsDialog example also opens Notifications and its Email/Push choices. The entry exports the dialog, generic view, Account, Appearance and Notifications views. Items/groups use data and content slots. The Issue leaves its six sub-parts unnamed. Link both existing demos. | [UserMenu](https://snest007.github.io/petalo/#/user-menu) · [Settings](https://snest007.github.io/petalo/#/user-settings-dialog) · [Item](https://snest007.github.io/petalo/r/user-settings-dialog.json) · [H13](returns/done/H13.md) · [H13c](returns/done/H13c.md) |
| 20 | BarcodeScannerDialog | **Deferred by owner.** Camera permissions, decoding and device support remain application responsibilities. Reopen for a warehouse/logistics consumer with target devices, required barcode/QR formats, permission and failure paths and agreement on the optional decoder dependency. | [Original deferral](https://github.com/snest007/petalo/issues/1#issuecomment-6934960834) · [UI5 scanner implementation](https://cdn.jsdelivr.net/npm/@ui5/webcomponents-fiori@2.28.1/dist/BarcodeScannerDialog.js) |
| 21 | ActionSheet | Existing `@petalo/action-sheet`. ResponsivePopover anchors on desktop and shows a bottom action sheet on phone with optional Cancel, disabled actions, keyboard selection and focus return. | [Docs](https://snest007.github.io/petalo/#/action-sheet) · [Item](https://snest007.github.io/petalo/r/action-sheet.json) · [H12](returns/done/H12.md) |
| 22 | TableHeaderCellActionAI | Existing in `@petalo/table`. Render the named export in `TableHeaderCell.action`; the action remains operable in responsive pop-in. It signals AI generation and invokes the application's callback. The application supplies the explanation and any model service. | [Docs](https://snest007.github.io/petalo/#/table) · [Item](https://snest007.github.io/petalo/r/table.json) · [H14](returns/done/H14.md) |

These API boundaries govern the closeout. UserMenu demo consolidation and migration of unchanged WCR call sites
are outside the approved work. The five deferrals are final for this round and have no implementation cards.

## Integration schedule

- Use the current release line and the [Orca workflow](RUN.md#coordinating-in-orca) in local `main`. The coordinator
  verifies that the card base includes the published changes, then lands the planning baseline and assigns workers
  in separate worktrees.
- H15, standalone H17, and H18 started in separate worktrees after their prerequisites were merged. H18 has
  [passed independent review](returns/done/H18.md) and is integrated locally. H16 can read source, capture
  reference behavior and prepare neutral cases early. Its implementation uses H15's reviewed and integrated item.
  H16 verifies the composed list without a footer dependency. H17 reports standalone evidence early and resumes
  the form example once the real H16 install can supply View and Item.
- Each message card owns its component, item and exports, and makes its own additive registration changes. H16
  owns the shared consumer entry that re-exports H15's Item via `@petalo/message-view`'s Registry dependency.
  H17 owns the combined Docs/story/consumer example, which requests `@petalo/message-view` and
  `@petalo/message-view-button` together. The reviewer merges source registrations in the isolated candidate and
  regenerates the combined Registry, CSS, audit reports, language packs and generated skill references from that
  source. Preserve both sides of shared additions. Build generated output again on the final candidate and keep
  git-ignored output out of commits. [Integration procedure](INTEGRATION.md#4b-done--merge)
- Assign separate worktrees, headless runs and free ports. Serialize shared-source edits and stagger full main,
  full Storybook, whole-page accessibility matrices and milestone runs on the same machine. Source work, reference
  prep and scoped checks can continue elsewhere. Use the repository's [verification budget](../../AGENTS.md#verification-budget).
- H19 starts with the integrated H15–H18 evidence and finishes after the reviewer milestone, authorized release and
  live recheck. [Backlog and cards](README.md#issue-1-delivery-and-release)

## Message-card checks

- Use the installed WCR package as the reference and check its constituent UI5 primitives. Share neutral inputs
  between Petalo and SAP, import Assets and reference icon modules and wait for WCR i18n. Pair fixtures in
  `tests/visual-wcr.spec.ts` and `tests/a11y-tree-wcr.spec.ts`. Use `pinWcrPopup` where applicable, and keep functional
  close/return-focus checks in behavior tests. Verify all four Horizon themes, both densities, LTR/RTL, identical
  sizes and at most 2% differing pixels. Apply the repository's narrowly scoped popup rules for exceptions.
  [WCR setup](../../CONTRIBUTING.md#components-from-ui5-web-components-for-react)
- Exercise accessible names, roles, state, descriptions, relations, focus and announcements. Verify axe and tree
  captures in LTR and RTL, document any exact source-backed allowance and add the component to the existing P4
  group in `tests/a11y-tree-baseline.ts` and the Wave P ownership map in the Backlog. Record only the rule-permitted
  structural wrappers if needed. Add
  directional cases to the applicable tree inventory and register verified ARIA/text and hostile customization
  proofs. Rule 9 covers owned accessibility semantics and ratchets. [Acceptance](../../AGENTS.md#definition-of-done-every-card)
- Inventory all used and unrendered native i18n keys and keep audit gaps from rising. Move the preexisting
  MessageView reference-only keys from H0 to H16 implementation evidence in `scripts/i18n-audit.mjs`. Register
  per-component keys for Item and Button, including shared severity strings in the consuming component. Verify
  localized strings/counts, text override precedence and `de-DE`, `zh-CN`, `ar-EG` fixtures. Use source-backed
  locale defaults and RTL behavior under [rules 9–11](../../AGENTS.md#hard-rules).
- Each card adds its own Registry metadata, dependencies, usage guidance, Docs/Storybook, T1 Customise and fresh
  installed proof. Apply registration changes in the shared fixture and audit inventories, including
  `scripts/a11y-audit.mjs`, `scripts/i18n-audit.mjs` and the customization proofs. Commit regenerated tracked outputs
  for its changes and name shared edits in the commit. Run `pnpm generate`, `pnpm typecheck` and `pnpm registry:build`,
  then follow Tier 2 with 0 failed and 0 flaky. Include logs, new fixture cases, allowances and installed proof in
  the handoff. [Extension contract](../extension-contract.md) · [Verification budget](../../AGENTS.md#verification-budget)

## Reply condition

H19 records the exact deployed SHA, its CI and Pages runs, public Docs and Registry readback, and evidence or
owner-approved disposition for each row. It hands off the 22 finalized rows only when the message workflow and
quarter example can be used from the released site and Registry. The coordinator arranges a single English reply
in Issue #1 with the release version, usable routes and remaining deferrals. Any missing row keeps the reply
pending. A later Issue closure needs a separate owner decision. [Release procedure](INTEGRATION.md#6-milestone-and-publishing)
