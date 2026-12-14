# Backlog

Track open cards in `tasks/`, completed cards in `tasks/done/` and cancelled cards in `tasks/cancelled/`.
Read [AGENTS.md](../../AGENTS.md) before starting a card.

## Status (updated at each milestone)

The component-library phase is complete. The December 7 release (`4ed6c114`) is the maintenance baseline.
Schedule work for the needs below. [Maintenance decision and release evidence](decisions.md#2026-12-07--maintain-the-published-component-library-on-demand)

| Wave | Open or planned | Scheduling |
|---|---|---|
| H (issue #1 follow-up) | Complete | [Final release acceptance](returns/done/H19.md#final-release-acceptance) records 15 existing capabilities, two deliveries and five deferrals. The exact published revision passed all 17 CI tasks and all three Pages tasks. |
| P (accessibility and localization parity) | P1c, P1d, P1db, P1dc, P1dd, P1de, P2, P4–P6 | Systematic parity work is paused. Revisit the affected component for a reported keyboard, screen-reader, value or locale problem, or a specific SAP compatibility requirement. [P1de](tasks/P1de-input-reset-owner-timing.md) is deferred. The [Input return](returns/P1dd.md#independent-review-and-return) documents the unmerged candidate. [P6f](returns/done/P6f.md#独立复验与归档) and [P1df](returns/done/P1df.md#independent-local-review) passed local review. |
| X (extension rollout) | 37 candidate groups | [Select](returns/done/X5.md), [List](returns/done/X12.md) and [Tree](returns/done/X13.md) shipped. Schedule a group when a workbench or another consumer needs styling, content, layout or interaction that its public API cannot express. |
| S (Storybook) | S5 | Full [state coverage](tasks/S5-storybook-coverage.md) is deferred. Address the relevant example when users cannot find a component, its instructions are unclear, or the example differs from shipped behavior. |
| E (quality infrastructure) | E15 | [E15b](returns/done/E15b.md) isolated the whole-page scans and pixel comparisons. All 17 CI jobs passed on main. The original runner slowdown is still unexplained. Revisit [E15](tasks/E15-linux-shard-1-readiness.md) if it recurs or new logs identify the cause. [Investigation record](returns/E15.md) |
| A–D, F–G | — | Complete. E9 was cancelled. |
| Kit Phase 2 | — | [T6 shared assets](returns/done/T6.md) accepted for local integration. M1 is on hold. |

Returned cards keep their branch and worktree. Use [return notes](returns/) for evidence and [handoffs](handoff/) for
candidate patches owned by another card. Run [`plan-check`](../../scripts/plan-check.mjs) after editing the backlog.

## Petalo Kit Phase 2

- [x] [T6 shared Horizon assets](tasks/done/T6-shared-horizon-assets.md) — CSS and SVG packages, Registry compatibility and two-repo proof.

## Milestone checklist (reviewer, at the end of a wave or when the owner asks to publish)

Follow the [reviewer's milestone checklist](INTEGRATION.md#6-milestone-and-publishing).

## How to run a card (for Codex)

Use [RUN.md's prompt templates](RUN.md#prompts) to start or resume a card. Its
[card session flow](RUN.md#card-session-flow-summary-of-agentsmd) covers worktree setup and handoff.
Follow the card's acceptance checks and the [verification budget in AGENTS.md](../../AGENTS.md#verification-budget).
See [INTEGRATION.md](INTEGRATION.md) for review and merge, and [decisions.md](decisions.md) for the rationale.

Sizes: S ≈ <300 changed lines, M ≈ 300–900, L ≈ 900+.

## Wave H — issue #1: AnalyticalTable, Calendar extension points, missing components

Deliver SAP reference parity and reusable extension points for [issue #1](https://github.com/snest007/petalo/issues/1).
[H0](tasks/done/H0-wcr-reference-harness.md) adds visual, accessibility-tree and locale comparisons for WCR 2.28.2.
See [AGENTS.md](../../AGENTS.md#hard-rules) for accessibility and localization and the
[extension contract](../extension-contract.md) for consumer customization.

- [x] [H6 Calendar extension points (+ date pickers)](tasks/done/H6-calendar-extension-points.md) — M (after E4, E5, P2a, P2a2; X0-approved design)
- [x] [H6a Calendar exact verification closeout](tasks/done/H6a-calendar-exact-verification.md) — M (on the H6 branch)
- [x] [H6b Calendar: activated day in selection events, custom week numbers](tasks/done/H6b-calendar-selection-detail-week-numbers.md) — S (after H6; same file, never in parallel with it)
- [x] [H6c Calendar week numbers: match UI5 2.28 + `calendarWeekNumbering`](tasks/done/H6c-calendar-week-numbering.md) — M (after E5, P2a, H6, H6b; same files, never in parallel with them)

<details>
<summary>Completed Wave H cards</summary>

- [x] [H0 WCR reference harness + WCR texts in the i18n pipeline](tasks/done/H0-wcr-reference-harness.md) — M
- [x] [H1 AnalyticalTable: extension contract, ARIA ownership, columns, keyboard](tasks/done/H1-analytical-table-foundation.md) — L (after H0; conforms to the approved `docs/extension-contract.md`)
- [x] [H1b AnalyticalTable: finish foundation acceptance](tasks/done/H1b-analytical-table-acceptance.md) — S (continue the [H1 return](returns/done/H1.md) before H2)
- [x] [H2 AnalyticalTable: sorting and filtering](tasks/done/H2-analytical-table-sort-filter.md) — L (after H1)
- [x] [H2b AnalyticalTable: finish sort and filter acceptance](tasks/done/H2b-analytical-table-acceptance.md) — S (continue the [H2 return](returns/done/H2.md) before H3)
- [x] [H2c AnalyticalTable: match the filter-item tree](tasks/done/H2c-filter-item-tree.md) — S (after H2b, before H3)
- [x] [H2d AnalyticalTable: restore built-in filter parity](tasks/done/H2d-analytical-table-filter-parity.md) — S (same branch as H2; after E11)
- [x] [H3 AnalyticalTable: grouping and aggregation](tasks/done/H3-analytical-table-group-aggregate.md) — L (after H2–H2d merge)
- [x] [H4 AnalyticalTable: tree, selection, sub-components, row states](tasks/done/H4-analytical-table-tree-select-subcomponents.md) — L (after H3), [acceptance](returns/done/H4.md)
- [x] [H5 AnalyticalTable: virtualisation, infinite scroll, F2 editing, pop-in](tasks/done/H5-analytical-table-virtual-infinite-edit.md) — L (after H4), [acceptance](returns/done/H5.md)
- [x] [H7 Input suggestions + MessageBox](tasks/done/H7-input-suggestions-messagebox.md) — L (after H0)
- [x] [H7b Input suggestions full-grid acceptance](tasks/done/H7b-input-suggestions-full-grid.md) — S (same branch as H7)
- [x] [H8 SplitButton, ButtonBadge, NumericInput](tasks/done/H8-split-button-badge-numeric.md) — M (any time; doesn't need H0)
- [x] [H8b Finish H8: register the new components, SplitButton HC menu, re-verify Button](tasks/done/H8b-finish-h8-parity.md) — S (owner's decision 2026-11-20; continues on `codex/H8`; ticks H8 and H8b)
- [x] [H9 SplitterLayout and CalendarLegend check](tasks/done/H9-select-dialog-splitter-dynamic-date-range.md) — with H9b and H9d
- [x] [H9b Finish H9 parity](tasks/done/H9b-finish-h9-parity.md) — see the [H9 return](returns/done/H9.md) for the owner split
- [x] [H9c SelectDialog parity](tasks/done/H9c-select-dialog-dynamic-date-range.md) — M (after H9/H9b/H9d merge)
- [x] [H9d SplitterLayout: automatic pane sizing](tasks/done/H9d-splitter-layout-auto-sizing.md) — S (same branch as H9; after E11)
- [x] [H9e DynamicDateRange parity](tasks/done/H9e-dynamic-date-range-parity.md) — M (after H9/H9b/H9d merge)
- [x] [H10 NavigationMenu](tasks/done/H10-navigation-menu.md) — M (after H0, E4, E5)
- [x] [H10b NavigationMenu built parity and open-state acceptance](tasks/done/H10b-navigation-menu-built-parity.md) — S (continue the [H10 return](returns/done/H10.md))
- [x] [H10c NavigationMenu composed icon alignment](tasks/done/H10c-navigation-menu-composed-icons.md) — S (continue the [H10b return](returns/done/H10b.md))
- [x] [H10d Measure NavigationMenu after popup positioning settles](tasks/done/H10d-navigation-menu-desktop-geometry-timing.md) — S (desktop geometry follow-up to H10b; [acceptance](returns/done/H10d.md))
- [x] [H11 AnalyticalCardHeader and NumericSideIndicator](tasks/done/H11-analytical-card-header.md) — M (after H0, E4, E5)
- [x] [H11b Preserve AnalyticalCardHeader action ownership](tasks/done/H11b-analytical-card-header-event-ownership.md) — S (continue on `codex/H11`)
- [x] [H12 ActionSheet](tasks/done/H12-action-sheet.md) — M (after H0, E4, E5)
- [x] [H12b Match the ActionSheet phone title bar](tasks/done/H12b-action-sheet-phone-title.md) — S (continue on `codex/H12`)
- [x] [H13 UserSettingsDialog](tasks/done/H13-user-settings-dialog.md) — L (after H0, E4, E5), [acceptance](returns/done/H13.md)
- [x] [H13b Preserve settings view state across categories](tasks/done/H13b-user-settings-view-state.md) — S (continue on `codex/H13`)
- [x] [H13c Notification settings views](tasks/done/H13c-user-settings-notifications.md) — M (after H13/H13b), [acceptance](returns/done/H13c.md)
- [x] [H14 TableHeaderCellActionAI](tasks/done/H14-table-header-cell-action-ai.md) — S (after H0, E4, E5), [acceptance](returns/done/H14.md)

</details>

### Issue #1 delivery and release

- [x] [H15 MessageItem](tasks/done/H15-message-item.md) — M (after H0, E4, E5), [acceptance](returns/done/H15.md#independent-acceptance-after-h15b)
- [x] [H15b Preserve MessageItem title-link focus ownership](tasks/done/H15b-message-item-focus-ownership.md) — S (on `codex/H15`), [acceptance](returns/done/H15.md#independent-acceptance-after-h15b)
- [x] [H16 MessageView](tasks/done/H16-message-view.md) — L (after H15), [handoff](returns/done/H16.md)
- [x] [H16b Restore MessageView modal announcements and Docs headings](tasks/done/H16b-message-view-modal-and-docs.md) — S (before H17 composition), [acceptance](returns/done/H16b.md#independent-acceptance)
- [x] [H17 MessageViewButton and form footer](tasks/done/H17-message-view-button.md) — M (standalone after H0, E4, E5; composed footer after H16), [acceptance](returns/done/H17.md#independent-acceptance)
- [x] [H18 DynamicDateRange current-quarter example](tasks/done/H18-dynamic-date-range-current-quarter.md) — S (after H9e), [acceptance](returns/done/H18.md)
- [x] [H19 Issue #1 public delivery evidence](tasks/done/H19-issue-1-public-delivery-evidence.md) — S (after H15–H18), [release acceptance](returns/done/H19.md#final-release-acceptance)
- [x] [H19b Isolate in-process Vite test builds](tasks/done/H19b-ci-vite-environment-boundary.md) — S (test build isolation), [acceptance](returns/done/H19b.md)

The [22-item closeout ledger](issue-1-closeout.md) records the owner-approved coverage, five deferrals and required
public evidence. Its [integration schedule](issue-1-closeout.md#integration-schedule) assigns Registry handoffs and
shared verification. The four already-matched entries in the Issue appendix are outside the 22-item count.

## Wave P — accessibility and localization parity backlog (ratchet)

E4 and E5 established baselines that record verified differences by owning card. When a component is scheduled,
address its scoped gaps under [AGENTS.md rules 9 and 10](../../AGENTS.md#hard-rules). At most two P cards run
concurrently because each runs the full tree matrix. Report absent UI5 features to the owner.

Maintain the row format below for the [localization audit](../../scripts/i18n-audit.mjs).

| Card | Components (owner value in the baselines) |
|---|---|
| P1 | segmented-button, label, split-button, button-badge |
| P1b | numeric-input |
| P1c | button, toggle-button |
| P1d | input, textarea, input-table-suggest |
| P1e | checkbox, radio-group, switch |
| P1f | slider, rating-indicator |
| P1g | step-input |
| P1h | select |
| P1i | form |
| P2 | combobox, multi-combobox, multi-input, token, tokenizer, file-uploader, color-palette, color-palette-popover, color-picker, time-picker, picker-field, dynamic-date-range |
| P2a | calendar, date-picker (split from P2 on 2026-11-17) |
| P2a2 | date-range-picker, date-time-picker (split from P2a on 2026-12-01) |
| P3 | timeline, object-status, object-number, object-identifier |
| P3b | list, tree, table, data-table, upload-collection |
| P4 | action-sheet, user-settings-dialog, dialog, message-box, popover, responsive-popover, menu, navigation-menu, toast, user-menu, value-help-dialog, view-settings-dialog, adapt-filters-dialog, message-item, message-view, message-view-button |
| P5 | analytical-card-header, avatar, busy-indicator, card, carousel, expandable-text, hero-banner, illustrated-message, link, media-gallery, message-strip, panel, progress-indicator, tag, text, title |
| P6 | bar, breadcrumbs, filter-bar, notification-list, product-switch, search, shell-bar, side-navigation, tabs, toolbar, variant-management, wizard, dynamic-page, dynamic-side-content, flexible-column-layout, navigation-layout, object-page, page, f6-navigation, variants |

Register Wave H components under the P group for their demo category. Apply
[new-component acceptance](../../AGENTS.md#definition-of-done-every-card) to any proposed baseline entry.

- [x] [P1 SegmentedButton, Label, SplitButton and ButtonBadge](tasks/done/P1-parity-actions-fields.md) — closeout (after E4, E5)
- [x] [P1b NumericInput focused value-state popup](tasks/done/P1b-numeric-input-popup.md) — M (after P1)
- [x] [P1b2 NumericInput compact RTL warning pixels](tasks/done/P1b2-numeric-input-compact-rtl-warning.md) — S (follow-up on `codex/P1b`, closed with P1b)
- [ ] [P1c Button and ToggleButton](tasks/P1c-parity-button-toggle-button.md) — L (coordinate P2, P5 and P6)
- [ ] [P1d Input and Textarea](tasks/P1d-parity-input-textarea.md) — L, [return](returns/P1d.md)
- [ ] [P1db Input keyboard parity](tasks/P1db-input-keyboard-parity.md) — S (continue P1d), [return](returns/P1db.md)
- [ ] [P1dc Input Clear after form reset](tasks/P1dc-input-clear-form-reset.md) — S (continue P1d and P1db), [return](returns/P1dc.md)
- [ ] [P1dd Input edit behavior after native reset](tasks/P1dd-input-reset-edit-boundary.md) — S (continue P1d, P1db and P1dc), [return](returns/P1dd.md)
- [ ] [P1de Input reset form ownership and event timing](tasks/P1de-input-reset-owner-timing.md) — S (deferred, continues P1d through P1dd)
- [x] [P1df Input Table Suggest](tasks/done/P1df-input-table-suggest.md) — M, Orca item 43
- [x] [P1e Checkbox, RadioGroup and Switch](tasks/done/P1e-parity-choice-controls.md) — L, [return](returns/done/P1e.md)
- [x] [P1eb Choice controls in VariantManagement](tasks/done/P1eb-choice-controls-variant-management.md) — S (continue P1e after reviewing P6 ownership), [return](returns/done/P1eb.md)
- [x] [P1ec Choice control form validation and keyboard parity](tasks/done/P1ec-choice-control-form-keyboard.md) — S (continue P1e and P1eb), [return](returns/done/P1ec.md)
- [x] [P1ed Choice controls full Main gate](tasks/done/P1ed-choice-controls-full-main.md) — S (verification follow-up for P1e, P1eb and P1ec), [acceptance](returns/done/P1ed.md)
- [x] [P1f Slider and RatingIndicator](tasks/done/P1f-parity-slider-rating-indicator.md) — L
- [x] [P1g StepInput](tasks/done/P1g-parity-step-input.md) — L
- [x] [P1h Select](tasks/done/P1h-parity-select.md) — L
- [x] [P1i Form](tasks/done/P1i-parity-form.md) — M
- [x] [P2a Calendar and DatePicker](tasks/done/P2a-parity-calendar-date-pickers.md) — L, [acceptance](returns/done/P2a.md)
- [x] [P2a2 DateRangePicker and DateTimePicker](tasks/done/P2a2-parity-range-datetime-pickers.md) — L (after P2a; unblocks H6)
- [ ] [P2 Value pickers, tokens and time](tasks/P2-parity-value-pickers.md) — L (after E4, E5)
- [x] [P3 Timeline, ObjectNumber and ObjectIdentifier](tasks/done/P3-parity-data.md) — L (after E4, E5)
- [x] [P3a ObjectStatus OpenUI5 localization](tasks/done/P3a-object-status-localization.md) — M (after the P3 return)
- [x] [P3b Lists, trees, tables and uploads](tasks/done/P3b-parity-list-tree-tables-uploads.md) — L (after P3)
- [ ] [P4 Overlays (incl. ViewSettingsDialog mode control)](tasks/P4-parity-overlays.md) — L (after E4, E5)
- [ ] [P5 Display](tasks/P5-parity-display.md) — L (after E4, E5)
- [ ] [P6 Navigation and layout](tasks/P6-parity-navigation-layout.md) — L (after E4, E5)
- [x] [P6f SAP Fiori floorplan parity](tasks/done/P6f-floorplan-sap-parity.md) — L (Items 27, 25 and 26), [evidence](returns/done/P6f.md)

## Wave X — extension architecture (owner's decision, 2026-11-17)

Follow the [approved extension contract](../extension-contract.md#amendments-at-approval-they-override-the-sections-below-where-they-conflict).
When a consumer needs an extension, use the group's prerequisites below and scope an S or M card. Calendar was
the pilot. The published Select, List and Tree extensions are linked in Status.

- [x] [X0 Extension architecture: library-wide contract + Calendar pilot design](tasks/done/X0-extension-architecture.md) — M (design only; no `registry/` edits; any time)
- [x] [X12 List](tasks/done/X12-list-extension.md) — M (after P3b)
- [x] [X13 Tree](tasks/done/X13-tree-extension.md) — M (after P3b and X12)

<details>
<summary>Extension rollout candidates X1–X40</summary>

- [ ] **X1 Action buttons** — M, after P1 and P1c; apply the inventory tiers to `button`, `toggle-button`, `segmented-button`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X2 Text fields and label** — M, after P1 and P1d; apply the inventory tiers to `input`, `textarea`, `label`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X3 Choice controls** — M, after P1e; apply the inventory tiers to `checkbox`, `radio-group`, `switch`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X4 Numeric controls** — M, after P1f and P1g; apply the inventory tiers to `slider`, `step-input`, `rating-indicator`, preserving defaults and validating owned parts, locale and installed consumers.

- [x] [X5 Select](tasks/done/X5-select-extension.md) — M (after P1h)

- [ ] **X6 Form** — S, after P1i; apply the inventory tiers to `form`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X7 Comboboxes** — M, after P2; apply the inventory tiers to `combobox`, `multi-combobox`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X8 Token input** — M, after P2; apply the inventory tiers to `multi-input`, `token`, `tokenizer`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X9 File uploader** — S, after P2; apply the inventory tiers to `file-uploader`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X10 Colour pickers** — M, after P2; apply the inventory tiers to `color-palette`, `color-palette-popover`, `color-picker`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X11 Time and picker field** — M, after P2; apply the inventory tiers to `time-picker`, `picker-field`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X14 Table** — M, after P3b; apply the inventory tiers to `table`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X15 Data table** — M, after P3b; apply the inventory tiers to `data-table`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X16 Timeline and uploads** — M, after P3 and P3b; apply the inventory tiers to `timeline`, `upload-collection`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X17 Object display** — S, after P3 and P3a; apply the inventory tiers to `object-status`, `object-number`, `object-identifier`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X18 Dialog** — M, after P4; apply the inventory tiers to `dialog`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X19 Popover surfaces** — M, after P4; apply the inventory tiers to `popover`, `responsive-popover`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X20 Menus** — M, after P4; apply the inventory tiers to `menu`, `user-menu`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X21 Toast** — S, after P4; apply the inventory tiers to `toast`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X22 Value help** — M, after P4; apply the inventory tiers to `value-help-dialog`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X23 Settings/filter dialogs** — M, after P4; apply the inventory tiers to `view-settings-dialog`, `adapt-filters-dialog`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X24 Identity and progress** — S, after P5; apply the inventory tiers to `avatar`, `busy-indicator`, `progress-indicator`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X25 Cards and panels** — M, after P5; apply the inventory tiers to `card`, `panel`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X26 Media** — M, after P5; apply the inventory tiers to `carousel`, `media-gallery`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X27 Hero and illustration** — S, after P5; apply the inventory tiers to `hero-banner`, `illustrated-message`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X28 Text display** — S, after P5; apply the inventory tiers to `expandable-text`, `link`, `text`, `title`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X29 Status and icons** — S, after P5; apply the inventory tiers to `message-strip`, `tag`, `icon`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X30 Bars and breadcrumbs** — M, after P6; apply the inventory tiers to `bar`, `toolbar`, `breadcrumbs`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X31 Tabs and wizard** — M, after P6; apply the inventory tiers to `tabs`, `wizard`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X32 Filtering and variants** — M, after P6; apply the inventory tiers to `filter-bar`, `variant-management`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X33 Notifications and products** — M, after P6; apply the inventory tiers to `notification-list`, `product-switch`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X34 Search and shell** — M, after P6; apply the inventory tiers to `search`, `shell-bar`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X35 Side navigation** — M, after P6; apply the inventory tiers to `side-navigation`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X36 Dynamic page** — M, after P6; apply the inventory tiers to `dynamic-page`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X37 Object page** — M, after P6; apply the inventory tiers to `object-page`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X38 Column layouts** — M, after P6; apply the inventory tiers to `dynamic-side-content`, `flexible-column-layout`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X39 Page/navigation layout** — M, after P6; apply the inventory tiers to `navigation-layout`, `page`, preserving defaults and validating owned parts, locale and installed consumers.

- [ ] **X40 Extension usage metadata** — S, after H6/H6b and X12; add a validated optional extension block to the G-wave schema, docs and generated skill, with public API/ownership links.

</details>

## Wave S — Storybook (browse components: variants, live Controls, code, theme toolbar)

Storybook is the component catalog. The docs site hosts reference fixtures and tests.

- [ ] [S5 Coverage gate + docs-site handover](tasks/S5-storybook-coverage.md) — S (after S1–S4)

<details>
<summary>Completed Storybook cards</summary>

- [x] [S0 Setup, theme toolbar, docs page, deploy + pilot](tasks/done/S0-storybook-setup.md) — M (adds devDependencies)
- [x] [S1 Actions and forms](tasks/done/S1-stories-actions-forms.md) — M (after S0)
- [x] [S2 Dates and data](tasks/done/S2-stories-dates-data.md) — M (done 2026-11-19 after five attempts; merged)
- [x] [S3 Overlays and display](tasks/done/S3-stories-overlays-display.md) — M (done 2026-11-19 after six attempts; merged)
- [x] [S4 Navigation, layout and floorplans](tasks/done/S4-stories-navigation-layout-floorplans.md) — M (done 2026-11-19 through S4b; merged)
- [x] [S4b Finish S4: the last 11 Storybook failures + acceptance](tasks/done/S4b-finish-s4-failures.md) — S (done 2026-11-19; merged with S4)
- [x] [SX Storybook shared setup: no landmark wrapper around full-page stories](tasks/done/SX-storybook-landmarks.md) — S (unblocks S4)

</details>

## Archive

<details>
<summary>Completed waves A–G</summary>

## Wave A — overflow ("More") behaviour (independent)

- [x] [A1 Tabs overflow](tasks/done/A1-tabs-overflow.md) — M
- [x] [A2 Toolbar overflow](tasks/done/A2-toolbar-overflow.md) — M
- [x] [A3 Breadcrumbs overflow](tasks/done/A3-breadcrumbs-overflow.md) — S
- [x] [A4 AvatarGroup overflow "+N"](tasks/done/A4-avatar-group-overflow.md) — S
- [x] [A5 SideNavigation overflow item](tasks/done/A5-side-navigation-overflow.md) — M

## Wave B — feature gaps in existing components (independent)

- [x] [B1 Dialog draggable / resizable](tasks/done/B1-dialog-drag-resize.md) — M
- [x] [B2 Menu checkable items and groups](tasks/done/B2-menu-check-mode.md) — S
- [x] [B3 ComboBox / MultiComboBox item groups](tasks/done/B3-combobox-groups.md) — M
- [x] [B4 Table and List drag & drop reordering](tasks/done/B4-drag-and-drop.md) — L
- [x] [B5 NotificationList growing](tasks/done/B5-notification-growing.md) — S

## Wave C — new components

- [x] [C1 ColorPalette + ColorPalettePopover](tasks/done/C1-color-palette.md) — M
- [x] [C2 ColorPicker](tasks/done/C2-color-picker.md) — M (after C1: shares the color utilities)
- [x] [C3 MediaGallery](tasks/done/C3-media-gallery.md) — M

## Wave D — platform behaviour (after waves A–C are merged; touches many components)

- [x] [D1 Phone layouts for popups](tasks/done/D1-phone-popups.md) — L
  - [x] D1a ResponsivePopover, phone detection, Select, ComboBox, MultiComboBox and MultiInput
  - [x] D1b Pickers, ValueHelpDialog, Menu and Search
- [x] [D2 F6 fast navigation](tasks/done/D2-f6-navigation.md) — M
- [x] [D3 RTL verification](tasks/done/D3-rtl.md) — M

## Wave F — FilterBar personalization from SAPUI5 (decided by the owner: full SAPUI5 feature set)

These controls don't exist in UI5 Web Components; the reference is **OpenUI5 1.154** (`sap.m.VariantManagement`,
`sap.ui.mdc` FilterBar / Adapt Filters). F0 builds a second pixel-diff harness against real OpenUI5. Run in order;
F1 and F2 can run in parallel after F0.

- [x] [F0 SAPUI5 reference harness](tasks/done/F0-sapui5-reference-harness.md) — M
- [x] [F1 VariantManagement](tasks/done/F1-variant-management.md) — L
- [x] [F2 Adapt Filters dialog](tasks/done/F2-adapt-filters.md) — L
- [x] [F3 Variants wired to FilterBar + List Report](tasks/done/F3-variants-integration.md) — M

## Wave E — quality infrastructure (any time; E1 first)

- [x] [E1 Interaction-state visual fixtures](tasks/done/E1-interaction-fixtures.md) — M
- [x] [E2 Docs site navigation](tasks/done/E2-docs-navigation.md) — M
- [x] [E2a Align the Docs catalog with SAP Fiori names](tasks/done/E2a-fiori-docs-naming.md) — Item 31, [local verification](returns/done/E2a.md)
- [x] [E2ab Repair catalog search and floorplan titles](tasks/done/E2ab-fiori-docs-naming-return.md) — Item 31 independent review return, [local verification](returns/done/E2ab.md)
- [x] [E3 Publish: GitHub + CI + registry on GitHub Pages](tasks/done/E3-publish.md) — S (owner decided: snest007/petalo, Pages; push only, no gh; run in the main checkout, not via RUN.md)
- [x] [E4 Accessibility parity: tree vs UI5 + audit — infrastructure, ratchet, named defects](tasks/done/E4-a11y-parity.md) — L (done 2026-11-20 through E4b: tree/audit baselines and ratchet live; merged)
- [x] [E5 Localization parity — provider, numbers, packs, ratchet, named defects](tasks/done/E5-l10n-parity.md) — L (local acceptance passed through E5b on `codex/E5` on 2026-11-20)
- [x] [E4b Finish E4: Label custom-host fixture, List selection-checkbox marker, acceptance](tasks/done/E4b-finish-e4.md) — S (done 2026-11-20; the S3 ViewSettingsDialog marker was updated to UI5's option Tab stop at merge)
- [x] [E5b Finish E5: phone time-view hang, Select Open marker, ComboBox provider text, acceptance](tasks/done/E5b-finish-e5.md) — S (local acceptance passed 2026-11-20)
- [x] [E6 Fast, bounded verification: CI shards, inner test loop, compact output, round budget](tasks/done/E6-verification-budget.md) — M (done 2026-11-18: CI ≈10 min, verification budget in AGENTS.md — [E6 note](returns/done/E6.md))
- [x] [E7 CI back under 12 minutes: Playwright container or cached system packages, time-based shards, timing warning](tasks/done/E7-ci-speed.md) — S (done 2026-11-19: Playwright container, time-based shards, timing warning; CI ≈11 min)
- [x] [E8 Tiered verification: per-card tests in minutes, full suites at milestones](tasks/done/E8-tiered-verification.md) — S (owner's decision 2026-11-20; tiered verification implemented)
- [x] [E10 A missing registration fails in seconds, with one clear message](tasks/done/E10-fast-registration-failure.md) — S (any time; found 2026-11-23 reviewing H8: an unregistered new component took 40 min of noisy failures)
- [x] [E11 Free ports, recorded structural differences, popups kept in their cell](tasks/done/E11-ports-structural-diffs-popup-cells.md) — M (shared-file card; see [decisions](decisions.md) 2026-11-23)
- [x] [E11b Close the E11 review gaps](tasks/done/E11b-close-review-gaps.md) — S (same branch as E11)
- [x] [E12 Slim AGENTS.md without losing a rule](tasks/done/E12-slim-agents-md.md) — S (text only; any time, not in parallel with another card that edits AGENTS.md)
- [x] [E13 Diagnose Linux CI accessibility failures](tasks/done/E13-linux-ci-accessibility-reproduction.md) — S (after H14 publication), [findings](returns/done/E13.md)
- [x] [E13b Resolve AnalyticalTable scan timeouts](tasks/done/E13b-analytical-table-axe-timeouts.md) — S (continue E13 on the same branch), [verification](returns/done/E13b.md)
- [x] [E14 WCR fixture ownership and merge candidate preparation](tasks/done/E14-workflow-tooling.md) — S (after P2a2)
- [ ] [E15 Diagnose Linux shard 1 readiness and scan failures](tasks/E15-linux-shard-1-readiness.md) — S (after E13b, local verification)
- [x] [E15b Isolate Linux CI timeout workloads](tasks/done/E15b-ci-timeout-isolation.md) — S, [verification](returns/done/E15b.md)

## Wave G — usage guidance for coding agents ("use X when / don't use X when / use Y instead")

Source: SAP's design guidance as packaged in `SAP/ai-skills-library` (`sap-fiori-guidelines`, Apache-2.0), rewritten
for this registry's components. One `usage` object per item JSON feeds the registry output, the docs pages and a
generated agent skill `skills/petalo/`. G0 first (pipeline + pilot); G1–G4 are content-only and run in parallel
(each touches different item JSONs; regenerate `skills/` after merge); G5 last.

- [x] [G0 Schema, pipeline, docs, skill generator + pilot](tasks/done/G0-usage-guidance-pipeline.md) — M
- [x] [G1 Forms and dates](tasks/done/G1-usage-forms-dates.md) — M (after G0)
- [x] [G2 Data and display](tasks/done/G2-usage-data-display.md) — M (after G0)
- [x] [G3 Overlays and navigation](tasks/done/G3-usage-overlays-navigation.md) — M (after G0)
- [x] [G4 Layouts and floorplans](tasks/done/G4-usage-layout-floorplans.md) — M (after G0)
- [x] [G5 Coverage gate, pilot rewrite, exports filter, slim SKILL.md, agent eval + build loop](tasks/done/G5-usage-coverage-eval.md) — L (after G1–G4)

</details>

## Out of scope (owner's decision)

- Non-Gregorian calendars: won't be built. Calendar/DatePicker stay Gregorian-only (documented in README).
