import type { Meta, StoryObj } from "@storybook/react-vite"
import { List } from "@/components/ui/list"
import { MessageItem } from "@/components/ui/message-item"
import { messageDetails, messageTitle } from "../../src/fixtures/message-item.cases"
import { fioriMeta } from "../_lib/meta"

const base = fioriMeta({ name: "message-item", component: MessageItem })
const meta = {
  ...base,
  args: { messageId: "purchase-order", title: "Delivery date is invalid", severity: "negative" },
  argTypes: {
    ...base.argTypes,
    severity: { control: "select", options: ["none", "negative", "critical", "positive", "information"] },
    count: { control: "number" },
  },
  render: args => <List className="max-w-xs" separators="inner"><MessageItem {...args} /></List>,
} satisfies Meta<typeof MessageItem>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const ErrorWithDetails: Story = { args: { subtitle: "Purchase order 4201", count: 0, details: messageDetails } }
export const Warning: Story = { args: { severity: "critical", title: "Missing supplier contact", count: 3 } }
export const Success: Story = { args: { severity: "positive", title: "Purchase order saved" } }
export const Information: Story = { args: { severity: "information", title: "Changes are pending" } }
export const Neutral: Story = { args: { severity: "none", title: "Draft available" } }
export const Overflow: Story = { args: { title: messageTitle }, render: args => <List className="w-48"><MessageItem {...args} /></List> }
export const LinkedTitle: Story = { args: { title: "Review order", titleHref: "#purchase-order", details: messageDetails } }
export const Named: Story = { args: { "aria-label": "Payment review requested", tooltip: "Review the payment details", details: messageDetails } }
export const RTL: Story = { ...ErrorWithDetails, globals: { dir: "rtl" } }
export const Customise: Story = {
  args: { ...Warning.args, groupName: "Purchasing", classNames: { title: "font-semibold" }, details: messageDetails, texts: { hasDetails: "More details available" } },
}
