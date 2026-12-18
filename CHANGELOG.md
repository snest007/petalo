# Registry changelog

## Unreleased

### Experimental APIs

- **FilterBar.** Set `showExpandedSummary={false}` when the surrounding page supplies the expanded filter count. With declarative filters, FilterBar shows its count by default and lists the active filter names after collapse. List Report supplies the collapsed summary in its own page title. [Storybook example](docs/stories/navigation/filter-bar.stories.tsx)

This prop is experimental for at least one published registry release under the [extension contract](docs/extension-contract.md).

## 2026-12-15

Changes since `29df4012`. These two items install independently. If you have edited a local copy, review the changes with `npx shadcn add @petalo/value-help-dialog --diff` before updating it.

### Input Table Suggest

Install with `npx shadcn add @petalo/input-table-suggest`. In the [supplier example](https://snest007.github.io/petalo/#/input-table-suggest), type **Nor** to see two Northwind suppliers. Use ↓ to preview the Shanghai row and Enter to confirm. The field shows **Northwind** and the selected key is **SUP-052**. Editing clears the key. The existing Input API is unchanged.

Use `selectedKey` and `onSelectedKeyChange(key, detail)` for business identity. The experimental `InputTableSuggestSelectionDetail` includes the row, value and interaction source. Style owned parts with the experimental `classNames` map and `InputTableSuggestSlot`. When a phone editor closes on Enter, the field can deliver both key handlers during capture. The selection runs first and each handler runs once unless propagation is stopped.

### Value Help Dialog

Install with `npx shadcn add @petalo/value-help-dialog`. The dialog sizes to the viewport and uses full-screen navigation on phones. In the [Products example](https://snest007.github.io/petalo/#/value-help-dialog), select a product and press OK to add a token. Type **PD-101** and press F4. Cancel or OK without a new selection keeps the draft and token. Selecting **Keyboard** and confirming replaces the matching draft with a token.

- **Experimental `defaultSearchValue`** seeds each new search session. The dialog filters local rows on open. For server searches, supply the initial matching `items`.
- **Experimental `externalSearch`** takes precedence over the existing `onSearch(query)` callback. To opt into completion announcements, move the request to `onRequest(query, requestId)` and update `items` and `completion: { requestId, status: "success" }` together. Echo the supplied symbol. A success supersedes earlier pending requests. Report failures with `status: "error"`. The app controls which responses can replace its rows. See [the example](docs/src/demos/value-help-dialog.tsx) and the exported `ValueHelpSearchQuery` and `ValueHelpExternalSearch` types.

Existing `onSearch` consumers can keep supplying `items` as before. Local searches and accepted external completions refresh the polite region even when the result count repeats. Browser accessibility checks cover the region and accessible content. Spoken output depends on the screen reader.

These experimental surfaces follow the [extension contract](docs/extension-contract.md) for at least one published registry release.

## 2026-12-11

Changes since the registry deployment of `c1b40017`.

### Experimental APIs

- **MessageItem.** Style named parts such as the title and severity icon with `classNames` and `MessageItemSlot`. Give each message a stable `messageId` to match its detail and restore focus to its row. [MessageItem acceptance](docs/plan/returns/done/H15.md)
- **MessageView.** Style named parts such as the filter bar and detail panel with `classNames` and `MessageViewSlot`. Installing `@petalo/message-view` also installs and re-exports `MessageItem`. [MessageView acceptance](docs/plan/returns/done/H16b.md)
- **MessageViewButton.** Style the trigger, icon and count with `classNames` and `MessageViewButtonSlot`. Install `@petalo/message-view` and `@petalo/message-view-button` together for the form footer example. [Form footer acceptance](docs/plan/returns/done/H17.md)

These styling APIs are experimental under the [extension contract](docs/extension-contract.md).

### Examples

- **DynamicDateRange.** The `This Quarter` example uses `customOptions` to select the full current calendar quarter. [Quarter example acceptance](docs/plan/returns/done/H18.md)

## 2026-12-07

Changes since the registry deployment of `b3906ff`. This release is based on `057a7fae`.

### Experimental APIs

- **Select.** Use the experimental `classNames` map, typed by the exported `SelectClassNames` and `SelectSlot`, to style Select-owned parts such as the trigger, selected value, options, and desktop and phone pickers. `Select.className` applies to the field wrapper around the trigger. The existing `SelectTrigger.wrapperClassName` and per-part `className` props still take precedence on their respective elements. [Select styling](docs/plan/returns/done/X5.md)

This API is experimental under the [extension contract](docs/extension-contract.md).

## 2026-12-02

Changes since the registry deployment of `a659290`. This release is based on `605e02d`.

### Experimental APIs

- **Calendar and CalendarLegend.** Use `classNames` for part styling and `picker` with `onPickerChange` to control the picker view. Use `renderDay`, `renderMonth`, `renderYear`, `getDayLabel`, and `getDayProps` inside Calendar-owned cells. Structural composition uses `components`, `useCalendar`, and the exported `CalendarCell`, `CalendarGrid`, `CalendarHeaderButton`, `CalendarNavButton`, and `CalendarRow` parts. `CalendarLegendItem` accepts custom `children` and `marker` content. `itemPicker` supplies a keyed item grid. [Calendar composition](docs/plan/returns/done/H6.md)
- **Calendar selection and paging.** Control paging with `getPage` and the visible and accessible week number with `getWeekNumber`. `CalendarSelectionDetail` is the second argument of `onSelectedDatesChange` and identifies the activated date, picker, and input source. The first argument remains the selected dates array. [Calendar policy examples](docs/plan/returns/done/H6b.md)
- **DatePicker, DateRangePicker, and DateTimePicker.** Pass Calendar styling, rendering, composition, paging, week number, legend, text, and selection detail options through `calendarProps` (`CalendarFieldProps`). The date field owns its value, focus, and popup lifecycle. [Date field composition](docs/plan/returns/done/H6.md)
- **List.** The typed `classNames` maps cover `List`, `ListItemStandard`, `ListItemCustom`, `ListItemGroup`, and `ListItemGroupHeader`. Use the part selectors and keep the outer-root class on `className`. [List styling](docs/plan/returns/done/X12.md)
- **Tree.** The typed `classNames` maps cover `Tree`, `TreeItem`, and `TreeItemCustom`, including their nodes, toggles, and subtrees. [Tree styling](docs/plan/returns/done/X13.md)

These APIs retain their experimental status under the [extension contract](docs/extension-contract.md).

### Parity fixes

- Calendar and the three date fields follow UI5 week-numbering rules, including `calendarWeekNumbering` and the locale rules used by `week.defaultNumber`. [Week numbering](docs/plan/returns/done/H6c.md)
- NumericInput aligns focused value-state messages, including RTL and high-contrast icon placement. Select aligns localized form validation, group announcements, and phone dialog labels. [NumericInput](docs/plan/returns/done/P1b2.md) · [Select](docs/plan/returns/done/P1h.md)
- Accessibility and localization updates cover the Calendar and date fields, data-display components, and the P1 actions and labels. [Parity records](docs/plan/README.md#status-updated-at-each-milestone)
