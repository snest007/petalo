// Portions derived from SAP's open-source UI5 projects (UI5 Web Components 2.28 / OpenUI5),
// © SAP SE or an SAP affiliate company and UI5 contributors, licensed under Apache-2.0.
// Modified by petalo: ported to React. SPDX-License-Identifier: Apache-2.0

import * as React from "react"
import { createPortal, flushSync } from "react-dom"
import { useFioriTexts, useFioriLocale } from "@/lib/fiori-locale"

// UI5 2.28 Calendar fastNavigation metadata; UI5Element.onEnterDOM marks this root unless overridden.

import {
  addDays,
  clampDay,
  dayKey,
  formatLongDate,
  formatYear,
  getDayNames,
  getMonthNames,
  getCalendarWeekInfo,
  isSameDay,
  modifyDateBy,
  startOfDay,
  calendarWeekNumber,
  type CalendarWeekNumbering,
} from "@/lib/fiori-dates"
import { slimArrowLeft, slimArrowRight } from "@/lib/fiori-icons"
import { cn } from "@/lib/utils"
import { Icon } from "@/components/ui/icon"
import {
  CalendarContext, CalendarHost, CalendarNavButton, CalendarHeaderButton, CalendarGrid, CalendarRow, CalendarCell,
  useCalendar, useCalendarRuntime, scopedCalendar, scopedGrid, requirePart, weekKey,
  type CalendarClassNames, type CalendarComponents, type CalendarContextValue, type CalendarDayInfo, type CalendarDayModel,
  type CalendarDirection, type CalendarExtraProps, type CalendarGridItem, type CalendarGridModel, type CalendarHeaderKind, type CalendarItemInfo,
  type CalendarItemKey, type CalendarItemPicker, type CalendarPartName, type CalendarPartProps,
  type CalendarSelectionAction, type CalendarSlot, type CalendarSource, type CalendarWeekInfo, type Part,
} from "@/lib/calendar/parts"


// Mirrors ui5-calendar (Horizon): a header (previous / month / year / next) over one of four pickers.
// Day picker: 6 weeks with week numbers, today marker, weekends, other-month days, selection
// (single, multiple, range), special days. Month, year (20) and year-range (8 x 20) pickers.
// Keyboard (UI5 DayPicker/Calendar): arrows move by day/week, PageUp/PageDown by month, Shift+PageUp/Down
// (or Alt) by year, Ctrl+Shift+PageUp/Down by 10 years, Home/End to the start/end of the week row,
// Ctrl+Home/End to the first/last day of the month, Enter/Space select (Shift: range in multiple mode,
// Shift+Space selects the week), F4 shows the month picker, Shift+F4 the year (then year range) picker.
// One tab stop per grid (roving focus); the grid uses role=grid/row/gridcell. Gregorian calendar only.

type CalendarSelectionMode = "single" | "multiple" | "range"
type CalendarPicker = "day" | "month" | "year" | "yearrange"
type CalendarSelectionDetail = { date: Date; picker: CalendarPicker; source: CalendarSource }
type CalendarDayType = "NonWorking" | "Working" | `Type${"0" | "1"}${number}` | "Type20"

type SpecialDate = {
  date: Date
  /** "NonWorking" / "Working" change the day's background; "Type01" ... "Type20" draw a legend-colored bar. */
  type: CalendarDayType
  /** Shown as the day's tooltip (defaults to the legend item's text for the type). */
  tooltip?: string
}

type CalendarLabels = {
  monthShortcut?: string
  yearShortcut?: string
  yearRangeShortcut?: string
  nextShortcut?: string
  previousShortcut?: string
  previousMonth: string
  nextMonth: string
  previousYear: string
  nextYear: string
  previousYearRange: string
  nextYearRange: string
  monthButton: (month: string) => string
  yearButton: (year: string) => string
  yearRangeButton: (from: string, to: string) => string
  weekNumber: string
  calendarWeek: (week: number) => string
  today: string
  nonWorkingDay: string
  rangeStart: (date: string) => string
  rangeEnd: (date: string) => string
  rangeBetween: (date: string) => string
  monthPicker: string
  yearPicker: string
  yearRangePicker: string
}

const defaultLabels: Required<CalendarLabels> = {
  monthShortcut: "F4", // UI5 CALENDAR_HEADER_MONTH_BUTTON_SHORTCUT
  yearShortcut: "Shift + F4", // UI5 CALENDAR_HEADER_YEAR_BUTTON_SHORTCUT
  yearRangeShortcut: "Shift + F4", // UI5 CALENDAR_HEADER_YEAR_RANGE_BUTTON_SHORTCUT
  nextShortcut: "Pageup", // UI5 CALENDAR_HEADER_MONTH_NEXT_BUTTON_SHORTCUT
  previousShortcut: "Pagedown", // UI5 CALENDAR_HEADER_MONTH_PREVIOUS_BUTTON_SHORTCUT

  previousMonth: "Previous Month", // UI5 CALENDAR_HEADER_MONTH_PREVIOUS_BUTTON_TITLE
  nextMonth: "Next Month", // UI5 CALENDAR_HEADER_MONTH_NEXT_BUTTON_TITLE
  previousYear: "Previous Year", // UI5 CALENDAR_HEADER_YEAR_PREVIOUS_BUTTON_TITLE
  nextYear: "Next Year", // UI5 CALENDAR_HEADER_YEAR_NEXT_BUTTON_TITLE
  previousYearRange: "Previous Year Range", // UI5 CALENDAR_HEADER_YEAR_RANGE_PREVIOUS_BUTTON_TITLE
  nextYearRange: "Next Year Range", // UI5 CALENDAR_HEADER_YEAR_RANGE_NEXT_BUTTON_TITLE
  monthButton: (m) => `Month ${m}`, // UI5 CALENDAR_HEADER_MONTH_BUTTON
  yearButton: (y) => `Year ${y}`, // UI5 CALENDAR_HEADER_YEAR_BUTTON
  yearRangeButton: (from, to) => `Year range from ${from} to ${to}`, // UI5 CALENDAR_HEADER_YEAR_RANGE_BUTTON
  weekNumber: "Week Number", // UI5 DAY_PICKER_WEEK_NUMBER_TEXT
  calendarWeek: (w) => `Calendar Week ${w}`, // UI5 DAY_PICKER_CALENDAR_WEEK
  today: "Today", // UI5 DAY_PICKER_TODAY
  nonWorkingDay: "Non-Working Day", // UI5 DAY_PICKER_NON_WORKING_DAY
  rangeStart: (d) => `${d} First date of range`, // UI5 DAY_PICKER_SELECTED_RANGE_START
  rangeEnd: (d) => `${d} Last date of range`, // UI5 DAY_PICKER_SELECTED_RANGE_END
  rangeBetween: (d) => `${d} in a selected range`, // UI5 DAY_PICKER_SELECTED_RANGE_BETWEEN
  monthPicker: "Month Picker", // UI5 MONTH_PICKER_DESCRIPTION
  yearPicker: "Year Picker", // UI5 YEAR_PICKER_DESCRIPTION
  yearRangePicker: "Year Range Picker", // UI5 YEAR_RANGE_PICKER_DESCRIPTION
}

type CalendarTexts = {
  selected: string
  previousButtonShortcut: string
  nextButtonShortcut: string
}

/**
 * @accessibility Native aria-label / aria-labelledby / aria-describedby reach the calendar root. labels names header buttons, picker grids, week numbers and range/day descriptions; generated gridcells retain aria-selected and aria-disabled.
 * @accessibility Tab visits the header and one roving gridcell. Arrows move by day/week; Home/End move within the row; PageUp/Down changes month; Shift+PageUp/Down changes year. Enter/Space selects; F4 opens months and Shift+F4 opens years/year ranges. Left/Right move -1/+1 in both directions, as in UI5 DayPicker._onkeydown.
 */
type CalendarProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> & {
  selectionMode?: CalendarSelectionMode
  /** Selected days. In "range" mode: [start] while choosing, then [start, end]. */
  selectedDates?: Date[]
  defaultSelectedDates?: Date[]
  /** Receives the proposed selection and the date that the user activated. */
  onSelectedDatesChange?: (dates: Date[], detail: CalendarSelectionDetail) => void
  /** The day that has (or gets) focus; it decides which month/year is shown. Defaults to the first selected day, else today. */
  focusedDate?: Date
  defaultFocusedDate?: Date
  onFocusedDateChange?: (date: Date) => void
  /** Days before / after can't be focused or selected; the header arrows stop there. */
  minDate?: Date
  maxDate?: Date
  /** Extra days that can't be selected (rendered dimmed). */
  isDateDisabled?: (date: Date) => boolean
  hideWeekNumbers?: boolean
  /** BCP 47 locale for names, first day of week and weekend. Default "en-US". */
  locale?: string
  /** First visible column, 0 = Sunday through 6 = Saturday. Uses the locale by default. */
  firstDayOfWeek?: number
  /** Week numbering scheme. A non-Default scheme also takes precedence over firstDayOfWeek. */
  calendarWeekNumbering?: CalendarWeekNumbering
  specialDates?: SpecialDate[]
  /** A <CalendarLegend>, rendered below the calendar. Focusing a legend item highlights only its special days. */
  legend?: React.ReactNode
  /** Which picker is shown first. */
  initialPicker?: CalendarPicker
  /** Current picker view and changes requested by calendar controls. */
  picker?: CalendarPicker
  onPickerChange?: (picker: CalendarPicker) => void
  /** @experimental Calendar part classes, merged after the default classes. */
  classNames?: CalendarClassNames
  /** @experimental Replace content inside protected Calendar hosts. */
  components?: CalendarComponents
  /** @experimental Custom content under the owning day gridcell. */
  renderDay?: (day: CalendarDayInfo) => React.ReactNode
  /** @experimental Append a description to the complete date name. */
  getDayLabel?: (day: CalendarDayInfo) => string
  /** @experimental Decorative and observational props for the owning day gridcell. */
  getDayProps?: (day: CalendarDayInfo) => CalendarExtraProps | undefined
  /** @experimental Content for a month or year item. */
  renderMonth?: (item: CalendarItemInfo) => React.ReactNode
  renderYear?: (item: CalendarItemInfo) => React.ReactNode
  /** @experimental Shared header and keyboard paging policy. Null disables the direction. */
  getPage?: (date: Date, direction: CalendarDirection, picker: CalendarPicker | "item") => Date | null
  /** @experimental React-only policy for the visible and accessible week number. */
  getWeekNumber?: (week: CalendarWeekInfo) => number
  /** @experimental Standalone keyed items with their own selection and focus. */
  itemPicker?: CalendarItemPicker
  /**
   * What a selection picks (UI5 derives this from the date pattern): "day" (default); "month" makes the
   * month picker select (years lead to months); "year" makes the year picker select.
   */
  selectionLevel?: "day" | "month" | "year"
  /** Move focus into the calendar when it mounts (used by the date pickers' popovers). */
  autoFocus?: boolean
  /** Override header-button, picker, week-number and selected-range names on their owning buttons/grids/cells. */
  labels?: Partial<CalendarLabels>
  /** Override Calendar text, including the selection announcement. Explicit labels take precedence. */
  texts?: Partial<CalendarTexts & CalendarLabels>
}

/** Date fields own the value, focus, locale, bounds, and popup lifecycle. */
type CalendarFieldProps = Pick<CalendarProps, "classNames" | "components" | "renderDay" | "renderMonth" | "renderYear"
  | "getDayLabel" | "getDayProps" | "getPage" | "getWeekNumber" | "legend" | "texts" | "onSelectedDatesChange">

/** @internal Allowlist takes effect for JavaScript consumers as well. */
function calendarFieldExtensions(options?: CalendarFieldProps): Omit<CalendarFieldProps, "onSelectedDatesChange"> {
  const { classNames, components, renderDay, renderMonth, renderYear, getDayLabel, getDayProps, getPage, getWeekNumber, legend, texts } = options ?? {}
  return { classNames, components, renderDay, renderMonth, renderYear, getDayLabel, getDayProps, getPage, getWeekNumber, legend, texts }
}

const MIN_DATE = (() => {
  const d = new Date(2000, 0, 1)
  d.setFullYear(1)
  return d
})()
const MAX_DATE = new Date(9999, 11, 31)
const YEAR_PAGE = 20
const YEAR_ROW = 4
const RANGE_PAGE = 8
const RANGE_ROW = 2

const LegendContext = React.createContext<{ setType: (type: string | null) => void; labels: CalendarLabels } | null>(null)

/** Moves the year to `year`, keeping month and day (clamped to the month's length). */
function withYear(d: Date, year: number) {
  return modifyDateBy(d, year - d.getFullYear(), "year")
}

/** @internal The DatePicker routes selection announcements across its popup lifecycle. */
const CalendarSelectionAnnouncementContext = React.createContext<{
  announceOutsideCalendar?: (message: string) => void
  commitBeforeClose?: boolean
} | null>(null)

/** @internal Shares the native announcement lifetime between Calendar and DatePicker. */
function useCalendarSelectionAnnouncement(owner?: string) {
  const [announcement, setAnnouncement] = React.useState({ text: "", sequence: 0 })
  const timers = React.useRef(new Set<ReturnType<typeof setTimeout>>())
  React.useEffect(() => () => {
    for (const timer of timers.current) clearTimeout(timer)
    timers.current.clear()
  }, [])
  const announce = React.useCallback((message: string) => {
    setAnnouncement((old) => ({ text: message, sequence: old.sequence + 1 }))
    // InvisibleMessage.js:announce keeps an independent 3000 ms timer
    // for each call and clears only if the current text still matches.
    const timer = setTimeout(() => {
      timers.current.delete(timer)
      setAnnouncement((old) => old.text === message ? { ...old, text: "" } : old)
    }, 3000)
    timers.current.add(timer)
  }, [])
  const region = <span data-slot="calendar-announcement" data-owner={owner} className="sr-only" role="alert" aria-live="assertive" aria-atomic="true"><span key={announcement.sequence}>{announcement.text}</span></span>
  return { announce, region }
}

function Calendar({
  selectionMode = "single",
  selectedDates: selectedProp,
  defaultSelectedDates,
  onSelectedDatesChange,
  focusedDate: focusedProp,
  defaultFocusedDate,
  onFocusedDateChange,
  minDate = MIN_DATE,
  maxDate = MAX_DATE,
  isDateDisabled,
  hideWeekNumbers,
  locale: localeProp,
  firstDayOfWeek,
  calendarWeekNumbering = "Default",
  specialDates,
  legend,
  selectionLevel = "day",
  initialPicker = selectionLevel === "day" ? "day" : selectionLevel,
  autoFocus,
  picker: pickerProp,
  onPickerChange,
  components = {},
  classNames = {},
  renderDay,
  renderMonth,
  renderYear,
  getDayLabel,
  getDayProps,
  getPage,
  getWeekNumber,
  itemPicker,
  labels: labelsProp,
  texts: textsProp,
  className,
  ref: consumerRef,
  onKeyDown,
  onKeyDownCapture,
  ...props
}: CalendarProps) {
  const { locale: resolvedLocale, localized, t } = useFioriLocale(localeProp)
  const locale = localized ? resolvedLocale : "en-US"
  const dateLocale = new Intl.Locale(locale, { calendar: "gregory", numberingSystem: "latn" }).toString()

  const labels = useFioriTexts(defaultLabels, defaultLabelsKeys, {
    ...textsProp,
    previousShortcut: textsProp?.previousButtonShortcut ?? textsProp?.previousShortcut,
    nextShortcut: textsProp?.nextButtonShortcut ?? textsProp?.nextShortcut,
    ...labelsProp,
  }, localeProp)
  const [selectedInner, setSelectedInner] = React.useState<Date[]>(defaultSelectedDates ?? [])
  const selected = selectedProp ?? selectedInner
  const today = startOfDay(new Date())
  const [focusedInner, setFocusedInner] = React.useState<Date>(() => startOfDay(defaultFocusedDate ?? selected[0] ?? today))
  const focused = clampDay(startOfDay(focusedProp ?? focusedInner), minDate, maxDate)
  const [pickerInner, setPickerInner] = React.useState<CalendarPicker>(initialPicker)
  const picker = pickerProp ?? pickerInner
  const activePicker = itemPicker ? "item" : picker
  /** Range mode with one day chosen: the hovered / focused day that previews the range end. */
  const [secondDate, setSecondDate] = React.useState<Date | null>(null)
  const [legendType, setLegendType] = React.useState<string | null>(null)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const setRoot = React.useCallback((root: HTMLDivElement | null) => {
    rootRef.current = root
    if (typeof consumerRef === "function") return consumerRef(root)
    if (consumerRef) consumerRef.current = root
  }, [consumerRef])
  const parentAnnouncement = React.useContext(CalendarSelectionAnnouncementContext)
  const { announce, region } = useCalendarSelectionAnnouncement(props.id)
  const [announcementTarget, setAnnouncementTarget] = React.useState<HTMLElement | null>(null)
  React.useEffect(() => setAnnouncementTarget(rootRef.current?.closest<HTMLElement>('[role="dialog"], [role="alertdialog"]') ?? document.body), [])
  const announceSelected = () => {
    // DayPicker.js:_updateSelectedDates and _toggleTimestampInSelection translate LIST_ITEM_SELECTED.
    const message = textsProp?.selected ?? t("LIST_ITEM_SELECTED", "Selected")
    const notify = parentAnnouncement?.announceOutsideCalendar ?? announce
    // DayPicker.js:_updateSelectedDates writes to the phone dialog's live
    // region before DatePicker.js:onSelectedDatesChange closes the dialog.
    if (parentAnnouncement?.commitBeforeClose) flushSync(() => notify(message))
    else notify(message)
  }
  const [legendTexts, setLegendTexts] = React.useState<Record<string, string>>({})
  React.useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const update = () => {
      // Calendar.js:_specialCalendarDates finds each real legend item's type
      // and propagates its text to DayPicker's tooltip and accessible name.
      const next: Record<string, string> = {}
      for (const item of root.querySelectorAll<HTMLElement>('[data-slot="calendar-legend-item"]')) {
        const type = item.dataset.type
        if (type && next[type] === undefined) next[type] = item.dataset.legendText ?? ""
      }
      setLegendTexts((previous) => JSON.stringify(previous) === JSON.stringify(next) ? previous : next)
    }
    update()
    const observer = new MutationObserver(update)
    observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["data-type", "data-legend-text"] })
    return () => observer.disconnect()
  }, [legend])
  const yearRangeLabelId = React.useId()
  const focusPending = React.useRef(!!autoFocus)

  // Year picker page start: the focused year is 10th on first show; paging keeps 20-year steps (UI5 _currentYearRange).
  const rangeStart = React.useRef<number | null>(null)
  if (rangeStart.current === null) rangeStart.current = focused.getFullYear() - 9
  rangeStart.current += Math.floor((focused.getFullYear() - rangeStart.current) / YEAR_PAGE) * YEAR_PAGE
  if (focused.getFullYear() - YEAR_PAGE < minDate.getFullYear()) rangeStart.current = minDate.getFullYear()
  if (focused.getFullYear() + YEAR_PAGE > MAX_DATE.getFullYear()) rangeStart.current = MAX_DATE.getFullYear() - YEAR_PAGE + 1
  const yearRange = { start: rangeStart.current, end: rangeStart.current + YEAR_PAGE - 1 }
  // Year-range picker grid start: the current range is 3rd on first show, paging keeps 160-year steps.
  const gridStart = React.useRef<number | null>(null)
  if (picker === "yearrange") {
    const span = YEAR_PAGE * RANGE_PAGE
    if (gridStart.current === null) gridStart.current = yearRange.start - 2 * YEAR_PAGE
    gridStart.current += Math.floor((yearRange.start - gridStart.current) / span) * span
    if (yearRange.start - YEAR_PAGE < minDate.getFullYear()) gridStart.current = minDate.getFullYear()
    if (yearRange.start + span > MAX_DATE.getFullYear()) gridStart.current = MAX_DATE.getFullYear() - span + 1
  } else gridStart.current = null

  const setFocused = (d: Date, focus = true) => {
    const next = clampDay(startOfDay(d), minDate, maxDate)
    if (focus) focusPending.current = true
    if (focusedProp === undefined) setFocusedInner(next)
    if (!isSameDay(next, focused)) onFocusedDateChange?.(next)
    if (selectionMode === "range" && selected.length >= 1) setSecondDate(next)
    return next
  }
  const setSelected = (dates: Date[], date: Date, source: CalendarSource) => {
    if (selectedProp === undefined) setSelectedInner(dates)
    // Calendar.js:_fireEventAndUpdateSelectedDates reports the activated
    // timestamp separately from its proposed range or multiple selection.
    onSelectedDatesChange?.(dates, { date: new Date(date), picker, source })
  }
  const showPicker = (p: CalendarPicker) => {
    if (itemPicker) return
    focusPending.current = true
    if (pickerProp === undefined) setPickerInner(p)
    if (p !== picker) onPickerChange?.(p)
  }

  React.useEffect(() => {
    if (!focusPending.current) return
    focusPending.current = false
    rootRef.current?.querySelector<HTMLElement>(`[data-picker="${activePicker}"] [data-focus-ref]`)?.focus()
  })

  const isDisabled = (d: Date) => dayKey(d) < dayKey(minDate) || dayKey(d) > dayKey(maxDate) || !!isDateDisabled?.(d)

  /* ---------------------------------------------------------------- selection */
  const selectDay = (day: Date, { source, shiftKey }: CalendarSelectionAction) => {
    if (isDisabled(day)) return
    if (selectionMode === "multiple") {
      const has = (d: Date) => selected.some((s) => isSameDay(s, d))
      if (selected.length && shiftKey) {
        // UI5 _multipleSelection: extend to the clicked day, or toggle from it to the nearer end when inside.
        const keys = selected.map(dayKey)
        const min = selected[keys.indexOf(Math.min(...keys))]
        const max = selected[keys.indexOf(Math.max(...keys))]
        let from: Date, to: Date, toggle = false
        if (dayKey(day) < dayKey(min)) [from, to] = [day, min]
        else if (dayKey(day) > dayKey(max)) [from, to] = [max, day]
        else {
          toggle = true
          ;[from, to] = day.getTime() - min.getTime() < max.getTime() - day.getTime() ? [day, max] : [min, day]
        }
        let next = [...selected]
        for (let d = startOfDay(from); dayKey(d) <= dayKey(to); d = addDays(d, 1)) {
          const inSel = next.some((s) => isSameDay(s, d))
          if (toggle && inSel) next = next.filter((s) => !isSameDay(s, d))
          else if (!inSel && !isDisabled(d)) {
            next.push(d)
            // DayPicker.js:_multipleSelection uses _toggleTimestampInSelection
            // inside the selected span: every newly toggled-on day announces.
            // Extending outside that span uses _addTimestampToSelection silently.
            if (toggle) announceSelected()
          }
        }
        setSelected(next, day, source)
      } else {
        // DayPicker.js:_toggleTimestampInSelection announces only additions.
        // _selectWeek deliberately does not announce.
        if (!has(day)) announceSelected()
        setSelected(has(day) ? selected.filter((s) => !isSameDay(s, day)) : [...selected, day], day, source)
      }
      return
    }
    // DayPicker.js:_updateSelectedDates announces every Single/Range activation,
    // including a repeated selection and either endpoint, assertively.
    announceSelected()
    if (selectionMode === "range" && selected.length === 1) {
      const [a, b] = [selected[0], day].sort((x, y) => dayKey(x) - dayKey(y))
      setSecondDate(null)
      setSelected([a, b], day, source)
      return
    }
    setSelected([day], day, source)
  }

  /* ---------------------------------------------------------------- header */
  const minY = minDate.getFullYear()
  const maxY = maxDate.getFullYear()
  const fy = focused.getFullYear()
  const fm = focused.getMonth()
  const [defaultPrev, defaultNext] =
    picker === "day"
      ? [!(fm === minDate.getMonth() && fy === minY), !(fm === maxDate.getMonth() && fy === maxY)]
      : picker === "month"
        ? [fy !== minY, fy !== maxY]
        : picker === "year"
          ? [yearRange.start > minY, yearRange.end < maxY]
          : [gridStart.current! > minY, gridStart.current! + YEAR_PAGE * RANGE_PAGE - 1 < maxY]
  // Calendar.js header and DayPicker.js:_onkeydown use different default day
  // anchoring. A supplied paging adapter deliberately owns both entry points.
  const pageTarget = (dir: CalendarDirection) => {
    const date = getPage?.(new Date(focused), dir, activePicker)
    return date && Number.isFinite(date.getTime()) && dayKey(date) >= dayKey(minDate) && dayKey(date) <= dayKey(maxDate) ? date : null
  }
  const previous = pageTarget(-1)
  const next = pageTarget(1)
  const hasPrev = getPage ? previous !== null : !itemPicker && defaultPrev
  const hasNext = getPage ? next !== null : !itemPicker && defaultNext
  const page = (dir: CalendarDirection, keyboard = false) => {
    if (getPage) {
      const target = dir < 0 ? previous : next
      if (target) setFocused(target)
      return
    }
    if (itemPicker || (!keyboard && !(dir < 0 ? defaultPrev : defaultNext))) return
    if (picker === "day") setFocused(modifyDateBy(focused, dir, "month", keyboard))
    else if (picker === "month") setFocused(modifyDateBy(focused, 12 * dir, "month"))
    else if (picker === "year") setFocused(modifyDateBy(focused, YEAR_PAGE * dir, "year"))
    else {
      if (!keyboard) gridStart.current! += YEAR_PAGE * RANGE_PAGE * dir
      setFocused(modifyDateBy(focused, YEAR_PAGE * RANGE_PAGE * dir, "year"))
    }
  }
  const [prevLabel, nextLabel] =
    picker === "day" || itemPicker
      ? [labels.previousMonth, labels.nextMonth]
      : picker === "month"
        ? [labels.previousYear, labels.nextYear]
        : [labels.previousYearRange, labels.nextYearRange]
  const monthNames = getMonthNames(dateLocale, "long")
  const monthText = monthNames[fm]
  const yearText = formatYear(fy, dateLocale)
  const rangeText = [formatYear(yearRange.start, dateLocale), formatYear(yearRange.end, dateLocale)] as const

  const headerButton = (action: () => void) => ({
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === " ") e.preventDefault()
      if (e.key === "Enter") {
        e.preventDefault()
        action()
      }
    },
    onKeyUp: (e: React.KeyboardEvent) => {
      if (e.key === " ") {
        e.preventDefault()
        action()
      }
    },
  })

  const arrow = (dir: CalendarDirection): Part => {
    const disabled = dir < 0 ? !hasPrev : !hasNext
    const label = dir < 0 ? prevLabel : nextLabel
    const shortcut = dir < 0 ? labels.previousShortcut : labels.nextShortcut
    return {
      name: "NavButton", info: { direction: dir },
      props: {
        "data-slot": dir < 0 ? "calendar-previous" : "calendar-next",
        role: "button",
        tabIndex: disabled ? -1 : 0,
        // CalendarHeaderTemplate.js provides the purpose as name, description and title.
        "aria-label": label,
        "aria-description": label,
        "aria-keyshortcuts": shortcut,
        "aria-disabled": disabled || undefined,
        title: `${label} (${shortcut})`,
        className: cn("fiori-calheader-arrowbtn", disabled && "fiori-calheader-arrowbtn-disabled"),
        onMouseDown: e => { e.preventDefault(); if (e.button === 0) page(dir) },
        ...headerButton(() => page(dir)),
      } as CalendarExtraProps,
      content: <Icon icon={dir < 0 ? slimArrowLeft : slimArrowRight} className="fiori-calheader-arrowicon" />,
    }
  }
  const middleButton = (kind: CalendarHeaderKind): Part => {
    const range = kind === "year-range"
    const month = kind === "month"
    const action = () => showPicker(range ? "yearrange" : kind)
    const label = range ? labels.yearRangeButton(...rangeText) : month ? labels.monthButton(monthText) : labels.yearButton(yearText)
    const shortcut = range ? labels.yearRangeShortcut : month ? labels.monthShortcut : labels.yearShortcut
    const hidden = !!itemPicker || (range ? picker !== "year" : month
      ? picker !== "day" || selectionLevel !== "day"
      : (picker !== "day" && picker !== "month") || selectionLevel === "year")
    return {
      name: "HeaderButton", info: { buttonKind: kind },
      props: {
        "data-slot": `calendar-${kind}-button`,
        role: "button",
        tabIndex: 0,
        hidden,
        "aria-label": label,
        "aria-description": label,
        "aria-labelledby": range ? `${yearRangeLabelId}-value ${yearRangeLabelId}-purpose` : undefined,
        title: `${label} (${shortcut})`,
        "aria-keyshortcuts": month ? shortcut : shortcut?.replaceAll(" ", ""),
        className: "fiori-calheader-arrowbtn fiori-calheader-middlebtn",
        onClick: action,
        ...headerButton(action),
      } as CalendarExtraProps,
      customDefault: range ? <span>{`${rangeText[0]} - ${rangeText[1]}`}</span> : undefined,
      // CalendarHeaderTemplate.js year range links its visible range and
      // purpose. Keep both targets when a consumer replaces the visual text.
      ownedWhenCustomized: range ? <>
        <span hidden id={`${yearRangeLabelId}-value`}>{`${rangeText[0]} - ${rangeText[1]}`}</span>
        <span hidden id={`${yearRangeLabelId}-purpose`}>{label}</span>
      </> : undefined,
      content: range ? <>
        <span id={`${yearRangeLabelId}-value`}>{`${rangeText[0]} - ${rangeText[1]}`}</span>
        <span id={`${yearRangeLabelId}-purpose`} className="sr-only">{label}</span>
      </> : <span>{month ? monthText : yearText}</span>,
    }
  }
  const header = (kind: CalendarHeaderKind | CalendarDirection) => typeof kind === "number" ? arrow(kind) : middleButton(kind)
  const weekInfo = getCalendarWeekInfo(dateLocale, calendarWeekNumbering, firstDayOfWeek)
  const context = scopedCalendar({
    focusedDate: new Date(focused),
    selectedDates: selected.map(date => new Date(date)),
    picker: activePicker,
    labels,
    locale,
    weekConfig: { firstDay: weekInfo.firstDay, minimalDays: weekInfo.minimalDays, weekend: [...weekInfo.weekend] },
    components, classNames,
    focus: (date, moveDOMFocus) => new Date(setFocused(date, moveDOMFocus)),
    select: (date, action) => { if (!itemPicker) { setFocused(date); selectDay(startOfDay(date), action) } },
    showPicker, page,
  }, header)

  /* ---------------------------------------------------------------- pickers */
  const handleRootKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented || e.key !== "F4" || e.ctrlKey || e.altKey || e.metaKey) return
    e.preventDefault()
    if (itemPicker) return
    if (!e.shiftKey) {
      if (picker !== "month" && selectionLevel !== "year") showPicker("month")
    } else showPicker(picker !== "year" ? "year" : "yearrange")
  }

  // Run the owning F4 shortcut before nested custom content can consume it.
  // Keep the existing root keyboard handlers as the consumer override point.
  const guardShortcut = !!(getDayProps || renderDay || renderMonth || renderYear || Object.keys(components).length)
  const handleCapture: React.KeyboardEventHandler<HTMLDivElement> = event => {
    onKeyDownCapture?.(event)
    if (guardShortcut && event.key === "F4") handleRootKeyDown(event)
  }

  return (
    <CalendarContext.Provider value={context}>
    <LegendContext.Provider value={{ setType: setLegendType, labels }}>
      <div {...props} ref={setRoot} data-slot="calendar" data-sap-ui-fastnavgroup="true" className={cn("fiori-calendar", className, classNames.Root)}
        onKeyDownCapture={handleCapture}
        onKeyDown={event => { if (!guardShortcut || event.key !== "F4") handleRootKeyDown(event) }}
      >
        <div data-slot="calendar-layout" className={cn("fiori-cal-root", classNames.Layout)}>
          <div data-slot="calendar-header-container" className={cn("fiori-calheader", classNames.HeaderContainer)}>
            <CalendarHost part={{ name: "Header", props: { className: "fiori-calheader-root", "data-slot": "calendar-header" } as CalendarExtraProps, content: <>
              <CalendarNavButton direction={-1} />
              <div data-slot="calendar-header-buttons" className={cn("fiori-calheader-midcontainer", classNames.HeaderButtons)}>
                {itemPicker ? <span>{itemPicker.label}</span> : <>
                  <CalendarHeaderButton kind="month" />
                  <CalendarHeaderButton kind="year" />
                  <CalendarHeaderButton kind="year-range" />
                </>}
              </div>
              <CalendarNavButton direction={1} />
            </> }} />
          </div>
          <div data-slot="calendar-content" className={cn("fiori-cal-content", classNames.Content)}>
            {itemPicker && <CustomItemPicker model={itemPicker} />}
            {!itemPicker && picker === "day" && (
              <DayPicker
                focused={focused}
                today={today}
                selected={selected}
                secondDate={secondDate}
                selectionMode={selectionMode}
                locale={dateLocale}
                weekInfo={weekInfo}
                hideWeekNumbers={hideWeekNumbers}
                specialDates={specialDates?.map((special) => ({ ...special, tooltip: special.tooltip ?? legendTexts[special.type] }))}
                legendType={legendType}
                isDisabled={isDisabled}
                labels={labels}
                minDate={minDate}
                maxDate={maxDate}
                setFocused={setFocused}
                setSecondDate={setSecondDate}
                selectDay={selectDay}
                setSelected={setSelected}
                page={page}
                renderDay={renderDay}
                getDayLabel={getDayLabel}
                getDayProps={getDayProps}
                getWeekNumber={getWeekNumber}
              />
            )}
            {!itemPicker && picker === "month" && (
              <GridPicker
                kind="month"
                label={labels.monthPicker}
                rowSize={3}
                items={monthNames.map((name, m) => {
                  const date = new Date(fy, m, Math.min(focused.getDate(), new Date(fy, m + 1, 0).getDate()))
                  const outOfRange = fy * 12 + m < minY * 12 + minDate.getMonth() || fy * 12 + m > maxY * 12 + maxDate.getMonth()
                  return {
                    key: m,
                    date,
                    text: name,
                    focused: m === fm,
                    selected: selected.some((s) => s.getFullYear() === fy && s.getMonth() === m),
                    disabled: outOfRange,
                  }
                })}
                onMove={(n) => setFocused(modifyDateBy(focused, n, "month"))}
                onFocusItem={item => setFocused(item.date!)}
                onPage={dir => page(dir, true)}
                renderItem={renderMonth}
                onSelect={(item, source) => {
                  const d = item.date!
                  setFocused(d)
                  if (selectionLevel === "month") setSelected([d], d, source)
                  else showPicker("day")
                }}
              />
            )}
            {!itemPicker && picker === "year" && (
              <GridPicker
                kind="year"
                label={labels.yearPicker}
                rowSize={YEAR_ROW}
                items={Array.from({ length: YEAR_PAGE }, (_, i) => {
                  const y = yearRange.start + i
                  return {
                    key: y,
                    date: withYear(focused, y),
                    text: formatYear(y, dateLocale),
                    focused: y === fy,
                    selected: selected.some((s) => s.getFullYear() === y),
                    disabled: y < minY || y > maxY,
                  }
                })}
                onMove={(n) => setFocused(modifyDateBy(focused, n, "year"))}
                onFocusItem={item => setFocused(item.date!)}
                onPage={dir => page(dir, true)}
                renderItem={renderYear}
                onSelect={(item, source) => {
                  const d = item.date!
                  setFocused(d)
                  if (selectionLevel === "year") setSelected([d], d, source)
                  else showPicker(selectionLevel === "month" ? "month" : "day")
                }}
              />
            )}
            {!itemPicker && picker === "yearrange" && (
              <GridPicker
                kind="yearrange"
                label={labels.yearRangePicker}
                rowSize={RANGE_ROW}
                items={Array.from({ length: RANGE_PAGE }, (_, i) => {
                  const start = gridStart.current! + i * YEAR_PAGE
                  const end = start + YEAR_PAGE - 1
                  return {
                    key: start,
                    date: withYear(focused, start),
                    text: `${formatYear(start, dateLocale)} - ${formatYear(end, dateLocale)}`,
                    focused: fy >= start && fy <= end,
                    selected: selected.some((s) => s.getFullYear() >= start && s.getFullYear() <= end),
                    disabled: !((start >= minY && start <= maxY) || (end >= minY && end <= maxY)),
                  }
                })}
                onMove={(n) => setFocused(modifyDateBy(focused, n * YEAR_PAGE, "year"))}
                onFocusItem={item => setFocused(item.date!)}
                onPage={dir => page(dir, true)}
                onSelect={item => {
                  const d = item.date!
                  // The chosen range opens in the year picker with its 10th year focused (UI5 centers it).
                  setFocused(modifyDateBy(d, 9, "year"))
                  rangeStart.current = d.getFullYear()
                  showPicker("year")
                }}
              />
            )}
          </div>
        </div>
        {legend}
      </div>
      {!parentAnnouncement?.announceOutsideCalendar && announcementTarget && createPortal(region, announcementTarget)}
    </LegendContext.Provider>
    </CalendarContext.Provider>
  )
}

type DayPickerProps = {
  focused: Date
  today: Date
  selected: Date[]
  secondDate: Date | null
  selectionMode: CalendarSelectionMode
  locale: string
  weekInfo: ReturnType<typeof getCalendarWeekInfo>
  hideWeekNumbers?: boolean
  specialDates?: SpecialDate[]
  legendType: string | null
  isDisabled: (d: Date) => boolean
  labels: CalendarLabels
  minDate: Date
  maxDate: Date
  setFocused: (d: Date, focus?: boolean) => Date
  setSecondDate: (d: Date | null) => void
  selectDay: (d: Date, action: CalendarSelectionAction) => void
  setSelected: (dates: Date[], date: Date, source: CalendarSource) => void
  page: (direction: CalendarDirection, keyboard: boolean) => void
  renderDay?: CalendarProps["renderDay"]
  getDayLabel?: CalendarProps["getDayLabel"]
  getDayProps?: CalendarProps["getDayProps"]
  getWeekNumber?: CalendarProps["getWeekNumber"]
}

function DayPicker({
  focused,
  today,
  selected,
  secondDate,
  selectionMode,
  locale,
  weekInfo,
  hideWeekNumbers,
  specialDates,
  legendType,
  isDisabled,
  labels,
  setFocused,
  setSecondDate,
  selectDay,
  setSelected,
  page,
  renderDay,
  getDayLabel,
  getDayProps,
  getWeekNumber,
}: DayPickerProps) {
  const runtime = useCalendarRuntime()
  const { classNames, locale: resolvedLocale } = runtime.facade
  const { firstDay } = weekInfo
  const longNames = getDayNames(locale, "long")
  // DayPicker._buildDayNames uses LocaleData.getDays("abbreviated", "Gregorian")
  // from CLDR days/format. Include a day in Intl to request that format context;
  // weekday-only formatting returns German stand-alone names without the dots.
  const weekdayFormat = new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric" })
  let shortNames = Array.from({ length: 7 }, (_, index) => weekdayFormat.formatToParts(new Date(2024, 0, 7 + index)).find(part => part.type === "weekday")?.value ?? "")
  if (shortNames.some((n) => n.length > 4)) shortNames = getDayNames(locale, "narrow")

  // Special days, filtered by the focused legend item's type (Working / NonWorking always stay).
  const hasLegendType = !!legendType && !!specialDates?.some((s) => s.type === legendType)
  const specials = new Map<number, SpecialDate>()
  for (const s of specialDates ?? []) {
    if (hasLegendType && s.type !== legendType && s.type !== "Working" && s.type !== "NonWorking") continue
    if (!specials.has(dayKey(s.date))) specials.set(dayKey(s.date), s)
  }

  const first = new Date(focused.getFullYear(), focused.getMonth(), 1)
  const start = addDays(first, -((first.getDay() - firstDay + 7) % 7))
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i))
  const weeks = Array.from({ length: 6 }, (_, w) => days.slice(w * 7, w * 7 + 7))

  const keys = selected.map(dayKey)
  const isSelected = (d: Date) =>
    selectionMode === "range" ? keys.length > 0 && (dayKey(d) === keys[0] || dayKey(d) === keys[keys.length - 1]) : keys.includes(dayKey(d))
  const isBetween = (d: Date) => {
    if (selectionMode !== "range" || !keys.length) return false
    const other = keys.length === 1 ? (secondDate ? dayKey(secondDate) : null) : keys[keys.length - 1]
    if (other === null) return false
    const k = dayKey(d)
    return k > Math.min(keys[0], other) && k < Math.max(keys[0], other)
  }
  const isWeekendDay = (d: Date) => weekInfo.weekend.includes(d.getDay())

  const cellDate = (el: EventTarget) => {
    const key = (el as HTMLElement).closest<HTMLElement>('[data-slot="calendar-day"]')?.dataset.date
    return key ? days.find((d) => String(dayKey(d)) === key) : undefined
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const { key, shiftKey: shift, ctrlKey, metaKey, altKey: alt } = e
    const ctrl = ctrlKey || metaKey
    const plain = !shift && !ctrl && !alt
    let handled = true
    if (key === "Enter" && !ctrl && !alt) {
      const d = cellDate(e.target)
      if (d) {
        setFocused(d)
        selectDay(d, { source: "keyboard", shiftKey: shift })
      }
    } else if (key === " " && !ctrl && !alt) {
      // Selection happens on keyup, like UI5.
    // UI5 DayPicker.js/_onkeydown uses chronological -1/+1 unconditionally in RTL too.
    } else if (key === "ArrowLeft" && plain) setFocused(addDays(focused, -1))
    else if (key === "ArrowRight" && plain) setFocused(addDays(focused, 1))
    else if (key === "ArrowUp" && plain) setFocused(addDays(focused, -7))
    else if (key === "ArrowDown" && plain) setFocused(addDays(focused, 7))
    else if ((key === "PageUp" || key === "PageDown") && !(ctrl && !shift)) {
      const dir = key === "PageUp" ? -1 : 1
      if (plain) page(dir, true)
      else if (ctrl && shift && !alt) setFocused(modifyDateBy(focused, 10 * dir, "year"))
      else if ((shift && !alt) || (alt && !shift)) setFocused(modifyDateBy(focused, dir, "year"))
      else handled = false
    } else if ((key === "Home" || key === "End") && plain) {
      const row = weeks.find((w) => w.some((d) => isSameDay(d, focused)))!
      setFocused(key === "Home" ? row[0] : row[6])
    } else if ((key === "Home" || key === "End") && ctrl && !shift && !alt) {
      setFocused(key === "Home" ? first : new Date(focused.getFullYear(), focused.getMonth() + 1, 0))
    } else handled = false
    if (handled) e.preventDefault()
  }
  const onKeyUp = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== " " || e.ctrlKey || e.altKey || e.metaKey) return
    const d = cellDate(e.target)
    if (!d) return
    if (e.shiftKey && selectionMode === "multiple") {
      // Shift+Space toggles the whole week of the focused day.
      const row = weeks.find((w) => w.some((x) => isSameDay(x, d)))!.filter((x) => !isDisabled(x))
      const all = row.every((x) => selected.some((s) => isSameDay(s, x)))
      const next = all ? selected.filter((s) => !row.some((x) => isSameDay(x, s))) : [...selected, ...row.filter((x) => !selected.some((s) => isSameDay(s, x)))]
      setSelected(next, d, "keyboard")
    } else {
      setFocused(d)
      selectDay(d, { source: "keyboard" })
    }
  }

  const cells = new Map<number, Part>()
  const rows = new Map<number, Part>()
  const rowHeaders = new Map<number, Part>()
  const weekModels: CalendarWeekInfo[] = []
  const weekFormatter = getWeekNumber && new Intl.NumberFormat(resolvedLocale, { useGrouping: false })
  const rowModels = weeks.map(week => {
    const key = dayKey(week[0])
    // DayPicker.js:_buildWeeks formats the row's last day using pattern w.
    const defaultNumber = calendarWeekNumber(week[6], weekInfo)
    const info: CalendarWeekInfo = {
      days: week.map(date => new Date(date)),
      weekStart: new Date(week[0]), weekEnd: new Date(week[6]), defaultNumber, locale: resolvedLocale,
    }
    weekModels.push(info)
    const wn = hideWeekNumbers ? defaultNumber : getWeekNumber?.(info) ?? defaultNumber
    // DayPickerTemplate shares the same numeric value between the label and the cell text.
    const weekHeader: Part = {
      name: "WeekNumber", info: { week: info, weekNumber: wn },
      props: { role: "rowheader", "data-slot": "calendar-week-number", "aria-label": labels.calendarWeek(wn), className: "fiori-dp-weekname-container" } as CalendarExtraProps,
      content: <span className="fiori-dp-weekname">{weekFormatter ? weekFormatter.format(wn) : wn}</span>,
    }
    if (!hideWeekNumbers) rowHeaders.set(key, weekHeader)
    const row = week.map(date => {
      const dateKey = dayKey(date)
      const special = specials.get(dateKey)
      const otherMonth = date.getMonth() !== focused.getMonth()
      const disabled = isDisabled(date)
      const now = isSameDay(date, today)
      const sel = isSelected(date)
      const between = isBetween(date)
      const nonWorking = (isWeekendDay(date) || special?.type === "NonWorking") && special?.type !== "Working"
      const typed = special && special.type !== "Working" && special.type !== "NonWorking"
      const tooltip = [now && labels.today, nonWorking && labels.nonWorkingDay, typed && special.tooltip].filter(Boolean).join(" ")
      let ariaLabel = formatLongDate(date, locale) + (tooltip ? ` ${tooltip}` : "")
      const rangeEnd = selectionMode === "range" && sel && keys.length > 1 && dateKey === keys[keys.length - 1]
      const rangeStart = selectionMode === "range" && sel && dateKey === keys[0]
      if (rangeEnd) ariaLabel = labels.rangeEnd(ariaLabel)
      else if (rangeStart) ariaLabel = labels.rangeStart(ariaLabel)
      else if (between) ariaLabel = labels.rangeBetween(ariaLabel)
      const isFocused = isSameDay(date, focused)
      const marker = special && <div className={cn("fiori-dp-specialday", classNames.SpecialDay)} data-slot="calendar-special-day" data-type={special.type} />
      const defaultContent = <><span data-slot="calendar-day-text" className={cn("fiori-dp-daytext", classNames.DayText)}>{date.getDate()}</span>{marker}</>
      const day: CalendarDayInfo = {
        date: new Date(date), locale: resolvedLocale, isToday: now, isFocused, isSelected: sel,
        isRangeStart: rangeStart, isRangeEnd: rangeEnd, isInRange: between,
        isOtherMonth: otherMonth, isWeekend: nonWorking, isDisabled: disabled,
        specialDate: special ? { ...special, date: new Date(special.date) } : undefined, defaultContent,
      }
      const suffix = getDayLabel?.(day)?.trim()
      cells.set(dateKey, {
        name: "DayCell", info: { day }, extra: getDayProps?.(day), focusableContent: !!renderDay,
        content: renderDay ? renderDay(day) : defaultContent,
        props: {
          role: "gridcell",
          "data-slot": "calendar-day",
          "data-date": dateKey,
          "data-focus-ref": isFocused ? "" : undefined,
          "data-focused": isFocused || undefined,
          "data-special-day": special?.type,
          "data-special-type": special?.type,
          "data-today": now || undefined,
          "data-selected": sel || between || undefined,
          "data-range-start": rangeStart || undefined,
          "data-range-end": rangeEnd || undefined,
          "data-in-range": between || undefined,
          "data-other-month": otherMonth || undefined,
          "data-weekend": nonWorking || undefined,
          "data-disabled": disabled || undefined,
          tabIndex: isFocused ? 0 : -1,
          title: tooltip || undefined,
          "aria-selected": sel || between,
          "aria-label": suffix ? `${ariaLabel} ${suffix}` : ariaLabel,
          "aria-disabled": disabled || otherMonth || undefined,
          className: cn(
            "fiori-dp-item",
            sel && "fiori-dp-item--selected",
            between && "fiori-dp-item--selected-between",
            now && "fiori-dp-item--now",
            otherMonth && "fiori-dp-item--othermonth",
            nonWorking && "fiori-dp-item--weekend",
            disabled && "fiori-dp-item--disabled"
          ),
        } as CalendarExtraProps,
      })
      return day
    })
    rows.set(key, { name: "Row", info: { week: info },
      props: { role: "row", "data-slot": "calendar-row", className: "fiori-dp-weeks-row" } as CalendarExtraProps,
      content: <>{!hideWeekNumbers && <CalendarHost part={weekHeader} />}{row.map(day =>
        <CalendarCell key={dayKey(day.date)} item={day.date} />)}</>,
    })
    return { key, days: row }
  })

  const grid: Part = {
    name: "Grid",
    // DayPickerTemplate.js exposes selection on the cells, without
    // aria-multiselectable on the grid in Multiple or Range.
    props: { role: "grid", "aria-roledescription": "Gregorian calendar", "data-slot": "calendar-grid", className: "fiori-dp-content" } as CalendarExtraProps,
    content: <>
      <div role="row" data-slot="calendar-column-headers" className={cn("fiori-dp-days-names-container", classNames.Row)}>
        {!hideWeekNumbers && <div role="columnheader" data-slot="calendar-column-header" className={cn("fiori-dp-dayname", classNames.ColumnHeader)}>
          <span className="fiori-hidden-text">{labels.weekNumber}</span>
        </div>}
        {Array.from({ length: 7 }, (_, i) => {
          const wd = (firstDay + i) % 7
          return <div key={wd} role="columnheader" data-slot="calendar-column-header" aria-label={longNames[wd]} className={cn("fiori-dp-dayname", classNames.ColumnHeader)}>{shortNames[wd]}</div>
        })}
      </div>
      {rowModels.map(row => <CalendarRow key={row.key} rowKey={row.key} />)}
    </>,
  }
  const scope = scopedGrid(runtime, {
    grid,
    row: key => requirePart(rows.get(key), "Unknown Calendar day row"),
    cell: date => requirePart(date instanceof Date ? cells.get(dayKey(date)) : undefined, "Unknown Calendar day cell"),
    week: week => requirePart(rowHeaders.get(weekKey(week)), "Unknown Calendar week header"),
  }, { dayGrid: { days: rowModels.flatMap(row => row.days), rows: rowModels, weeks: weekModels } })

  const replacements = runtime.facade.components
  const protectEvents = !!(getDayProps || renderDay || replacements.DayCell || replacements.DayGrid || replacements.Grid || replacements.Row)
  const mouseDown: React.MouseEventHandler<HTMLDivElement> = e => {
    const d = cellDate(e.target)
    if (!d || isDisabled(d)) return
    const element = e.target as HTMLElement
    const cell = element.closest('[data-slot="calendar-day"]')
    const control = element.closest('[tabindex="-1"]')
    const nestedControl = !!control && cell !== control && cell?.contains(control)
    if (nestedControl) e.preventDefault()
    setFocused(d, !!nestedControl)
  }
  const click: React.MouseEventHandler<HTMLDivElement> = e => {
    const d = cellDate(e.target)
    if (d) selectDay(d, { source: "pointer", shiftKey: e.shiftKey })
  }
  const mouseOver: React.MouseEventHandler<HTMLDivElement> = e => {
    if (selectionMode !== "range" || selected.length !== 1) return
    const d = cellDate(e.target)
    if (d && !isSameDay(d, secondDate)) setSecondDate(d)
  }
  const dayGrid: Part = {
    name: "DayGrid",
    props: {
      "data-picker": "day",
      "data-slot": "calendar-day-grid",
      className: "fiori-dp-root",
      "data-hide-week-numbers": hideWeekNumbers ? "" : undefined,
      onKeyDown: protectEvents ? undefined : onKeyDown,
      onKeyUp: protectEvents ? undefined : onKeyUp,
      onMouseDown: protectEvents ? undefined : mouseDown,
      onMouseOver: protectEvents ? undefined : mouseOver,
      // A bubbling click keeps Chromium's delegated-click wrapper in the AX
      // tree. Custom content invokes the owning action before target handlers.
      onClick: e => { if (!protectEvents) click(e) },
      onKeyDownCapture: protectEvents ? onKeyDown : undefined,
      onKeyUpCapture: protectEvents ? onKeyUp : undefined,
      onMouseDownCapture: protectEvents ? mouseDown : undefined,
      onMouseOverCapture: protectEvents ? mouseOver : undefined,
      onClickCapture: protectEvents ? click : undefined,
    } as CalendarExtraProps,
    content: <CalendarGrid />,
  }
  return <CalendarContext.Provider value={scope}><CalendarHost part={dayGrid} /></CalendarContext.Provider>
}

type GridItem = CalendarGridItem & { focused: boolean; selected: boolean; disabled: boolean }

type GridPickerProps = {
  kind: CalendarItemInfo["kind"]
  label: string
  items: readonly GridItem[]
  rowSize: number
  onMove: (amount: number) => void
  onFocusItem: (item: GridItem) => void
  onSelect: (item: GridItem, source: CalendarSource) => void
  onPage: (direction: CalendarDirection) => void
  renderItem?: (item: CalendarItemInfo) => React.ReactNode
  gridRef?: React.Ref<HTMLDivElement>
  onFocus?: React.FocusEventHandler<HTMLDivElement>
  onBlur?: React.FocusEventHandler<HTMLDivElement>
}

function gridKey(key: CalendarItemKey) {
  return `${typeof key}:${key}`
}

/** Shared item grid for UI5 month/year/year-range and consumer-defined keyed models. */
function GridPicker({
  kind, label, items, rowSize, onMove, onFocusItem, onSelect, onPage, renderItem, gridRef, onFocus, onBlur,
}: GridPickerProps) {
  const runtime = useCalendarRuntime()
  const custom = kind === "item"
  const { classNames, locale } = runtime.facade
  const prefix = kind === "month" ? "mp" : kind === "yearrange" ? "yrp" : "yp"
  const current = items.findIndex(item => item.focused)
  const itemByKey = new Map(items.map(item => [item.key, item]))
  const itemByDOMKey = new Map(items.map(item => [custom ? gridKey(item.key) : String(item.key), item]))
  const itemFor = (target: EventTarget) => {
    const cell = (target as HTMLElement).closest<HTMLElement>('[data-slot="calendar-cell"]')
    return itemByDOMKey.get(cell?.dataset.gridIdentity ?? cell?.dataset.key ?? "")
  }
  const select = (target: EventTarget, source: CalendarSource) => {
    const item = itemFor(target)
    if (item && !item.disabled) onSelect(item, source)
  }
  const focusEdge = (key: "Home" | "End", ctrl: boolean) => {
    const from = ctrl ? 0 : Math.floor(Math.max(current, 0) / rowSize) * rowSize
    const to = ctrl ? items.length : Math.min(items.length, from + rowSize)
    const row = items.slice(from, to)
    const item = custom
      ? key === "Home" ? row.find(item => !item.disabled) : [...row].reverse().find(item => !item.disabled)
      : row[key === "Home" ? 0 : row.length - 1]
    if (item) onFocusItem(item)
  }

  const cells = new Map<CalendarItemKey, Part>()
  const infos = items.map(item => {
    const defaultContent = <span data-slot="calendar-item-text" className={cn(kind === "month" ? "fiori-dp-monthtext" : "fiori-dp-yeartext", classNames.ItemText)}>{item.text}</span>
    const info: CalendarItemInfo = { ...item, date: item.date ? new Date(item.date) : undefined, kind, locale, defaultContent }
    cells.set(item.key, {
      name: "Cell", info: { item: info }, content: renderItem ? renderItem(info) : defaultContent,
      focusableContent: !!renderItem, customName: item.text,
      props: {
        role: "gridcell", "data-slot": "calendar-cell", "data-key": item.key,
        "data-grid-identity": custom ? gridKey(item.key) : undefined,
        "data-focus-ref": item.focused ? "" : undefined,
        "data-focused": item.focused || undefined, "data-selected": item.selected || undefined, "data-disabled": item.disabled || undefined,
        tabIndex: item.focused ? 0 : -1,
        // MonthPickerTemplate.js and YearPickerTemplate.js use the visible
        // month/year as the name. Keep it when content replaces that text.
        "aria-label": custom || renderItem || runtime.facade.components.Cell ? item.text : undefined,
        "aria-selected": item.selected, "aria-disabled": item.disabled || undefined,
        style: custom ? { width: `calc(100% / ${rowSize})` } : undefined,
        className: cn(`fiori-${prefix}-item`, item.selected && `fiori-${prefix}-item--selected`, item.disabled && `fiori-${prefix}-item--disabled`),
      } as CalendarExtraProps,
    })
    return info
  })
  const rows = Array.from({ length: Math.ceil(infos.length / rowSize) }, (_, index): Part => ({
    name: "Row",
    props: { role: "row", "data-slot": "calendar-row", className: kind === "month" ? "fiori-mp-quarter" : `fiori-${prefix}-interval-container` } as CalendarExtraProps,
    content: infos.slice(index * rowSize, (index + 1) * rowSize).map(item => <CalendarCell key={gridKey(item.key)} item={item} />),
  }))
  const grid: Part = {
    name: "GridPicker",
    props: {
      ref: gridRef, role: "grid", "data-picker": kind, "data-slot": "calendar-grid-picker",
      "aria-label": custom ? label : undefined,
      "aria-roledescription": custom ? undefined : label,
      "aria-readonly": "false", "aria-multiselectable": "false",
      tabIndex: custom && current < 0 ? 0 : undefined,
      className: cn(`fiori-${prefix}-root`, classNames.Grid),
      onFocusCapture: onFocus, onBlurCapture: onBlur,
      // UI5 MonthPicker/YearPicker/YearRangePicker._onkeydown retain chronological
      // Left/Right in RTL. A consumer item grid uses spatial keys.
      onKeyDownCapture: e => {
        const ctrl = e.ctrlKey || e.metaKey
        if (e.altKey || e.shiftKey) return
        const rtl = custom && getComputedStyle(e.currentTarget).direction === "rtl"
        if (e.key === "Enter" && !ctrl) select(e.target, "keyboard")
        else if (e.key === " " && !ctrl) { /* UI5 commits selection on keyup. */ }
        else if (e.key === "ArrowLeft" && !ctrl) onMove(rtl ? 1 : -1)
        else if (e.key === "ArrowRight" && !ctrl) onMove(rtl ? -1 : 1)
        else if (e.key === "ArrowUp" && !ctrl) onMove(-rowSize)
        else if (e.key === "ArrowDown" && !ctrl) onMove(rowSize)
        else if (e.key === "PageUp" && !ctrl) onPage(-1)
        else if (e.key === "PageDown" && !ctrl) onPage(1)
        else if (e.key === "Home" || e.key === "End") focusEdge(e.key, ctrl)
        else return
        e.preventDefault()
      },
      onKeyUpCapture: e => {
        if (e.key !== " " || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return
        e.preventDefault()
        select(e.target, "keyboard")
      },
      onMouseDownCapture: e => {
        const item = itemFor(e.target)
        const element = e.target as HTMLElement
        const cell = element.closest('[data-slot="calendar-cell"]')
        const control = element.closest('[tabindex="-1"]')
        if (item && !item.disabled && control && cell !== control && cell?.contains(control)) {
          e.preventDefault()
          onFocusItem(item)
        }
      },
      onClickCapture: e => select(e.target, "pointer"),
    } as CalendarExtraProps,
    content: rows.map((_, rowKey) => <CalendarRow key={rowKey} rowKey={rowKey} />),
  }
  const scope = scopedGrid(runtime, {
    grid,
    row: key => requirePart(rows[key], "Unknown Calendar item row"),
    week: () => { throw new Error("Calendar item grids have no week headers") },
    cell: item => requirePart(item instanceof Date ? undefined : cells.get(item.key), "Unknown Calendar item cell"),
  }, { gridPicker: {
    kind, items: infos, rowSize, focusedKey: items[current]?.key, selectedKeys: items.filter(item => item.selected).map(item => item.key),
    focusItem: key => { const item = itemByKey.get(key); if (item && !item.disabled) onFocusItem(item) },
    selectItem: (key, source) => { const item = itemByKey.get(key); if (item && !item.disabled) onSelect(item, source) },
  } })
  return <CalendarContext.Provider value={scope}><CalendarHost part={grid} /></CalendarContext.Provider>
}

function CustomItemPicker({ model }: { model: CalendarItemPicker }) {
  const { facade } = useCalendarRuntime()
  const { t } = useFioriLocale(facade.locale)
  const { items, rowSize } = model
  const [innerKey, setInnerKey] = React.useState(model.defaultFocusedKey)
  const [innerSelected, setInnerSelected] = React.useState(model.defaultSelectedKeys ?? [])
  const requested = model.focusedKey ?? innerKey
  const effective = items.find(item => item.key === requested && !item.disabled) ?? items.find(item => !item.disabled)
  const index = items.findIndex(item => item === effective)
  const selected = model.selectedKeys ?? innerSelected
  const root = React.useRef<HTMLDivElement>(null)
  const focusInside = React.useRef(false)
  const pending = React.useRef(false)
  const previousKey = React.useRef(effective?.key)
  const { announce, region } = useCalendarSelectionAnnouncement()
  if (!Number.isInteger(rowSize) || rowSize <= 0) throw new Error("Calendar itemPicker.rowSize must be a positive integer")
  if (new Set(items.map(item => item.key)).size !== items.length) throw new Error("Calendar itemPicker keys must be unique")

  const focus = (item: GridItem) => {
    pending.current = true
    if (model.focusedKey === undefined) setInnerKey(item.key)
    if (effective?.key !== item.key) model.onFocusedKeyChange?.(item.key)
    if (effective?.key === item.key) root.current?.querySelector<HTMLElement>("[data-focus-ref]")?.focus()
  }
  React.useLayoutEffect(() => {
    const changedKey = previousKey.current !== effective?.key
    previousKey.current = effective?.key
    if (!pending.current && !(changedKey && focusInside.current)) return
    pending.current = false
    const grid = root.current
    ;(grid?.querySelector<HTMLElement>("[data-focus-ref]") ?? grid)?.focus()
  })
  const move = (amount: number) => {
    if (index < 0) return
    const candidate = Math.max(0, Math.min(items.length - 1, index + amount))
    const direction = Math.sign(amount)
    for (let i = candidate; i >= 0 && i < items.length; i += direction) {
      if (!items[i].disabled) { focusItem(items[i]); return }
    }
    for (let i = candidate - direction; direction * (i - index) > 0; i -= direction) {
      if (!items[i].disabled) { focusItem(items[i]); return }
    }
  }
  const gridItems = items.map(item => ({ ...item, focused: item === effective, selected: selected.includes(item.key), disabled: !!item.disabled }))
  const focusItem = (item: CalendarGridItem) => {
    const next = gridItems.find(candidate => candidate.key === item.key)
    if (next) focus(next)
  }
  return <>
    <GridPicker kind="item" label={model.label} items={gridItems} rowSize={rowSize}
      gridRef={root}
      onFocus={() => { focusInside.current = true }}
      onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) focusInside.current = false }}
      onMove={move} onPage={facade.page} onFocusItem={focus}
      onSelect={(item, source) => {
        focus(item)
        const keys = [item.key]
        if (model.selectedKeys === undefined) setInnerSelected(keys)
        model.onSelectedKeysChange?.([...keys], { item: items.find(candidate => candidate.key === item.key)!, source })
        // DayPicker.js uses LIST_ITEM_SELECTED. Consumer items include their own name.
        announce(model.texts?.selected?.(item.text) ?? `${item.text} ${t("LIST_ITEM_SELECTED", "Selected")}`)
      }}
    />
    {region}
  </>
}

/* --------------------------------------------------------------------- legend */

type CalendarLegendItemType = "Today" | "Selected" | "Working" | "NonWorking" | `Type${string}`

type CalendarLegendTexts = {
  today: string
  selected: string
  working: string
  nonWorking: string
  roleDescription: string
}
type CalendarLegendProps = React.ComponentProps<"div"> & {
  hideToday?: boolean
  hideSelectedDay?: boolean
  hideWorkingDay?: boolean
  hideNonWorkingDay?: boolean
  locale?: string
  texts?: Partial<CalendarLegendTexts>
  /** Text of the built-in items. */
  todayText?: string
  selectedDayText?: string
  workingDayText?: string
  nonWorkingDayText?: string
}

/** Mirrors ui5-calendar-legend: the built-in items precede consumer content. */
function CalendarLegend({
  hideToday,
  hideSelectedDay,
  hideWorkingDay,
  hideNonWorkingDay,
  todayText: todayTextProp,
  selectedDayText: selectedDayTextProp,
  workingDayText: workingDayTextProp,
  nonWorkingDayText: nonWorkingDayTextProp,
  locale: localeProp, texts, ref: consumerRef, id, className, children,
  "aria-label": ariaLabel, "aria-labelledby": labelledBy,
  ...props
}: CalendarLegendProps) {
  const runtime = React.useContext(CalendarContext)
  const { t } = useFioriLocale(localeProp ?? runtime?.facade.locale)
  const todayText = todayTextProp ?? texts?.today ?? t("CAL_LEGEND_TODAY_TEXT", "Today") // UI5 CAL_LEGEND_TODAY_TEXT
  const selectedDayText = selectedDayTextProp ?? texts?.selected ?? t("CAL_LEGEND_SELECTED_TEXT", "Selected Day") // UI5 CAL_LEGEND_SELECTED_TEXT
  const workingDayText = workingDayTextProp ?? texts?.working ?? t("CAL_LEGEND_WORKING_DAY_TEXT", "Working Day") // UI5 CAL_LEGEND_WORKING_DAY_TEXT
  const legendRoleDescription = texts?.roleDescription ?? t("CAL_LEGEND_ROLE_DESCRIPTION", "Calendar Legend") // UI5 CAL_LEGEND_ROLE_DESCRIPTION
  const nonWorkingDayText = nonWorkingDayTextProp ?? texts?.nonWorking ?? t("CAL_LEGEND_NON_WORKING_DAY_TEXT", "Non-Working Day") // UI5 CAL_LEGEND_NON_WORKING_DAY_TEXT

  const ctx = React.useContext(LegendContext)
  const [current, setCurrent] = React.useState(0)
  const ref = React.useRef<HTMLDivElement>(null)
  const setRoot = React.useCallback((node: HTMLDivElement | null) => {
    ref.current = node
    if (typeof consumerRef === "function") return consumerRef(node)
    if (consumerRef) consumerRef.current = node
  }, [consumerRef])
  const items = () => [...(ref.current?.querySelectorAll<HTMLElement>("[data-slot=calendar-legend-item]") ?? [])]
  // CalendarLegend.js uses ItemNavigation and retains the last active item.
  React.useLayoutEffect(() => {
    const all = items()
    all.forEach((el, i) => (el.tabIndex = i === Math.min(current, all.length - 1) ? 0 : -1))
  })
  const part: Part = {
    name: "Legend",
    props: {
      id, ref: setRoot, "data-slot": "calendar-legend", role: "list", "aria-roledescription": legendRoleDescription,
      "aria-label": ariaLabel, "aria-labelledby": labelledBy, className: cn("fiori-calendar-legend-root", className),
      onFocus: e => {
        const item = (e.target as HTMLElement).closest<HTMLElement>('[data-slot="calendar-legend-item"]')
        if (!item) return
        const i = items().indexOf(item)
        if (i >= 0) setCurrent(i)
        ctx?.setType(item.dataset.type ?? null)
      },
      onBlur: () => ctx?.setType(null),
      onKeyDown: e => {
        const all = items()
        const i = all.indexOf(e.target as HTMLElement)
        if (i < 0) return
        const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0
        if (!step) return
        e.preventDefault()
        all[Math.min(Math.max(i + step, 0), all.length - 1)]?.focus()
      },
    } as CalendarExtraProps,
    content: <>
      {!hideToday && <CalendarLegendItem type="Today" text={todayText} />}
      {!hideSelectedDay && <CalendarLegendItem type="Selected" text={selectedDayText} />}
      {!hideWorkingDay && <CalendarLegendItem type="Working" text={workingDayText} />}
      {!hideNonWorkingDay && <CalendarLegendItem type="NonWorking" text={nonWorkingDayText} />}
      {children}
    </>,
  }
  return <CalendarHost part={part} extra={props} />
}

type CalendarLegendItemProps = React.ComponentProps<"div"> & {
  type: CalendarLegendItemType
  text: string
  /** @experimental Optional content rendered inside the owned listitem. */
  children?: React.ReactNode
  /** @experimental Decorative content inside the owned marker. */
  marker?: React.ReactNode
}

function CalendarLegendItem({
  type, text, children, marker, className, id, ref, "aria-label": ariaLabel, "aria-labelledby": labelledBy, ...props
}: CalendarLegendItemProps) {
  const context = React.useContext(CalendarContext)?.facade
  const { locale } = useFioriLocale(context?.locale)
  const classNames = context?.classNames
  // CalendarLegendItemTemplate.js keeps the listitem and marker separate
  // from CalendarLegend.js's DOM focus and highlight delegation.
  const part: Part = {
    name: "LegendItem", info: { legendItem: { type, text, locale } }, focusableContent: children !== undefined || marker !== undefined,
    props: {
      id, ref, "data-slot": "calendar-legend-item", "data-type": type, "data-legend-text": text,
      role: "listitem", tabIndex: -1, className: cn("fiori-calendar-legend-item", className),
      "aria-label": ariaLabel ?? (children !== undefined || context?.components.LegendItem ? text : undefined),
      "aria-labelledby": labelledBy,
    } as CalendarExtraProps,
    content: <>
      <div data-slot="calendar-legend-marker" className={cn("fiori-calendar-legend-item-box", classNames?.LegendMarker)} aria-hidden={marker !== undefined || undefined}>{marker}</div>
      <div data-slot="calendar-legend-text" className={cn("fiori-calendar-legend-item-text", classNames?.LegendText)}>{children ?? text}</div>
    </>,
  }
  // The inline host preserves the UI5 column geometry.
  return <span data-slot="calendar-legend-item-host" className={cn("fiori-calendar-legend-item-host", classNames?.LegendItemHost)}><CalendarHost part={part} extra={props} /></span>
}

export {
  Calendar,
  CalendarSelectionAnnouncementContext,
  useCalendarSelectionAnnouncement,
  calendarFieldExtensions,
  type CalendarFieldProps,
  CalendarLegend,
  CalendarLegendItem,
  CalendarCell, CalendarGrid, CalendarHeaderButton, CalendarNavButton, CalendarRow, useCalendar,
  type CalendarClassNames, type CalendarComponents, type CalendarContextValue,
  type CalendarDayInfo, type CalendarDayModel, type CalendarDirection, type CalendarExtraProps,
  type CalendarGridItem, type CalendarGridModel, type CalendarHeaderKind, type CalendarItemInfo, type CalendarItemKey, type CalendarItemPicker,
  type CalendarPartName, type CalendarPartProps, type CalendarSelectionAction, type CalendarSlot, type CalendarSource, type CalendarWeekInfo,
  type CalendarLegendProps, type CalendarLegendItemProps, type CalendarLegendTexts,
  type CalendarDayType,
  type CalendarLabels,
  type CalendarLegendItemType,
  type CalendarPicker,
  type CalendarProps,
  type CalendarWeekNumbering,
  type CalendarSelectionDetail,
  type CalendarSelectionMode,
  type CalendarTexts,
  type SpecialDate,
}

// UI5 keys resolved at the existing rendered/announced text owner.
const defaultLabelsKeys = {
  monthShortcut: "CALENDAR_HEADER_MONTH_BUTTON_SHORTCUT",
  yearShortcut: "CALENDAR_HEADER_YEAR_BUTTON_SHORTCUT",
  yearRangeShortcut: "CALENDAR_HEADER_YEAR_RANGE_BUTTON_SHORTCUT",
  nextShortcut: "CALENDAR_HEADER_MONTH_NEXT_BUTTON_SHORTCUT",
  previousShortcut: "CALENDAR_HEADER_MONTH_PREVIOUS_BUTTON_SHORTCUT",

  "previousMonth": "CALENDAR_HEADER_MONTH_PREVIOUS_BUTTON_TITLE",
  "nextMonth": "CALENDAR_HEADER_MONTH_NEXT_BUTTON_TITLE",
  "previousYear": "CALENDAR_HEADER_YEAR_PREVIOUS_BUTTON_TITLE",
  "nextYear": "CALENDAR_HEADER_YEAR_NEXT_BUTTON_TITLE",
  "previousYearRange": "CALENDAR_HEADER_YEAR_RANGE_PREVIOUS_BUTTON_TITLE",
  "nextYearRange": "CALENDAR_HEADER_YEAR_RANGE_NEXT_BUTTON_TITLE",
  "monthButton": "CALENDAR_HEADER_MONTH_BUTTON",
  "yearButton": "CALENDAR_HEADER_YEAR_BUTTON",
  "yearRangeButton": "CALENDAR_HEADER_YEAR_RANGE_BUTTON",
  "weekNumber": "DAY_PICKER_WEEK_NUMBER_TEXT",
  "calendarWeek": "DAY_PICKER_CALENDAR_WEEK",
  "today": "DAY_PICKER_TODAY",
  "nonWorkingDay": "DAY_PICKER_NON_WORKING_DAY",
  "rangeStart": "DAY_PICKER_SELECTED_RANGE_START",
  "rangeEnd": "DAY_PICKER_SELECTED_RANGE_END",
  "rangeBetween": "DAY_PICKER_SELECTED_RANGE_BETWEEN",
  "monthPicker": "MONTH_PICKER_DESCRIPTION",
  "yearPicker": "YEAR_PICKER_DESCRIPTION",
  "yearRangePicker": "YEAR_RANGE_PICKER_DESCRIPTION"
} as const
