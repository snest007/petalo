import * as React from "react"
import { List } from "@/components/ui/list"
import { MessageItem, type MessageItemSelection } from "@/components/ui/message-item"
import { FioriLocaleProvider } from "@/lib/fiori-locale"
import ar from "../../../registry/i18n/ar"
import de from "../../../registry/i18n/de"
import zh from "../../../registry/i18n/zh-CN"
import { defineFixtures, readPageOptions } from "../fixture-types"
import { messageDetails, messageFixture, messageInteractionLink, type MessageCase } from "./message-item.cases"

export function MessageItemExample({ width, interactive, custom, accessibleName, ...message }: MessageCase) {
  const [selection, setSelection] = React.useState<MessageItemSelection>()
  const [activations, setActivations] = React.useState(0)
  function select(next: MessageItemSelection) {
    if (!interactive) return
    setSelection(next)
    setActivations(previous => previous + 1)
  }
  const hostile = custom ? {
    id: "foreign-message-row", role: "button", tabIndex: 7,
    "aria-selected": true, "aria-hidden": true, "aria-labelledby": "foreign-name",
    "data-nav-key": "foreign", "data-li-selection": "", "data-li-Selection": "",
    "data-supplier-id": "supplier-42",
  } : {}
  return (
    <div data-message-fixture-host="" style={{ width: width ?? 280 }}>
      <List separators="inner">
        <MessageItem {...message} {...hostile} messageId="purchase-order-a" groupName="Purchasing" onMessageSelect={select}
          className={custom ? "supplier-message" : undefined}
          classNames={custom ? { title: "supplier-message-title" } : undefined}
          aria-label={accessibleName}
          texts={new URLSearchParams(location.search).has("message-text-override") ? { counter: "Affected entries", hasDetails: "Review details" } : undefined} />
        {interactive && <>
          <MessageItem messageId="purchase-order-b" title="No details" onMessageSelect={select} />
          <MessageItem messageId="purchase-order-c" title="Review order" titleHref={messageInteractionLink()} details={messageDetails} onMessageSelect={select} />
        </>}
      </List>
      {selection && <output data-message-selection="" data-count={activations} data-source={selection.source} data-id={selection.messageId}>
        {selection.title}{selection.details && <>. {selection.details}</>}
      </output>}
    </div>
  )
}

const packs = { "de-DE": de, "zh-CN": zh, "ar-EG": ar }
export default defineFixtures({
  ...messageFixture,
  a11yDiffGroups: [
    {
      "cases": [
        "message-item-negative", "message-item-critical", "message-item-positive", "message-item-information",
        "message-item-none", "message-item-overflow", "message-item-link", "message-item-link-overflow",
        "message-item-named", "message-item-customise"
      ],
      "diff": {
        "ignore": [
          "/ours/ax/0/children/0/children/1/children/0/children/0",
          "/ours/ax/0/children/0/children/1/children/0/children/1",
          "/ours/ax/0/children/0/children/1/children/0/children/2",
          "/ui5/ax/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0/children/1/children/0"
        ],
        "reason": "ListTemplate.js, ListItemTemplate.js and ListItemCustomTemplate.js add inert host, scroll and slot wrappers. Petalo ListItemRoot wraps its content and label references. Unwrap only the listed unnamed state-free generic nodes, preserving both focus guards and all named text, roles, ARIA relations and states."
      }
    },
    {
      "cases": ["message-item-interactive"],
      "diff": {
        "ignore": [
          "/ours/ax/0/children/0/children/1/children/0/children/0",
          "/ours/ax/0/children/0/children/1/children/0/children/1",
          "/ours/ax/0/children/0/children/1/children/0/children/2",
          "/ours/ax/0/children/0/children/1/children/1/children/0",
          "/ours/ax/0/children/0/children/1/children/1/children/1",
          "/ours/ax/0/children/0/children/1/children/1/children/2",
          "/ours/ax/0/children/0/children/1/children/2/children/0",
          "/ours/ax/0/children/0/children/1/children/2/children/1",
          "/ours/ax/0/children/0/children/1/children/2/children/2",
          "/ui5/ax/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0/children/0/children/1/children/0",
          "/ui5/ax/0/children/0/children/0/children/0/children/0/children/1/children/1",
          "/ui5/ax/0/children/0/children/0/children/0/children/0/children/1/children/2"
        ],
        "reason": "The interactive reference also mounts WCR MessageView's list pane. The listed unnamed state-free generic wrappers are its pane and the same List and ListItem wrappers as in the standalone pair. Keep both focus guards and all named text, roles, ARIA relations and states."
      }
    }
  ],
  react: props => {
    const { locale, dir } = readPageOptions()
    const pack = packs[locale as keyof typeof packs]
    const content = <MessageItemExample {...props} />
    return pack ? <FioriLocaleProvider locale={locale} dir={dir} texts={pack}>{content}</FioriLocaleProvider> : content
  },
})
