import "@ui5/webcomponents/dist/RadioButton.js"

import { defineUi5, h } from "../fixture-types"
import { ui5State } from "./ui5-helpers"
import set from "./radio-group"

export default defineUi5(set, ({ checked, text, disabled, readOnly, valueState, nameRef, requiredGroup }) => {
  // UI5 RadioButtonGroup.js groups named native radios without creating a DOM
  // group. Supply the consumer's ARIA group to compare the same context.
  // Its wrapper must stay out of Tab order; the native radios own roving focus.
  const group = h("div", { role: "radiogroup", "aria-label": "Group", "aria-required": String(!!requiredGroup), tabindex: "-1", style: "display:flex;flex-direction:column;align-items:flex-start" })
  group.append(h("ui5-radio-button", {
    checked,
    text,
    disabled,
    readonly: readOnly,
    "value-state": ui5State(valueState),
    "accessible-name": text || nameRef ? undefined : "Radio",
    "accessible-name-ref": nameRef ? "radio-reference-label" : undefined,
    name: requiredGroup ? "delivery" : undefined,
    required: requiredGroup,
    value: "a",
  }))
  if (nameRef) return h("div", { style: "display:contents" }, h("span", { id: "radio-reference-label", hidden: true }, "Radio from reference"), group)
  if (requiredGroup) {
    group.append(h("ui5-radio-button", { text: "Pickup", name: "delivery", value: "b", disabled: true }),
      h("ui5-radio-button", { text: "Courier", name: "delivery", value: "c" }))
    return h("form", { style: "display:contents" }, group)
  }
  return group
})
