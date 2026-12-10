import type { Meta, StoryObj } from "@storybook/react-vite"
import { MessageViewButton } from "@/components/ui/message-view-button"
import { MessageViewButtonExample, MessageViewButtonFooter } from "../../src/demos/message-view-button"
import { fioriMeta } from "../_lib/meta"

const base = fioriMeta({ name: "message-view-button", component: MessageViewButton })
const meta = {
  ...base,
  args: { severity: "negative", counter: 2 },
  argTypes: {
    ...base.argTypes,
    severity: { control: "select", options: ["none", "negative", "critical", "positive", "information"] },
    counter: { control: "number" },
    asPopoverTrigger: { control: false },
  },
  render: args => <MessageViewButton {...args} asPopoverTrigger={false} />,
} satisfies Meta<typeof MessageViewButton>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const Critical: Story = { args: { severity: "critical", counter: 1 } }
export const Positive: Story = { args: { severity: "positive", counter: 12 } }
export const Information: Story = { args: { severity: "information", counter: 1234 } }
export const None: Story = { args: { severity: "none" } }
export const WithoutCounter: Story = { args: { counter: undefined } }
export const ZeroCounter: Story = { args: { severity: "critical", counter: 0 } }
export const Disabled: Story = { args: { disabled: true } }
export const RTL: Story = { globals: { dir: "rtl" } }
export const ControlledPopover: Story = { render: args => <MessageViewButtonExample {...args} /> }
export const FormFooter: Story = { render: () => <MessageViewButtonFooter /> }
export const NameAndTooltip: Story = { args: { severity: "information", counter: 0, "aria-label": "Open status messages", tooltip: "Status messages" } }
export const Customise: Story = {
  args: { severity: "positive", counter: 4, classNames: { root: "rounded-full", counter: "tabular-nums" }, texts: { successType: "Confirmations", success: "Review confirmations" } },
}
