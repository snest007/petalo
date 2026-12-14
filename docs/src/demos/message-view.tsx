import * as React from "react"
import { Button } from "@/components/ui/button"
import { MessageItem, MessageView, type MessageViewHandle, type MessageViewProps } from "@/components/ui/message-view"
import { messages, mixedIds } from "../fixtures/message-view.cases"
import { defineDemo } from "./types"

export function MessageViewExample({ header = true, grouped = true, animated, controls = true, detailHeadingLevel = "H2" }: {
  header?: boolean; grouped?: boolean; animated?: boolean; controls?: boolean
  detailHeadingLevel?: MessageViewProps["detailHeadingLevel"]
}) {
  const [ids, setIds] = React.useState(mixedIds)
  const view = React.useRef<MessageViewHandle>(null)
  return <>
    <div className="h-80 w-full max-w-96">
      <MessageView ref={view} groupItems={grouped} showDetailsPageHeader={header} detailHeadingLevel={detailHeadingLevel} animated={animated}>
        {ids.map(id => <MessageItem key={id} {...messages[id]} />)}
      </MessageView>
    </div>
    {!header && <Button variant="transparent" onClick={() => view.current?.navigateBack()}>Return from consumer</Button>}
    {controls && <div className="flex flex-wrap gap-2">
      <Button variant="transparent" onClick={() => setIds(ids.filter(id => id !== "capacity"))}>Remove capacity message</Button>
      <Button variant="transparent" onClick={() => setIds(ids.filter(id => id !== "destination"))}>Remove shipping message</Button>
      <Button variant="transparent" onClick={() => setIds(["address"])}>Show only billing message</Button>
      <Button variant="transparent" onClick={() => setIds(mixedIds)}>Restore messages</Button>
    </div>}
  </>
}

function Demo() {
  return <div id="message-view-demo">
    <div data-message-view-primary=""><MessageViewExample detailHeadingLevel="H3" /></div>
    <section className="mt-4">
      <h3>Customise</h3>
      <p>Pass MessageItem children with stable message IDs. Use the experimental <code>classNames</code> for named parts, <code>filter</code> and <code>selectedMessageId</code> for controlled state, or <code>ref.current.navigateBack()</code> for your own detail header.</p>
      <div className="mt-2 h-44 max-w-sm">
        <MessageView filter="all" classNames={{ title: "font-semibold" }} showDetailsPageHeader detailHeadingLevel="H4">
          <MessageItem messageId="supplier-contact" severity="critical" title="Review the supplier" details="Enter a contact before sending." />
        </MessageView>
      </div>
      <div className="mt-2" data-message-view-external=""><MessageViewExample header={false} controls={false} detailHeadingLevel="H4" /></div>
    </section>
  </div>
}

export default defineDemo({ category: "Overlays", title: "Message View", order: 636, Demo, docs: [
  { name: "message-view", description: "Summarize, filter and drill into message details.", props: [
    { name: "children", type: "MessageItem[]", description: "MessageItem children, including fragments. Give every row a stable and unique messageId." },
    { name: "groupItems", type: "boolean", description: "Group rows by groupName and keep unnamed messages at the top." },
    { name: "showDetailsPageHeader", type: "boolean", defaultValue: "false", description: "Show and focus the built-in Back button. Use the host ref's navigateBack() with a custom header." },
    { name: "detailHeadingLevel", type: "TitleLevel", defaultValue: "H5", description: "Match your document's heading hierarchy. The detail title keeps the Fiori H5 size." },
    { name: "filter / defaultFilter / onFilterChange", type: "MessageViewFilter", description: "Control the severity filter or set its default." },
    { name: "selectedMessageId / defaultSelectedMessageId / onSelectedMessageIdChange", type: "string | null", description: "Control the open message using its ID, or null to show the list." },
    { name: "onItemSelect", type: "(selection: MessageItemSelection) => void", description: "Receives the activated row identity, data and input source." },
    { name: "animated", type: "boolean", description: "Set false to disable the panel transition. Respects reduced-motion preference." },
    { name: "classNames", type: "Partial<Record<MessageViewSlot, string>>", description: "Experimental style overrides. Delegated controls keep their native Petalo slots." },
    { name: "texts / locale / dir", type: "Partial<MessageViewTexts> / string / 'ltr' | 'rtl'", description: "Override label, tooltip and announcement strings, number locale and direction." },
  ] },
] })
