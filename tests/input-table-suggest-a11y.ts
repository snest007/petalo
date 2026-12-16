import { expect } from "@playwright/test"

type AX = {
  role: string
  name: string
  description?: string
  properties: Record<string, unknown>
  children: AX[]
}
type Snapshot = { role: string; name?: string; states: string[]; text?: string; children: Snapshot[] }
type Capture = { ax: AX[]; snapshot: Snapshot[] }

const flatten = <Node extends { children: Node[] }>(nodes: Node[]): Node[] => nodes.flatMap(node => [node, ...flatten(node.children)])
const labelRef = (name: string) => [{ text: name, valid: true }]

function resolveLabel(react: AX, native: AX, name: string) {
  expect(react.name).toBe(name)
  expect(native.name).toBe(name)
  expect(react.properties.labelledby).toBeUndefined()
  expect(native.properties.labelledby).toEqual(labelRef(name))
  delete native.properties.labelledby
}

const announcements = {
  default: "Collapsed",
  open: "3 results are available Expanded",
  narrow: "3 results are available Expanded",
  selected: "2 results are available Collapsed",
  "empty-results": "No results Collapsed",
  custom: "3 results are available Expanded",
} as const

/**
 * P1d compares the OpenUI5 InputRenderer and TableRenderer. The newer
 * InputTableSuggestTemplate has local live outlets and a textbox popup
 * relationship where OpenUI5 keeps its announcements in InvisibleMessage.
 * Check both representations before comparing the remaining trees.
 */
export function reconcileInputTableSuggestFixture(ours: Capture, native: Capture, key: string) {
  const match = /^openui5\/(?:ltr|rtl)\/input-table-suggest-(default|open|narrow|selected|empty-results|disabled|readonly|custom)$/.exec(key)
  if (!match) throw new Error(`Unexpected Input Table Suggest fixture ${key}`)
  const state = match[1] as keyof typeof announcements | "disabled" | "readonly"
  const open = ["open", "narrow", "custom"].includes(state)
  const [field] = flatten(ours.ax).filter(node => node.role === "textbox")
  const [nativeField] = flatten(native.ax).filter(node => node.role === "textbox")
  resolveLabel(field, nativeField, "Supplier")

  if (state !== "disabled" && state !== "readonly") {
    expect(field.description).toBe("Suggestions Available")
    expect(field.properties.describedby).toEqual(labelRef("Suggestions Available"))
    expect(field.properties.autocomplete).toBe("list")
    expect(nativeField.description).toBeUndefined()
    expect(nativeField.properties.describedby).toBeUndefined()
    expect(nativeField.properties.autocomplete).toBeUndefined()
    delete field.description
    delete field.properties.describedby
    delete field.properties.autocomplete

    const count = announcements[state]
    expect(ours.snapshot.slice(1, 4)).toEqual([
      { role: "text", states: [], text: "Suggestions Available", children: [] },
      { role: "status", states: [], children: [] },
      { role: "text", states: [], text: count, children: [] },
    ])
    const text = (name: string) => ({ role: "StaticText", name, properties: {}, children: [] })
    const channels = open ? ours.ax : ours.ax[0].children
    expect(channels.slice(1, 4)).toEqual([
      { role: "generic", name: "", properties: {}, children: [text("Suggestions Available")] },
      { role: "status", name: "", properties: { atomic: true, live: "polite", relevant: "additions text" }, children: [] },
      { role: "generic", name: "", properties: { atomic: false, live: "polite", relevant: "additions text" }, children: [text(count)] },
    ])
    expect(native.snapshot).toHaveLength(open ? 2 : 1)
    ours.snapshot.splice(1, 3)
    channels.splice(1, 3)
  }

  expect(nativeField.properties.controls).toBeUndefined()
  if (!open) {
    expect(field.properties.controls).toBeUndefined()
    return
  }

  const [dialog] = flatten(ours.ax).filter(node => node.role === "dialog")
  const [nativeDialog] = flatten(native.ax).filter(node => node.role === "dialog")
  resolveLabel(dialog, nativeDialog, "Available Values")
  // OpenUI5 PopoverRenderer marks its focused-input suggestions aria-modal
  // although focus remains outside. Our nonmodal dialog preserves the input.
  expect(dialog.properties.modal).toBe(false)
  expect(nativeDialog.properties.modal).toBe(true)
  delete dialog.properties.modal
  delete nativeDialog.properties.modal
  expect(field.properties.controls).toEqual([{ role: "dialog", name: dialog.name, ignored: false, valid: true }])
  delete field.properties.controls

  // InputTableSuggestPopoverTemplate supplies the table's accessible name.
  // OpenUI5 leaves its table unnamed under the named SuggestionsPopover.
  const [grid] = flatten(dialog.children).filter(node => node.role === "grid")
  const [nativeGrid] = flatten(nativeDialog.children).filter(node => node.role === "grid")
  const [snapshotGrid] = flatten(ours.snapshot).filter(node => node.role === "grid")
  const [nativeSnapshotGrid] = flatten(native.snapshot).filter(node => node.role === "grid")
  expect(grid.name).toBe(dialog.name)
  expect(snapshotGrid.name).toBe(dialog.name)
  expect(nativeGrid.name).toBe("")
  expect(nativeSnapshotGrid.name).toBeUndefined()
  grid.name = ""
  delete snapshotGrid.name

  if (state === "narrow") {
    // TableRenderer/ColumnListItemRenderer place the pop-in in a second tr and
    // use aria-owns. Our pop-in is already a child of its row.
    const nativeRows = flatten(nativeDialog.children).filter(node => node.role === "row")
    expect(nativeRows).toHaveLength(4)
    for (const row of nativeRows) {
      expect(row.children).toHaveLength(2)
      expect(row.properties.owns).toEqual(row.children.map(({ role, name }) => ({ role, name, ignored: false, valid: true })))
      delete row.properties.owns
    }
    // The colon lives in its own native span. Preserve the words and the
    // separator in both snapshots and AX while normalizing this inline space.
    for (const node of [...flatten(native.ax), ...flatten(native.snapshot)]) {
      if ((node.role === "row" || node.role === "gridcell") && node.name?.includes("Supplier ID : ")) {
        node.name = node.name.replace("Supplier ID : ", "Supplier ID: ").replace("City : ", "City: ")
      }
    }
  }
}
