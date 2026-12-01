import { FioriLocaleProvider } from "@/lib/fiori-locale"
import { DateRangePicker } from "@/components/ui/date-range-picker"

import de from "../../../registry/i18n/de.json"
import zh from "../../../registry/i18n/zh-CN.json"
import ar from "../../../registry/i18n/ar.json"

import { defineFixtures, readPageOptions } from "../fixture-types"
import { calendarExtensionField, fieldCases, type PickerFieldFixture } from "./date-picker"

export function dateRangePickerFixtureAria() {
  if (readPageOptions().only !== "date-range-picker-value") return
  const mode = new URLSearchParams(location.search).get("date-range-picker-aria")
  if (mode !== "direct" && mode !== "references" && mode !== "label") return
  return {
    mode,
    name: "Travel dates",
    description: "Select the start and end dates",
    fieldId: "date-range-picker-a11y-field",
    nameId: "date-range-picker-a11y-name",
    descriptionId: "date-range-picker-a11y-description",
  }
}

export default defineFixtures<PickerFieldFixture>({
  name: "date-range-picker",
  a11yDiffGroups: [
    {
      "cases": ["date-range-picker-empty", "date-range-picker-value"],
      "diff": {
        "reason": "DateRangePickerTemplate.js delegates to DatePickerInputTemplate.js and its form-associated DateTimeInput. Compare the name, value and description after unwrapping the exact unnamed layout shells. DatePicker.js:_iconMode leaves the SAP decorative icon's two empty focus shells.",
        "ignore": ["/ui5/ax/0/children/0/children/0", "/ui5/ax/0/children/0/children/0/children/0"],
        "ui5FormHosts": ["/ui5/ax/0/children/0"],
        "ui5FocusScaffolding": ["/ui5/ax/0/children/0/children/0/children/2", "/ui5/ax/0/children/0/children/0/children/2/children/0"]
      }
    },
    {
      "cases": ["date-range-picker-negative", "date-range-picker-critical", "date-range-picker-positive", "date-range-picker-information"],
      "diff": {
        "reason": "DatePickerInputTemplate.js nests a DateTimeInput under the form host. Unwrap the exact layout shells, the unnamed Petalo validation description span and SAP's two empty decorative focus shells. Keep the description relationship and text.",
        "ignore": ["/ours/ax/0/children/1", "/ui5/ax/0/children/0/children/0", "/ui5/ax/0/children/0/children/0/children/0"],
        "ui5FormHosts": ["/ui5/ax/0/children/0"],
        "ui5FocusScaffolding": ["/ui5/ax/0/children/0/children/0/children/2", "/ui5/ax/0/children/0/children/0/children/2/children/0"]
      }
    },
    {
      "cases": ["date-range-picker-disabled"],
      "diff": {
        "reason": "DateRangePicker inherits DatePicker.js:_onkeydown and the two disabled icon hosts with tabindex=-1. F4 can open the reference picker after either host receives scripted focus. The paired test preserves Petalo's disabled behavior and checks both native hosts. Keep the disabled textbox in the tree comparison.",
        "ignore": ["/ui5/ax/0/children/0/children/0"],
        "ui5FormHosts": ["/ui5/ax/0/children/0"],
        "disabledDatePickerIcon": true
      }
    },
    {
      "cases": ["date-range-picker-readonly"],
      "diff": {
        "reason": "DatePickerInputTemplate.js omits the readonly opener and nests the DateTimeInput below the form host. Unwrap only the exact generic hosts and compare the readonly textbox.",
        "ignore": ["/ui5/ax/0/children/0/children/0"],
        "ui5FormHosts": ["/ui5/ax/0/children/0"]
      }
    }
  ],
  cases: fieldCases("date-range-picker", "Mar 5, 2024 - Mar 14, 2024"),
  react: ({ value, popover: _popover, ...props }) => {
    const extension = calendarExtensionField("date-range-picker")
    if (extension) return extension
    const aria = dateRangePickerFixtureAria()
    const field = <DateRangePicker
      wrapperClassName="w-(--w)"
      defaultValue={value}
      id={aria?.fieldId}
      aria-label={!aria ? "Date range" : aria.mode === "direct" ? aria.name : undefined}
      aria-labelledby={aria?.mode === "references" ? aria.nameId : undefined}
      aria-description={aria?.mode === "direct" ? aria.description : undefined}
      aria-describedby={aria && aria.mode !== "direct" ? aria.descriptionId : undefined}
      {...props}
    />
    const content = aria && aria.mode !== "direct" ? <>
      {aria.mode === "label" ? <label htmlFor={aria.fieldId}>{aria.name}</label> : <span hidden id={aria.nameId}>{aria.name}</span>}
      <span hidden id={aria.descriptionId}>{aria.description}</span>
      {field}
    </> : field
    const { locale } = readPageOptions()
    const pack = locale === "de-DE" ? de : locale === "zh-CN" ? zh : locale === "ar-EG" ? ar : undefined
    return pack ? <FioriLocaleProvider locale={locale} texts={pack}>{content}</FioriLocaleProvider> : content
  },
})
