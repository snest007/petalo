import "@ui5/webcomponents/dist/Switch.js"
import "@ui5/webcomponents-icons/dist/accept.js"
import "@ui5/webcomponents-icons/dist/decline.js"
import "@ui5/webcomponents-icons/dist/less.js"

import { defineUi5, h } from "../fixture-types"
import set from "./switch"

export default defineUi5(set, ({ checked, design, textOn, textOff, disabled, readOnly, form, nameRef }) => {
  const control = h("ui5-switch", {
    checked,
    design: design === "graphical" ? "Graphical" : undefined,
    "text-on": textOn,
    "text-off": textOff,
    disabled,
    readonly: readOnly,
    "accessible-name": nameRef ? undefined : "Switch",
    "accessible-name-ref": nameRef ? "switch-reference-label" : undefined,
    required: form,
    name: form ? "sync" : undefined,
  })
  if (nameRef) return h("div", { style: "display:contents" }, h("span", { id: "switch-reference-label", hidden: true }, "Switch from reference"), control)
  return form ? h("form", { style: "display:contents" }, control) : control
})
