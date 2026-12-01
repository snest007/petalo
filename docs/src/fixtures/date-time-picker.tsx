import * as React from "react"
import { FioriLocaleProvider } from "@/lib/fiori-locale"
import de from "../../../registry/i18n/de.json"
import zh from "../../../registry/i18n/zh-CN.json"
import ar from "../../../registry/i18n/ar.json"
import { Button } from "@/components/ui/button"
import { DateTimePicker, DateTimeSelection } from "@/components/ui/date-time-picker"
import { useFioriLocale } from "@/lib/fiori-locale"
import { PickerPopoverBody } from "@/components/ui/picker-field"

import { defineFixtures, readPageOptions } from "../fixture-types"
import { calendarExtensionField, fieldCases, popoverSurface, type PickerFieldFixture } from "./date-picker"

export function dateTimePickerFixtureAria() {
  if (readPageOptions().only !== "date-time-picker-value") return
  const mode = new URLSearchParams(location.search).get("date-time-picker-aria")
  if (mode !== "direct" && mode !== "references" && mode !== "label") return
  return { mode, name: "Appointment", description: "Select the date and time",
    fieldId: "date-time-picker-a11y-field", nameId: "date-time-picker-a11y-name", descriptionId: "date-time-picker-a11y-description" }
}

const PATTERN = "MMM d, y, h:mm:ss a"
export const DT_VALUE = "Mar 12, 2024, 3:25:40 PM"

// Fields, plus the open popover (calendar | clocks, OK / Cancel footer) in place at a fixed date-time.
// Localized cases own their provider and filtering; shared fixture routing stays unchanged.
const renderFixture: import("../fixture-types").FixtureSet<PickerFieldFixture>["react"] = ({ value, popover, pattern, ...p }) =>
    popover ? (
      <div className="overflow-hidden p-3">
        <div className={`${popoverSurface} fiori-date-time-picker-popover`}>
          <PickerPopoverBody
            footer={
              p.locale ? <LocalizedFooter /> : <div className="fiori-dt-picker-footer">
                <Button variant="emphasized" className="fiori-dt-picker-ok">OK</Button>
                <Button variant="transparent">Cancel</Button>
              </div>
            }
          >
            <DateTimeSelection
              pattern={pattern ?? PATTERN}
              locale={p.locale}
              day={new Date(2024, 2, 12)}
              time={new Date(2024, 2, 12, 15, 25, 40)}
              onDayChange={() => {}}
              onTimeChange={() => {}}
            />
          </PickerPopoverBody>
        </div>
      </div>
    ) : (
      <DateTimeField value={value} pattern={pattern} {...p} />
    )

export default defineFixtures<PickerFieldFixture>({
  name: "date-time-picker",
  a11yDiffGroups: [
    {
      "cases": [
        "date-time-picker-popover"
      ],
      "diff": {
        "reason": "Compare the real DateTimePicker desktop popover. PopupTemplate.js renders two empty guards and Popup.js:_ariaModal reports true on a nonmodal Popover. TimeSelectionClocksTemplate.js places spin buttons and its period selector under unnamed form and layout hosts. PopoverTemplate.js exposes contentinfo inside the dialog. Petalo groups the same two actions and keeps the application contentinfo landmark unique. Preserve the existing AM/PM listbox name for axe. CalendarHeaderTemplate.js emits an invalid Shift + F4 shortcut.",
        "ignore": [
          "/ax/0/properties/focusable",
          "/ax/0/properties/modal",
          "/ax/0/children/2/role",
          "/snapshot/0/children/12/role",
          "/ui5/ax/0/children/2/children/0/children/0/children/0",
          "/ui5/ax/0/children/2/children/2/children/0/children/0",
          "/ui5/ax/0/children/2/children/4/children/0/children/0",
          "/ui5/ax/0/children/2/children/5",
          "/ui5/ax/0/children/2/children/5/children/0/children/0/children/0",
          "/ui5/ax/0/children/2/children/5/children/0/children/1/children/0",
          "/ui5/ax/0/children/3/children/0/children/0/children/0",
          "/ui5/ax/0/children/3/children/1/children/0/children/0"
        ],
        "ui5FormHosts": [
          "/ui5/ax/0/children/2/children/0",
          "/ui5/ax/0/children/2/children/2",
          "/ui5/ax/0/children/2/children/4",
          "/ui5/ax/0/children/3/children/0",
          "/ui5/ax/0/children/3/children/1"
        ],
        "ui5FocusScaffolding": [
          "/ui5/ax/0/children/0",
          "/ui5/ax/0/children/4"
        ],
        "calendarHeaderBug": {
          "shortcutAX": "/ax/0/children/0/children/2"
        },
        "dateTimePickerLists": [
          {
            "ax": "/ax/0/children/1/children/5",
            "snapshot": "/snapshot/0/children/10",
            "name": "AM/PM"
          }
        ]
      }
    },
    {
      "cases": ["date-time-picker-empty", "date-time-picker-value"],
      "diff": {
        "reason": "DateTimePickerTemplate.js delegates to DatePickerInputTemplate.js and its form-associated DateTimeInput. Compare the name, value and description after unwrapping the exact unnamed layout shells. DatePicker.js:_iconMode leaves the SAP decorative icon's two empty focus shells.",
        "ignore": ["/ui5/ax/0/children/0/children/0", "/ui5/ax/0/children/0/children/0/children/0"],
        "ui5FormHosts": ["/ui5/ax/0/children/0"],
        "ui5FocusScaffolding": ["/ui5/ax/0/children/0/children/0/children/2", "/ui5/ax/0/children/0/children/0/children/2/children/0"]
      }
    },
    {
      "cases": ["date-time-picker-negative", "date-time-picker-critical", "date-time-picker-positive", "date-time-picker-information"],
      "diff": {
        "reason": "DatePickerInputTemplate.js nests a DateTimeInput under the form host. Unwrap the exact layout shells, the unnamed Petalo validation description span and SAP's two empty decorative focus shells. Keep the description relationship and text.",
        "ignore": ["/ours/ax/0/children/1", "/ui5/ax/0/children/0/children/0", "/ui5/ax/0/children/0/children/0/children/0"],
        "ui5FormHosts": ["/ui5/ax/0/children/0"],
        "ui5FocusScaffolding": ["/ui5/ax/0/children/0/children/0/children/2", "/ui5/ax/0/children/0/children/0/children/2/children/0"]
      }
    },
    {
      "cases": ["date-time-picker-disabled"],
      "diff": {
        "reason": "DateTimePicker inherits DatePicker.js:_onkeydown and the two disabled icon hosts with tabindex=-1. F4 can open the reference picker after either host receives scripted focus. The paired test preserves Petalo's disabled behavior and checks both native hosts. Keep the disabled textbox in the tree comparison.",
        "ignore": ["/ui5/ax/0/children/0/children/0"],
        "ui5FormHosts": ["/ui5/ax/0/children/0"],
        "disabledDatePickerIcon": true
      }
    },
    {
      "cases": ["date-time-picker-readonly"],
      "diff": {
        "reason": "DatePickerInputTemplate.js omits the readonly opener and nests the DateTimeInput below the form host. Unwrap only the exact generic hosts and compare the readonly textbox.",
        "ignore": ["/ui5/ax/0/children/0/children/0"],
        "ui5FormHosts": ["/ui5/ax/0/children/0"]
      }
    }
  ],
  cases: ([...["de-DE", "zh-CN", "ar-EG"].map(locale => ({ id: `date-time-picker-l10n-${locale}`, props: { locale, value: "2024-03-12 15:25:40", pattern: "yyyy-MM-dd HH:mm:ss", popover: true } })), ...fieldCases("date-time-picker", DT_VALUE), { id: "date-time-picker-popover", props: { value: DT_VALUE, popover: true } }] satisfies import("../fixture-types").FixtureCase<PickerFieldFixture>[]).filter(fixture => !fixture.id.includes("-l10n-") || ("locale" in fixture.props && fixture.props.locale === readPageOptions().locale)),
  react: (props) => {
    const locale = props.locale ?? readPageOptions().locale
    const pack = locale === "de-DE" ? de : locale === "zh-CN" ? zh : locale === "ar-EG" ? ar : undefined
    return pack ? <FioriLocaleProvider locale={locale} texts={pack}>{renderFixture(props)}</FioriLocaleProvider> : renderFixture(props)
  },
})

function DateTimeField({ value, pattern, ...props }: Omit<PickerFieldFixture, "popover">) {
  const extension = calendarExtensionField("date-time-picker")
  if (extension) return extension
  const aria = dateTimePickerFixtureAria()
  const field = <DateTimePicker formatPattern={pattern ?? PATTERN} wrapperClassName="w-(--w)" defaultValue={value}
    id={aria?.fieldId} aria-label={!aria ? "Date and time" : aria.mode === "direct" ? aria.name : undefined}
    aria-labelledby={aria?.mode === "references" ? aria.nameId : undefined}
    aria-description={aria?.mode === "direct" ? aria.description : undefined}
    aria-describedby={aria && aria.mode !== "direct" ? aria.descriptionId : undefined}
    {...props} />
  if (readPageOptions().only === "date-time-picker-value" && new URLSearchParams(location.search).has("date-time-picker-controlled")) {
    return <ControlledDateTimeField />
  }
  if (!aria || aria.mode === "direct") return field
  return <>
    {aria.mode === "label" ? <label htmlFor={aria.fieldId}>{aria.name}</label> : <span hidden id={aria.nameId}>{aria.name}</span>}
    <span hidden id={aria.descriptionId}>{aria.description}</span>
    {field}
  </>
}

function ControlledDateTimeField() {
  const [open, setOpen] = React.useState(false)
  const [value, setValue] = React.useState(DT_VALUE)
  return <>
    <button onClick={() => setOpen(true)}>Open from parent</button>
    <button onClick={() => { setValue("Apr 8, 2024, 9:45:15 AM"); setOpen(true) }}>Open with updated value</button>
    <DateTimePicker open={open} onOpenChange={setOpen} value={value} formatPattern={PATTERN} aria-label="Appointment" />
  </>
}

function LocalizedFooter() {
  const { t } = useFioriLocale()
  return <div className="fiori-dt-picker-footer"><Button variant="emphasized" className="fiori-dt-picker-ok">{t("TIMEPICKER_SUBMIT_BUTTON", "OK")}</Button><Button variant="transparent">{t("TIMEPICKER_CANCEL_BUTTON", "Cancel")}</Button></div>
}
