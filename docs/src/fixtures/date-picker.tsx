import * as React from "react"
import { FioriLocaleProvider } from "@/lib/fiori-locale"
import de from "../../../registry/i18n/de.json"
import zh from "../../../registry/i18n/zh-CN.json"
import ar from "../../../registry/i18n/ar.json"
import { Calendar, type CalendarFieldProps, type CalendarProps, type CalendarWeekNumbering } from "@/components/ui/calendar"
import { DatePicker } from "@/components/ui/date-picker"
import { DateRangePicker } from "@/components/ui/date-range-picker"
import { DateTimePicker } from "@/components/ui/date-time-picker"
import type { ValueState } from "@/components/ui/input"
import { PickerPopoverBody } from "@/components/ui/picker-field"

import { defineFixtures, readPageOptions } from "../fixture-types"

type ExtensionFieldKind = "date-picker" | "date-range-picker" | "date-time-picker"

export function calendarExtensionField(kind: ExtensionFieldKind) {
  const { only, locale } = readPageOptions()
  if (only !== `${kind}-value`) return null
  const query = new URLSearchParams(location.search)
  const numbering = query.get("calendar-field-weeks")
  if (numbering === "Default" || numbering === "MiddleEastern") return <CalendarFieldWeekProbe kind={kind} calendarWeekNumbering={numbering} />
  return query.has("calendar-field-extension") ? <CalendarFieldExtensionProbe kind={kind} locale={locale} /> : null
}

function CalendarFieldWeekProbe({ kind, calendarWeekNumbering }: { kind: ExtensionFieldKind; calendarWeekNumbering: CalendarWeekNumbering }) {
  const date = new Date(2027, 0, 15)
  const firstDayOfWeek = 0
  const locale = "de-DE"
  const common = { locale, firstDayOfWeek, calendarWeekNumbering, "aria-label": "Delivery dates" }
  return <div id={`${kind}-week-probe`}>
    <div data-week-reference><Calendar locale={locale} firstDayOfWeek={firstDayOfWeek} calendarWeekNumbering={calendarWeekNumbering} defaultSelectedDates={[date]} /></div>
    {kind === "date-picker" && <DatePicker {...common} formatPattern="yyyy-MM-dd" defaultValue="2027-01-15" />}
    {kind === "date-range-picker" && <DateRangePicker {...common} formatPattern="yyyy-MM-dd" defaultValue="2027-01-15 - 2027-01-17" />}
    {kind === "date-time-picker" && <DateTimePicker {...common} formatPattern="yyyy-MM-dd HH:mm:ss" defaultValue="2027-01-15 15:25:40" />}
  </div>
}

function CalendarFieldExtensionProbe({ kind, locale }: { kind: ExtensionFieldKind; locale?: string }) {
  const initial = kind === "date-time-picker" ? "2024-03-12 15:25:40" : kind === "date-range-picker" ? "2024-03-12 - 2024-03-14" : "2024-03-12"
  const [value, setValue] = React.useState(initial)
  const [events, setEvents] = React.useState<string[]>([])
  const outside = new Date(2050, 0, 1)
  const calendarProps: CalendarFieldProps & Partial<CalendarProps> = {
    focusedDate: outside, defaultFocusedDate: outside, selectedDates: [outside], defaultSelectedDates: [outside],
    selectionMode: "multiple", initialPicker: "yearrange", picker: "year", selectionLevel: "year",
    locale: "ja-JP", firstDayOfWeek: 3, minDate: outside, maxDate: outside, autoFocus: false,
    itemPicker: { items: [{ key: 1, text: "Foreign item" }], rowSize: 1, label: "Foreign item grid" },
    classNames: { DayCell: "extension-day-cell" },
    renderDay: day => <span data-calendar-content-locale={day.locale}>{day.defaultContent}</span>,
    getDayLabel: day => day.date.getDate() === 18 ? "Warehouse delivery day" : "",
    getWeekNumber: week => week.defaultNumber + 100,
    onSelectedDatesChange: (dates, detail) => setEvents(old => [...old, `calendar:${dates.map(date => date.getDate()).join(",")}:${detail.date.getDate()}:${detail.picker}:${detail.source}`]),
  }
  const common = {
    value, locale, calendarProps, "aria-label": "Booking value", pickerLabel: "Booking calendar",
    minDate: new Date(2024, 2, 10), maxDate: new Date(2024, 2, 26),
    onValueChange: (next: string) => { setValue(next); setEvents(old => [...old, `field:${next}`]) },
  }
  return <div id={`${kind}-extension-probe`}>
    {kind === "date-picker" && <DatePicker {...common} formatPattern="yyyy-MM-dd" />}
    {kind === "date-range-picker" && <DateRangePicker {...common} formatPattern="yyyy-MM-dd" />}
    {kind === "date-time-picker" && <DateTimePicker {...common} formatPattern="yyyy-MM-dd HH:mm:ss" />}
    <output data-testid="calendar-field-events">{events.join("|")}</output>
  </div>
}

export type PickerFieldFixture = { locale?: string; pattern?: string; value?: string; placeholder?: string; valueState?: ValueState; disabled?: boolean; readOnly?: boolean; popover?: boolean }

/** Frame + surface for an open picker popover rendered in place (matches ui5-picker-popover.ts). */
export const popoverSurface = "fiori-popover fiori-picker-popover flex flex-col"
const states = ["negative", "critical", "positive", "information"] as const

/** The field states every date/time picker fixture set compares (`name` prefixes the ids). */
export const fieldCases = (name: string, value: string) => [
  { id: `${name}-empty`, props: {} },
  { id: `${name}-value`, props: { value } },
  ...states.map((valueState) => ({ id: `${name}-${valueState}`, props: { value, valueState } })),
  { id: `${name}-disabled`, props: { value, disabled: true } },
  { id: `${name}-readonly`, props: { value, readOnly: true } },
]

/** Supply matching field labels on the owned field fixtures during interaction tests. */
export function datePickerFixtureAria() {
  const mode = new URLSearchParams(location.search).get("date-picker-aria")
  const { only } = readPageOptions()
  if (!only || !["date-picker-empty", "date-picker-value", "date-picker-negative", "date-picker-positive", "date-picker-disabled"].includes(only)) return
  if (mode !== "direct" && mode !== "references" && mode !== "label" && mode !== "description-ref") return
  return {
    references: mode === "references",
    descriptionRef: mode === "references" || mode === "description-ref",
    associated: mode === "label",
    fieldId: "date-picker-aria-field",
    name: "Departure date", nameId: "date-picker-aria-name",
    description: "Use the local departure date", descriptionId: "date-picker-aria-description",
  }
}

/** The field fixtures use the real default message unless the test supplies an override. */
export function datePickerFixtureMessage() {
  const mode = new URLSearchParams(location.search).get("date-picker-live-message")
  if (mode === "link") return "Review date format"
  return mode === "custom" || mode === "rich" ? "Review the departure date" : mode === "none" ? null : undefined
}

// The empty case shows UI5's default placeholder ("e.g. Dec 31, <current year>") on both sides.
// The popover cases show the open value help in place (see ui5-picker-popover.ts), with a value in
// March 2024 so no day is marked as today; the negative one adds the value state header.
// Localized cases own their provider and filtering; shared fixture routing stays unchanged.
const renderFixture: import("../fixture-types").FixtureSet<PickerFieldFixture>["react"] = ({ value, popover, pattern, ...p }) => {
  const extension = calendarExtensionField("date-picker")
  if (extension) return extension
  if (popover) return (
    <div className="overflow-hidden p-3">
      <div className={popoverSurface}>
        <PickerPopoverBody valueState={p.valueState} valueStateHeaderElement="header">
          <Calendar locale={p.locale} defaultSelectedDates={[new Date(2024, 2, 12)]} />
        </PickerPopoverBody>
      </div>
    </div>
  )
  const aria = datePickerFixtureAria()
  const message = datePickerFixtureMessage()
  const { locale } = readPageOptions()
  const query = new URLSearchParams(location.search)
  const minimum = value === "Mar 12, 2024" && query.has("date-picker-focus-min")
  const nameMode = aria && query.get("date-picker-dialog-name")
  const mode = query.get("date-picker-live-message")
  const customMessage = mode === "link" ? <a href="#date-format-help">{message}</a>
    : mode === "rich" ? <span>Review the <strong>departure date</strong></span> : message
  const field = <DatePicker formatPattern={pattern} wrapperClassName="w-(--w)" defaultValue={value}
    minDate={minimum ? new Date(2024, 2, 12) : undefined}
    valueStateMessage={customMessage}
    pickerLabel={nameMode === "explicit" ? "Delivery selection" : undefined}
    texts={nameMode === "component" || nameMode === "explicit" ? { pickerLabel: (name) => `Select ${name}` }
      : aria && p.valueState === "positive" ? { positiveType: "Booking confirmed" }
      : aria && p.valueState === "negative" ? { negativeType: "Invalid booking", phoneHeaderRegion: "Dialog title", phoneContentRegion: "Available dates", phoneFooterRegion: "Dialog actions" } : undefined}
    id={aria?.associated ? aria.fieldId : undefined}
    aria-label={aria?.associated ? undefined : aria && !aria.references ? aria.name : "Date"}
    aria-labelledby={aria?.references ? aria.nameId : undefined}
    aria-description={aria && !aria.descriptionRef ? aria.description : undefined}
    aria-describedby={aria?.descriptionRef ? aria.descriptionId : undefined}
    {...p} />
  if (!aria) {
    if (p.valueState && message !== null && locale) {
      const pack = locale === "de-DE" ? de : locale === "zh-CN" ? zh : locale === "ar-EG" ? ar : undefined
      if (pack) return <FioriLocaleProvider texts={pack}>{field}</FioriLocaleProvider>
    }
    return field
  }
  const labelledField = <>
    {aria.associated && <label id={aria.nameId} htmlFor={aria.fieldId}>{aria.name}</label>}
    {aria.references && <span hidden id={aria.nameId}>{aria.name}</span>}
    {aria.descriptionRef && <span hidden={aria.references} className={aria.references ? undefined : "sr-only"} id={aria.descriptionId}>{aria.description}</span>}
    {field}
  </>
  return nameMode ? <FioriLocaleProvider texts={{ DATEPICKER_POPOVER_ACCESSIBLE_NAME: "Pick a date for {0}" }}>{labelledField}</FioriLocaleProvider> : labelledField
}

export default defineFixtures<PickerFieldFixture>({
  name: "date-picker",
  a11yDiffGroups: [
    {
      "cases": ["date-picker-popover"],
      "diff": {
        "reason": "Compare the real desktop popover. PopupTemplate.js renders two empty focus guards. Popup.js:_ariaModal reports true although Popover.js:isModal is false. The paired test checks both reported values and the focusable Radix fallback. CalendarHeaderTemplate.js receives the invalid Shift + F4 shortcut.",
        "ignore": ["/ours/ax/0/children/0", "/ax/0/properties/focusable", "/ax/0/properties/modal"],
        "ui5FocusScaffolding": ["/ui5/ax/0/children/0", "/ui5/ax/0/children/2"],
        "calendarHeaderBug": { "shortcutAX": "/ax/0/children/0/children/2" }
      }
    },
    {
      "cases": ["date-picker-popover-negative"],
      "diff": {
        "reason": "Compare the real desktop validation popover. PopupTemplate.js renders two empty focus guards. Popup.js:_ariaModal reports true although Popover.js:isModal is false. The paired test checks both reported values and the focusable Radix fallback. PopoverTemplate.js uses a banner that duplicates the application banner. Petalo groups the same validation content, with both observed roles checked. CalendarHeaderTemplate.js receives the invalid Shift + F4 shortcut.",
        "ignore": [
          "/ours/ax/0/children/1",
          "/ui5/ax/0/children/1/children/0",
          "/ui5/ax/0/children/1/children/0/children/0",
          "/ax/0/properties/focusable",
          "/ax/0/properties/modal",
          "/ax/0/children/0/role",
          "/snapshot/0/children/0/role"
        ],
        "ui5FocusScaffolding": ["/ui5/ax/0/children/0", "/ui5/ax/0/children/3"],
        "calendarHeaderBug": { "shortcutAX": "/ax/0/children/1/children/2" }
      }
    },
    {
      "cases": ["date-picker-empty", "date-picker-value"],
      "diff": {
        "reason": "DatePickerInputTemplate.js nests a DateTimeInput below the form host. Compare its textbox after unwrapping the exact generic shells. DatePicker.js:_iconMode and Icon.js:effectiveAriaHidden make the desktop icon decorative. Chromium retains two empty focus-only shells around the SAP decoration.",
        "ignore": [
          "/ui5/ax/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0"
        ],
        "ui5FormHosts": ["/ui5/ax/0/children/0"],
        "ui5FocusScaffolding": [
          "/ui5/ax/0/children/0/children/0/children/2",
          "/ui5/ax/0/children/0/children/0/children/2/children/0"
        ]
      }
    },
    {
      "cases": ["date-picker-negative", "date-picker-critical", "date-picker-positive", "date-picker-information"],
      "diff": {
        "reason": "DatePickerInputTemplate.js nests the field in DateTimeInput below the unnamed form host. Unwrap the exact layout shells and Petalo's unnamed description span in Chromium, retaining the description text and the textbox's resolved relation. DatePicker.js:_iconMode and Icon.js:effectiveAriaHidden leave two empty focus-only shells for the SAP decorative desktop icon.",
        "ignore": [
          "/ours/ax/0/children/1",
          "/ui5/ax/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0"
        ],
        "ui5FormHosts": ["/ui5/ax/0/children/0"],
        "ui5FocusScaffolding": [
          "/ui5/ax/0/children/0/children/0/children/2",
          "/ui5/ax/0/children/0/children/0/children/2/children/0"
        ]
      }
    },
    {
      "cases": ["date-picker-disabled"],
      "diff": {
        "reason": "InputTemplate.js and DatePickerInputTemplate.js give the disabled icon hosts tabindex=-1. DatePicker.js:_onkeydown accepts F4 from those hosts without checking disabled. Petalo keeps the disabled picker closed. The paired behavior test checks both sides. The textbox and its disabled state stay in the tree comparison.",
        "ignore": ["/ui5/ax/0/children/0/children/0"],
        "ui5FormHosts": ["/ui5/ax/0/children/0"],
        "disabledDatePickerIcon": true
      }
    },
    {
      "cases": ["date-picker-readonly"],
      "diff": {
        "reason": "DatePickerInputTemplate.js nests DateTimeInput below the form host and omits the opener when readonly. Unwrap the exact generic shells and compare the textbox, including its readonly state.",
        "ignore": ["/ui5/ax/0/children/0/children/0"],
        "ui5FormHosts": ["/ui5/ax/0/children/0"]
      }
    }
  ],
  cases: ([
    ...["de-DE", "zh-CN", "ar-EG"].map(locale => ({ id: `date-picker-l10n-${locale}`, props: { locale, value: "2024-03-12", pattern: "yyyy-MM-dd", popover: true } })),
    ...fieldCases("date-picker", "Mar 12, 2024"),
    { id: "date-picker-popover", props: { value: "Mar 12, 2024", popover: true } },
    { id: "date-picker-popover-negative", props: { value: "Mar 12, 2024", popover: true, valueState: "negative" } },
  ] satisfies import("../fixture-types").FixtureCase<PickerFieldFixture>[]).filter(fixture => !fixture.id.includes("-l10n-") || ("locale" in fixture.props && fixture.props.locale === readPageOptions().locale)),
  react: (props) => props.locale ? <FioriLocaleProvider locale={props.locale} texts={props.locale === "de-DE" ? de : props.locale === "zh-CN" ? zh : ar}>{renderFixture(props)}</FioriLocaleProvider> : renderFixture(props),
})
