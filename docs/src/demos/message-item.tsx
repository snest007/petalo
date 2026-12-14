import { List } from "@/components/ui/list"
import { MessageItem } from "@/components/ui/message-item"
import { MessageItemExample } from "../fixtures/message-item"
import { messageTitle } from "../fixtures/message-item.cases"
import { defineDemo } from "./types"

function Demo() {
  return <>
    <MessageItemExample interactive width={300} title={messageTitle} />
    <section className="mt-4">
      <h3>Customise</h3>
      <p>Use the experimental <code>classNames</code> to style named parts. The List keeps its list item, keyboard focus and message identity.</p>
      <List className="mt-2 max-w-sm" separators="inner">
        <MessageItem messageId="supplier-contact" title="Review the supplier" subtitle="Purchase order 4201"
          severity="critical" details="Enter a contact before sending." classNames={{ title: "font-semibold" }} />
      </List>
    </section>
  </>
}

export default defineDemo({
  category: "Overlays", title: "Message Item", order: 635, Demo,
  docs: [{ name: "message-item", description: "Present a message in a List and pass selected details back to its owner.", props: [
    { name: "messageId", type: "string", description: "Stable application identity unique within the List." },
    { name: "severity", type: "MessageItemSeverity", defaultValue: "negative", description: "Severity icon and hint. None uses the information icon." },
    { name: "title / subtitle", type: "string", description: "Message text. Set titleHref to give the title a navigation target." },
    { name: "count", type: "number", description: "Optional count. Zero remains visible." },
    { name: "details / groupName", type: "ReactNode / string", description: "The details payload and an optional grouping label for the owning list." },
    { name: "onMessageSelect", type: "(selection: MessageItemSelection) => void", description: "Receives the stable identity and message data on details activation." },
    { name: "tooltip", type: "string", description: "Optional native tooltip on the message row." },
    { name: "classNames", type: "Partial<Record<MessageItemSlot, string>>", description: "Experimental styles for the owned row parts." },
    { name: "texts / locale / dir", type: "Partial<MessageItemTexts> / string / 'ltr' | 'rtl'", description: "Overrides hints, locale and text direction." },
  ] }],
})
