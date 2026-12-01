// Portions derived from SAP's open-source UI5 projects (UI5 Web Components 2.28 / OpenUI5),
// © SAP SE or an SAP affiliate company and UI5 contributors, licensed under Apache-2.0.
// Modified by petalo: ported to React. SPDX-License-Identifier: Apache-2.0

export type CustomAnnouncementTexts = {
  required: string
  disabled: string
  readonly: string
  empty: string
  singleControl: string
  multipleControls: string
  buttonType: string
  linkType: string
  checkboxType?: string
  checkboxChecked?: string
  checkboxNotChecked?: string
  iconImage?: string
  iconInteractive?: string
}

const TAB_STOP =
  'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export type CustomAccessibilityInfo = {
  type?: string; description?: string; required?: boolean; disabled?: boolean; readonly?: boolean; children?: Node[]
}
/** Port CustomAnnouncement.js:getCustomAnnouncement. Custom DOM hosts can expose
 * accessibilityInfo, or data-ui5-acc-text, exactly as native custom content does.
 */
export function getCustomAnnouncement(element: Node | null, texts: CustomAnnouncementTexts, options: { lessDetails?: boolean; rootInfo?: CustomAccessibilityInfo } = {}, root = true): string {
  if (!element) return ""
  if (element.nodeType === Node.TEXT_NODE) return element.textContent?.trim() ?? ""
  if (element instanceof SVGElement && element.dataset.slot === "icon") {
    if (element.ariaHidden === "true" || !element.checkVisibility()) return root ? texts.empty : ""
    // Icon.js:accessibilityInfo reports the localized type and accessible name
    // only in Image and Interactive modes. An ordinary decorative SVG stays silent.
    const role = element.getAttribute("role")
    const type = role === "img" ? texts.iconImage ?? "Image" : role === "button" ? texts.iconInteractive ?? "Button" : ""
    return type ? [type, element.getAttribute("aria-label")].filter(Boolean).join(" ") : ""
  }
  if (!(element instanceof HTMLElement)) return ""
  if (element.hasAttribute("data-ui5-acc-text")) return element.getAttribute("data-ui5-acc-text") ?? ""
  if (element.ariaHidden === "true" || !(element.checkVisibility() || getComputedStyle(element).display === "contents")) return root ? texts.empty : ""
  const supplied = options.rootInfo ?? (element as HTMLElement & { accessibilityInfo?: CustomAccessibilityInfo }).accessibilityInfo
  // Button.js:accessibilityInfo supplies its type, disabled state and text slot.
  // Native HTML alone has no such hook; recognize the owning Fiori Button host.
  let info = supplied
  if (!info && element.dataset.slot === "button") {
    info = {
      type: element.getAttribute("role") === "link" ? texts.linkType : texts.buttonType, disabled: (element as HTMLButtonElement).disabled,
      description: element.getAttribute("aria-description") ?? undefined,
      children: [...element.childNodes],
    }
  }
  if (!info && element.dataset.slot === "checkbox") {
    // CheckBox.js:accessibilityInfo names its visible text and checked state.
    // Its explicit accessibleName continues to name the child control itself.
    const label = element.querySelector(".fiori-checkbox__label-text")?.textContent
    const state = element.getAttribute("aria-checked") === "true"
      ? texts.checkboxChecked ?? "Checked"
      : texts.checkboxNotChecked ?? "Not checked"
    info = {
      type: texts.checkboxType ?? "Checkbox",
      description: [label, state].filter(Boolean).join(" "),
      required: element.getAttribute("aria-required") === "true",
      disabled: (element as HTMLButtonElement).disabled || element.getAttribute("aria-disabled") === "true",
      readonly: element.getAttribute("aria-readonly") === "true",
    }
  }
  const parts: string[] = []
  if (info?.type) parts.push(info.type)
  if (info?.description) parts.push(info.description)
  if (!options.lessDetails) {
    if (info?.required) parts.push(texts.required)
    if (info?.disabled) parts.push(texts.disabled)
    if (info?.readonly) parts.push(texts.readonly)
  }
  const children = info ? info.children ?? [] : (element.localName === "slot" ? (element as HTMLSlotElement).assignedNodes({ flatten: true }) : [...(element.shadowRoot?.childNodes ?? element.childNodes)])
  for (const child of children) {
    const description = getCustomAnnouncement(child, texts, { lessDetails: options.lessDetails }, false)
    if (description) parts.push(description)
  }
  if (root && (!parts.length || !options.lessDetails)) {
    const tabbables = [...element.querySelectorAll<HTMLElement>(TAB_STOP)].filter((node) => node.checkVisibility() && node.ariaHidden !== "true" && node.getAttribute("tabindex") !== "-1")
    const tail = tabbables.length === 1 ? texts.singleControl : tabbables.length > 1 ? texts.multipleControls : !parts.length ? texts.empty : ""
    if (tail) { if (parts.length) parts.push("."); parts.push(tail) }
  }
  return parts.join(" ").trim()
}

