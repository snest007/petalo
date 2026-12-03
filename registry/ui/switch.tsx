// Portions derived from SAP's open-source UI5 projects (UI5 Web Components 2.28 / OpenUI5),
// © SAP SE or an SAP affiliate company and UI5 contributors, licensed under Apache-2.0.
// Modified by petalo: ported to React. SPDX-License-Identifier: Apache-2.0

import * as React from "react"
import { useFioriTexts } from "@/lib/fiori-locale"
import { Switch as SwitchPrimitive } from "radix-ui"

import { accept, decline, less } from "@/lib/fiori-icons"
import { cn } from "@/lib/utils"
import { Icon } from "@/components/ui/icon"

const switchTextDefaults = {
  on: "On", // SWITCH_ON
  off: "Off", // SWITCH_OFF
  readOnly: "Read Only", // ACC_STATE_READONLY
  valueMissing: "Please tick this box if you want to proceed.", // FORM_CHECKABLE_REQUIRED
}
const switchTextKeys = { on: "SWITCH_ON", off: "SWITCH_OFF", readOnly: "ACC_STATE_READONLY", valueMissing: "FORM_CHECKABLE_REQUIRED" }
type SwitchTexts = typeof switchTextDefaults

// UI5 getEffectiveDir/ItemNavigation follows the nearest DOM direction. CSS optimizers may
// lower :dir(rtl) to language selectors; data-dir preserves actual DOM direction.
function useHostDirection(owner: React.RefObject<HTMLElement | null>, explicit?: "ltr" | "rtl") {
  const [direction, setDirection] = React.useState<"ltr" | "rtl">("ltr")
  React.useLayoutEffect(() => {
    const node = owner.current
    if (!node) return
    const update = () => setDirection(getComputedStyle(node).direction === "rtl" ? "rtl" : "ltr")
    update()
    const observer = new MutationObserver(update)
    for (let ancestor: HTMLElement | null = node; ancestor; ancestor = ancestor.parentElement) {
      observer.observe(ancestor, { attributes: true, attributeFilter: ["dir", "style", "class"] })
    }
    return () => observer.disconnect()
  }, [owner])
  return explicit ?? direction
}

/**
 * @accessibility Native aria-label and aria-labelledby map UI5 accessibleName and accessibleNameRef to the switch button.
 * @accessibility Native aria-describedby can supply additional instructions. The switch exposes custom track text, with duplicate localized On/Off announcements suppressed.
 * @accessibility Space and Enter toggle. readOnly keeps a keyboard stop and adds the overridable readOnlyText description.
 */
type SwitchProps = Omit<React.ComponentProps<typeof SwitchPrimitive.Root>, "children"> & {
  /**
   * "textual" (default): shows `textOn`/`textOff`, or check/minus icons when neither is given.
   * "graphical": semantic positive/negative colors with accept/decline icons.
   */
  design?: "textual" | "graphical"
  /** Short text shown on the track while on (Fiori recommends ≤ 3 characters). */
  textOn?: string
  /** Short text shown on the track while off. */
  textOff?: string
  /** Focusable but can't be toggled. */
  readOnly?: boolean
  /** Screen-reader description while read-only. */
  readOnlyText?: string
  /** Localized state labels, read-only description and form validation message. */
  texts?: Partial<SwitchTexts>
}

// Mirrors ui5-switch (Horizon). Space and Enter toggle (native <button>).
function Switch({
  className,
  design = "textual",
  textOn,
  textOff,
  readOnly,
  readOnlyText: readOnlyTextProp,
  texts: textsProp,
  onClick,
  onCheckedChange,
  onKeyDown,
  onKeyUp,
  ref,
  "aria-describedby": ariaDescribedBy,
  ...props
}: SwitchProps) {
  const texts = useFioriTexts(switchTextDefaults, switchTextKeys, textsProp)
  const readOnlyText = readOnlyTextProp ?? texts.readOnly

  const changeTarget = React.useRef<HTMLButtonElement>(null)
  const cancelSpace = React.useRef(false)
  React.useImperativeHandle(ref, () => changeTarget.current!, [])
  React.useLayoutEffect(() => {
    // Radix SwitchBubbleInput follows the trigger and emits a click after synchronizing checked.
    // Switch.js/formValidityMessage supplies the native required-input message.
    const input = changeTarget.current?.nextElementSibling
    if (!(input instanceof HTMLInputElement) || input.type !== "checkbox" || input.getAttribute("aria-hidden") !== "true") return
    const update = () => input.setCustomValidity(input.validity.valueMissing ? texts.valueMissing : "")
    update()
    input.addEventListener("click", update)
    return () => input.removeEventListener("click", update)
  })
  const direction = useHostDirection(changeTarget)
  const descId = React.useId()
  const graphical = design === "graphical"
  const kind = graphical ? "graphical" : textOn || textOff ? "textual" : "no-label"
  // Switch.js/_textAriaHidden hides only labels that repeat the built-in role and checked state.
  const trackAriaHidden = kind !== "textual"
    || (textOn?.toLowerCase() === texts.on.toLowerCase() && textOff?.toLowerCase() === texts.off.toLowerCase())
  return (
    <SwitchPrimitive.Root
      ref={changeTarget}
      data-slot="switch"
      data-dir={direction}
      data-design={kind}
      data-readonly={readOnly ? "" : undefined}
      aria-readonly={readOnly || undefined}
      aria-describedby={cn(ariaDescribedBy, readOnly && descId) || undefined}
      className={cn("fiori-switch", className)}
      onKeyDown={(e) => {
        onKeyDown?.(e)
        if (e.key === " " && !e.repeat) cancelSpace.current = false
        // Switch.js/_onkeydown and _onkeyup cancel a held Space on Escape.
        if (e.key === "Escape" && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
          cancelSpace.current = true
        }
      }}
      onKeyUp={(e) => {
        onKeyUp?.(e)
        if (e.key === " " && cancelSpace.current) {
          cancelSpace.current = false
          e.preventDefault()
        }
      }}
      onClick={(e) => {
        onClick?.(e)
        if (readOnly) e.preventDefault() // vetoes Radix's toggle
      }}
      onCheckedChange={(checked) => {
        onCheckedChange?.(checked)
        // UI5 Switch.js/toggle emits change only after the user toggles.
        changeTarget.current?.dispatchEvent(new Event("fiori-control-change", { bubbles: true }))
      }}
      {...props}
    >
      <span className="fiori-switch__inner">
        <span className="fiori-switch__track">
          <span className="fiori-switch__slider">
            <span aria-hidden={trackAriaHidden || undefined} className="fiori-switch__text fiori-switch__text--on">
              {kind === "textual" ? textOn : <Icon icon={accept} className="fiori-switch__icon" />}
            </span>
            <span aria-hidden={trackAriaHidden || undefined} className="fiori-switch__text fiori-switch__text--off">
              {kind === "textual" ? textOff : <Icon icon={graphical ? decline : less} className="fiori-switch__icon" />}
            </span>
            <SwitchPrimitive.Thumb className="fiori-switch__handle" />
          </span>
        </span>
      </span>
      {readOnly && (
        <span id={descId} hidden>
          {readOnlyText}
        </span>
      )}
    </SwitchPrimitive.Root>
  )
}

export { Switch, type SwitchProps, type SwitchTexts }
