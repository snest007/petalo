import * as React from "react"
import { defineFixtures } from "../fixture-types"
import { DatePicker } from "@/components/ui/date-picker"
import { DateRangePicker } from "@/components/ui/date-range-picker"
import { DateTimePicker } from "@/components/ui/date-time-picker"
import { TimePicker } from "@/components/ui/time-picker"
import type { ValueState } from "@/components/ui/input"

export type D1bCase = { kind: "date-picker" | "date-range-picker" | "date-time-picker" | "time-picker"; valueState?: ValueState; timeView?: boolean; noLabel?: boolean }
export const PHONE_DATE = "Nov 13, 2026"
export const PHONE_RANGE = "Nov 13, 2026 - Nov 17, 2026"
export const PHONE_TIME = "10:15:30 AM"
export const PHONE_DATETIME = "Nov 13, 2026, 10:15:30 AM"
export const PHONE_CANONICAL_DATETIME = "Nov 14, 2026, 11:35:50 AM"
export const PHONE_EXTERNAL_DATETIME = "Nov 15, 2026, 6:45:10 AM"
/** Consumer policy only: native applies these through its public value setter in value-changed. */
export function phoneConsumerValue(next: string, initial: string, policy: string | null, proposal: number) {
  if (policy === "reject") return initial
  if (policy === "replace" || policy === "replace-reset" && proposal === 0) return PHONE_CANONICAL_DATETIME
  if (policy === "reset" || policy === "replace-reset" && proposal === 1) return ""
  return next
}
function PickerPhone({ kind, valueState, timeView, noLabel }: D1bCase) {
  const holder = React.useRef<HTMLDivElement>(null)
  const query = new URLSearchParams(location.search)
  const timePattern = query.get("numeric") === "24" ? "HH:mm:ss" : undefined
  const initial = kind === "time-picker" ? query.get("numeric") === "24" ? "10:15:30" : query.get("period") === "PM" ? "10:15:30 PM" : PHONE_TIME : kind === "date-time-picker" ? query.has("datetime-minutes") ? "Nov 13, 2026, 9:20 AM" : PHONE_DATETIME : kind === "date-range-picker" ? PHONE_RANGE : PHONE_DATE
  const [value, setValue] = React.useState(initial)
  const [events, setEvents] = React.useState<string[]>([])
  const proposals = React.useRef(0)
  const record = (next: string) => { setValue(phoneConsumerValue(next, initial, query.get("consumer"), proposals.current++)); setEvents((previous) => [...previous, `value:${next}`]) }
  React.useEffect(() => {
    if (query.has("interactive")) return
    holder.current?.querySelector<HTMLElement>('[data-slot="picker-field-icon"]')?.click()
  }, [])
  React.useEffect(() => {
    if (!timeView || query.has("interactive")) return
    let activated = false
    const selectTime = () => {
      if (!holder.current?.querySelector('[data-slot="picker-field"][data-open], .fiori-picker-field[data-open]')) return
      // Phone fixtures are isolated; identify the sole DateTimePicker surface,
      // never the first Time control belonging to an unrelated picker holder.
      const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-slot="picker-popover"] [data-slot="date-time-toggle"] button[data-phone-view="time"]')]
      if (buttons.length !== 1) return
      const button = buttons[0]
      if (button.getAttribute("aria-selected") === "true") { observer.disconnect(); return }
      // Re-pressing Time replaces the segmented button’s announcement node, which would wake this observer again.
      if (activated) return
      activated = true
      button.click()
    }
    const observer = new MutationObserver(selectTime)
    observer.observe(document.body, { childList: true, subtree: true })
    selectTime()
    return () => observer.disconnect()
  }, [timeView])
  const common = { id: `${kind}-phone-field`, "aria-label": noLabel ? undefined : "Appointment", valueState, value, onValueChange: record }
  return <div ref={holder} id={`${kind}-phone-demo`} data-consumer={query.get("consumer") ?? "echo"} data-numeric={query.get("numeric") ?? "12"} style={{ width: "375px", height: "667px", overflow: "hidden" }}><div style={{ width: "15rem" }}>
    {kind === "date-picker" && <DatePicker {...common} />}
    {kind === "date-range-picker" && <DateRangePicker {...common} onConfirm={(next) => setEvents((previous) => [...previous, `change:${next}`])} />}
    {kind === "date-time-picker" && <DateTimePicker {...common} formatPattern={query.has("datetime-minutes") ? "MMM d, y, h:mm a" : undefined} />}
    {kind === "time-picker" && <TimePicker {...common} formatPattern={timePattern} />}
  </div>{query.has("external-reset") && <button id={`${kind}-phone-external-reset`} onClick={() => setValue(PHONE_EXTERNAL_DATETIME)}>Replace external value</button>}<output data-slot="phone-query" hidden>{query.toString()}</output><output data-slot="phone-events" hidden>{JSON.stringify(events)}</output></div>
}
export default defineFixtures<D1bCase>({
  name: "d1b-popups",
  a11yDiffGroups: [
    {
      "cases": [
        "date-time-picker-phone"
      ],
      "diff": {
        "reason": "PopupTemplate.js adds two empty focus guards and Popup.js allocates an idle polite outlet beside the compared assertive outlet. The React fallback and source-proven unnamed button text and layout shells are reconciled. DateTimePickerTemplate.js leaves the toggle unnamed. Preserve the existing Date / Time listbox name for axe. CalendarHeaderTemplate.js exposes the invalid Shift + F4 shortcut.",
        "ignore": [
          "/ax/0/properties/focusable",
          "/ui5/ax/0/children/2/children/0/children/0/children/0",
          "/ui5/ax/0/children/2/children/0/children/1/children/0",
          "/ui5/ax/0/children/3/children/0/children/0/children/0",
          "/ui5/ax/0/children/3/children/1/children/0/children/0"
        ],
        "ui5FormHosts": [
          "/ui5/ax/0/children/3/children/0",
          "/ui5/ax/0/children/3/children/1"
        ],
        "ui5FocusScaffolding": [
          "/ui5/ax/0/children/0",
          "/ui5/ax/0/children/4"
        ],
        "datePickerPhonePoliteAlert": true,
        "dateTimePickerLists": [
          {
            "ax": "/ax/0/children/1/children/0",
            "snapshot": "/snapshot/0/children/1/children/0",
            "name": "Date / Time"
          }
        ],
        "calendarHeaderBug": {
          "shortcutAX": "/ax/0/children/1/children/1/children/2"
        }
      }
    },
    {
      "cases": [
        "date-time-picker-phone-negative"
      ],
      "diff": {
        "reason": "PopupTemplate.js adds two empty focus guards and Popup.js allocates an idle polite outlet beside the compared assertive outlet. The React fallback and source-proven unnamed button text and layout shells are reconciled. DateTimePickerTemplate.js leaves the toggle unnamed. Preserve the existing Date / Time listbox name for axe. CalendarHeaderTemplate.js exposes the invalid Shift + F4 shortcut. Keep the visible validation message beside the unnamed decorative icon.",
        "ignore": [
          "/ax/0/properties/focusable",
          "/ui5/ax/0/children/2/children/1/children/0/children/0",
          "/ui5/ax/0/children/2/children/1/children/1/children/0",
          "/ui5/ax/0/children/3/children/0/children/0/children/0",
          "/ui5/ax/0/children/3/children/1/children/0/children/0",
          "/ui5/ax/0/children/2/children/0/children/0"
        ],
        "ui5FormHosts": [
          "/ui5/ax/0/children/3/children/0",
          "/ui5/ax/0/children/3/children/1"
        ],
        "ui5FocusScaffolding": [
          "/ui5/ax/0/children/0",
          "/ui5/ax/0/children/4"
        ],
        "datePickerPhonePoliteAlert": true,
        "dateTimePickerLists": [
          {
            "ax": "/ax/0/children/1/children/1",
            "snapshot": "/snapshot/0/children/1/children/1",
            "name": "Date / Time"
          }
        ],
        "calendarHeaderBug": {
          "shortcutAX": "/ax/0/children/1/children/2/children/2"
        }
      }
    },
    {
      "cases": [
        "date-time-picker-phone-time"
      ],
      "diff": {
        "reason": "PopupTemplate.js adds two empty focus guards and Popup.js allocates an idle polite outlet beside the compared assertive outlet. The React fallback and source-proven unnamed button text and layout shells are reconciled. DateTimePickerTemplate.js leaves the toggle unnamed. Preserve the existing Date / Time listbox name for axe. TimeSelectionClocksTemplate.js also leaves the period listbox unnamed and nests the spinbuttons in additional unnamed form hosts.",
        "ignore": [
          "/ax/0/properties/focusable",
          "/ui5/ax/0/children/2/children/0/children/0/children/0",
          "/ui5/ax/0/children/2/children/0/children/1/children/0",
          "/ui5/ax/0/children/3/children/0/children/0/children/0",
          "/ui5/ax/0/children/3/children/1/children/0/children/0",
          "/ui5/ax/0/children/2/children/1/children/0/children/0/children/0",
          "/ui5/ax/0/children/2/children/1/children/2/children/0/children/0",
          "/ui5/ax/0/children/2/children/1/children/4/children/0/children/0",
          "/ui5/ax/0/children/2/children/1/children/5",
          "/ui5/ax/0/children/2/children/1/children/5/children/0/children/0/children/0",
          "/ui5/ax/0/children/2/children/1/children/5/children/0/children/1/children/0"
        ],
        "ui5FormHosts": [
          "/ui5/ax/0/children/3/children/0",
          "/ui5/ax/0/children/3/children/1",
          "/ui5/ax/0/children/2/children/1/children/0",
          "/ui5/ax/0/children/2/children/1/children/2",
          "/ui5/ax/0/children/2/children/1/children/4"
        ],
        "ui5FocusScaffolding": [
          "/ui5/ax/0/children/0",
          "/ui5/ax/0/children/4"
        ],
        "datePickerPhonePoliteAlert": true,
        "dateTimePickerLists": [
          {
            "ax": "/ax/0/children/1/children/0",
            "snapshot": "/snapshot/0/children/1/children/0",
            "name": "Date / Time"
          },
          {
            "ax": "/ax/0/children/1/children/1/children/5",
            "snapshot": "/snapshot/0/children/1/children/6",
            "name": "AM/PM"
          }
        ]
      }
    },
    {
      "cases": ["date-picker-phone", "date-picker-phone-default-title"],
      "diff": {
        "reason": "PopupTemplate.js adds two empty focus guards. Radix uses its dialog root as a focus fallback. DatePickerPopoverTemplate.js creates the Cancel Button whose form and text wrappers are redundant. Popup.js registers an idle polite outlet while DayPicker.js uses the assertive outlet. CalendarHeaderTemplate renders the invalid Shift + F4 shortcut.",
        "ignore": ["/ax/0/properties/focusable", "/ui5/ax/0/children/3/children/0/children/0/children/0"],
        "ui5FormHosts": ["/ui5/ax/0/children/3/children/0"],
        "ui5FocusScaffolding": ["/ui5/ax/0/children/0", "/ui5/ax/0/children/4"],
        "datePickerPhonePoliteAlert": true,
        "calendarHeaderBug": { "shortcutAX": "/ax/0/children/1/children/0/children/2" }
      }
    },
    {
      "cases": ["date-picker-phone-negative"],
      "diff": {
        "reason": "PopupTemplate.js adds two empty focus guards. Radix uses its dialog root as a focus fallback. DatePickerPopoverTemplate.js adds an unnamed value-state icon wrapper and the Cancel Button form and text wrappers. Keep the validation message. Popup.js registers an idle polite outlet while DayPicker.js uses the assertive outlet. CalendarHeaderTemplate renders the invalid Shift + F4 shortcut.",
        "ignore": [
          "/ax/0/properties/focusable",
          "/ui5/ax/0/children/2/children/0/children/0",
          "/ui5/ax/0/children/3/children/0/children/0/children/0"
        ],
        "ui5FormHosts": ["/ui5/ax/0/children/3/children/0"],
        "ui5FocusScaffolding": ["/ui5/ax/0/children/0", "/ui5/ax/0/children/4"],
        "datePickerPhonePoliteAlert": true,
        "calendarHeaderBug": { "shortcutAX": "/ax/0/children/1/children/1/children/2" }
      }
    },
    {
      "cases": ["date-range-picker-phone"],
      "diff": {
        "reason": "DateRangePickerTemplate.js uses DatePicker's modal and adds OK and Cancel form and text wrappers. PopupTemplate.js adds two empty guards and Radix uses the dialog root as a fallback. Popup.js allocates the idle polite outlet, while DayPicker.js uses the assertive one. CalendarHeaderTemplate.js exposes the invalid Shift + F4 shortcut.",
        "ignore": [
          "/ax/0/properties/focusable",
          "/ui5/ax/0/children/3/children/0/children/0/children/0",
          "/ui5/ax/0/children/3/children/1/children/0/children/0"
        ],
        "ui5FormHosts": ["/ui5/ax/0/children/3/children/0", "/ui5/ax/0/children/3/children/1"],
        "ui5FocusScaffolding": ["/ui5/ax/0/children/0", "/ui5/ax/0/children/4"],
        "datePickerPhonePoliteAlert": true,
        "calendarHeaderBug": { "shortcutAX": "/ax/0/children/1/children/0/children/2" }
      }
    },
    {
      "cases": ["date-range-picker-phone-negative"],
      "diff": {
        "reason": "DateRangePickerTemplate.js uses DatePicker's modal and adds OK and Cancel form and text wrappers. PopupTemplate.js adds two empty guards. DatePickerPopoverTemplate.js adds one unnamed decorative icon wrapper beside the retained validation text. Popup.js allocates the idle polite outlet and DayPicker.js uses the assertive one. CalendarHeaderTemplate.js exposes the invalid Shift + F4 shortcut. The Radix fallback stays in the live test.",
        "ignore": [
          "/ax/0/properties/focusable",
          "/ui5/ax/0/children/2/children/0/children/0",
          "/ui5/ax/0/children/3/children/0/children/0/children/0",
          "/ui5/ax/0/children/3/children/1/children/0/children/0"
        ],
        "ui5FormHosts": ["/ui5/ax/0/children/3/children/0", "/ui5/ax/0/children/3/children/1"],
        "ui5FocusScaffolding": ["/ui5/ax/0/children/0", "/ui5/ax/0/children/4"],
        "datePickerPhonePoliteAlert": true,
        "calendarHeaderBug": { "shortcutAX": "/ax/0/children/1/children/1/children/2" }
      }
    }
  ],
  cases: [
    ...(["date-picker", "date-range-picker", "time-picker", "date-time-picker"] as const).flatMap((kind) => [
      { id: `${kind}-phone`, props: { kind } },
      { id: `${kind}-phone-negative`, props: { kind, valueState: "negative" as const } },
    ]),
    { id: "date-time-picker-phone-time", props: { kind: "date-time-picker", timeView: true } },
    { id: "date-picker-phone-default-title", props: { kind: "date-picker", noLabel: true } },
    { id: "time-picker-phone-default-title", props: { kind: "time-picker", noLabel: true } },
  ],
  react: (props) => <PickerPhone {...props} />,
})
