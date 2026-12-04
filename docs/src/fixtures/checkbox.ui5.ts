import "@ui5/webcomponents/dist/CheckBox.js"

import { defineUi5, h } from "../fixture-types"
import { ui5State } from "./ui5-helpers"
import set from "./checkbox"

export default defineUi5(set, ({ checked, text, disabled, readOnly, required, valueState, nameRef, form }) => {
  const control = h("ui5-checkbox", {
    checked: !!checked,
    indeterminate: checked === "indeterminate",
    text,
    disabled,
    readonly: readOnly,
    required,
    "value-state": ui5State(valueState),
    name: form ? "terms" : undefined,
    value: form ? "on" : undefined,
    "accessible-name": text || nameRef ? undefined : "Checkbox",
    "accessible-name-ref": nameRef ? "checkbox-reference-label" : undefined,
  })
  if (nameRef) return h("div", { style: "display:contents" }, h("span", { id: "checkbox-reference-label", hidden: true }, "Checkbox from reference"), control)
  return form ? h("form", { style: "display:contents" }, control) : control
})
