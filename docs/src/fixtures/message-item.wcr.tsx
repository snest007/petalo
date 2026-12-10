import "@ui5/webcomponents-fiori/dist/Assets.js"
import "@ui5/webcomponents-icons/dist/alert.js"
import "@ui5/webcomponents-icons/dist/error.js"
import "@ui5/webcomponents-icons/dist/information.js"
import "@ui5/webcomponents-icons/dist/slim-arrow-right.js"
import "@ui5/webcomponents-icons/dist/sys-enter-2.js"
import { Link } from "@ui5/webcomponents-react/Link"
import { List } from "@ui5/webcomponents-react/List"
import { MessageItem } from "@ui5/webcomponents-react/MessageItem"
import { MessageView } from "@ui5/webcomponents-react/MessageView"
import type { MessageItemPropTypes } from "@ui5/webcomponents-react/MessageItem"
import { defineFixtures } from "../fixture-types"
import { messageDetails, messageFixture, messageInteractionLink, type MessageCase } from "./message-item.cases"

const severity: Record<NonNullable<MessageCase["severity"]>, NonNullable<MessageItemPropTypes["type"]>> = {
  none: "None", negative: "Negative", critical: "Critical", positive: "Positive", information: "Information",
}

function renderMessage({ title, titleHref, subtitle, count, severity: value, details, accessibleName, tooltip }: MessageCase) {
  return <MessageItem
    titleText={titleHref ? <Link href={titleHref} wrappingType="None">{title}</Link> : title}
    subtitleText={subtitle}
    counter={count}
    type={value && severity[value]}
    accessibleName={accessibleName}
    tooltip={tooltip}
  >{details}</MessageItem>
}

export default defineFixtures({
  ...messageFixture,
  react: ({ width, interactive, ...message }) => (
    <div data-message-fixture-host="" style={{ width: width ?? 280 }}>
      {interactive ? <MessageView showDetailsPageHeader>
        {renderMessage(message)}
        {renderMessage({ title: "No details" })}
        {renderMessage({ title: "Review order", titleHref: messageInteractionLink(), details: messageDetails })}
      </MessageView> : <List separators="Inner">{renderMessage(message)}</List>}
    </div>
  ),
})
