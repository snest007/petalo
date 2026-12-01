// Portions derived from SAP's open-source UI5 projects (UI5 Web Components 2.28 / OpenUI5),
// © SAP SE or an SAP affiliate company and UI5 contributors, licensed under Apache-2.0.
// Modified by petalo: ported to React. SPDX-License-Identifier: Apache-2.0

import * as React from "react"
import { useFioriTexts, type FioriTranslator } from "@/lib/fiori-locale"

import type { FioriIconData } from "@/lib/fiori-icons"
import { cn } from "@/lib/utils"
import { Icon } from "@/components/ui/icon"

// ObjectStatus after SAPUI5's sap.m.ObjectStatus (Horizon) and the Fiori guideline "Object Status". There is no
// UI5 Web Component for it: styles follow sap.m's compiled sap_horizon CSS, values are --sap* theme tokens.
// - Plain: optional label ("Title:") in the label color, then icon + text in the semantic color.
// - Inverted: icon + text in a filled badge (bold, small font) with the semantic button colors.
// - Large: 1.5rem light text (header facets / KPIs).
// - Active: the status becomes a button (underlined text; Enter / Space press it).
// States use the shared names (none | negative | critical | positive | information) plus SAP's indication
// colors 1–10 (indication1 … indication10). The state is announced through a visually hidden text.
type ObjectStatusState =
  | "none"
  | "negative"
  | "critical"
  | "positive"
  | "information"
  | `indication${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10}`

type ObjectStatusTexts = Record<Exclude<ObjectStatusState, "none"> | "status" | "activeStatus" | "icon" | "colon", string> & { none?: string }

/**
 * @accessibility Native ARIA reaches the root. The active root owns the button role, title, text, icon-only name and localized state. aria-labelledby adds external names before the owned content.
 * @accessibility Tab reaches the active status; Enter and Space invoke the press callback. The visible title stays outside the pointer target.
 */
type ObjectStatusProps = Omit<React.ComponentProps<"span">, "title"> & {
  /** Label before the text, rendered with a colon ("Status:"). */
  title?: React.ReactNode
  text?: React.ReactNode
  icon?: FioriIconData
  state?: ObjectStatusState
  /** Filled badge look. */
  inverted?: boolean
  /** Large text (header KPIs). */
  large?: boolean
  /** Renders the status as a button with link styling. */
  active?: boolean
  /** Override the hidden state text. Pass null to omit the state announcement. */
  stateAnnouncementText?: string | null
  /** SAP-keyed status, icon and state texts. stateAnnouncementText and iconLabel take precedence. */
  texts?: Partial<ObjectStatusTexts>
  /** Accessible name for an icon-only status. */
  iconLabel?: string
}

const defaultTexts: ObjectStatusTexts = {
  negative: "Invalid entry", // OpenUI5 VALUE_STATE_ERROR
  critical: "Warning issued", // OpenUI5 VALUE_STATE_WARNING
  positive: "Entry successfully validated", // OpenUI5 VALUE_STATE_SUCCESS
  information: "Informative entry", // OpenUI5 VALUE_STATE_INFORMATION
  indication1: "Indication Color 1", // OpenUI5 INDICATION_STATE_INDICATION01
  indication2: "Indication Color 2", // OpenUI5 INDICATION_STATE_INDICATION02
  indication3: "Indication Color 3", // OpenUI5 INDICATION_STATE_INDICATION03
  indication4: "Indication Color 4", // OpenUI5 INDICATION_STATE_INDICATION04
  indication5: "Indication Color 5", // OpenUI5 INDICATION_STATE_INDICATION05
  indication6: "Indication Color 6", // OpenUI5 INDICATION_STATE_INDICATION06
  indication7: "Indication Color 7", // OpenUI5 INDICATION_STATE_INDICATION07
  indication8: "Indication Color 8", // OpenUI5 INDICATION_STATE_INDICATION08
  indication9: "Indication Color 9", // OpenUI5 INDICATION_STATE_INDICATION09
  indication10: "Indication Color 10", // OpenUI5 INDICATION_STATE_INDICATION10
  status: "Object Status", // OpenUI5 OBJECT_STATUS
  activeStatus: "Object Status Button", // OpenUI5 OBJECT_STATUS_ACTIVE
  icon: "Status Icon", // OpenUI5 sap.m/messagebundle_en.properties: OBJECT_STATUS_ICON
  colon: ":", // OpenUI5 LABEL_COLON
  none: "", // ObjectStatus.js:_getStateText has no default for None.
}

function ObjectStatus({
  title,
  text,
  icon,
  state = "none",
  inverted,
  large,
  active,
  stateAnnouncementText,
  texts,
  iconLabel,
  className,
  onClick,
  onBlur,
  onKeyDown,
  onKeyUp,
  "aria-labelledby": labelledBy,
  ...props
}: ObjectStatusProps) {
  const resolvedTexts = useFioriTexts(defaultTexts, textKeys, texts)
  const id = React.useId()
  const spacePressed = React.useRef(false)
  const hasTitle = title != null && typeof title !== "boolean" && title !== ""
  const hasText = text != null && typeof text !== "boolean" && text !== ""
  // ObjectStatus.js:_isActive and _isEmpty check trimmed string content.
  const hasStatusContent = !!icon || (hasText && (typeof text !== "string" || text.trim() !== ""))
  const isActive = !!active && hasStatusContent
  const isEmpty = !(hasStatusContent || (hasTitle && (typeof title !== "string" || title.trim() !== "")))
  const announcement = !isEmpty && (stateAnnouncementText === undefined ? resolvedTexts[state] : stateAnnouncementText)
  // ObjectStatusRenderer.render puts the role and name on the control.
  // ObjectStatus.js:_generateSelfLabellingIds appends the owned text targets.
  const name = isActive && labelledBy ? [
    labelledBy, hasTitle && `${id}-title`, hasText && `${id}-text`,
    icon && !hasText && `${id}-icon`, state !== "none" && announcement && `${id}-state`,
  ].filter(Boolean).join(" ") : labelledBy
  const content = (
    <span className="fiori-object-status__wrapper">
      {icon && (
        <span className={cn("fiori-object-status__icon", !hasText && "fiori-object-status__icon--only")}>
          <Icon id={`${id}-icon`} icon={icon} label={!hasText ? iconLabel ?? resolvedTexts.icon : undefined} />
        </span>
      )}
      {hasText && <span id={`${id}-text`} className="fiori-object-status__text">{text}</span>}
    </span>
  )
  return (
    <span
      data-slot="object-status"
      data-state={state}
      data-inverted={inverted ? "" : undefined}
      data-large={large ? "" : undefined}
      data-active={isActive ? "" : undefined}
      role={isActive ? "button" : undefined}
      tabIndex={isActive ? 0 : undefined}
      aria-roledescription={isActive ? resolvedTexts.activeStatus : undefined}
      className={cn("fiori-object-status", className)}
      {...props}
      aria-labelledby={name}
      onClick={isActive ? (event) => {
        // ObjectStatus.js:_isClickable excludes the visible title.
        if (!(event.target as Element).closest(".fiori-object-status__title")) onClick?.(event)
      } : undefined}
      onBlur={(event) => {
        spacePressed.current = false
        onBlur?.(event)
      }}
      onKeyDown={isActive ? (event) => {
        onKeyDown?.(event)
        if (event.defaultPrevented) return
        if (event.key === "Enter") {
          event.preventDefault()
          event.currentTarget.click()
        } else if (event.key === " ") {
          event.preventDefault()
          spacePressed.current = !event.shiftKey
        } else if (event.key === "Escape" || event.key === "Shift") spacePressed.current = false
      } : undefined}
      onKeyUp={isActive ? (event) => {
        onKeyUp?.(event)
        if (event.key !== " ") return
        // ObjectStatus.js:onkeydown cancels pending Space for Shift/Escape.
        if (spacePressed.current && !event.defaultPrevented) event.currentTarget.click()
        spacePressed.current = false
      } : undefined}
    >
      {!isEmpty && hasTitle && <span id={`${id}-title`} className="fiori-object-status__title">
        {title}
        <span className="fiori-object-status__colon">{resolvedTexts.colon}</span>
      </span>}
      {!isEmpty && (isActive ? <span className="fiori-object-status__link">{content}</span> : content)}
      {!isActive && !isEmpty && <span className="sr-only">{resolvedTexts.status}</span>}
      {announcement && <span id={`${id}-state`} className="sr-only">{announcement}</span>}
    </span>
  )
}

export { ObjectStatus, type ObjectStatusProps, type ObjectStatusState, type ObjectStatusTexts }

// Generated packs keep Web Components' shared values under the original keys.
// An older or custom provider can still supply the raw key.
const openUi5Text = (key: string) => (t: FioriTranslator, fallback: string) =>
  t(`openui5:${key}`, () => t(key, fallback))

const textKeys = {
  negative: openUi5Text("VALUE_STATE_ERROR"),
  critical: openUi5Text("VALUE_STATE_WARNING"),
  positive: openUi5Text("VALUE_STATE_SUCCESS"),
  information: openUi5Text("VALUE_STATE_INFORMATION"),
  indication1: "INDICATION_STATE_INDICATION01",
  indication2: "INDICATION_STATE_INDICATION02",
  indication3: "INDICATION_STATE_INDICATION03",
  indication4: "INDICATION_STATE_INDICATION04",
  indication5: "INDICATION_STATE_INDICATION05",
  indication6: "INDICATION_STATE_INDICATION06",
  indication7: "INDICATION_STATE_INDICATION07",
  indication8: "INDICATION_STATE_INDICATION08",
  indication9: "INDICATION_STATE_INDICATION09",
  indication10: "INDICATION_STATE_INDICATION10",
  status: "OBJECT_STATUS",
  activeStatus: "OBJECT_STATUS_ACTIVE",
  icon: "OBJECT_STATUS_ICON",
  colon: openUi5Text("LABEL_COLON"),
} as const
