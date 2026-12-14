import * as React from "react"
import { Button } from "@/components/ui/button"
import { MessageItem, MessageView, type MessageItemData } from "@/components/ui/message-view"
import { MessageViewButton, type MessageViewButtonProps } from "@/components/ui/message-view-button"
import { Popover, PopoverBody, PopoverClose, PopoverContent, PopoverFooter, PopoverHeader, PopoverTitle } from "@/components/ui/popover"
import { Title } from "@/components/ui/title"
import { defineDemo } from "./types"

export function MessageViewButtonExample(props: MessageViewButtonProps) {
  const [open, setOpen] = React.useState(false)
  return <form onSubmit={event => event.preventDefault()}>
    <Popover open={open} onOpenChange={setOpen}>
      <MessageViewButton severity="negative" counter={2} {...props} asPopoverTrigger />
      <PopoverContent side="bottom" align="start">
        <PopoverHeader><PopoverTitle>Validation messages</PopoverTitle></PopoverHeader>
        <PopoverBody>
          <ul className="mb-3 list-inside list-disc"><li>Enter an order number.</li><li>Choose a delivery date.</li></ul>
          <PopoverClose asChild><Button>Close</Button></PopoverClose>
        </PopoverBody>
      </PopoverContent>
    </Popover>
  </form>
}

const orderFields = [
  { name: "reference", label: "Order reference", required: true, type: "text" },
  { name: "address", label: "Delivery address", required: true, type: "text" },
  { name: "email", label: "Receiving email", required: false, type: "email" },
  { name: "instructions", label: "Delivery instructions", required: false, type: "text" },
] as const
type OrderFields = Record<typeof orderFields[number]["name"], string>
type OrderMessage = MessageItemData & { severity: "negative" | "critical" | "positive" | "information" }
// WCR MessageView/index.js:resolveMessageTypes orders the severity filters this way.
const severityOrder = ["negative", "critical", "positive", "information"] as const

function orderMessages(values: OrderFields): OrderMessage[] {
  const reference = values.reference.trim()
  const address = values.address.trim()
  const email = values.email.trim()
  const instructions = values.instructions.trim()
  const receivingContact: OrderMessage = !email
    ? { messageId: "email", groupName: "Delivery", severity: "critical", title: "Add a receiving email", details: "A receiving contact helps the carrier confirm when the order can be delivered." }
    : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ? { messageId: "email", groupName: "Delivery", severity: "positive", title: "Receiving email recorded", details: email }
      : { messageId: "email", groupName: "Delivery", severity: "negative", title: "Check the receiving email", details: "Use an address such as receiving@example.com." }

  return [
    reference
      ? { messageId: "reference", groupName: "Order", severity: "positive", title: "Order reference recorded", details: reference }
      : { messageId: "reference", groupName: "Order", severity: "negative", title: "Enter an order reference", details: "Add the purchase order number or an internal tracking reference." },
    address
      ? { messageId: "address", groupName: "Delivery", severity: "positive", title: "Delivery address recorded", details: address }
      : { messageId: "address", groupName: "Delivery", severity: "negative", title: "Enter a delivery address", details: "Include the street address and city so the carrier can route the order." },
    receivingContact,
    { messageId: "instructions", groupName: "Delivery", severity: "information", title: "Delivery instructions", details: instructions || "The carrier will use the standard delivery instructions." },
  ]
}

const footerHeadings = { H2: { popup: "H3", details: "H4" }, H3: { popup: "H4", details: "H5" } } as const

export function MessageViewButtonFooter({ headingLevel = "H2" }: { headingLevel?: keyof typeof footerHeadings }) {
  const [values, setValues] = React.useState<OrderFields>({ reference: "", address: "", email: "", instructions: "Use the loading dock." })
  const [open, setOpen] = React.useState(false)
  const formTitleId = React.useId()
  const popupTitleId = React.useId()
  const messages = orderMessages(values)
  const severity = severityOrder.find(level => messages.some(message => message.severity === level)) ?? "none"
  const count = messages.filter(message => message.severity === severity).length
  const headings = footerHeadings[headingLevel]

  return <form data-message-view-button-footer="" aria-labelledby={formTitleId} noValidate
    className="grid max-w-2xl gap-4 rounded-(--sapElement_BorderCornerRadius) border border-(--sapGroup_ContentBorderColor) bg-(--sapGroup_ContentBackground) p-4"
    onSubmit={event => { event.preventDefault(); setOpen(true) }}>
    <Title id={formTitleId} level={headingLevel} size="H4">Order validation</Title>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {orderFields.map(({ name, label, required, type }) => <label key={name} className="grid gap-1 text-(--sapContent_LabelColor)">
        <span>{label}</span>
        <input name={name} type={type} required={required} value={values[name]}
          aria-invalid={messages.some(message => message.messageId === name && message.severity === "negative") || undefined}
          onChange={event => {
            const value = event.currentTarget.value
            setValues(previous => ({ ...previous, [name]: value }))
          }}
          className="h-(--fiori-input-height) min-w-0 rounded-(--sapField_BorderCornerRadius) border border-(--sapField_BorderColor) bg-(--sapField_Background) px-2 text-(--sapField_TextColor) focus-visible:outline-2 focus-visible:outline-(--sapContent_FocusColor)" />
      </label>)}
    </div>
    <div className="flex items-center justify-between gap-2 border-t border-(--sapGroup_ContentBorderColor) pt-3">
      <Popover open={open} onOpenChange={setOpen}>
        <MessageViewButton asPopoverTrigger severity={severity} counter={count} />
        <PopoverContent side="top" align="start" className="w-96" aria-labelledby={popupTitleId}>
          <PopoverHeader><Title id={popupTitleId} level={headings.popup}>Order messages</Title></PopoverHeader>
          <PopoverBody className="p-0">
            <MessageView className="h-72 max-h-[50dvh]" groupItems showDetailsPageHeader detailHeadingLevel={headings.details}>
              {messages.map(message => <MessageItem key={message.messageId} {...message} />)}
            </MessageView>
          </PopoverBody>
          <PopoverFooter><PopoverClose asChild><Button>Close</Button></PopoverClose></PopoverFooter>
        </PopoverContent>
      </Popover>
      <Button variant="emphasized" type="submit">Check order</Button>
    </div>
  </form>
}

function Demo() {
  return <div id="message-view-button-demo">
    <MessageViewButtonFooter headingLevel="H3" />
    <section className="mt-4" aria-labelledby="message-view-button-customise">
      <h3 id="message-view-button-customise">Customise</h3>
      <p>Use <code>className</code> or the experimental <code>classNames</code> slots <code>root</code>, <code>icon</code> and <code>counter</code> for styles. The button exposes <code>data-severity</code> and, inside a Popover, <code>data-state</code>.</p>
      <p>Change the visible count with <code>counter</code> and use <code>texts</code> to override the severity labels and tooltips. Include the visible count if you supply a whole accessible name with <code>aria-label</code>. Use <code>triggerId</code> when another element needs to refer to the button. The Popover owns the trigger’s expanded state, controls relationship and return focus.</p>
      <p>The form example uses both Registry items. Give each validation message a stable ID and use the same collection for the footer count and the grouped MessageView.</p>
      <div className="mt-2"><MessageViewButton severity="critical" counter={1} classNames={{ root: "rounded-full", counter: "tabular-nums" }} texts={{ warning: "Review warning" }} /></div>
    </section>
  </div>
}

export default defineDemo({
  category: "Overlays", title: "Message View Button", order: 627,
  docs: [{
    name: "message-view-button", description: "Show the highest message severity and its count in a form footer.",
    props: [
      { name: "severity", type: "MessageViewButtonSeverity", description: "Highest severity in the message collection. Defaults to negative. None shares the information appearance and label." },
      { name: "counter", type: "number", description: "Optional count for the displayed severity. Positive counts appear in the button and its accessible name." },
      { name: "asPopoverTrigger", type: "boolean", description: "Use within a Petalo Popover. The parent controls open state and the button anchors the named popup." },
      { name: "onClick", type: "MouseEventHandler<HTMLButtonElement>", description: "Handle button activation. Calling preventDefault cancels Popover opening or closing." },
      { name: "onKeyDown", type: "KeyboardEventHandler<HTMLButtonElement>", description: "Observe key presses. The trigger owns Enter activation." },
      { name: "onKeyUp", type: "KeyboardEventHandler<HTMLButtonElement>", description: "Observe key releases. The trigger owns Space activation." },
      { name: "texts", type: "Partial<MessageViewButtonTexts>", description: "Override the severity labels and tooltips. Overrides take precedence over the Fiori locale provider." },
    ],
  }],
  Demo,
})
