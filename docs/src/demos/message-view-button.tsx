import * as React from "react"
import { Button } from "@/components/ui/button"
import { MessageViewButton, type MessageViewButtonProps } from "@/components/ui/message-view-button"
import { Popover, PopoverBody, PopoverClose, PopoverContent, PopoverHeader, PopoverTitle } from "@/components/ui/popover"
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

function Demo() {
  return <div id="message-view-button-demo">
    <MessageViewButtonExample />
    <section className="mt-4" aria-labelledby="message-view-button-customise">
      <h3 id="message-view-button-customise">Customise</h3>
      <p>Use <code>className</code> or the experimental <code>classNames</code> slots <code>root</code>, <code>icon</code> and <code>counter</code> for styles. The button exposes <code>data-severity</code> and, inside a Popover, <code>data-state</code>.</p>
      <p>Change the visible count with <code>counter</code> and use <code>texts</code> to override the severity labels and tooltips. Include the visible count if you supply a whole accessible name with <code>aria-label</code>. Use <code>triggerId</code> when another element needs to refer to the button. The Popover owns the trigger’s expanded state, controls relationship and return focus.</p>
      <div className="mt-2"><MessageViewButton severity="critical" counter={1} classNames={{ root: "rounded-full", counter: "tabular-nums" }} texts={{ warning: "Review warning" }} /></div>
    </section>
  </div>
}

export default defineDemo({
  category: "Overlays", title: "MessageViewButton", order: 627,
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
