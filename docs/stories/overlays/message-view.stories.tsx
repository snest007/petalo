import type { Meta, StoryObj } from "@storybook/react-vite"
import { MessageItem, MessageView } from "@/components/ui/message-view"
import { fixtureSize, messages, mixedIds, type MessageId } from "../../src/fixtures/message-view.cases"
import { fioriMeta } from "../_lib/meta"

function rows(ids: readonly MessageId[] = mixedIds) {
  return ids.map(id => <MessageItem key={id} {...messages[id]} />)
}

const base = fioriMeta({ name: "message-view", component: MessageView })
const meta = {
  ...base,
  // The ordinary Storybook canvas supplies an owning H1.
  args: { children: rows(), showDetailsPageHeader: true, detailHeadingLevel: "H2" },
  argTypes: {
    ...base.argTypes,
    children: { control: false },
    filter: { control: "select", options: ["all", "negative", "critical", "positive", "information"] },
    selectedMessageId: { control: false },
  },
  render: args => <div style={fixtureSize}><MessageView {...args} /></div>,
} satisfies Meta<typeof MessageView>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const Empty: Story = { args: { children: [] } }
export const Single: Story = { args: { children: rows(["address"]) } }
export const OneSeverity: Story = { args: { children: rows(["note", "date"]) } }
export const Grouped: Story = { args: { groupItems: true } }
export const Filtered: Story = { args: { defaultFilter: "information" } }
export const Details: Story = { args: { defaultSelectedMessageId: "address" } }
export const DetailsWithoutHeader: Story = { args: { defaultSelectedMessageId: "address", showDetailsPageHeader: false } }
export const LinkedDetail: Story = { args: { children: rows(["review"]), defaultSelectedMessageId: "review" } }
export const Returned: Story = { args: { defaultFilter: "negative" } }
export const RTL: Story = { ...Grouped, globals: { dir: "rtl" } }
export const Customise: Story = { args: { filter: "negative", classNames: { filter: "font-semibold", title: "font-semibold" }, animated: false, texts: { error: "Blocking issues" } } }
