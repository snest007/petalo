import "@ui5/webcomponents/dist/NumericInput.js"
import { defineUi5, FIELD_WIDTH, h } from "../fixture-types"
import { ui5State } from "./ui5-helpers"
import { placeInPlace } from "./ui5-popup-in-place"
import set, { numericInputPopupFrame, numericInputPopupQuery } from "./numeric-input"

export default defineUi5(set, ({ value, min, max, step, precision, valueState, valueStateMessage, required, disabled, readOnly, rtl }) => {
  const field = h("ui5-numeric-input", {
    "accessible-name": "Order quantity", value: value?.toString(), min: min?.toString(), max: max?.toString(),
    step: step?.toString(), "value-precision": precision?.toString(), "value-state": ui5State(valueState),
    required, disabled, readonly: readOnly, dir: rtl ? "rtl" : undefined,
  }, ...(valueStateMessage ? [h("span", { slot: "valueStateMessage" }, valueStateMessage)] : []))
  field.style.width = "100%"
  const frame = h("div", { dir: rtl ? "rtl" : undefined }, field)
  frame.style.width = FIELD_WIDTH
  if (new URLSearchParams(location.search).has(numericInputPopupQuery)) {
    Object.assign(frame.style, numericInputPopupFrame, { position: "relative" })
    frame.addEventListener("pin-numeric-input-popup", () => {
      const input = field.shadowRoot?.querySelector("ui5-input")
      const popup = input?.shadowRoot?.querySelector<HTMLElement>("ui5-popover:popover-open")
      if (!popup) throw new Error("Focus NumericInput's textbox before pinning its popup")
      // Keep the position and width computed by the real open popup. Leaving
      // the browser top layer lets the normal fixture containment check see it.
      const bounds = popup.getBoundingClientRect()
      popup.hidePopover()
      // Chromium suppresses the contents of a closed [popover] even when the
      // fixture overrides its display. This capture still uses UI5's open state.
      popup.removeAttribute("popover")
      // NumericInput.css.js clips its host. The real popup escapes it in the
      // top layer, so lift that clip for the in-place screenshot only.
      field.style.overflow = "visible"
      placeInPlace(popup)
      popup.style.setProperty("position", "absolute", "important")
      popup.style.setProperty("width", `${bounds.width}px`, "important")
      const parent = popup.offsetParent!
      const origin = parent.getBoundingClientRect()
      popup.style.setProperty("inset", `${bounds.top - origin.top - parent.clientTop}px auto auto ${bounds.left - origin.left - parent.clientLeft}px`, "important")
    }, { once: true })
  }
  return frame
})
