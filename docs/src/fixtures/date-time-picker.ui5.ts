import "@ui5/webcomponents/dist/DateTimePicker.js"
import "@ui5/webcomponents-icons/dist/date-time.js"
import "@ui5/webcomponents-icons/dist/slim-arrow-left.js"
import "@ui5/webcomponents-icons/dist/slim-arrow-right.js"

import { defineUi5, FIELD_WIDTH, h } from "../fixture-types"
import { ui5State } from "./ui5-helpers"
import set, { dateTimePickerFixtureAria } from "./date-time-picker"
import { showPickerPopoverInPlace } from "./ui5-picker-popover"

export default defineUi5(set, ({ value, valueState, disabled, readOnly, popover, pattern }) => {
  const aria = dateTimePickerFixtureAria()
  const el = h("ui5-datetime-picker", {
    "format-pattern": pattern ?? "MMM d, y, h:mm:ss a",
    "primary-calendar-type": "Gregorian",
    value,
    id: aria?.fieldId,
    "accessible-name": aria ? aria.mode === "direct" ? aria.name : undefined : popover ? undefined : "Date and time",
    "accessible-name-ref": aria?.mode === "references" ? aria.nameId : undefined,
    "accessible-description": aria?.mode === "direct" ? aria.description : undefined,
    "accessible-description-ref": aria && aria.mode !== "direct" ? aria.descriptionId : undefined,
    "value-state": ui5State(valueState),
    disabled,
    readonly: readOnly,
  })
  // Closed, the picker's popover shows the value's day and time (opening would preview the same).
  if (popover) return showPickerPopoverInPlace(el)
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
