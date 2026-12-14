import * as React from "react"
import { InputTableSuggest, type InputTableSuggestColumn, type InputTableSuggestRow } from "@/components/ui/input-table-suggest"
import { defineDemo } from "./types"

export const supplierColumns: InputTableSuggestColumn[] = [
  { id: "name", header: "Name" },
  { id: "number", header: "Supplier ID", popInAt: 330 },
  { id: "city", header: "City", popInAt: 440 },
]
export const supplierRows: InputTableSuggestRow[] = [
  { key: "SUP-014", value: "Northwind", cells: { name: "Northwind", number: "SUP-014", city: "Berlin" } },
  { key: "SUP-052", value: "Northwind", cells: { name: "Northwind", number: "SUP-052", city: "Shanghai" } },
  { key: "SUP-183", value: "Northstar Trading", cells: { name: "Northstar Trading", number: "SUP-183", city: "Hamburg" } },
  { key: "SUP-201", value: "Westwind", cells: { name: "Westwind", number: "SUP-201", city: "Rotterdam" } },
]

function SupplierField() {
  const [key, setKey] = React.useState<string | null>(null)
  return <div id="input-table-suggest-demo" className="w-full max-w-lg">
    <p id="input-table-suggest-help" className="mb-3 text-(--sapContent_LabelColor)">Type Nor to see both Northwind records.</p>
    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
      <label className="text-(--sapContent_LabelColor)" htmlFor="input-table-suggest-supplier">Supplier</label>
      <p>Selected supplier ID <output aria-label="Selected supplier ID" className="font-medium">{key ?? "—"}</output></p>
    </div>
    <InputTableSuggest id="input-table-suggest-supplier" columns={supplierColumns} rows={supplierRows}
      selectedKey={key} onSelectedKeyChange={setKey} placeholder="Enter a name, ID or city"
      aria-describedby="input-table-suggest-help" />
    <section className="mt-4">
      <h3>Customise</h3>
      <p>Use column IDs to link headers with cell values. Set <code>popInAt</code> to move a secondary column below the name as space runs out.</p>
      <p>The experimental <code>classNames</code> map styles the field, popup, rows and cells. Use
        {" "}<code>data-open</code>, <code>data-active</code> and <code>data-selected</code> for state styles.</p>
      <p>Native labels and descriptions can supplement the field. Use <code>valueState</code> and
        {" "}<code>valueStateMessage</code> for validation. Use <code>disabled</code> to disable the field and set its accessible state.</p>
      <p>The component handles suggestion keys before <code>onKeyDownCapture</code> and <code>onKeyDown</code>.
        Event callbacks can still prevent native text editing for keys the component leaves to the browser.</p>
    </section>
  </div>
}

export default defineDemo({
  category: "Forms", title: "Input Table Suggest", order: 23,
  docs: [{
    name: "input-table-suggest",
    description: "Choose a single record from a table under the input. The selected record supplies a display name and a business key.",
    props: [
      { name: "columns / rows", type: "InputTableSuggestColumn[] / InputTableSuggestRow[]", description: "Headings, optional column alignment and pop-in thresholds, and records keyed by stable business identity." },
      { name: "value / defaultValue / onValueChange", type: "string / string / (value: string) => void", description: "Editable text. Enter or a row click commits the display name. An uncanceled native form reset restores the defaults for the text and key." },
      { name: "selectedKey / defaultSelectedKey / onSelectedKeyChange", type: "string | null", description: "Committed row identity. Editing the field clears the selection. The callback also provides the row, input value and interaction source." },
      { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open: boolean) => void", description: "Control the suggestion popup. Disabled and read-only fields and zero matching rows keep it closed." },
      { name: "noTypeahead / filterSuggestions", type: "boolean", description: "Disable prefix completion or pass rows already filtered by the app." },
      { name: "texts / locale", type: "Partial<InputTableSuggestTexts> / string", description: "Override generated messages and the locale used for matching." },
      { name: "className / classNames", type: "string / Partial<Record<InputTableSuggestSlot, string>>", description: "Experimental styling slots include root, field, input, message, popup, grid, header, column, row, cell, popinLabel, phoneHeader, phoneInput, phoneContent and phoneFooter." },
    ],
  }],
  Demo: SupplierField,
})
