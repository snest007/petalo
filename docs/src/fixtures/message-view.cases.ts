export type SampleMessage = {
  messageId: string; severity: "negative" | "critical" | "positive" | "information" | "none"; title: string
  subtitle?: string; count?: number; groupName?: string; details?: string; titleHref?: string
}
export const messages = {
  capacity: { messageId: "capacity", severity: "critical", title: "Capacity needs review", groupName: "Delivery", details: "Review the available delivery capacity." },
  address: { messageId: "address", severity: "negative", title: "Check address", subtitle: "Billing address", count: 12, groupName: "Billing", details: "Enter the street for billing." },
  note: { messageId: "note", severity: "none", title: "Internal note" },
  saved: { messageId: "saved", severity: "positive", title: "Saved", groupName: "Billing" },
  date: { messageId: "date", severity: "information", title: "Dates are estimates", groupName: "Delivery" },
  destination: { messageId: "destination", severity: "negative", title: "Check address", subtitle: "Shipping address", count: 0, groupName: "Delivery", details: "Enter the street for shipping." },
  review: { messageId: "review", severity: "positive", title: "Review order", titleHref: "https://example.com/orders/4201", details: "The new delivery date is confirmed." },
} as const satisfies Record<string, SampleMessage>

export type MessageId = keyof typeof messages
export type MessageViewCase = {
  ids?: readonly MessageId[]
  grouped?: boolean
  filter?: "information" | "negative"
  detail?: MessageId
  returned?: boolean
  header?: boolean
  custom?: boolean
}
export const mixedIds: MessageId[] = ["capacity", "address", "note", "saved", "date", "destination"]
export const groupOrder: MessageId[] = ["note", "capacity", "date", "destination", "address", "saved"]
export const fixtureSize = { width: 360, height: 320 }
// Distinguish the two passive rows by name inside their named groups.
export const groupedRowNames: Partial<Record<MessageId, string>> = { date: "Delivery estimate", saved: "Billing saved" }

const cases: [string, MessageViewCase][] = [
  ["empty", { ids: [] }],
  ["single", { ids: ["address"], header: true }],
  ["single-severity", { ids: ["date", "note"] }],
  ["mixed", { header: true }],
  ["grouped", { grouped: true, header: true }],
  ["filtered", { filter: "information" }],
  ["detail", { detail: "address", header: true }],
  ["detail-no-header", { detail: "address" }],
  ["detail-link", { ids: ["review"], detail: "review", header: true }],
  ["returned", { filter: "negative", returned: true, header: true }],
  ["customise", { custom: true, filter: "negative", header: true }],
]

export const messageViewFixtures = {
  name: "message-view", reference: "wcr" as const,
  cases: cases.map(([id, props]) => ({ id: `message-view-${id}`, props })),
}
