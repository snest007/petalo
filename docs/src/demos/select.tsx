import * as React from "react"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { defineDemo } from "./types"

export function ShipmentSelectExample() {
  const [country, setCountry] = React.useState("de")
  return (
    <Select value={country} onValueChange={setCountry} className="max-w-sm"
      classNames={{ valueContainer: "font-semibold", label: "font-semibold", item: "font-medium" }}
      texts={{ itemPosition: (position, count) => `Destination ${position} of ${count}` }}>
      <SelectTrigger aria-label="Shipment destination"><SelectValue /></SelectTrigger>
      <SelectContent dialogTitle="Shipment destinations">
        <SelectGroup><SelectLabel>Europe</SelectLabel>
          <SelectItem value="de">Germany</SelectItem>
          <SelectItem value="fr">France</SelectItem>
        </SelectGroup>
        <SelectGroup><SelectLabel>Asia</SelectLabel>
          <SelectItem value="cn">China</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

const styleParts = [
  ["Field", "root, trigger, valueContainer, icon, message, messageIcon", "The wrapper owns open, disabled, readonly and value-state styling."],
  ["Desktop", "desktopDialog, content, viewport, scrollUp, scrollDown", "The modal names the popup. The content owns the listbox."],
  ["Phone", "phoneDialog, phoneHeader, phoneTitle, phoneMessage, phoneCancel, phoneList", "The dialog and list retain separate names. The cancel button keeps its native action."],
  ["Options", "item, group, label, separator, empty", "Items retain selection, disabled state, focus and group position."],
]

export default defineDemo({
  category: "Forms", title: "Select accessibility texts", order: 34,
  docs: [{ name: "select", description: "Override the role, grouped-choice and selection-position descriptions.", props: [{ name: "Select.texts", type: "Partial<SelectTexts>", description: "Override screen-reader role, group counts and selected option positions." }] }],
  Demo: () => <>
    <div id="select-a11y-demo"><Select defaultValue="Germany" texts={{ roleDescription: "Country selector", optionsInGroups: (count, groups) => `${count} choices in ${groups} sections`, itemPosition: (position, count) => `Choice ${position} from ${count}` }}><SelectTrigger aria-label="Country"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="Germany">Germany</SelectItem><SelectItem value="France">France</SelectItem></SelectGroup><SelectGroup><SelectItem value="China">China</SelectItem></SelectGroup></SelectContent></Select></div>
    <section className="mt-8 space-y-3">
      <h3>Customise</h3>
      <p>Use the experimental <code>SelectClassNames</code> map for owned parts. Move field width from <code>SelectTrigger.wrapperClassName</code> to <code>Select.className</code> when migrating. Existing part classes take precedence over their map entries.</p>
      <ShipmentSelectExample />
      <table>
        <thead><tr><th scope="col">Surface</th><th scope="col">Style keys</th><th scope="col">Owned semantics</th></tr></thead>
        <tbody>{styleParts.map(([surface, keys, owner]) => <tr key={surface}><th scope="row">{surface}</th><td><code>{keys}</code></td><td>{owner}</td></tr>)}</tbody>
      </table>
      <p>Use <code>data-open</code>, <code>data-disabled</code>, <code>data-readonly</code> and <code>data-value-state</code> on <code>[data-slot=select-trigger-wrapper]</code>, and <code>data-state</code> on <code>[data-slot=select-item]</code>. The trigger still receives its accessible name, descriptions and ref. Keep controlled value and open state on <code>Select</code>, with translations in <code>texts</code>.</p>
    </section>
  </>,
})
