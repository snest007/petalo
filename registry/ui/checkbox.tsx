// Portions derived from SAP's open-source UI5 projects (UI5 Web Components 2.28 / OpenUI5),
// © SAP SE or an SAP affiliate company and UI5 contributors, licensed under Apache-2.0.
// Modified by petalo: ported to React. SPDX-License-Identifier: Apache-2.0

import * as React from "react"
import { Checkbox as CheckboxPrimitive } from "radix-ui"

import { accept } from "@/lib/fiori-icons"
import { useFioriTexts } from "@/lib/fiori-locale"
import { cn } from "@/lib/utils"
import { Icon } from "@/components/ui/icon"
import { useValueStateTexts, type InputTexts, type ValueState } from "@/components/ui/input"

const checkboxTextDefaults = {
  valueMissing: "Please tick this box if you want to proceed.", // FORM_CHECKABLE_REQUIRED
}
const checkboxTextKeys = { valueMissing: "FORM_CHECKABLE_REQUIRED" }
type CheckboxTexts = typeof checkboxTextDefaults & Pick<InputTexts, "negative" | "critical" | "positive">

/**
 * @accessibility Native aria-label and aria-labelledby map UI5 accessibleName and accessibleNameRef to the checkbox. Inline text supplies its fallback label. Native aria-describedby can supply additional instructions.
 * @accessibility Space or Enter toggle; an indeterminate checkbox becomes checked. readOnly remains focusable. valueStateText overrides the hidden validation description.
 */
type CheckboxProps = Omit<React.ComponentProps<typeof CheckboxPrimitive.Root>, "children"> & {
  /** Label text rendered inside the control (ui5-checkbox `text`); clicking it toggles the box. */
  text?: React.ReactNode
  valueState?: ValueState
  /** Screen-reader text for the value state; defaults to SAP's standard text. */
  valueStateText?: string
  /** Overrides the value-state and native form validation messages. */
  texts?: Partial<CheckboxTexts>
  /** Focusable and announced, but the value can't be changed. */
  readOnly?: boolean
  /** Truncate the label to one line instead of wrapping (ui5 `wrapping-type="None"`). */
  truncate?: boolean
}

// Mirrors ui5-checkbox (Horizon). Space and Enter toggle; an indeterminate box becomes checked.
// Styles live in registry/styles/components/checkbox.css (stateful selectors on data-* attributes).
function Checkbox({
  className,
  text,
  valueState = "none",
  valueStateText,
  texts: textsProp,
  readOnly,
  required,
  disabled,
  truncate,
  onClick,
  onKeyDown,
  ref,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ...props
}: CheckboxProps) {
  const valueStateTexts = useValueStateTexts(textsProp)
  const texts = useFioriTexts(checkboxTextDefaults, checkboxTextKeys, textsProp)
  const owner = React.useRef<HTMLButtonElement>(null)
  React.useImperativeHandle(ref, () => owner.current!, [])
  React.useLayoutEffect(() => {
    // Radix CheckboxBubbleInput follows its trigger and emits a click after synchronizing checked.
    // CheckBox.js/formValidityMessage supplies the native required-input message.
    const input = owner.current?.nextElementSibling
    if (!(input instanceof HTMLInputElement) || input.type !== "checkbox" || input.getAttribute("aria-hidden") !== "true") return
    const update = () => input.setCustomValidity(input.validity.valueMissing ? texts.valueMissing : "")
    update()
    input.addEventListener("click", update)
    return () => input.removeEventListener("click", update)
  })

  const labelId = React.useId()
  const descId = React.useId()
  const hasState = valueState !== "none"
  // CheckBox.js/valueStateText leaves Information silent unless the caller provides text.
  const description = valueStateText ?? (valueState !== "none" && valueState !== "information" ? valueStateTexts[valueState] : undefined)
  return (
    <CheckboxPrimitive.Root
      ref={owner}
      data-slot="checkbox"
      data-text={text ? "" : undefined}
      data-value-state={hasState ? valueState : undefined}
      data-readonly={readOnly ? "" : undefined}
      data-truncate={truncate ? "" : undefined}
      disabled={disabled}
      required={required}
      aria-readonly={readOnly || undefined}
      aria-invalid={valueState === "negative" || undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy ?? (!ariaLabel && text ? labelId : undefined)}
      aria-describedby={cn(ariaDescribedBy, hasState && descId) || undefined}
      className={cn("fiori-checkbox", className)}
      onClick={(e) => {
        onClick?.(e)
        if (readOnly) e.preventDefault() // vetoes Radix's toggle
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e)
        // CheckBox.js/_onkeydown uses Keys.js/isEnter, which excludes modifiers.
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
        if (!e.defaultPrevented && e.key === "Enter" && !readOnly && !disabled) {
          e.preventDefault()
          e.currentTarget.click()
        }
      }}
      {...props}
    >
      <span className="fiori-checkbox__inner">
        <Icon icon={accept} className="fiori-checkbox__icon size-(--fiori-checkbox-icon-size)" />
      </span>
      {text && (
        <span id={labelId} className={cn("fiori-checkbox__label", truncate && "whitespace-nowrap")}>
          <span className={cn("fiori-checkbox__label-text", truncate && "min-w-0 overflow-hidden text-ellipsis")}>{text}</span>
          {required && <span aria-hidden className="fiori-checkbox__required" />}
        </span>
      )}
      {/* CheckBoxTemplate.js uses clipped, referenced text in the accessible tree. */}
      {hasState && (
        <span id={descId} className="sr-only text-[0]" hidden={!description}>
          {description}
        </span>
      )}
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox, type CheckboxProps, type CheckboxTexts }
