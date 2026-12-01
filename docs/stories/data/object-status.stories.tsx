import type { Meta, StoryObj } from "@storybook/react-vite"
import { fn } from "storybook/test"
import { error, sysEnter2 } from "@/lib/fiori-icons"
import { ObjectStatus } from "@/components/ui/object-status"
import { DocsPage } from "../_lib/DocsPage"
import { fioriMeta } from "../_lib/meta"

const base = fioriMeta({ name: "object-status", component: ObjectStatus })
const meta = {
  ...base,
  parameters: { ...base.parameters, docs: { page: S2DocsPage } },
  args: { title: "Status", text: "Delivered", state: "none", inverted: false, large: false, active: false, onClick: fn() },
  argTypes: { ...base.argTypes, title: { control: "text" }, text: { control: "text" }, state: { control: "select", options: ["none", "negative", "critical", "positive", "information", "indication1", "indication2", "indication3", "indication4", "indication5", "indication6", "indication7", "indication8", "indication9", "indication10"] }, inverted: { control: "boolean" }, large: { control: "boolean" }, active: { control: "boolean" }, stateAnnouncementText: { control: "text" }, iconLabel: { control: "text" }, icon: { control: false }, onClick: { control: false } },
  render: (args) => <ObjectStatus {...args} />,
} satisfies Meta<typeof ObjectStatus>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const None: Story = { args: { state: "none" } }
export const Negative: Story = { args: { state: "negative" } }
export const Critical: Story = { args: { state: "critical" } }
export const Positive: Story = { args: { state: "positive" } }
export const Information: Story = { args: { state: "information" } }
export const Indication1: Story = { args: { state: "indication1", text: "Delivery stage 1" } }
export const Indication2: Story = { args: { state: "indication2", text: "Delivery stage 2" } }
export const Indication3: Story = { args: { state: "indication3", text: "Delivery stage 3" } }
export const Indication4: Story = { args: { state: "indication4", text: "Delivery stage 4" } }
export const Indication5: Story = { args: { state: "indication5", text: "Delivery stage 5" } }
export const Indication6: Story = { args: { state: "indication6", text: "Delivery stage 6" } }
export const Indication7: Story = { args: { state: "indication7", text: "Delivery stage 7" } }
export const Indication8: Story = { args: { state: "indication8", text: "Delivery stage 8" } }
export const Indication9: Story = { args: { state: "indication9", text: "Delivery stage 9" } }
export const Indication10: Story = { args: { state: "indication10", text: "Delivery stage 10" } }
export const Inverted: Story = { args: { inverted: true, state: "positive" } }
export const Large: Story = { args: { large: true, state: "positive" } }
export const Active: Story = { args: { active: true, text: "3 issues", state: "negative" } }
export const WithIcon: Story = { args: { icon: sysEnter2, state: "positive" } }
export const IconOnly: Story = { args: { title: undefined, text: undefined, icon: sysEnter2, iconLabel: "Delivered", state: "positive" } }
export const InvertedWithIcon: Story = { args: { inverted: true, icon: error, state: "negative", text: "Blocked" } }
export const LongText: Story = { args: { text: "Shipment is delayed while awaiting customs clearance" } }
export const CustomTexts: Story = { args: { state: "critical", text: "Review needed", active: true, stateAnnouncementText: "Delivery requires review", texts: { activeStatus: "Delivery status action" } } }
export const RTL: Story = { globals: { dir: "rtl" } }


// ObjectStatusRenderer.render and ObjectStatus._getStateText own these OpenUI5 texts.
function S2DocsPage() {
  const textKeys = [
    ["negative", "VALUE_STATE_ERROR", "Invalid entry"],
    ["critical", "VALUE_STATE_WARNING", "Warning issued"],
    ["positive", "VALUE_STATE_SUCCESS", "Entry successfully validated"],
    ["information", "VALUE_STATE_INFORMATION", "Informative entry"],
    ["status", "OBJECT_STATUS", "Object Status"],
    ["activeStatus", "OBJECT_STATUS_ACTIVE", "Object Status Button"],
    ["icon", "OBJECT_STATUS_ICON", "Status Icon"],
    ["colon", "LABEL_COLON", ":"],
    ...Array.from({ length: 10 }, (_, index) => {
      const color = index + 1
      return [`indication${color}`, `INDICATION_STATE_INDICATION${String(color).padStart(2, "0")}`, `Indication Color ${color}`]
    }),
  ]
  return <><DocsPage /><section aria-label="Localization text keys"><h2>Localization text keys</h2><p>Set texts to override the SAP defaults. stateAnnouncementText overrides the state for this status and accepts null to omit the state. iconLabel overrides the icon-only name. The generated pack uses OpenUI5 translations for the colon and four shared value states, with legacy providers supported through the original SAP keys.</p><table><thead><tr><th>Prop</th><th>OpenUI5 key</th><th>English default</th></tr></thead><tbody>{textKeys.map(([prop, key, fallback]) => <tr key={key}><td><code>texts.{prop}</code></td><td>{key}</td><td>{fallback}</td></tr>)}</tbody></table></section></>
}
