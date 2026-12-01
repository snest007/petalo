import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { useArgs } from "storybook/preview-api"
import { fn } from "storybook/test"
import { DatePicker, type DatePickerProps } from "@/components/ui/date-picker"
import { Label } from "@/components/ui/label"
import { DocsPage } from "../_lib/DocsPage"
import { fioriMeta } from "../_lib/meta"

const base = fioriMeta({ name: "date-picker", component: DatePicker })
const meta = {
  ...base,
  parameters: { ...base.parameters, docs: { page: S2DocsPage } },
  args: { value: "Mar 12, 2024", valueState: "none", disabled: false, readOnly: false, required: false, open: false, "aria-label": "Delivery date", onValueChange: fn(), onInput: fn(), onOpenChange: fn(), onValueStateChange: fn() },
  argTypes: {
    ...base.argTypes,
    value: { control: "text" }, defaultValue: { control: false }, formatPattern: { control: "text" }, locale: { control: "text" }, placeholder: { control: "text" },
    valueState: { control: "select", options: ["none", "negative", "critical", "positive", "information"] }, valueStateMessage: { control: "text" },
    disabled: { control: "boolean" }, readOnly: { control: "boolean" }, required: { control: "boolean" }, open: { control: "boolean" }, defaultOpen: { control: false },
    cancelLabel: { control: "text" }, openIconLabel: { control: "text" }, closeIconLabel: { control: "text" }, pickerLabel: { control: "text" }, phoneHeaderText: { control: "text" },
    calendarLabels: { control: false }, specialDates: { control: false }, hideWeekNumbers: { control: "boolean" }, firstDayOfWeek: { control: "select", options: [0, 1, 2, 3, 4, 5, 6] }, minDate: { control: false }, maxDate: { control: false },
    wrapperClassName: { table: { disable: true } },
    onValueChange: { control: false }, onInput: { control: false }, onOpenChange: { control: false }, onValueStateChange: { control: false },
  },
  render: function ControlledPicker(args: DatePickerProps) {
    const [, updateArgs] = useArgs<DatePickerProps>()
    return <DatePicker {...args} onValueChange={(value, ...dates) => { args.onValueChange?.(value, ...dates); updateArgs({ value }) }} onOpenChange={(open) => { args.onOpenChange?.(open); updateArgs({ open }) }} />
  },
} satisfies Meta<typeof DatePicker>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const Closed: Story = {}
export const Empty: Story = { args: { value: "" } }
export const None: Story = { args: { valueState: "none" } }
export const Negative: Story = { args: { valueState: "negative" } }
export const Critical: Story = { args: { valueState: "critical" } }
export const Positive: Story = { args: { valueState: "positive" } }
export const Information: Story = { args: { valueState: "information" } }
export const Disabled: Story = { args: { disabled: true } }
export const ReadOnly: Story = { args: { readOnly: true } }
export const Required: Story = { args: { required: true } }
export const InvalidText: Story = { args: { value: "Invalid entry" } }
export const Open: Story = { args: { open: true }, parameters: { docs: { story: { inline: false, height: "560px" } } } }
export const OpenNegative: Story = { args: { open: true, valueState: "negative" }, parameters: { docs: { story: { inline: false, height: "600px" } } } }
export const CustomTexts: Story = { args: { openIconLabel: "Choose a delivery slot", closeIconLabel: "Close delivery selection", pickerLabel: "Delivery selection", valueState: "negative", valueStateMessage: "Choose an available delivery slot.", texts: { negativeType: "Delivery date unavailable", phoneHeaderRegion: "Selection title", phoneContentRegion: "Available dates", phoneFooterRegion: "Selection actions" }, calendarLabels: { nextMonth: "Next delivery month", previousMonth: "Previous delivery month" } } }
export const RTL: Story = { globals: { dir: "rtl" } }
export const LabelledField: Story = { render: function LabelledPicker() {
  const id = React.useId()
  const [value, setValue] = React.useState("Mar 12, 2024")
  return <div className="grid max-w-md gap-2"><Label htmlFor={id} required showColon>Delivery date</Label><DatePicker id={id} required value={value} onValueChange={setValue} /></div>
} }
export const MinMax: Story = { args: { minDate: new Date(2024, 2, 8), maxDate: new Date(2024, 2, 25) } }
export const NoWeekNumbers: Story = { args: { hideWeekNumbers: true } }
export const NumericFormat: Story = { args: { formatPattern: "yyyy-MM-dd", value: "2024-03-12" } }
export const MonthFormat: Story = { args: { formatPattern: "MMMM y", value: "March 2024" } }
export const YearFormat: Story = { args: { formatPattern: "y", value: "2024" } }
export const LocalizedFormat: Story = { args: { locale: "de-DE", formatPattern: "dd.MM.yyyy", value: "12.03.2024" } }
export const SpecialDates: Story = { args: { specialDates: [{ date: new Date(2024, 2, 13), type: "Type05" }, { date: new Date(2024, 2, 20), type: "NonWorking" }] } }

// Current defaults are read from registry/ui/date-picker.tsx and its shared calendar/input/clock primitives.
// UI5 keys come from the installed 2.28 English i18n defaults; non-identical wording is identified explicitly.
function S2DocsPage() {
  const textKeys = [
  {
    "prop": "openIconLabel",
    "text": "Open Picker",
    "key": "DATEPICKER_OPEN_ICON_TITLE"
  },
  {
    "prop": "closeIconLabel",
    "text": "Close Picker",
    "key": "DATEPICKER_OPEN_ICON_TITLE_OPENED"
  },
  {
    "prop": "cancelLabel",
    "text": "Cancel",
    "key": "TIMEPICKER_CANCEL_BUTTON"
  },
  {
    "prop": "texts.phoneHeaderRegion",
    "text": "Header",
    "key": "DIALOG_HEADER_ARIA_LABEL"
  },
  {
    "prop": "texts.phoneContentRegion",
    "text": "Content",
    "key": "DIALOG_CONTENT_ARIA_LABEL"
  },
  {
    "prop": "texts.phoneFooterRegion",
    "text": "Footer",
    "key": "DIALOG_FOOTER_ARIA_LABEL"
  },
  {
    "prop": "valueStateMessage.negative",
    "text": "Invalid entry",
    "key": "VALUE_STATE_ERROR"
  },
  {
    "prop": "valueStateMessage.critical",
    "text": "Warning issued",
    "key": "VALUE_STATE_WARNING"
  },
  {
    "prop": "texts.positiveType",
    "text": "Value State Success",
    "key": "VALUE_STATE_TYPE_SUCCESS"
  },
  {
    "prop": "texts.negativeType",
    "text": "Value State Error",
    "key": "VALUE_STATE_TYPE_ERROR"
  },
  {
    "prop": "texts.criticalType",
    "text": "Value State Warning",
    "key": "VALUE_STATE_TYPE_WARNING"
  },
  {
    "prop": "texts.informationType",
    "text": "Value State Information",
    "key": "VALUE_STATE_TYPE_INFORMATION"
  },
  {
    "prop": "valueStateMessage.information",
    "text": "Informative entry",
    "key": "VALUE_STATE_INFORMATION"
  },
  {
    "prop": "calendarLabels.previousMonth",
    "text": "Previous Month",
    "key": "CALENDAR_HEADER_MONTH_PREVIOUS_BUTTON_TITLE"
  },
  {
    "prop": "calendarLabels.nextMonth",
    "text": "Next Month",
    "key": "CALENDAR_HEADER_MONTH_NEXT_BUTTON_TITLE"
  },
  {
    "prop": "calendarLabels.previousYear",
    "text": "Previous Year",
    "key": "CALENDAR_HEADER_YEAR_PREVIOUS_BUTTON_TITLE"
  },
  {
    "prop": "calendarLabels.nextYear",
    "text": "Next Year",
    "key": "CALENDAR_HEADER_YEAR_NEXT_BUTTON_TITLE"
  },
  {
    "prop": "calendarLabels.previousYearRange",
    "text": "Previous Year Range",
    "key": "CALENDAR_HEADER_YEAR_RANGE_PREVIOUS_BUTTON_TITLE"
  },
  {
    "prop": "calendarLabels.nextYearRange",
    "text": "Next Year Range",
    "key": "CALENDAR_HEADER_YEAR_RANGE_NEXT_BUTTON_TITLE"
  },
  {
    "prop": "calendarLabels.monthButton",
    "text": "Month {0}",
    "key": "CALENDAR_HEADER_MONTH_BUTTON"
  },
  {
    "prop": "calendarLabels.yearButton",
    "text": "Year {0}",
    "key": "CALENDAR_HEADER_YEAR_BUTTON"
  },
  {
    "prop": "calendarLabels.yearRangeButton",
    "text": "Year range from {0} to {1}",
    "key": "CALENDAR_HEADER_YEAR_RANGE_BUTTON"
  },
  {
    "prop": "calendarLabels.weekNumber",
    "text": "Week Number",
    "key": "DAY_PICKER_WEEK_NUMBER_TEXT"
  },
  {
    "prop": "calendarLabels.calendarWeek",
    "text": "Calendar Week {0}",
    "key": "DAY_PICKER_CALENDAR_WEEK"
  },
  {
    "prop": "calendarLabels.today",
    "text": "Today",
    "key": "DAY_PICKER_TODAY"
  },
  {
    "prop": "calendarLabels.nonWorkingDay",
    "text": "Non-Working Day",
    "key": "DAY_PICKER_NON_WORKING_DAY"
  },
  {
    "prop": "calendarLabels.rangeStart",
    "text": "{0} First date of range",
    "key": "DAY_PICKER_SELECTED_RANGE_START"
  },
  {
    "prop": "calendarLabels.rangeEnd",
    "text": "{0} Last date of range",
    "key": "DAY_PICKER_SELECTED_RANGE_END"
  },
  {
    "prop": "calendarLabels.rangeBetween",
    "text": "{0} in a selected range",
    "key": "DAY_PICKER_SELECTED_RANGE_BETWEEN"
  },
  {
    "prop": "calendarLabels.monthPicker",
    "text": "Month Picker",
    "key": "MONTH_PICKER_DESCRIPTION"
  },
  {
    "prop": "calendarLabels.yearPicker",
    "text": "Year Picker",
    "key": "YEAR_PICKER_DESCRIPTION"
  },
  {
    "prop": "calendarLabels.yearRangePicker",
    "text": "Year Range Picker",
    "key": "YEAR_RANGE_PICKER_DESCRIPTION"
  },
  {
    "prop": "pickerLabel / texts.pickerLabel",
    "text": "Enter date for {0}",
    "key": "DATEPICKER_POPOVER_ACCESSIBLE_NAME"
  },
  {
    "prop": "phoneHeaderText",
    "text": "Input accessible name or \"Enter date\"",
    "key": "DATEPICKER_MOBILE_HEADER_TITLE"
  }
]
  return <><DocsPage /><section aria-label="Localization text keys"><h2>Localization text keys</h2><p>Override these props to translate built-in labels and announcements. The phone title follows the input's accessible name when phoneHeaderText is omitted.</p><table><thead><tr><th>Text prop / key</th><th>UI5 reference key</th><th>English default</th></tr></thead><tbody>{textKeys.map((text) => <tr key={text.prop}><td><code>{text.prop}</code></td><td>{text.key}</td><td>{text.text}</td></tr>)}</tbody></table></section></>
}

export const German: Story = { globals: { locale: "de" }, args: { value: "", formatPattern: "medium" } }
export const Arabic: Story = { globals: { locale: "ar", dir: "rtl" }, args: { value: "", formatPattern: "medium" } }


export const CalendarContent: Story = {
  args: {
    calendarProps: {
      classNames: { DayCell: "data-[selected=true]:font-bold" },
      renderDay: day => day.defaultContent,
      getDayLabel: day => day.date.getDate() === 18 ? "Delivery window" : "",
    },
  },
}
