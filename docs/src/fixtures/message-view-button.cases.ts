// Neutral inputs for the Petalo and installed WCR renderers.
export type ButtonCase = {
  severity?: "none" | "negative" | "critical" | "positive" | "information"
  counter?: number
  disabled?: boolean
  tooltip?: string
  name?: string
  description?: string
  custom?: boolean
  popup?: boolean
}

export const buttonCases = {
  name: "message-view-button",
  reference: "wcr",
  cases: [
    { id: "message-view-button-default", props: {} },
    { id: "message-view-button-negative", props: { severity: "negative", counter: 2 } },
    { id: "message-view-button-critical", props: { severity: "critical", counter: 1 } },
    { id: "message-view-button-positive", props: { severity: "positive", counter: 12 } },
    { id: "message-view-button-information", props: { severity: "information", counter: 1234 } },
    { id: "message-view-button-none", props: { severity: "none", counter: 12 } },
    { id: "message-view-button-zero", props: { severity: "critical", counter: 0 } },
    { id: "message-view-button-disabled", props: { severity: "negative", counter: 2, disabled: true } },
    { id: "message-view-button-customise", props: { severity: "positive", counter: 4, custom: true, name: "Review confirmations", tooltip: "Confirmation messages", description: "From the latest save" } },
    { id: "message-view-button-overrides", props: { severity: "information", name: "Open status messages", tooltip: "Status messages" } },
    { id: "message-view-button-collapsed", props: { severity: "negative", counter: 3, popup: true } },
  ],
} satisfies { name: string; reference: "wcr"; cases: { id: string; props: ButtonCase }[] }
