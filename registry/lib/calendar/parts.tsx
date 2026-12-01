// SPDX-License-Identifier: Apache-2.0
import * as React from "react"
import { cn } from "@/lib/utils"
import { dayKey } from "@/lib/fiori-dates"
import type { CalendarLabels, CalendarPicker, SpecialDate } from "@/components/ui/calendar"

type CalendarItemKey = string | number
type CalendarSource = "pointer" | "keyboard"
type CalendarSelectionAction = { source: CalendarSource; shiftKey?: boolean }
type CalendarHeaderKind = "month" | "year" | "year-range"
type CalendarDirection = -1 | 1
type CalendarDayInfo = Readonly<{
  date: Date
  locale: string
  isToday: boolean
  isFocused: boolean
  isSelected: boolean
  isRangeStart: boolean
  isRangeEnd: boolean
  isInRange: boolean
  isOtherMonth: boolean
  isWeekend: boolean
  isDisabled: boolean
  specialDate?: Readonly<SpecialDate>
  defaultContent: React.ReactNode
}>
type CalendarWeekInfo = Readonly<{
  days: readonly Date[]
  weekStart: Date
  weekEnd: Date
  defaultNumber: number
  locale: string
}>
type CalendarGridItem = Readonly<{ key: CalendarItemKey; text: string; date?: Date; disabled?: boolean }>
type CalendarItemInfo = Readonly<CalendarGridItem & {
  kind: Exclude<CalendarPicker, "day"> | "item"
  locale: string
  focused: boolean
  selected: boolean
  disabled: boolean
  defaultContent: React.ReactNode
}>
type CalendarItemPicker = {
  items: readonly CalendarGridItem[]
  rowSize: number
  label: string
  focusedKey?: CalendarItemKey
  defaultFocusedKey?: CalendarItemKey
  onFocusedKeyChange?: (key: CalendarItemKey) => void
  selectedKeys?: readonly CalendarItemKey[]
  defaultSelectedKeys?: readonly CalendarItemKey[]
  onSelectedKeysChange?: (keys: CalendarItemKey[], detail: { item: CalendarGridItem; source: CalendarSource }) => void
  texts?: { selected?: (label: string) => string }
}
type CalendarGridModel = Readonly<{
  kind: CalendarItemInfo["kind"]
  items: readonly CalendarItemInfo[]
  rowSize: number
  focusedKey?: CalendarItemKey
  selectedKeys: readonly CalendarItemKey[]
  focusItem: (key: CalendarItemKey) => void
  selectItem: (key: CalendarItemKey, source: CalendarSource) => void
}>
type CalendarDayModel = Readonly<{
  days: readonly CalendarDayInfo[]
  rows: readonly Readonly<{ key: number; days: readonly CalendarDayInfo[] }>[]
  weeks: readonly CalendarWeekInfo[]
}>
type CalendarPartName = "Header" | "NavButton" | "HeaderButton" | "DayGrid" | "Grid" | "Row" | "WeekNumber"
  | "DayCell" | "GridPicker" | "Cell" | "Legend" | "LegendItem"
type CalendarSlot = CalendarPartName | "Root" | "Layout" | "HeaderContainer" | "HeaderButtons" | "Content"
  | "ColumnHeader" | "DayText" | "SpecialDay" | "ItemText" | "LegendItemHost" | "LegendMarker" | "LegendText"
type CalendarClassNames = Readonly<Partial<Record<CalendarSlot, string>>>
type CalendarPartProps = Readonly<{
  defaultContent: React.ReactNode
  day?: CalendarDayInfo
  week?: CalendarWeekInfo
  weekNumber?: number
  item?: CalendarItemInfo
  direction?: CalendarDirection
  buttonKind?: CalendarHeaderKind
  legendItem?: Readonly<{ type: string; text: string; locale: string }>
}>
type CalendarComponents = Readonly<Partial<Record<CalendarPartName, React.ComponentType<CalendarPartProps>>>>
type CalendarExtraProps = React.ComponentProps<"div">
type CalendarContextValue = Readonly<{
  focusedDate: Date
  selectedDates: readonly Date[]
  picker: CalendarPicker | "item"
  labels: Readonly<CalendarLabels>
  locale: string
  weekConfig: Readonly<{ firstDay: number; weekend: readonly number[]; minimalDays: number }>
  dayGrid?: CalendarDayModel
  gridPicker?: CalendarGridModel
  components: CalendarComponents
  classNames: CalendarClassNames
  focus: (date: Date, moveDOMFocus?: boolean) => Date
  select: (date: Date, action: CalendarSelectionAction) => void
  showPicker: (picker: CalendarPicker) => void
  page: (direction: CalendarDirection) => void
  getGridProps: (extra?: CalendarExtraProps) => CalendarExtraProps
  getRowProps: (rowKey: number, extra?: CalendarExtraProps) => CalendarExtraProps
  getRowHeaderProps: (week: CalendarWeekInfo | Date, extra?: CalendarExtraProps) => CalendarExtraProps
  getCellProps: (item: Date | CalendarGridItem, extra?: CalendarExtraProps) => CalendarExtraProps
  getHeaderButtonProps: (kind: CalendarHeaderKind | CalendarDirection, extra?: CalendarExtraProps) => CalendarExtraProps
}>

type Part = {
  name: CalendarPartName
  props: CalendarExtraProps
  content: React.ReactNode
  info?: Omit<CalendarPartProps, "defaultContent">
  focusableContent?: boolean
  extra?: CalendarExtraProps
  customName?: string
  customDefault?: React.ReactNode
  ownedWhenCustomized?: React.ReactNode
}
type Parts = {
  grid: Part
  row: (key: number) => Part
  week: (key: CalendarWeekInfo | Date) => Part
  cell: (item: Date | CalendarGridItem) => Part
}
type Runtime = {
  facade: CalendarContextValue
  header: (kind: CalendarHeaderKind | CalendarDirection) => Part
  parts?: Parts
}
type Extensions = Pick<CalendarContextValue, "components" | "classNames">
type CalendarState = Omit<CalendarContextValue, "getGridProps" | "getRowProps" | "getRowHeaderProps" | "getCellProps" | "getHeaderButtonProps">

const CalendarContext = React.createContext<Runtime | null>(null)
function useCalendarRuntime() {
  const runtime = React.useContext(CalendarContext)
  if (!runtime) throw new Error("Calendar parts require a Calendar provider")
  return runtime
}

function useCalendar(): CalendarContextValue {
  return useCalendarRuntime().facade
}

function requirePart<T>(value: T | undefined, message: string): T {
  if (value === undefined) throw new Error(message)
  return value
}

function scopedCalendar(state: CalendarState, header: Runtime["header"], parts?: Parts): Runtime {
  const activeGrid = () => requirePart(parts, "Calendar grid getters require a grid part")
  const props = (part: Part, extra?: CalendarExtraProps) => getPartProps(part, state.classNames, extra)
  return { header, parts, facade: {
    ...state,
    getGridProps: extra => props(activeGrid().grid, extra),
    getRowProps: (key, extra) => props(activeGrid().row(key), extra),
    getRowHeaderProps: (key, extra) => props(activeGrid().week(key), extra),
    getCellProps: (item, extra) => props(activeGrid().cell(item), extra),
    getHeaderButtonProps: (kind, extra) => props(header(kind), extra),
  } }
}

function scopedGrid(runtime: Runtime, parts: Parts, model: Pick<CalendarState, "dayGrid" | "gridPicker">) {
  return scopedCalendar({ ...runtime.facade, ...model }, runtime.header, parts)
}

const structuralProps = new Set(["role", "id", "tabIndex", "ref", "children", "key", "dangerouslySetInnerHTML", "contentEditable", "inert", "hidden"])
const structuralAria = new Set(["aria-hidden", "aria-selected", "aria-disabled", "aria-expanded", "aria-checked",
  "aria-owns", "aria-activedescendant", "aria-controls", "aria-labelledby", "aria-rowindex", "aria-colindex",
  "aria-rowcount", "aria-colcount", "aria-keyshortcuts", "aria-label", "aria-roledescription", "aria-multiselectable"])
const structuralData = new Set(["data-slot", "data-date", "data-key", "data-picker", "data-focus-ref", "data-type",
  "data-special-day", "data-special-type", "data-grid-identity", "data-legend-text", "data-today", "data-selected", "data-range-start", "data-range-end",
  "data-in-range", "data-other-month", "data-weekend", "data-disabled", "data-focused", "data-hide-week-numbers"])

function mergeCalendarProps(owned: CalendarExtraProps, extra: CalendarExtraProps | undefined, part: string): CalendarExtraProps {
  if (!extra) return owned
  const result: Record<string, unknown> = { ...owned }
  for (const [key, value] of Object.entries(extra)) {
    const protectedValue = structuralProps.has(key) || structuralAria.has(key) || structuralData.has(key)
      || (key.startsWith("aria-") && Object.hasOwn(owned, key))
    if (protectedValue) {
      if (value !== undefined && import.meta.env.DEV) console.warn(`Calendar ${part}: ignored owned prop ${key}`)
    } else if (key === "className") result.className = cn(owned.className, value as string)
    else if (key === "style") result.style = { ...owned.style, ...value as React.CSSProperties }
    else if (key.startsWith("on") && typeof value === "function" && typeof result[key] === "function") {
      const core = result[key] as (...args: unknown[]) => void
      result[key] = (...args: unknown[]) => { core(...args); value(...args) }
    } else if (value !== undefined) result[key] = value
  }
  return result as CalendarExtraProps
}

function getPartProps(part: Part, classNames: CalendarClassNames, extra?: CalendarExtraProps) {
  const defaults = { ...part.props, className: cn(part.props.className, classNames[part.name]) }
  return mergeCalendarProps(mergeCalendarProps(defaults, part.extra, part.name), extra, part.name)
}

function useProtectTabStops(enabled: boolean, ownedRef?: React.Ref<HTMLDivElement>) {
  const host = React.useRef<HTMLDivElement>(null)
  const setRef = (node: HTMLDivElement | null) => {
    host.current = node
    if (typeof ownedRef === "function") {
      const cleanup = ownedRef(node)
      if (cleanup) return () => { host.current = null; cleanup() }
    } else if (ownedRef) ownedRef.current = node
  }
  React.useLayoutEffect(() => {
    const node = host.current
    if (!enabled || !node) return
    const demote = () => node.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [tabindex], [contenteditable], summary")
      .forEach(child => { if (child.tabIndex !== -1) child.tabIndex = -1 })
    demote()
    const observer = new MutationObserver(demote)
    observer.observe(node, { subtree: true, childList: true, attributes: true, attributeFilter: ["tabindex", "href", "contenteditable"] })
    return () => observer.disconnect()
  }, [enabled])
  return setRef
}

function CalendarHost({ part, children, extra, extensions }: {
  part: Part
  children?: React.ReactNode
  extra?: CalendarExtraProps
  extensions?: Extensions
}) {
  const context = React.useContext(CalendarContext)
  const { components = {}, classNames = {} } = extensions ?? context?.facade ?? {}
  const Replacement = components[part.name]
  const { ref, ...props } = getPartProps(part, classNames, extra)
  const customized = Replacement || children !== undefined
  const resolved = children === undefined ? (customized ? part.customDefault ?? part.content : part.content) : children
  const protectedContent = !!part.focusableContent || !!(Replacement || children !== undefined) && ["DayCell", "Cell", "LegendItem", "NavButton", "HeaderButton"].includes(part.name)
  const protectedRef = useProtectTabStops(protectedContent, ref)
  const name = props["aria-label"] ?? (customized ? part.customName : undefined)
  return <div {...props} aria-label={name} ref={protectedContent ? protectedRef : ref}>
    {customized && part.ownedWhenCustomized}
    {Replacement ? <Replacement {...part.info} defaultContent={resolved} /> : resolved}
  </div>
}

function CalendarNavButton({ direction, children, ...extra }: CalendarExtraProps & { direction: CalendarDirection }) {
  return <CalendarHost part={useCalendarRuntime().header(direction)} extra={extra}>{children}</CalendarHost>
}
function CalendarHeaderButton({ kind, children, ...extra }: CalendarExtraProps & { kind: CalendarHeaderKind }) {
  return <CalendarHost part={useCalendarRuntime().header(kind)} extra={extra}>{children}</CalendarHost>
}
function CalendarGrid({ children, ...extra }: CalendarExtraProps) {
  return <CalendarHost part={requirePart(useCalendarRuntime().parts, "CalendarGrid requires a grid part").grid} extra={extra}>{children}</CalendarHost>
}
function CalendarRow({ rowKey, children, ...extra }: CalendarExtraProps & { rowKey: number }) {
  return <CalendarHost part={requirePart(useCalendarRuntime().parts, "CalendarRow requires a grid part").row(rowKey)} extra={extra}>{children}</CalendarHost>
}
function CalendarCell({ item, children, ...extra }: CalendarExtraProps & { item: Date | CalendarGridItem }) {
  return <CalendarHost part={requirePart(useCalendarRuntime().parts, "CalendarCell requires a grid part").cell(item)} extra={extra}>{children}</CalendarHost>
}

function weekKey(week: CalendarWeekInfo | Date) {
  return dayKey(week instanceof Date ? week : week.weekStart)
}

export {
  CalendarContext, CalendarHost, CalendarNavButton, CalendarHeaderButton, CalendarGrid, CalendarRow, CalendarCell,
  useCalendar, useCalendarRuntime, scopedCalendar, scopedGrid, requirePart, weekKey, mergeCalendarProps,
  type CalendarClassNames, type CalendarComponents, type CalendarContextValue, type CalendarDayInfo, type CalendarDayModel,
  type CalendarDirection, type CalendarExtraProps, type CalendarGridItem, type CalendarGridModel,
  type CalendarHeaderKind, type CalendarItemInfo, type CalendarItemKey, type CalendarItemPicker, type CalendarPartName,
  type CalendarPartProps, type CalendarSelectionAction, type CalendarSlot, type CalendarSource, type CalendarWeekInfo, type Part, type Parts,
}
