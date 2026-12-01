import * as React from "react"
import {
  Calendar, CalendarCell, CalendarLegend, CalendarLegendItem, CalendarNavButton, CalendarRow, useCalendar,
  type CalendarComponents, type CalendarDayInfo, type CalendarGridItem, type CalendarPartProps,
} from "@/components/ui/calendar"
import { coverage, periodByNumber, periodOf, shiftPeriod } from "../fiscal-calendar/fiscal-adapter"
import { variants } from "../fiscal-calendar/fiscal-variants"

// Consumer-only posting rules. UI5 has no fiscal period item model.
const variant = variants.V3
const bounds = coverage(variant)
const localizePeriod = (period: number, locale: string) => `P${new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false }).format(period)}`
const FiscalModeContext = React.createContext<"period" | "day">("period")

function FiscalHeader() {
  const { focusedDate, locale } = useCalendar()
  const mode = React.useContext(FiscalModeContext)
  const period = periodOf(variant, focusedDate)
  const year = new Intl.NumberFormat(locale, { useGrouping: false }).format(period?.fiscalYear ?? focusedDate.getFullYear())
  return <>
    <CalendarNavButton direction={-1} />
    <div className="fiori-calheader-midcontainer">
      <span className="font-semibold" data-testid="fiscal-heading">
        {mode === "day" && period ? `${localizePeriod(period.period, locale)} · ` : ""}{year}
      </span>
    </div>
    <CalendarNavButton direction={1} />
  </>
}

function FiscalGrid() {
  const { gridPicker } = useCalendar()
  if (!gridPicker) return null
  const { rowSize, items } = gridPicker
  return <>{Array.from({ length: Math.ceil(items.length / rowSize) }, (_, key) =>
    <CalendarRow key={key} rowKey={key}>
      {items.slice(key * rowSize, (key + 1) * rowSize).map(item => <CalendarCell key={item.key} item={item} />)}
    </CalendarRow>)}</>
}

function boundaryPeriod(day: CalendarDayInfo) {
  const period = periodOf(variant, day.date)
  return period && !day.isOtherMonth && day.date.getDate() === period.start.getDate() ? period : null
}

function FiscalDay({ day, defaultContent }: CalendarPartProps) {
  const period = day && boundaryPeriod(day)
  return <>{defaultContent}{day && period &&
    <span aria-hidden="true" className="absolute end-0 top-0 text-(length:--sapFontSmallSize)">{` ${localizePeriod(period.period, day.locale)}`}</span>}</>
}

const periodParts: CalendarComponents = { Header: FiscalHeader, GridPicker: FiscalGrid }
const dayParts: CalendarComponents = { Header: FiscalHeader, DayCell: FiscalDay }

export function FiscalCalendarExample({ mode = "period", locale = "en-US" }: { mode?: "period" | "day"; locale?: string }) {
  const [date, setDate] = React.useState(new Date(2026, 2, 10))
  const [periodKey, setPeriodKey] = React.useState("")
  const [selectedDates, setSelectedDates] = React.useState<Date[]>([])
  const current = periodOf(variant, date)
  const year = current?.fiscalYear ?? 2025
  const itemMode = mode === "period"
  const items: CalendarGridItem[] = Array.from({ length: variant.regularPeriods + variant.specialPeriods }, (_, index) => {
    const number = index + 1
    const period = periodByNumber(variant, year, number)
    return { key: `${year}-${number}`, text: localizePeriod(number, locale), date: period?.start, disabled: !period }
  })
  return <FiscalModeContext.Provider value={mode}>
    <Calendar id="fiscal-calendar" aria-label={itemMode ? "Fiscal period calendar" : "Posting date calendar"}
      focusedDate={date} onFocusedDateChange={setDate} selectedDates={selectedDates}
      onSelectedDatesChange={setSelectedDates} locale={locale} minDate={bounds.min} maxDate={bounds.max}
      components={itemMode ? periodParts : dayParts}
      classNames={itemMode ? undefined : { DayCell: "relative" }}
      labels={{ previousMonth: itemMode ? "Previous fiscal year" : "Previous fiscal period", nextMonth: itemMode ? "Next fiscal year" : "Next fiscal period" }}
      getPage={(value, direction) => {
        const period = periodOf(variant, value)
        if (!period) return null
        return (itemMode ? periodByNumber(variant, period.fiscalYear + direction, 1) : shiftPeriod(variant, period, direction))?.start ?? null
      }}
      getDayLabel={itemMode ? undefined : day => {
        const period = periodOf(variant, day.date)
        if (!period) return ""
        const label = localizePeriod(period.period, day.locale)
        // Keep the visible day-and-badge text together in the accessible name.
        return boundaryPeriod(day) ? `${day.date.getDate()} ${label}` : label
      }}
      renderDay={itemMode ? undefined : day => day.defaultContent}
      legend={itemMode ? undefined : <CalendarLegend hideToday hideSelectedDay hideWorkingDay hideNonWorkingDay>
        <CalendarLegendItem type="Type01" text="Period boundary" marker={<span>◆</span>}>Period boundary</CalendarLegendItem>
      </CalendarLegend>}
      itemPicker={itemMode ? {
        items, rowSize: 4, label: "Fiscal periods", selectedKeys: periodKey ? [periodKey] : [],
        onSelectedKeysChange: keys => setPeriodKey(String(keys[0])),
      } : undefined}
    />
  </FiscalModeContext.Provider>
}
