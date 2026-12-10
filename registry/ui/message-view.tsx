// Portions derived from SAP's open-source UI5 Web Components for React 2.28,
// © SAP SE or an SAP affiliate company and UI5 contributors, Apache-2.0.
// Modified by petalo: ported to React. SPDX-License-Identifier: Apache-2.0

import * as React from "react"
import { createPortal } from "react-dom"
import { Bar } from "@/components/ui/bar"
import { Button } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { Link } from "@/components/ui/link"
import { List, ListItemGroup } from "@/components/ui/list"
import { MessageItem, type MessageItemProps, type MessageItemSelection, type MessageItemSeverity } from "@/components/ui/message-item"
import { SegmentedButton, SegmentedButtonItem } from "@/components/ui/segmented-button"
import { Title, type TitleLevel } from "@/components/ui/title"
import { alert, error, information, slimArrowLeft, sysEnter2 } from "@/lib/fiori-icons"
import { useFioriLocale, useFioriTexts, type FioriDirection } from "@/lib/fiori-locale"
import { cn } from "@/lib/utils"

export { MessageItem } from "@/components/ui/message-item"
export type { MessageItemData, MessageItemProps, MessageItemSelection, MessageItemSeverity } from "@/components/ui/message-item"

declare const process: { env: { NODE_ENV?: string } }

const severities = ["negative", "critical", "positive", "information"] as const
export type MessageViewFilter = "all" | (typeof severities)[number]
export type MessageViewSlot = "root" | "listPanel" | "filterBar" | "filters" | "filter" | "list" | "detailsPanel" | "detailsBar" | "back" | "details" | "detailsIcon" | "detailsText" | "title" | "body"

const defaults = {
  all: "All", // WCR ALL
  noData: "No data", // WCR LIST_NO_DATA
  messageTypes: "Message Types", // WCR MESSAGE_TYPES
  back: "Navigate Back", // WCR NAVIGATE_BACK
  messageDetails: "Message Details", // WCR MESSAGE_DETAILS
  error: "Error", // WCR ERROR
  warning: "Warning", // WCR WARNING
  success: "Success", // WCR SUCCESS
  information: "Information", // WCR INFORMATION
  barLabel: "Header", // UI5 Bar.js:ariaLabelText falls back to the Header design name.
}
export type MessageViewTexts = typeof defaults
const textKeys = {
  all: "wcr:ALL", noData: "wcr:LIST_NO_DATA", messageTypes: "wcr:MESSAGE_TYPES", back: "wcr:NAVIGATE_BACK",
  messageDetails: "wcr:MESSAGE_DETAILS", error: "wcr:ERROR", warning: "wcr:WARNING",
  success: "wcr:SUCCESS", information: "wcr:INFORMATION",
} as const
const severityText = { negative: "error", critical: "warning", positive: "success", information: "information" } as const
const severityIcons = { negative: error, critical: alert, positive: sysEnter2, information, none: information }

export type MessageViewHandle = HTMLDivElement & { navigateBack: () => void }
export type MessageViewProps = Pick<React.ComponentProps<"div">, "className" | "style" | "title" | "onTransitionEnd"> & {
  /** MessageItem children or fragments of MessageItems. Each messageId is unique within the View. */
  children?: React.ReactNode
  /** Ref to the View host. Call navigateBack() from a consumer-owned detail header. */
  ref?: React.Ref<MessageViewHandle>
  groupItems?: boolean
  showDetailsPageHeader?: boolean
  /** Match the surrounding document outline. The detail title keeps the WCR H5 visual size. */
  detailHeadingLevel?: TitleLevel
  /** Defaults to system preference. Set false to disable panel transitions. */
  animated?: boolean
  filter?: MessageViewFilter
  defaultFilter?: MessageViewFilter
  onFilterChange?: (filter: MessageViewFilter) => void
  selectedMessageId?: string | null
  defaultSelectedMessageId?: string | null
  onSelectedMessageIdChange?: (messageId: string | null) => void
  onItemSelect?: (selection: MessageItemSelection) => void
  /** Experimental classes for the View's named parts. */
  classNames?: Partial<Record<MessageViewSlot, string>>
  texts?: Partial<MessageViewTexts>
  locale?: string
  dir?: FioriDirection
}

function messageElements(children: React.ReactNode): React.ReactElement<MessageItemProps>[] {
  return React.Children.toArray(children).flatMap(child => {
    if (!React.isValidElement<MessageItemProps & { children?: React.ReactNode }>(child)) return []
    if (child.type === React.Fragment) return messageElements(child.props.children)
    return child.type === MessageItem ? [child] : []
  })
}

function groupMessages(items: React.ReactElement<MessageItemProps>[]) {
  // MessageView/index.js:resolveMessageGroups puts unnamed items first, followed
  // by Object.entries order. A null prototype keeps arbitrary group names safe.
  const groups: Record<string, typeof items> = Object.create(null)
  for (const item of items) (groups[item.props.groupName ?? ""] ??= []).push(item)
  return [["", groups[""] ?? []] as const, ...Object.entries(groups).filter(([name]) => name !== "")]
}

function filterFor(severity: MessageItemSeverity = "negative"): Exclude<MessageViewFilter, "all"> {
  // MessageView/index.js:resolveMessageTypes maps None into Information.
  return severity === "none" ? "information" : severity
}

function rootAttributes(props: object) {
  const safe: Record<string, unknown> = { ...props }
  for (const key of Object.keys(safe)) {
    const name = key.toLowerCase()
    // List.tabbablesIn treats any data-li-selection ancestor as an owned selection control.
    if (name.startsWith("data-") && name !== "data-slot" && name !== "data-li-selection" && !name.startsWith("data-message-view-")) continue
    if (safe[key] !== undefined && process.env.NODE_ENV !== "production") console.warn(`MessageView.root: ignored ownership prop ${key}`)
    delete safe[key]
  }
  return safe
}

export function MessageView({
  children, ref, groupItems, showDetailsPageHeader, detailHeadingLevel = "H5", animated, filter, defaultFilter = "all", onFilterChange,
  selectedMessageId, defaultSelectedMessageId = null, onSelectedMessageIdChange, onItemSelect,
  className, classNames, texts, locale: localeProp, dir, style, title, onTransitionEnd, ...props
}: MessageViewProps) {
  const t = useFioriTexts(defaults, textKeys, texts, localeProp)
  const { locale, dir: localeDir, localized, hasProvider } = useFioriLocale(localeProp)
  const direction = dir ?? (localized || hasProvider ? localeDir : undefined)
  const number = React.useMemo(() => new Intl.NumberFormat(locale, { useGrouping: false, numberingSystem: "latn" }), [locale])
  const host = React.useRef<HTMLDivElement>(null)
  const back = React.useRef<HTMLButtonElement>(null)
  const focused = React.useRef<HTMLElement | null>(null)
  const [innerFilter, setInnerFilter] = React.useState(defaultFilter)
  const [innerSelected, setInnerSelected] = React.useState(defaultSelectedMessageId)
  const [announcement, setAnnouncement] = React.useState("")
  const [outlet, setOutlet] = React.useState<Element | null>(null)
  const items = messageElements(children)
  const counts = { negative: 0, critical: 0, positive: 0, information: 0 }
  for (const { props: item } of items) counts[filterFor(item.severity)]++
  const showFilters = severities.filter(key => counts[key] > 0).length > 1
  const requestedFilter = filter ?? innerFilter
  // MessageView/index.js:effectiveListFilter retains a temporarily unpopulated filter.
  const activeFilter = requestedFilter !== "all" && counts[requestedFilter] > 0 ? requestedFilter : "all"
  const visible = activeFilter === "all" ? items : items.filter(({ props: item }) => filterFor(item.severity) === activeFilter)
  const requestedId = selectedMessageId === undefined ? innerSelected : selectedMessageId
  const selected = items.find(({ props: item }) => item.messageId === requestedId)?.props
  const activeId = selected?.messageId ?? null
  const previousId = React.useRef(activeId)
  const invalidId = React.useRef<string | null>(null)

  const changeSelection = React.useCallback((next: string | null) => {
    if (selectedMessageId === undefined) setInnerSelected(next)
    onSelectedMessageIdChange?.(next)
  }, [onSelectedMessageIdChange, selectedMessageId])

  React.useImperativeHandle(ref, () => Object.assign(host.current!, {
    navigateBack: () => { if (requestedId !== null) changeSelection(null) },
  }), [changeSelection, requestedId])

  React.useLayoutEffect(() => {
    const root = host.current!
    const previous = previousId.current
    previousId.current = activeId
    if (activeId !== null && previous !== activeId) {
      // MessageView/index.js:handleTransitionEnd focuses the detail Back button.
      // State-driven focus also works when no transitionend is dispatched.
      back.current?.focus({ preventScroll: true })
      return
    }
    const returning = previous !== null && activeId === null
    const lostFocus = !!focused.current && !focused.current.isConnected && document.activeElement === document.body
    if (!returning && !lostFocus) return
    if (returning && requestedId !== null && !lostFocus && !root.contains(document.activeElement)) return
    // The reference searches by title. Duplicate titles and removed rows require a stable messageId.
    const origin = returning ? root.querySelector<HTMLElement>(`[data-message-id="${CSS.escape(previous)}"]`) : null
    // The option can mount before SegmentedButton has registered its item refs and selected state.
    const fallback = root.querySelector<HTMLElement>(`[data-message-view-part="filter"][data-value="${activeFilter}"]`)
      ?? root.querySelector<HTMLElement>("[data-message-id]")
      ?? root.querySelector<HTMLElement>('[data-message-view-part="list"] [role="listitem"]')
    const target = origin ?? fallback
    if (!target) return
    target.focus({ preventScroll: true })
    const viewport = root.getBoundingClientRect()
    const row = target.getBoundingClientRect()
    if (row.bottom > viewport.bottom) root.scrollTop += row.bottom - viewport.bottom
    else if (row.top < viewport.top) root.scrollTop += row.top - viewport.top
  })

  React.useEffect(() => {
    if (requestedId === null || activeId !== null) {
      invalidId.current = null
    } else if (invalidId.current !== requestedId) {
      invalidId.current = requestedId
      changeSelection(null)
    }
  }, [requestedId, activeId, changeSelection])

  React.useEffect(() => {
    // InvisibleMessage.js:registerInvisibleMessageRegion keeps announcements in the modal AX tree.
    // Register inside a native dialog even when showModal() has not been called at mount time.
    setOutlet(host.current?.closest('dialog, [role="dialog"], [role="alertdialog"]') ?? document.body)
  }, [])
  React.useEffect(() => {
    if (activeId === null || !showDetailsPageHeader) return
    // MessageView/index.js:handleTransitionEnd announces MESSAGE_DETAILS politely for the header path.
    setAnnouncement(t.messageDetails)
    const timer = window.setTimeout(() => setAnnouncement(""), 3000)
    return () => { window.clearTimeout(timer); setAnnouncement("") }
  }, [activeId, showDetailsPageHeader, t.messageDetails])

  const renderRow = (item: React.ReactElement<MessageItemProps>) => React.cloneElement(item, {
    key: item.props.messageId, locale: item.props.locale ?? localeProp,
    dir: item.props.dir ?? direction,
    onMessageSelect(selection) {
      changeSelection(selection.messageId)
      item.props.onMessageSelect?.(selection)
      onItemSelect?.(selection)
    },
  })
  const selectedSeverity = selected?.severity ?? "negative"

  return <div {...rootAttributes(props)} ref={host} style={style} title={title} dir={direction}
    data-slot="message-view" data-message-view-page={selected ? "details" : "list"}
    data-message-view-filter={activeFilter} data-message-view-animated={animated === false ? "false" : undefined}
    className={cn("fiori-message-view", classNames?.root, className)} onTransitionEnd={onTransitionEnd}
    onFocusCapture={event => { focused.current = event.target }}
    onBlurCapture={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) focused.current = null }}>
    <div className={cn("fiori-message-view__list-panel", classNames?.listPanel)} data-slot="message-view-list-panel">
      {!selected && <>
        {showFilters && <Bar className={classNames?.filterBar} aria-label={t.barLabel} data-message-view-part="filter-bar" startContent={
          <SegmentedButton value={activeFilter} aria-label={t.messageTypes} dir={direction} className={classNames?.filters}
            data-message-view-part="filters" onValueChange={value => {
              const next = value as MessageViewFilter
              if (filter === undefined) setInnerFilter(next)
              onFilterChange?.(next)
            }}>
            <SegmentedButtonItem value="all" title={t.all} className={classNames?.filter} data-message-view-part="filter">{t.all}</SegmentedButtonItem>
            {severities.map(key => counts[key] > 0 && <SegmentedButtonItem key={key} value={key}
              data-message-view-part="filter" className={cn("fiori-message-view__filter", classNames?.filter)}
              title={t[severityText[key]]} aria-label={`${number.format(counts[key])} ${t[severityText[key]]}`}
              icon={<Icon icon={severityIcons[key]} />}>
              {number.format(counts[key])}
            </SegmentedButtonItem>)}
          </SegmentedButton>
        } />}
        <List className={classNames?.list} data-message-view-part="list" separators="inner" noDataText={t.noData} locale={localeProp}>
          {groupItems ? groupMessages(visible).map(([label, rows]) => label
            ? <ListItemGroup key={label} headerText={label}>{rows.map(renderRow)}</ListItemGroup> : rows.map(renderRow))
            : visible.map(renderRow)}
        </List>
      </>}
    </div>
    <div className={cn("fiori-message-view__details-panel", classNames?.detailsPanel)} data-slot="message-view-details-panel">
      {selected && <>
        {showDetailsPageHeader && <Bar className={classNames?.detailsBar} aria-label={t.barLabel} data-message-view-part="details-bar" startContent={
          <Button ref={back} variant="transparent" size="icon" type="button" aria-label={t.back} title={t.back}
            data-message-view-part="back" className={classNames?.back} onClick={() => changeSelection(null)}>
            <Icon icon={slimArrowLeft} />
          </Button>
        } />}
        <div className={cn("fiori-message-view__details", classNames?.details)} data-slot="message-view-details">
          <Icon icon={severityIcons[selectedSeverity]} className={cn("fiori-message-view__details-icon", classNames?.detailsIcon)}
            data-message-view-part="details-icon" data-message-view-severity={selectedSeverity} />
          <div className={cn("fiori-message-view__details-text", classNames?.detailsText)} data-slot="message-view-details-text">
            <Title level={detailHeadingLevel} className={cn("fiori-message-view__title", classNames?.title)} data-message-view-part="title">
              {selected.titleHref ? <Link href={selected.titleHref} wrappingType="none">{selected.title}</Link> : selected.title}
            </Title>
            <div className={cn("fiori-message-view__body", classNames?.body)} data-slot="message-view-body">{selected.details}</div>
          </div>
        </div>
      </>}
    </div>
    {outlet && createPortal(<span className="sr-only" data-slot="message-view-announcement" role="alert" aria-live="polite">{announcement}</span>, outlet)}
  </div>
}
