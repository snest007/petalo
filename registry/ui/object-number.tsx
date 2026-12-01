// Portions derived from SAP's open-source UI5 projects (UI5 Web Components 2.28 / OpenUI5),
// © SAP SE or an SAP affiliate company and UI5 contributors, licensed under Apache-2.0.
// Modified by petalo: ported to React. SPDX-License-Identifier: Apache-2.0

import * as React from "react"
import { useFioriLocale, useFioriTexts } from "@/lib/fiori-locale"

import { formatNumber } from "@/lib/fiori-numbers"
import { cn } from "@/lib/utils"

// ObjectNumber after SAPUI5's sap.m.ObjectNumber (Horizon) and the Fiori guideline "Object Number". No UI5 Web
// Component exists: styles follow sap.m's compiled sap_horizon CSS with --sap* tokens.
// A number (bold when emphasized, the default) followed by its unit in the light font; colored by state.
// `inverted` draws a filled badge, `large` the 1.5rem header/KPI size. `active` makes it a button.
type ObjectNumberState = "none" | "negative" | "critical" | "positive" | "information"
type ObjectNumberTexts = Record<Exclude<ObjectNumberState, "none"> | "emphasized", string> & { none?: string }

/**
 * @accessibility Number, unit, emphasis and state name the active root button. Native aria-label names the root. External aria-labelledby references extend the active name or the inactive description.
 * @accessibility Active buttons support Tab, Enter and Space. Numeric inputs use the resolved locale. String and custom React content are rendered as provided.
 */
type ObjectNumberProps = React.ComponentProps<"span"> & {
  number: React.ReactNode
  locale?: string
  unit?: React.ReactNode
  state?: ObjectNumberState
  /** Bold number (default true, as in SAPUI5). */
  emphasized?: boolean
  inverted?: boolean
  large?: boolean
  active?: boolean
  textAlign?: "start" | "end" | "center"
  /** Hidden text announcing the state; `null` turns it off. */
  stateAnnouncementText?: string | null
  /** SAP-keyed emphasis and state announcements. stateAnnouncementText takes precedence for the state. */
  texts?: Partial<ObjectNumberTexts>
}

const defaultTexts: ObjectNumberTexts = {
  negative: "Value State Error", // OpenUI5 OBJECTNUMBER_ARIA_VALUE_STATE_ERROR
  critical: "Value State Warning", // OpenUI5 OBJECTNUMBER_ARIA_VALUE_STATE_WARNING
  positive: "Value State Success", // OpenUI5 OBJECTNUMBER_ARIA_VALUE_STATE_SUCCESS
  information: "Value State Information", // OpenUI5 OBJECTNUMBER_ARIA_VALUE_STATE_INFORMATION
  emphasized: "Emphasized", // OpenUI5 OBJECTNUMBER_EMPHASIZED
}

function ObjectNumber({
  number,
  locale: localeProp,
  unit,
  state = "none",
  emphasized = true,
  inverted,
  large,
  active,
  textAlign,
  stateAnnouncementText,
  texts,
  className,
  style,
  onKeyDown,
  onKeyUp,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  ...props
}: ObjectNumberProps) {
  const resolvedTexts = useFioriTexts(defaultTexts, textKeys, texts, localeProp)
  const id = React.useId()
  const { locale, localized } = useFioriLocale(localeProp)
  const shownNumber = typeof number === "number" && localized ? formatNumber(number, locale) : number
  const hasNumber = number != null && number !== ""
  const hasUnit = unit != null && unit !== ""
  const isActive = !!active && [number, unit].some(value => typeof value === "string" ? !!value.trim() : value != null && value !== false)
  const announcement = stateAnnouncementText === undefined ? state === "none" ? undefined : resolvedTexts[state] : stateAnnouncementText
  // ObjectNumberRenderer.render uses external labels and the element's own text
  // as the button name. For an inactive display those same IDs describe it.
  const externalAndSelf = labelledBy && [
    labelledBy, hasNumber && `${id}-number`, hasUnit && `${id}-unit`,
    hasNumber && emphasized && `${id}-emphasized`, hasNumber && announcement && `${id}-state`,
  ].filter(Boolean).join(" ")
  return (
    <span
      data-slot="object-number"
      data-state={state}
      data-emphasized={emphasized ? "" : undefined}
      data-inverted={inverted ? "" : undefined}
      data-large={large ? "" : undefined}
      data-active={isActive ? "" : undefined}
      role={isActive ? "button" : undefined}
      tabIndex={isActive ? 0 : undefined}
      aria-labelledby={isActive ? externalAndSelf : undefined}
      aria-describedby={[describedBy, !isActive && externalAndSelf].filter(Boolean).join(" ") || undefined}
      className={cn("fiori-object-number", className)}
      style={textAlign ? { textAlign, ...style } : style}
      onKeyDown={(e) => {
        onKeyDown?.(e)
        if (!isActive || e.defaultPrevented) return
        if (e.key === "Enter") {
          e.preventDefault()
          e.currentTarget.click()
        } else if (e.key === " ") e.preventDefault()
      }}
      onKeyUp={(e) => {
        onKeyUp?.(e)
        if (isActive && !e.defaultPrevented && e.key === " ") e.currentTarget.click()
      }}
      {...props}
    >
      <span className="fiori-object-number__inner">
        {/* OpenUI5 ObjectNumberRenderer.renderText adds _getSpaceSeparator in the number span. */}
        <span id={`${id}-number`} className="fiori-object-number__text">{shownNumber}{hasUnit ? " " : null}</span>
        {hasUnit && <span id={`${id}-unit`} className="fiori-object-number__unit">{unit}</span>}
      </span>
      {hasNumber && emphasized && <span id={`${id}-emphasized`} className="sr-only">{resolvedTexts.emphasized}</span>}
      {announcement && <span id={`${id}-state`} className="sr-only">{announcement}</span>}
    </span>
  )
}

export { ObjectNumber, type ObjectNumberProps, type ObjectNumberState, type ObjectNumberTexts }

const textKeys = {
  negative: "OBJECTNUMBER_ARIA_VALUE_STATE_ERROR",
  critical: "OBJECTNUMBER_ARIA_VALUE_STATE_WARNING",
  positive: "OBJECTNUMBER_ARIA_VALUE_STATE_SUCCESS",
  information: "OBJECTNUMBER_ARIA_VALUE_STATE_INFORMATION",
  emphasized: "OBJECTNUMBER_EMPHASIZED",
} as const
