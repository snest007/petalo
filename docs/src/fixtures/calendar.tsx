import * as React from "react"
import { FioriLocaleProvider } from "@/lib/fiori-locale"
import de from "../../../registry/i18n/de.json"
import zh from "../../../registry/i18n/zh-CN.json"
import ar from "../../../registry/i18n/ar.json"
import { Calendar, CalendarCell, CalendarGrid, CalendarHeaderButton, CalendarLegend, CalendarLegendItem, CalendarNavButton, CalendarRow, useCalendar, type CalendarComponents, type CalendarPartProps, type CalendarPicker, type CalendarSelectionDetail, type CalendarSelectionMode, type CalendarWeekNumbering, type SpecialDate } from "@/components/ui/calendar"

import { defineFixtures, readPageOptions } from "../fixture-types"

export type CalendarFixture = {
  /** yyyy-MM-dd */
  locale?: string
  dates?: string[]
  mode?: CalendarSelectionMode
  min?: string
  max?: string
  hideWeekNumbers?: boolean
  calendarWeekNumbering?: CalendarWeekNumbering
  picker?: CalendarPicker
  announcementText?: string
  special?: boolean
  legendOnly?: "defaults" | "custom"
  neutralExtension?: boolean
}

/** yyyy-MM-dd -> local Date */
export const d = (s: string) => {
  const [y, m, day] = s.split("-").map(Number)
  return new Date(y, m - 1, day)
}

export const SPECIAL: { value: string; type: SpecialDate["type"] }[] = [
  { value: "2024-03-04", type: "Type01" },
  { value: "2024-03-13", type: "Type05" },
  { value: "2024-03-20", type: "NonWorking" },
  { value: "2024-03-23", type: "Working" },
]

// Today marker: every dated case shows March 2024, far from the real today, so neither side marks a
// day as today. "calendar-today" has no selection: both sides show the current month (the same system
// clock) with today marked, so the marker itself is compared too.
export const CUSTOM_LEGEND = [{ type: "Type17", text: "Delivery" }, { type: "Type20", text: "Stocktake" }] as const

const neutral = ({ defaultContent }: CalendarPartProps) => <>{defaultContent}</>
const neutralComponents = { Header: neutral, DayGrid: () => <CalendarGrid />, Grid: neutral, Row: neutral, DayCell: neutral, NavButton: neutral, HeaderButton: neutral, WeekNumber: neutral }

function ProbeHeader({ defaultContent }: CalendarPartProps) {
  const calendar = useCalendar()
  return <>{defaultContent}<output hidden data-testid="calendar-facade">{Object.keys(calendar).sort().join(",")}</output></>
}

function ProbeDayGrid() {
  const calendar = useCalendar()
  const day = calendar.dayGrid?.days.find(item => item.isFocused)
  const props = day && calendar.getCellProps(day.date, { id: "hostile", role: "button", tabIndex: 7, "aria-selected": false, className: "getter-probe" })
  const week = calendar.dayGrid?.weeks[0]
  const row = calendar.dayGrid?.rows[0]
  const roles = [
    calendar.getGridProps().role,
    row && calendar.getRowProps(row.key).role,
    week && calendar.getRowHeaderProps(week).role,
    calendar.getHeaderButtonProps("month").role,
  ]
  return <>
    <CalendarGrid />
    <output hidden data-testid="calendar-getter">{JSON.stringify({ role: props?.role, selected: props?.["aria-selected"], tabIndex: props?.tabIndex, className: props?.className, roles })}</output>
  </>
}

function ProbeItemGrid() {
  const model = useCalendar().gridPicker!
  return <>{Array.from({ length: Math.ceil(model.items.length / model.rowSize) }, (_, rowKey) =>
    <CalendarRow key={rowKey} rowKey={rowKey}>
      {model.items.slice(rowKey * model.rowSize, (rowKey + 1) * model.rowSize).map(item =>
        <CalendarCell key={String(item.key)} item={item} data-testid={`item-${item.key}`} />)}
    </CalendarRow>)}</>
}

function AuditHeader() {
  return <>
    <CalendarNavButton direction={-1} className="h6-audit-nav">Previous</CalendarNavButton>
    <CalendarHeaderButton kind="month" className="h6-audit-button">Delivery month</CalendarHeaderButton>
    <CalendarHeaderButton kind="year-range" className="h6-audit-range">Delivery year range</CalendarHeaderButton>
    <CalendarNavButton direction={1} className="h6-audit-nav">Next</CalendarNavButton>
  </>
}

function AuditGrid() {
  const calendar = useCalendar()
  const rows = calendar.dayGrid?.rows ?? []
  return <CalendarGrid className="h6-audit-grid">
    {rows.map(row => <CalendarRow key={row.key} rowKey={row.key} className="h6-audit-row">
      {row.days.map(day => <CalendarCell key={day.date.getTime()} item={day.date} className="h6-audit-cell">
        <span data-h6-cell-content>{day.defaultContent}</span>
      </CalendarCell>)}
    </CalendarRow>)}
  </CalendarGrid>
}

function CalendarExtensionProbe({ mode, locale }: { mode: string; locale?: string }) {
  const [events, setEvents] = React.useState(0)
  const [revision, setRevision] = React.useState(0)
  const [focusedKey, setFocusedKey] = React.useState<string | number>(0)
  const [selectedKeys, setSelectedKeys] = React.useState<(string | number)[]>([])
  const [picker, setPicker] = React.useState<CalendarPicker>("day")
  const selected = d("2024-03-12")
  const itemMode = mode === "items" || mode === "controlled-items"
  const controlledItems = mode === "controlled-items"
  const controlledView = mode === "controlled-view"
  const itemPicker = itemMode ? {
    items: Array.from({ length: revision === 2 ? 0 : 10 }, (_, index) => ({
      key: revision * 10 + index, text: `Item ${revision * 10 + index}`, disabled: index === 1, date: selected,
    })),
    rowSize: 3, label: "Calendar items",
    ...(controlledItems ? { focusedKey, onFocusedKeyChange: setFocusedKey, selectedKeys } : {}),
    onSelectedKeysChange: (keys: (string | number)[]) => setSelectedKeys(keys),
  } : undefined
  const components: CalendarComponents = itemMode ? { Header: ProbeHeader, GridPicker: ProbeItemGrid }
    : mode === "broken" ? { DayGrid: () => <span>Calendar cells without wrappers</span> }
    : mode === "audit" ? { Header: AuditHeader, DayGrid: AuditGrid }
    : { Header: ProbeHeader, DayGrid: ProbeDayGrid, DayCell: neutral, HeaderButton: neutral, Legend: neutral, LegendItem: neutral }
  return <div id="calendar-extension-probe">
    <span id="calendar-day-description" hidden>Warehouse schedule</span>
    <Calendar locale={locale} aria-label="Extension calendar" defaultFocusedDate={selected} defaultSelectedDates={[selected]}
      {...(controlledView ? {
        picker, onPickerChange: setPicker,
        labels: { previousShortcut: "Alt+PageUp" },
        texts: { previousButtonShortcut: "Shift+PageUp", nextButtonShortcut: "Shift+PageDown" },
      } : {})}
      classNames={{ Header: "probe-header", DayCell: "probe-part-cell", LegendItem: "probe-legend-item" }}
      components={components}
      getDayProps={mode === "custom" ? () => ({
        role: "button", "aria-selected": false, tabIndex: 7, id: "stolen-day", ref: () => { throw new Error("The hostile ref must never run") },
        "aria-describedby": "calendar-day-description", className: "probe-consumer-cell", style: { outlineColor: "var(--sapLinkColor)" },
        onClick: () => setEvents(value => value + 1),
        onKeyDown: event => { event.preventDefault(); event.stopPropagation(); setEvents(value => value + 1) },
      }) : undefined}
      getDayLabel={mode === "custom" ? day => day.date.getDate() === 12 ? "Delivery window" : "" : undefined}
      renderDay={mode === "custom" ? day => <>{day.defaultContent}<button type="button" className="absolute end-0 top-0" aria-label="Details" data-date="19700101" data-locale={day.locale}>ⓘ</button></> : undefined}
      renderMonth={item => <span data-testid="calendar-custom-month" data-locale={item.locale}>{mode === "custom" ? item.text.slice(0, 1) : item.defaultContent}</span>}
      renderYear={item => <span data-testid="calendar-custom-year" data-locale={item.locale}>{mode === "custom" ? "Year" : item.defaultContent}</span>}
      getPage={(date, direction) => direction < 0 ? null : new Date(date.getFullYear(), date.getMonth(), date.getDate() + 7)}
      itemPicker={itemPicker}
      legend={mode === "custom" ? <CalendarLegend hideNonWorkingDay hideSelectedDay hideToday hideWorkingDay>
        <CalendarLegendItem type="Type01" text="Delivery" marker={<span>◆</span>}><button type="button">Delivery details</button></CalendarLegendItem>
        <CalendarLegendItem type="Type05" text="Training" />
      </CalendarLegend> : undefined}
      specialDates={mode === "custom" ? [{ date: selected, type: "Type01" }, { date: d("2024-03-13"), type: "Type05" }] : undefined}
    />
    {itemMode && <><button type="button" onClick={() => setRevision(1)}>Replace items</button><button type="button" onClick={() => setRevision(2)}>Remove items</button></>}
    <output data-testid="calendar-observer">{events}</output>
    <output data-testid="calendar-item-selection">{selectedKeys.join(",")}</output>
  </div>
}

function SelectFromContext({ defaultContent }: CalendarPartProps) {
  const { select } = useCalendar()
  return <>{defaultContent}<button type="button" onClick={() => select(d("2024-03-19"), { source: "pointer" })}>Select from custom header</button></>
}

function WeekNumberProbe({ week, weekNumber, defaultContent }: CalendarPartProps) {
  return <span data-default-week={week?.defaultNumber} data-resolved-week={weekNumber}>
    {defaultContent}
  </span>
}

function CalendarPolicyProbe({ mode, locale }: { mode: string; locale?: string }) {
  const [selection, setSelection] = React.useState("")
  const weeks = mode === "week"
  const picker = mode === "year" || mode === "month" ? mode : undefined
  const focus = d(weeks ? "2026-12-28" : "2024-03-12")
  function record(dates: Date[], { date, source, picker }: CalendarSelectionDetail) {
    const key = (day: Date) => `${day.getFullYear()}/${day.getMonth() + 1}/${day.getDate()}`
    setSelection(`${key(date)} ${picker} ${source} | ${dates.map(key).join(",")}`)
  }
  return <section id="calendar-policy-probe">
    <Calendar aria-label="Delivery calendar" locale={locale} defaultFocusedDate={focus} defaultSelectedDates={[focus]}
      selectionLevel={picker} selectionMode={mode === "range" || mode === "multiple" ? mode : undefined}
      onSelectedDatesChange={record}
      components={weeks ? { WeekNumber: WeekNumberProbe } : { Header: SelectFromContext }}
      renderDay={weeks ? day => day.defaultContent : undefined}
      getWeekNumber={weeks ? week => week.defaultNumber + 100 : undefined}
      labels={weeks ? { weekNumber: "Delivery week", calendarWeek: number => `Delivery week ${number}` } : undefined}
    />
    <output data-testid="calendar-policy-selection">{selection}</output>
  </section>
}

const localeTexts: Record<string, typeof de | typeof zh | typeof ar> = { "de-DE": de, "zh-CN": zh, "ar-EG": ar }

const calendarWeekFixtures = [
  { id: "de-DE", locale: "de-DE" },
  { id: "zh-CN", locale: "zh-CN" },
  { id: "en-US", locale: "en-US" },
  { id: "ar-EG", locale: "ar-EG" },
  { id: "iso", locale: "en-US", calendarWeekNumbering: "ISO_8601" },
  { id: "middle-eastern", locale: "de-DE", calendarWeekNumbering: "MiddleEastern" },
] satisfies { id: string; locale: string; calendarWeekNumbering?: CalendarWeekNumbering }[]

const weekCases = calendarWeekFixtures.flatMap(({ id, ...props }) => [
  { id: `calendar-weeks-${id}`, props: { ...props, dates: ["2027-01-15"] } },
  { id: `calendar-weeks-${id}-dec-2020`, props: { ...props, dates: ["2020-12-15"] } },
])

const renderFixture: import("../fixture-types").FixtureSet<CalendarFixture>["react"] = ({ locale, dates = [], mode = "single", min, max, hideWeekNumbers, calendarWeekNumbering, picker, special, announcementText, legendOnly, neutralExtension }) => {
  const query = new URLSearchParams(location.search)
  const policyMode = neutralExtension && query.get("calendar-h6b")
  if (policyMode) return <CalendarPolicyProbe mode={policyMode} locale={readPageOptions().locale} />
  const probeMode = neutralExtension && query.get("calendar-h6")
  if (probeMode) return <CalendarExtensionProbe mode={probeMode} locale={readPageOptions().locale} />
  return legendOnly ? (
    <CalendarLegend hideToday={legendOnly === "custom"} hideSelectedDay={legendOnly === "custom"}
      hideWorkingDay={legendOnly === "custom"} hideNonWorkingDay={legendOnly === "custom"}>
      {legendOnly === "custom" && CUSTOM_LEGEND.map(item => <CalendarLegendItem key={item.type} {...item} />)}
    </CalendarLegend>
  ) : (
    <Calendar
      locale={locale}
      components={neutralExtension ? neutralComponents : undefined}
      aria-label={locale ? "Calendar" : undefined}
      texts={announcementText ? { selected: announcementText } : undefined}
      selectionMode={mode}
      defaultSelectedDates={dates.map(d)}
      minDate={min ? d(min) : undefined}
      maxDate={max ? d(max) : undefined}
      hideWeekNumbers={hideWeekNumbers}
      calendarWeekNumbering={calendarWeekNumbering}
      initialPicker={picker}
      specialDates={special ? SPECIAL.map((s) => ({ date: d(s.value), type: s.type })) : undefined}
      legend={
        special ? (
          <CalendarLegend>
            <CalendarLegendItem type="Type01" text="Holiday" />
            <CalendarLegendItem type="Type05" text="Training" />
          </CalendarLegend>
        ) : undefined
      }
    />
  )
}

export default defineFixtures<CalendarFixture>({
  name: "calendar",
  a11yDiff: {
    "calendar-announcement-override": {
      "ignore": [],
      "reason": "UI5 CalendarHeaderTemplate.js:32 emits the i18n-defaults.js:257 value \"Shift + F4\". Compare the year button using the valid ARIA shortcut \"Shift+F4\" under the existing Calendar shortcut guard.",
      "calendarHeaderBug": { "shortcutAX": "/ax/0/children/2" }
    },
    "calendar-announcement-range-start": {
      "ignore": [],
      "reason": "UI5 CalendarHeaderTemplate.js:32 emits the i18n-defaults.js:257 value \"Shift + F4\". Compare the year button using the valid ARIA shortcut \"Shift+F4\" under the existing Calendar shortcut guard.",
      "calendarHeaderBug": { "shortcutAX": "/ax/0/children/2" }
    },
    "calendar-min-max": {
      "ignore": [
        "/ax/0/properties/disabled",
        "/ax/3/properties/disabled",
        "/snapshot/0/states/0",
        "/snapshot/3/states/0",
        "/ours/ax/0",
        "/ours/ax/0/children/4",
        "/ui5/ax/0",
        "/ui5/ax/0/children/4"
      ],
      "reason": "Unwrap the exact unnamed, state-free generic containers. CalendarHeaderTemplate.js:28,45 removes the unavailable arrows from Tab and omits aria-disabled. Calendar.js:850–865 blocks activation. Keep Petalo's disabled semantics on the two arrow buttons, independently asserted in the paired boundary test. The existing Calendar shortcut guard corrects the invalid shortcut from i18n-defaults.js:257 that CalendarHeaderTemplate.js:32 emits.",
      "calendarHeaderBug": {
        "shortcutAX": "/ax/2"
      }
    },
    "calendar-month-picker": {
      "ignore": [
        "/ours/ax/0",
        "/ui5/ax/0"
      ],
      "reason": "React/DOM difference in calendar: these exact current-capture paths are unnamed, description-free, value-free generic wrappers with no properties. Unwrap only these wrappers and compare every descendant role, name, description, state and order. Documented UI5 bug: CalendarHeaderTemplate.js:32–33 emits the i18n-defaults.js:257–258 shortcut \"Shift + F4\", invalid ARIA shortcut grammar; this exact year/year-range node alone is corrected to \"Shift+F4\" under strict runtime checks.",
      "calendarHeaderBug": {
        "shortcutAX": "/ax/1"
      }
    },
    "calendar-multiple": {
      "ignore": [
        "/ours/ax/0",
        "/ours/ax/0/children/4",
        "/ui5/ax/0",
        "/ui5/ax/0/children/4"
      ],
      "reason": "React/DOM difference in calendar: these exact current-capture paths are unnamed, description-free, value-free generic wrappers with no properties. Unwrap only these wrappers and compare every descendant role, name, description, state and order. Documented UI5 bug: CalendarHeaderTemplate.js:32–33 emits the i18n-defaults.js:257–258 shortcut \"Shift + F4\", invalid ARIA shortcut grammar; this exact year/year-range node alone is corrected to \"Shift+F4\" under strict runtime checks.",
      "calendarHeaderBug": {
        "shortcutAX": "/ax/2"
      }
    },
    "calendar-no-week-numbers": {
      "ignore": [
        "/ours/ax/0",
        "/ours/ax/0/children/4",
        "/ui5/ax/0",
        "/ui5/ax/0/children/4"
      ],
      "reason": "React/DOM difference in calendar: these exact current-capture paths are unnamed, description-free, value-free generic wrappers with no properties. Unwrap only these wrappers and compare every descendant role, name, description, state and order. Documented UI5 bug: CalendarHeaderTemplate.js:32–33 emits the i18n-defaults.js:257–258 shortcut \"Shift + F4\", invalid ARIA shortcut grammar; this exact year/year-range node alone is corrected to \"Shift+F4\" under strict runtime checks.",
      "calendarHeaderBug": {
        "shortcutAX": "/ax/2"
      }
    },
    "calendar-range": {
      "ignore": [
        "/ours/ax/0",
        "/ours/ax/0/children/4",
        "/ui5/ax/0",
        "/ui5/ax/0/children/4"
      ],
      "reason": "React/DOM difference in calendar: these exact current-capture paths are unnamed, description-free, value-free generic wrappers with no properties. Unwrap only these wrappers and compare every descendant role, name, description, state and order. Documented UI5 bug: CalendarHeaderTemplate.js:32–33 emits the i18n-defaults.js:257–258 shortcut \"Shift + F4\", invalid ARIA shortcut grammar; this exact year/year-range node alone is corrected to \"Shift+F4\" under strict runtime checks.",
      "calendarHeaderBug": {
        "shortcutAX": "/ax/2"
      }
    },
    "calendar-extension-neutral": {
      "ignore": [
        "/ours/ax/0",
        "/ours/ax/0/children/4",
        "/ui5/ax/0",
        "/ui5/ax/0/children/4"
      ],
      "reason": "React/DOM difference in calendar: these exact current-capture paths are unnamed, description-free, value-free generic wrappers with no properties. Unwrap only these wrappers and compare every descendant role, name, description, state and order. Documented UI5 bug: CalendarHeaderTemplate.js:32–33 emits the i18n-defaults.js:257–258 shortcut \"Shift + F4\", invalid ARIA shortcut grammar; this exact year/year-range node alone is corrected to \"Shift+F4\" under strict runtime checks.",
      "calendarHeaderBug": {
        "shortcutAX": "/ax/2"
      }
    },
    "calendar-single": {
      "ignore": [
        "/ours/ax/0",
        "/ours/ax/0/children/4",
        "/ui5/ax/0",
        "/ui5/ax/0/children/4"
      ],
      "reason": "React/DOM difference in calendar: these exact current-capture paths are unnamed, description-free, value-free generic wrappers with no properties. Unwrap only these wrappers and compare every descendant role, name, description, state and order. Documented UI5 bug: CalendarHeaderTemplate.js:32–33 emits the i18n-defaults.js:257–258 shortcut \"Shift + F4\", invalid ARIA shortcut grammar; this exact year/year-range node alone is corrected to \"Shift+F4\" under strict runtime checks.",
      "calendarHeaderBug": {
        "shortcutAX": "/ax/2"
      }
    },
    "calendar-special": {
      "ignore": [
        "/ours/ax/0",
        "/ours/ax/0/children/4",
        "/ours/ax/0/children/4/children/0/children/2/children/2/children/1",
        "/ours/ax/0/children/4/children/0/children/3/children/4/children/1",
        "/ours/ax/0/children/4/children/0/children/4/children/4/children/1",
        "/ours/ax/0/children/4/children/0/children/4/children/7/children/1",
        "/ui5/ax/0",
        "/ui5/ax/0/children/4",
        "/ui5/ax/0/children/4/children/0/children/2/children/2/children/1",
        "/ui5/ax/0/children/4/children/0/children/3/children/4/children/1",
        "/ui5/ax/0/children/4/children/0/children/4/children/4/children/1",
        "/ui5/ax/0/children/4/children/0/children/4/children/7/children/1",
        "/ui5/ax/1"
      ],
      "reason": "React/DOM difference in calendar: these exact current-capture paths are unnamed, description-free, value-free generic wrappers with no properties. Unwrap only these wrappers and compare every descendant role, name, description, state and order. Documented UI5 bug: CalendarHeaderTemplate.js:32–33 emits the i18n-defaults.js:257–258 shortcut \"Shift + F4\", invalid ARIA shortcut grammar; this exact year/year-range node alone is corrected to \"Shift+F4\" under strict runtime checks.",
      "calendarHeaderBug": {
        "shortcutAX": "/ax/2"
      }
    },
    "calendar-today": {
      "ignore": [
        "/ours/ax/0",
        "/ours/ax/0/children/4",
        "/ui5/ax/0",
        "/ui5/ax/0/children/4"
      ],
      "reason": "React/DOM difference in calendar: these exact current-capture paths are unnamed, description-free, value-free generic wrappers with no properties. Unwrap only these wrappers and compare every descendant role, name, description, state and order. Documented UI5 bug: CalendarHeaderTemplate.js:32–33 emits the i18n-defaults.js:257–258 shortcut \"Shift + F4\", invalid ARIA shortcut grammar; this exact year/year-range node alone is corrected to \"Shift+F4\" under strict runtime checks.",
      "calendarHeaderBug": {
        "shortcutAX": "/ax/2"
      }
    },
    "calendar-year-picker": {
      "ignore": [
        "/ours/ax/0",
        "/ours/ax/0/children/1/children/0",
        "/ours/ax/0/children/1/children/1",
        "/ui5/ax/0"
      ],
      "reason": "React/DOM difference in calendar: these exact current-capture paths are unnamed, description-free, value-free generic wrappers with no properties. Unwrap only these wrappers and compare every descendant role, name, description, state and order. Documented UI5 bug: CalendarHeaderTemplate.js:32–33 emits the i18n-defaults.js:257–258 shortcut \"Shift + F4\", invalid ARIA shortcut grammar; this exact year/year-range node alone is corrected to \"Shift+F4\" under strict runtime checks. S0 mandated name correction: CalendarTemplate.js delegates to CalendarHeaderTemplate.js:33, whose purpose-only aria-label omits visible \"2015 - 2034\". Keep visible range plus the unchanged purpose via valid aria-labelledby, exact hidden purpose text and unchanged description; strict guards reject every other name/channel/descendant change.",
      "calendarHeaderBug": {
        "shortcutAX": "/ax/1",
        "yearRange": {
          "ax": "/ax/1",
          "snapshot": "/snapshot/1",
          "from": 2015,
          "to": 2034
        }
      }
    }
  },
  cases: ([
    ...weekCases,
    ...["de-DE", "zh-CN", "ar-EG"].map(locale => ({ id: `calendar-l10n-${locale}`, props: { locale, dates: ["2024-03-12"] } })),
    { id: "calendar-announcement-override", props: { dates: ["2024-03-12"], announcementText: "Delivery date selected" } },
    { id: "calendar-announcement-range-start", props: { mode: "range", dates: ["2024-03-12"] } },
    { id: "calendar-single", props: { dates: ["2024-03-12"] } },
    { id: "calendar-extension-neutral", props: { dates: ["2024-03-12"], neutralExtension: true } },
    { id: "calendar-today", props: {} },
    { id: "calendar-range", props: { mode: "range", dates: ["2024-03-05", "2024-03-14"] } },
    { id: "calendar-multiple", props: { mode: "multiple", dates: ["2024-03-05", "2024-03-06", "2024-03-21"] } },
    { id: "calendar-min-max", props: { dates: ["2024-03-12"], min: "2024-03-08", max: "2024-03-25" } },
    { id: "calendar-no-week-numbers", props: { dates: ["2024-03-12"], hideWeekNumbers: true } },
    { id: "calendar-legend-defaults", props: { legendOnly: "defaults" } },
    { id: "calendar-legend-custom-only", props: { legendOnly: "custom" } },
    { id: "calendar-special", props: { dates: ["2024-03-12"], special: true } },
    { id: "calendar-month-picker", props: { dates: ["2024-03-12"], picker: "month" } },
    { id: "calendar-year-picker", props: { dates: ["2024-03-12"], picker: "year" } },
  ] satisfies import("../fixture-types").FixtureCase<CalendarFixture>[]).filter(fixture => !/-(l10n|weeks)-/.test(fixture.id) || ("locale" in fixture.props && fixture.props.locale === readPageOptions().locale)),
  react: (props) => props.locale ? <FioriLocaleProvider locale={props.locale} texts={localeTexts[props.locale]}>{renderFixture(props)}</FioriLocaleProvider> :
    props.announcementText ? <FioriLocaleProvider texts={{ LIST_ITEM_SELECTED: "Provider selection" }}>{renderFixture(props)}</FioriLocaleProvider> : renderFixture(props),
})
