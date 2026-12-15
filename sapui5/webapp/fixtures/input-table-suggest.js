// OpenUI5 1.154 sap.m.Input table oracle. Data and case IDs are shared with the React fixtures.
sap.ui.define([
  "sap/m/Input", "sap/m/Column", "sap/m/ColumnListItem", "sap/m/Label", "sap/ui/core/InvisibleText",
  "sap/ui/core/Item", "sap/ui/core/Rendering", "ref/popup-in-place",
], (Input, Column, ColumnListItem, Label, InvisibleText, Item, Rendering, { showPopupInPlace }) => {
  return fetch(sap.ui.require.toUrl("ref/fixtures/input-table-suggest-data.json")).then(async response => {
    if (!response.ok) throw new Error(`Could not load tabular suggestion fixture data: ${response.status}`)
    const data = await response.json()
    return {
      name: "input-table-suggest",
      cases: data.cases,
      async render({ state, open, narrow }, cell) {
        const scenario = new URLSearchParams(location.search).get("suggestion-state")
        const validation = state === "open" && scenario === "validation"
        const group = document.createElement("div")
        group.style.width = scenario === "phone" ? "calc(100vw - 4rem)" : narrow ? data.narrow : data.wide
        cell.append(group)
        const label = new InvisibleText({ text: data.label }).toStatic()
        const field = new Input({
          ariaLabelledBy: [label],
          enabled: state !== "disabled",
          editable: state !== "readonly",
          valueState: validation ? "Error" : "None",
          valueStateText: validation ? data.validationMessage : "",
          showSuggestion: true,
          showTableSuggestionValueHelp: false,
          value: state === "readonly" ? "Northwind" : state === "empty" ? "Unknown" : open ? "Nor" : "",
          enableSuggestionsHighlighting: false,
          suggestionColumns: data.columns.map(column => new Column({
            header: new Label({ text: column.header }),
            demandPopin: column.popInAt !== undefined,
            minScreenWidth: column.popInAt ? `${column.popInAt}px` : "",
            popinDisplay: "Inline",
          })),
          suggestionRows: data.rows.map(row => new ColumnListItem({
            cells: data.columns.map(column => new Label({ text: row.cells[column.id] })),
          })),
        })
        field.setSuggestionRowValidator(row => new Item({ key: row.getCells()[1].getText(), text: row.getCells()[0].getText() }))
        field.placeAt(group)
        Rendering.renderPendingUIUpdates("input-table-suggest")
        if (state === "selected") {
          field.setSelectedKey("SUP-052")
          field.setValue("Northwind")
        }
        if (!open) return

        const suggestions = field._getSuggestionsPopover()
        const popup = suggestions.getPopover()
        popup.oPopup.setAutoClose(false)
        // SuggestionsPopover Popover.beforeOpen sets width from the Input. A contextual
        // table width makes the selected column thresholds respond to this fixture's field.
        field._getSuggestionsTable().setContextualWidth(narrow ? "256px" : "512px")
        // The fixture moves real open surfaces in place. Keep each owning Input open when
        // another fixture initializes or the helper removes focus.
        field.onsapfocusleave = () => {}
        const surface = await showPopupInPlace(popup, group, () => field.showItems((_query, row) => row.getCells()[0].getText().startsWith("Nor")))
        const height = Math.round(surface.getBoundingClientRect().height)
        const pinSize = () => {
          const host = popup.getDomRef()
          host.style.setProperty("width", "100%", "important")
          host.style.setProperty("height", `${height}px`, "important")
          host.style.setProperty("margin", "0", "important")
        }
        const applyPosition = popup.oPopup._applyPosition
        popup.oPopup._applyPosition = function (...args) {
          const result = applyPosition.apply(this, args)
          // Later fixtures trigger Popover's resize listener, which rewrites
          // width, height and viewport margins as well as the pinned inset.
          pinSize()
          return result
        }
        pinSize()
      },
    }
  })
})
