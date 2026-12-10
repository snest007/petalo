import type { FixtureCase } from "../fixture-types"

export type MessageCase = {
  severity?: "none" | "negative" | "critical" | "positive" | "information"
  title: string
  subtitle?: string
  count?: number
  details?: string
  titleHref?: string
  width?: number
  custom?: boolean
  interactive?: boolean
  accessibleName?: string
  tooltip?: string
}

export const messageTitle = "Delivery schedule needs a second approval"
export const messageDetails = "Choose a delivery date within the approved window."
export const messageLink = "/purchase-order"

// The interactive test uses a real same-document navigation. The static tree
// pairs use the same absolute URL on both fixture pages.
export function messageInteractionLink() {
  return new URLSearchParams(location.search).has("message-link-local") ? "#purchase-order" : messageLink
}
export const messageCases: FixtureCase<MessageCase>[] = [
  { id: "message-item-negative", props: { title: "Delivery date is invalid", subtitle: "Purchase order 4201", count: 0, details: messageDetails } },
  { id: "message-item-critical", props: { severity: "critical", title: "Missing supplier contact", count: 1234, details: "Enter a contact before sending." } },
  { id: "message-item-positive", props: { severity: "positive", title: "Purchase order saved", subtitle: "Purchase order 4202" } },
  { id: "message-item-information", props: { severity: "information", title: "Changes are pending", count: 2 } },
  { id: "message-item-none", props: { severity: "none", title: "Draft available" } },
  { id: "message-item-overflow", props: { title: messageTitle, width: 190 } },
  { id: "message-item-link", props: { title: "Review the purchase order", titleHref: messageLink, details: messageDetails, width: 205 } },
  { id: "message-item-link-overflow", props: { title: messageTitle, titleHref: messageLink, width: 205 } },
  { id: "message-item-named", props: {
    title: "Payment needs review", details: "Review the proposed payment.", count: 1,
    accessibleName: "Payment review requested", tooltip: "Review the payment details",
  } },
  { id: "message-item-customise", props: { title: "Review the supplier", titleHref: messageLink, details: "Supplier details", custom: true } },
  { id: "message-item-interactive", props: { title: messageTitle, interactive: true, width: 500 } },
]

export const messageFixture = { name: "message-item", reference: "wcr" as const, cases: messageCases }
