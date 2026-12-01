import type { Meta, StoryObj } from "@storybook/react-vite"
import { fn } from "storybook/test"
import { ObjectNumber } from "@/components/ui/object-number"
import { DocsPage } from "../_lib/DocsPage"
import { fioriMeta } from "../_lib/meta"

const base = fioriMeta({ name: "object-number", component: ObjectNumber })
const meta = {
  ...base,
  parameters: { ...base.parameters, docs: { page: S2DocsPage } },
  args: { number: "379.99", unit: "USD", state: "none", emphasized: true, inverted: false, large: false, active: false, onClick: fn() },
  argTypes: { ...base.argTypes, number: { control: "text" }, unit: { control: "text" }, state: { control: "select", options: ["none", "negative", "critical", "positive", "information"] }, emphasized: { control: "boolean" }, inverted: { control: "boolean" }, large: { control: "boolean" }, active: { control: "boolean" }, textAlign: { control: "inline-radio", options: ["start", "end", "center"] }, stateAnnouncementText: { control: "text" }, onClick: { control: false } },
  render: (args) => <ObjectNumber {...args} />,
} satisfies Meta<typeof ObjectNumber>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const None: Story = { args: { state: "none" } }
export const Negative: Story = { args: { state: "negative" } }
export const Critical: Story = { args: { state: "critical" } }
export const Positive: Story = { args: { state: "positive" } }
export const Information: Story = { args: { state: "information" } }
export const NotEmphasized: Story = { args: { emphasized: false } }
export const WithoutUnit: Story = { args: { unit: undefined } }
export const Inverted: Story = { args: { inverted: true, state: "positive" } }
export const Large: Story = { args: { large: true } }
export const Active: Story = { args: { active: true } }
export const AlignedEnd: Story = { args: { textAlign: "end" }, parameters: { layout: "padded" } }
export const CustomTexts: Story = { args: { state: "critical", stateAnnouncementText: "Budget requires review", texts: { emphasized: "Priority amount" } } }
export const RTL: Story = { globals: { dir: "rtl" } }
export const FormattedAmount: Story = { render: () => <ObjectNumber number={new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(12897)} unit="EUR" emphasized={false} /> }


// ObjectNumberRenderer.renderEmphasizedInfoElement and ObjectNumber._getStateText own these OpenUI5 texts.
function S2DocsPage() {
  const textKeys = [
    ["negative", "OBJECTNUMBER_ARIA_VALUE_STATE_ERROR", "Value State Error"],
    ["critical", "OBJECTNUMBER_ARIA_VALUE_STATE_WARNING", "Value State Warning"],
    ["positive", "OBJECTNUMBER_ARIA_VALUE_STATE_SUCCESS", "Value State Success"],
    ["information", "OBJECTNUMBER_ARIA_VALUE_STATE_INFORMATION", "Value State Information"],
    ["emphasized", "OBJECTNUMBER_EMPHASIZED", "Emphasized"],
  ]
  return <><DocsPage /><section aria-label="Localization text keys"><h2>Localization text keys</h2><p>Set texts to override the SAP text shown below. stateAnnouncementText overrides the state for this number and accepts null to omit the state.</p><table><thead><tr><th>Prop</th><th>OpenUI5 key</th><th>English default</th></tr></thead><tbody>{textKeys.map(([prop, key, fallback]) => <tr key={key}><td><code>texts.{prop}</code></td><td>{key}</td><td>{fallback}</td></tr>)}</tbody></table></section></>
}
