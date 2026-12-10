import "@ui5/webcomponents-fiori/dist/Assets.js"
import "@ui5/webcomponents-icons/dist/alert.js"
import "@ui5/webcomponents-icons/dist/error.js"
import "@ui5/webcomponents-icons/dist/information.js"
import "@ui5/webcomponents-icons/dist/sys-enter-2.js"

import { MessageViewButton } from "@ui5/webcomponents-react/MessageViewButton"
import { defineFixtures } from "../fixture-types"
import { buttonCases, type ButtonCase } from "./message-view-button.cases"

const types = { none: "None", negative: "Negative", critical: "Critical", positive: "Positive", information: "Information" } as const

export default defineFixtures<ButtonCase>({
  ...buttonCases,
  react: ({ severity, counter, disabled, tooltip, name, description, custom, popup }) => <MessageViewButton
    type={severity && types[severity]} counter={counter} disabled={disabled} tooltip={tooltip}
    accessibleName={custom ? `${counter} ${name}` : name} accessibleDescription={description}
    accessibilityAttributes={popup ? { expanded: "false", hasPopup: "dialog" } : undefined} />,
})
