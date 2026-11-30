import "@ui5/webcomponents/dist/DatePicker.js"
import "@ui5/webcomponents-icons/dist/appointment-2.js"
import "@ui5/webcomponents-icons/dist/error.js"
import "@ui5/webcomponents-icons/dist/slim-arrow-left.js"
import "@ui5/webcomponents-icons/dist/slim-arrow-right.js"

import { defineUi5, FIELD_WIDTH, h } from "../fixture-types"
import { ui5State } from "./ui5-helpers"
import set, { datePickerFixtureAria, datePickerFixtureMessage } from "./date-picker"
import { showPickerPopoverInPlace } from "./ui5-picker-popover"

export default defineUi5(set, ({ value, placeholder, valueState, disabled, readOnly, popover, pattern }) => {
  const aria = datePickerFixtureAria()
  const query = new URLSearchParams(location.search)
  const minimum = value === "Mar 12, 2024" && query.has("date-picker-focus-min")
  const el = h("ui5-date-picker", {
    id: aria?.associated ? aria.fieldId : undefined,
    "format-pattern": pattern ?? "MMM d, y",
    "primary-calendar-type": "Gregorian",
    value,
    "min-date": minimum ? value : undefined,
    placeholder,
    "value-state": ui5State(valueState),
    disabled,
    readonly: readOnly,
    "accessible-name": aria?.associated ? undefined : aria && !aria.references ? aria.name : aria || !popover ? "Date" : undefined,
    "accessible-name-ref": aria?.references ? aria.nameId : undefined,
    "accessible-description": aria && !aria.descriptionRef ? aria.description : undefined,
    "accessible-description-ref": aria?.descriptionRef ? aria.descriptionId : undefined,
  })
  if (popover) return showPickerPopoverInPlace(el)
  const message = datePickerFixtureMessage()
  if (message) {
    const link = query.get("date-picker-live-message") === "link"
    el.append(h(link ? "a" : "span", { slot: "valueStateMessage", href: link ? "#date-format-help" : undefined }, document.createTextNode(message)))
  }
  el.style.width = FIELD_WIDTH
  if (aria?.associated) return h("div", {},
    h("label", { id: aria.nameId, for: aria.fieldId }, document.createTextNode(aria.name)),
    el,
  )
  if (aria?.descriptionRef) return h("div", {},
    ...(aria.references ? [h("span", { hidden: true, id: aria.nameId }, document.createTextNode(aria.name))] : []),
    h("span", { hidden: true, id: aria.descriptionId }, document.createTextNode(aria.description)),
    el,
  )
  return el
})
