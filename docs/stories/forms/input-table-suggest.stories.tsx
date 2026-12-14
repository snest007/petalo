import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, userEvent, within } from "storybook/test"
import { InputTableSuggest } from "@/components/ui/input-table-suggest"
import { supplierColumns, supplierRows } from "../../src/demos/input-table-suggest"
import { fioriMeta } from "../_lib/meta"

const meta = {
  ...fioriMeta({ name: "input-table-suggest", component: InputTableSuggest }),
  args: {
    columns: supplierColumns, rows: supplierRows, "aria-label": "Supplier", noTypeahead: false,
    filterSuggestions: true, onSelectedKeyChange: fn(), onValueChange: fn(), onOpenChange: fn(),
  },
  decorators: [Story => <div className="w-[32rem] max-w-full"><Story /></div>],
} satisfies Meta<typeof InputTableSuggest>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const DuplicateNames: Story = {
  args: { noTypeahead: true },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const field = canvas.getByRole("textbox", { name: "Supplier" })
    await userEvent.type(field, "Nor")
    await expect(canvas.getByRole("gridcell", { name: "SUP-052" })).toBeVisible()
    await userEvent.keyboard("{ArrowDown}")
    await expect(canvas.getByRole("row", { selected: true })).toHaveTextContent(/SUP-014/)
    await userEvent.keyboard("{ArrowDown}")
    await expect(canvas.getByRole("row", { selected: true })).toHaveTextContent(/SUP-052/)
    await userEvent.keyboard("{Enter}")
    await expect(field).toHaveValue("Northwind")
    await expect(args.onSelectedKeyChange).toHaveBeenCalledWith("SUP-052", expect.objectContaining({ source: "keyboard" }))
  },
}
export const Narrow: Story = {
  args: { defaultOpen: true, defaultValue: "Nor", className: "w-64" },
}
export const RTL: Story = { globals: { dir: "rtl", locale: "ar" }, args: { defaultOpen: true, defaultValue: "Nor" } }
export const German: Story = { globals: { locale: "de" }, args: { defaultOpen: true, defaultValue: "Nor" } }
export const Chinese: Story = {
  globals: { locale: "zh-CN" },
  args: { defaultOpen: true, defaultValue: "Nor" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await canvas.findByRole("grid", { name: "可用值" })
    await expect(canvas.getByRole("textbox")).toHaveAccessibleDescription("有可用建议")
    await expect(canvas.getByText("3 个结果可用 已展开")).toBeInTheDocument()
  },
}
export const NoResults: Story = { args: { defaultOpen: true, defaultValue: "Unknown" } }
export const Preselected: Story = { args: { defaultSelectedKey: "SUP-052" } }
export const ExternallyFiltered: Story = { args: { rows: supplierRows.slice(0, 2), filterSuggestions: false, defaultOpen: true } }
export const Validation: Story = {
  args: { defaultOpen: true, defaultValue: "Nor", valueState: "negative", valueStateMessage: "Choose the supplier ID that matches its city." },
}
export const ValidationLinks: Story = {
  args: {
    defaultOpen: true, defaultValue: "Nor", valueState: "negative",
    "aria-description": "Check the city before confirming the supplier.",
    valueStateMessage: <><a href="#city">Check the city</a>{" · "}<a href="#supplier-id">Check the supplier ID</a></>,
  },
}
export const Disabled: Story = { args: { disabled: true } }
export const ReadOnly: Story = { args: { readOnly: true, defaultValue: "Northwind" } }
export const KeyboardObservers: Story = {
  render: function KeyboardObservers(args) {
    const [events, setEvents] = useState<string[]>([])
    const record = (message: string) => setEvents(current => [...current, message])
    return <>
      <InputTableSuggest {...args} onSelectedKeyChange={(key, detail) => record(`select ${key} ${detail.source}`)}
        onKeyDownCapture={event => record(`capture ${event.key}`)}
        onKeyDown={event => record(`bubble ${event.key}`)} />
      <pre data-testid="keyboard-events">{events.join("\n")}</pre>
    </>
  },
}
export const Customise: Story = {
  args: {
    defaultOpen: true, defaultValue: "Nor",
    classNames: { input: "tabular-nums", cell: "tabular-nums", phoneContent: "overscroll-contain" },
    texts: {
      popupLabel: "Matching suppliers", moreHits: count => `${count} suppliers match`,
      headerRegion: "Supplier search", contentRegion: "Search results", footerRegion: "Supplier actions", defaultAction: "Confirm supplier",
    },
  },
}
