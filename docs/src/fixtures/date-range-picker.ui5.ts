import "@ui5/webcomponents/dist/DateRangePicker.js"
import "@ui5/webcomponents-icons/dist/appointment-2.js"

import { defineUi5, FIELD_WIDTH, h } from "../fixture-types"
import { ui5State } from "./ui5-helpers"
import set, { dateRangePickerFixtureAria } from "./date-range-picker"

export default defineUi5(set, ({ value, valueState, disabled, readOnly }) => {
  const aria = dateRangePickerFixtureAria()
  const el = h("ui5-daterange-picker", {
    id: aria?.fieldId,
    "format-pattern": "MMM d, y", value, "value-state": ui5State(valueState), disabled, readonly: readOnly,
    "accessible-name": !aria ? "Date range" : aria.mode === "direct" ? aria.name : undefined,
    "accessible-name-ref": aria?.mode === "references" ? aria.nameId : undefined,
    "accessible-description": aria?.mode === "direct" ? aria.description : undefined,
    "accessible-description-ref": aria && aria.mode !== "direct" ? aria.descriptionId : undefined,
  })
  el.style.width = FIELD_WIDTH
  if (!aria || aria.mode === "direct") return el
  return h("div", {},
    aria.mode === "label"
      ? h("label", { for: aria.fieldId }, document.createTextNode(aria.name))
      : h("span", { hidden: true, id: aria.nameId }, document.createTextNode(aria.name)),
    h("span", { hidden: true, id: aria.descriptionId }, document.createTextNode(aria.description)),
    el,
  )
})
