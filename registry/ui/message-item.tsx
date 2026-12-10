// Portions derived from SAP's open-source UI5 Web Components for React 2.28,
// © SAP SE or an SAP affiliate company and UI5 contributors, licensed under Apache-2.0.
// Modified by petalo: ported to React. SPDX-License-Identifier: Apache-2.0

import * as React from "react"
import { Icon } from "@/components/ui/icon"
import { Link } from "@/components/ui/link"
import { ListItemCustom } from "@/components/ui/list"
import { alert, error, information, slimArrowRight, sysEnter2 } from "@/lib/fiori-icons"
import { useFioriLocale, useFioriTexts, type FioriDirection } from "@/lib/fiori-locale"
import { cn } from "@/lib/utils"

declare const process: { env: { NODE_ENV?: string } }

export type MessageItemSeverity = "none" | "negative" | "critical" | "positive" | "information"

export type MessageItemData = {
  /** Stable application identity. Use the same ID as the React key and keep it unique within the List. */
  messageId: string
  /** Defaults to negative. None uses the information icon. */
  severity?: MessageItemSeverity
  title: string
  subtitle?: string
  count?: number
  groupName?: string
  details?: React.ReactNode
  /** Optional navigation target for the title. Activation also opens available details, as in WCR. */
  titleHref?: string
}

export type MessageItemSelection = Omit<MessageItemData, "severity"> & {
  severity: MessageItemSeverity
  source: "pointer" | "keyboard"
}

export type MessageItemSlot = "root" | "body" | "iconContainer" | "icon" | "text" | "title" | "link" | "subtitle" | "counter" | "navigation" | "detailsHint" | "severityHint"

export type MessageItemTexts = {
  counter: string
  hasDetails: string
  error: string
  warning: string
  success: string
}

const defaultTexts: MessageItemTexts = {
  counter: "Counter", // WCR COUNTER
  hasDetails: "Has Details", // WCR HAS_DETAILS
  error: "Error", // WCR ERROR
  warning: "Warning", // WCR WARNING
  success: "Success", // WCR SUCCESS
}

const textKeys = {
  counter: "wcr:COUNTER",
  hasDetails: "wcr:HAS_DETAILS",
  error: "wcr:ERROR",
  warning: "wcr:WARNING",
  success: "wcr:SUCCESS",
} as const

// MessageView/utils.js:getIconNameForType maps None and Information to the same icon.
const severityIcons = { none: information, information, negative: error, critical: alert, positive: sysEnter2 }
const severityText: Partial<Record<MessageItemSeverity, keyof MessageItemTexts>> = { negative: "error", critical: "warning", positive: "success" }

type RowAttributes = Pick<React.ComponentProps<"li">, "className" | "style" | "aria-label" | "aria-describedby" | "ref">

export type MessageItemProps = MessageItemData & RowAttributes & {
  /** The List still owns roving focus. Use this callback for the details action. */
  onMessageSelect?: (selection: MessageItemSelection) => void
  /** Maps to ListItemCustom.tooltip on the native list item. */
  tooltip?: string
  /** Experimental style overrides for the owned parts. */
  classNames?: Partial<Record<MessageItemSlot, string>>
  texts?: Partial<MessageItemTexts>
  locale?: string
  dir?: FioriDirection
}

const ownedListData = new Set([
  // List.tabbablesIn uses data-li-selection to exclude List-owned selection controls from F2/F7.
  "data-nav-key", "data-li-row", "data-li-selection", "data-slot", "data-active", "data-selected", "data-actionable", "data-mode",
  "data-has-border", "data-disabled", "data-highlight", "data-navigated", "data-pad-selection", "data-custom",
  "data-movable", "data-moving", "data-item-type",
])

function protectRowProps(props: object) {
  const safe: Record<string, unknown> = { ...props }
  for (const name of Object.keys(safe)) {
    const attribute = name.toLowerCase()
    if (name.startsWith("data-") && !attribute.startsWith("data-message-") && !ownedListData.has(attribute)) continue
    if (safe[name] !== undefined && process.env.NODE_ENV !== "production") console.warn(`MessageItem.root: ignored ownership prop ${name}`)
    delete safe[name]
  }
  return safe
}

/**
 * A Fiori message row for List. aria-label maps to UI5 ListItemCustom.accessibleName.
 * aria-describedby adds a description to its native li. data-message-id identifies
 * the row for focus restoration, and data-message-actionable reflects its details action.
 */
export function MessageItem({
  messageId, severity = "negative", title, subtitle, count, groupName, details, titleHref,
  onMessageSelect, tooltip, className, classNames, texts, locale: localeProp, dir, ref, style,
  "aria-label": accessibleName, "aria-describedby": describedBy, ...props
}: MessageItemProps) {
  const { locale, dir: localeDir, localized, hasProvider } = useFioriLocale(localeProp)
  const t = useFioriTexts(defaultTexts, textKeys, texts, localeProp)
  const titleRef = React.useRef<HTMLSpanElement>(null)
  const [overflowing, setOverflowing] = React.useState(false)
  const hasExplicitDetails = Boolean(details)
  const hasDetails = hasExplicitDetails || overflowing
  // MessageItem/index.js renders the numeric counter directly, including zero.
  // Preserve its ungrouped Latin digits in localized rows.
  const formattedCount = count == null ? undefined : new Intl.NumberFormat(locale, { useGrouping: false, numberingSystem: "latn", maximumSignificantDigits: 21 }).format(count)
  const hint = severityText[severity]

  // MessageItem/index.js measures the title and, for a Link, its inner text.
  // Remeasure when the row resizes or a consumer replaces the title at a fixed width.
  React.useLayoutEffect(() => {
    const element = titleRef.current
    if (!element || hasExplicitDetails) {
      setOverflowing(false)
      return
    }
    const measure = () => {
      const link = element.querySelector("a")
      setOverflowing(element.scrollWidth > element.clientWidth || !!link && link.scrollWidth > link.clientWidth)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [title, titleHref, hasExplicitDetails])

  const select = (source: MessageItemSelection["source"]) => {
    if (hasDetails) onMessageSelect?.({ messageId, severity, title, subtitle, count, groupName, details, titleHref, source })
  }

  return (
    <ListItemCustom
      {...protectRowProps(props)}
      ref={ref}
      value={messageId}
      data-message-part="root"
      data-message-id={messageId}
      data-message-severity={severity}
      data-message-actionable={hasDetails ? "" : undefined}
      data-message-subtitle={subtitle ? "" : undefined}
      type={hasDetails ? "active" : "inactive"}
      className={cn("fiori-message-item", classNames?.root, className)}
      style={style}
      title={tooltip}
      dir={dir ?? (localized || hasProvider ? localeDir : undefined)}
      aria-label={accessibleName}
      aria-describedby={describedBy}
      onClick={(event) => select(event.detail === 0 ? "keyboard" : "pointer")}
      onKeyDown={(event) => {
        if (!hasDetails || event.key !== "Enter" || event.repeat) return
        // WCR MessageItem.handleKeyDown activates the row before the nested Link's
        // default Enter navigation. Pointer and a Link's Space still follow href.
        if (event.target !== event.currentTarget) event.preventDefault()
        select("keyboard")
      }}
      onKeyUp={(event) => {
        if (event.target === event.currentTarget && event.key === " ") select("keyboard")
      }}
    >
      <div data-slot="message-item-body" className={cn("fiori-message-item__body", classNames?.body)}>
        <div data-slot="message-item-icon-container" className={cn("fiori-message-item__icon-container", classNames?.iconContainer)}>
          <Icon data-slot="message-item-icon" icon={severityIcons[severity]} className={classNames?.icon} />
        </div>
        <div data-slot="message-item-text" className={cn("fiori-message-item__text", classNames?.text)}>
          <span data-slot="message-item-title" ref={titleRef} className={cn("fiori-message-item__title", classNames?.title)}>
            {titleHref ? <span className="fiori-message-item__link-host"><Link data-message-part="link" href={titleHref} wrappingType="none" className={classNames?.link}>{title}</Link></span> : title}
          </span>
          {subtitle && <label data-slot="message-item-subtitle" className={cn("fiori-message-item__subtitle", classNames?.subtitle)}><span>{subtitle}</span></label>}
        </div>
        {formattedCount !== undefined && <span data-slot="message-item-counter" className={cn("fiori-message-item__counter", classNames?.counter)} aria-label={`. ${t.counter} ${formattedCount}`}>{formattedCount}</span>}
        {hasDetails && <>
          <span data-slot="message-item-navigation" className={cn("fiori-message-item__navigation", classNames?.navigation)}><Icon icon={slimArrowRight} /></span>
          <span data-slot="message-item-details-hint" className={cn("fiori-message-item__hint", classNames?.detailsHint)}>. {t.hasDetails}</span>
        </>}
        {/* WCR MessageItem leaves the decorative Information and None icons silent. */}
        {hint && <span data-slot="message-item-severity-hint" className={cn("fiori-message-item__hint", classNames?.severityHint)}>. {t[hint]}</span>}
      </div>
    </ListItemCustom>
  )
}
