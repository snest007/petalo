// Portions derived from SAP's open-source UI5 projects (UI5 Web Components 2.28 / OpenUI5),
// © SAP SE or an SAP affiliate company and UI5 contributors, licensed under Apache-2.0.
// Modified by petalo: ported to React. SPDX-License-Identifier: Apache-2.0

import * as React from "react"
import { createPortal } from "react-dom"
import { normalizeLocaleDigits } from "@/lib/fiori-numbers"
import { useFioriTexts, useFioriLocale } from "@/lib/fiori-locale"

import { dayKey, modifyDateBy, patternFields, resolvePattern, startOfDay } from "@/lib/fiori-dates"
import { useIsPhone } from "@/lib/use-is-phone"
import { SegmentedButton, SegmentedButtonAnnouncementContext, SegmentedButtonItem } from "@/components/ui/segmented-button"
import { cn } from "@/lib/utils"
import { dateTime } from "@/lib/fiori-icons"
import { Button } from "@/components/ui/button"
import {
  Calendar, CalendarSelectionAnnouncementContext, useCalendarSelectionAnnouncement,
  calendarFieldExtensions, type CalendarFieldProps, type CalendarLabels, type CalendarWeekNumbering, type SpecialDate,
} from "@/components/ui/calendar"
import {
  formatPickerDate, parsePickerDate, useDatePickerAnnouncementTarget, useDatePickerFieldName, usePickerState,
} from "@/components/ui/date-picker"
import type { ValueState } from "@/components/ui/input"
import { examplePlaceholder, PickerField } from "@/components/ui/picker-field"
import { TimeSelectionClocks, type TimeSelectionLabels } from "@/components/ui/time-picker"

// Mirrors ui5-datetime-picker (Horizon, desktop): the DatePicker field with a popover that shows the
// calendar and the time clocks side by side, and an OK / Cancel footer. Picking a day only previews it;
// OK commits date + time, Cancel or Escape discard. The value is text in `formatPattern` (default the
// locale's medium date + time, "MMM d, y, h:mm:ss a" in en-US). Field keys as DatePicker (PageUp/Down
// change the day / month / year and keep the time). Gregorian calendar only.

/**
 * @accessibility Native aria-label / aria-labelledby / aria-description / aria-describedby land on the input. The id connects an associated label. pickerLabel names the popup; calendarLabels, clockLabels and submitLabel/cancelLabel name its controls.
 * @accessibility F4 or Alt+Down/Up opens. Date and time selections are a draft until OK; Cancel/Escape discards it. Calendar arrows select days; clocks use arrows, PageUp/Down, digits, colon/Space and Enter.
 */
type DateTimePickerProps = Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "size" | "min" | "max"> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string, date: Date | null) => void
  onInput?: (value: string) => void
  /** LDML pattern with date and time fields, or "short" | "medium" | "long". Default "medium". */
  formatPattern?: string
  locale?: string
  minDate?: Date
  maxDate?: Date
  hideWeekNumbers?: boolean
  firstDayOfWeek?: number
  /** Non-Default schemes set the week rule and override firstDayOfWeek. */
  calendarWeekNumbering?: CalendarWeekNumbering
  specialDates?: SpecialDate[]
  valueState?: ValueState
  onValueStateChange?: (state: ValueState, valid: boolean) => void
  valueStateMessage?: React.ReactNode | null
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  wrapperClassName?: string
  submitLabel?: string
  cancelLabel?: string
  calendarLabels?: Partial<CalendarLabels>
  /** @experimental Configure the calendar content, layout, texts and paging.
   * The date field owns value, focus, locale, bounds and opening/closing.
   * The optional selection observer runs after the field action.
   */
  calendarProps?: CalendarFieldProps
  clockLabels?: Partial<TimeSelectionLabels>
  openIconLabel?: string
  closeIconLabel?: string
  pickerLabel?: string
  phoneHeaderText?: string
  dateLabel?: string
  timeLabel?: string
  /** SAP-keyed accessible and native form-validation messages; component overrides win over the provider. */
  texts?: Partial<DateTimePickerTexts>
}

function DateTimePicker({
  value: valueProp,
  defaultValue,
  onValueChange,
  onInput,
  formatPattern,
  locale: localeProp,
  minDate,
  maxDate,
  hideWeekNumbers,
  firstDayOfWeek,
  calendarWeekNumbering,
  specialDates,
  valueState: valueStateProp,
  onValueStateChange,
  valueStateMessage,
  texts,
  open: openProp,
  defaultOpen,
  onOpenChange,
  placeholder,
  submitLabel: submitLabelProp,
  cancelLabel: cancelLabelProp,
  calendarLabels,
  calendarProps,
  clockLabels,
  openIconLabel,
  closeIconLabel,
  pickerLabel,
  phoneHeaderText,
  dateLabel: dateLabelProp,
  timeLabel: timeLabelProp,
  wrapperClassName,
  ...props
}: DateTimePickerProps) {
  const { t, locale: resolvedLocale, localized, hasProvider } = useFioriLocale(localeProp)
  const locale = localized ? resolvedLocale : "en-US"
  // UI5 DateFormat formats Gregorian fields with Latin digits; translations retain the original locale.
  const dateLocale = new Intl.Locale(locale, { calendar: "gregory", numberingSystem: "latn" }).toString()
  const fieldTexts = useFioriTexts<typeof defaultDateTimePickerTexts>(defaultDateTimePickerTexts, defaultDateTimePickerTextsKeys, texts, localeProp)
  const submitLabel = submitLabelProp ?? t("TIMEPICKER_SUBMIT_BUTTON", "OK") // UI5 TIMEPICKER_SUBMIT_BUTTON
  const cancelLabel = cancelLabelProp ?? t("TIMEPICKER_CANCEL_BUTTON", "Cancel") // UI5 TIMEPICKER_CANCEL_BUTTON
  const dateLabel = dateLabelProp ?? t("DATETIME_PICKER_DATE_BUTTON", "Date") // UI5 DATETIME_PICKER_DATE_BUTTON
  const timeLabel = timeLabelProp ?? t("DATETIME_PICKER_TIME_BUTTON", "Time") // UI5 DATETIME_PICKER_TIME_BUTTON

  const phone = useIsPhone()
  const [phoneView, setPhoneView] = React.useState("date")
  const [focusTimeOnSelect, setFocusTimeOnSelect] = React.useState(false)
  // UI5 falls back to the locale's medium date-time pattern when the pattern has no hours.
  const resolved = resolvePattern(formatPattern, dateLocale, "datetime")
  const pattern = patternFields(resolved).hours ? resolved : resolvePattern("medium", dateLocale, "datetime")
  const inRange = (d: Date) => !(minDate && dayKey(d) < dayKey(minDate)) && !(maxDate && dayKey(d) > dayKey(maxDate))
  const validate = (text: string) => {
    if (!text.trim()) return undefined
    const d = parsePickerDate(normalizeLocaleDigits(text, locale), pattern, dateLocale, "datetime")
    return d && inRange(d) ? d : null
  }
  const s = usePickerState({ value: valueProp, defaultValue, valueState: valueStateProp, onValueStateChange, open: openProp, defaultOpen, onOpenChange, validate, controlledValueWins: phone })
  const lastValid = React.useRef<Date | null>(null)
  const pendingPhoneUpdate = React.useRef(false)
  const [, finishPhoneUpdate] = React.useReducer((version) => version + 1, 0)
  const cachePhoneCanonicalValue = () => {
    if (!phone) return
    pendingPhoneUpdate.current = true
    finishPhoneUpdate()
  }
  React.useLayoutEffect(() => {
    if (!pendingPhoneUpdate.current) return
    pendingPhoneUpdate.current = false
    // DateTimePicker.js/_updateValueAndFireEvents caches valid this.value AFTER
    // super fires consumer events. React batches those caller updates: read the
    // committed canonical prop here, only after an actual input/commit path.
    const canonical = s.value && parsePickerDate(normalizeLocaleDigits(s.value, locale), pattern, dateLocale, "datetime")
    if (canonical) lastValid.current = canonical
  })
  // The mirrored field text settles in an effect. A controlled value and
  // open change can arrive together, before the text mirror catches up.
  const current = validate(s.editing ? s.text : s.value)
  if (current && !phone) lastValid.current = current
  const [previewDay, setPreviewDay] = React.useState<Date | null>(() => current ? startOfDay(current) : null)
  const [previewTime, setPreviewTime] = React.useState<Date>(() => current ?? new Date())
  const fieldRef = React.useRef<HTMLInputElement>(null)
  const open = s.open && !props.disabled && !props.readOnly
  const [wasOpen, setWasOpen] = React.useState(open)
  // DateTimePicker.js:_calendarSelectedDates and _timeSelectionValue derive
  // from the accepted value on open. Seed the draft before mounting focus
  // targets, including when a consumer changes the controlled open prop.
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      const base = current ?? lastValid.current
      setPreviewDay(base ? startOfDay(base) : null)
      setPreviewTime(base ?? new Date())
      setPhoneView("date")
      setFocusTimeOnSelect(false)
    }
  }
  const fieldName = useDatePickerFieldName(fieldRef, open, props["aria-label"])
  const { announce, region } = useCalendarSelectionAnnouncement(props.id)
  const desktopTarget = useDatePickerAnnouncementTarget(fieldRef, open && !phone)
  const [selectionHost, setSelectionHost] = React.useState<HTMLDivElement | null>(null)
  // Popup.js registers one assertive outlet for the modal. The view toggle,
  // Calendar and clock period selector announce into that same outlet.
  const announcementTarget = phone ? selectionHost?.closest<HTMLElement>('[role="dialog"]') : desktopTarget
  const parsedForValidity = parsePickerDate(normalizeLocaleDigits(s.text, locale), pattern, dateLocale, "datetime")
  const formValidityMessage = !s.text ? (props.required ? fieldTexts.valueMissing(pattern) : "") : !parsedForValidity ? fieldTexts.invalidFormat(pattern) : minDate && dayKey(parsedForValidity) < dayKey(minDate) ? fieldTexts.rangeUnderflow(formatPickerDate(minDate, pattern, dateLocale)) : maxDate && dayKey(parsedForValidity) > dayKey(maxDate) ? fieldTexts.rangeOverflow(formatPickerDate(maxDate, pattern, dateLocale)) : ""
  // UI5 DateTimePicker.js/formValidityMessage localizes constraint validation, independently of valueStateMessage.
  React.useLayoutEffect(() => { fieldRef.current?.setCustomValidity(localized || hasProvider || texts ? formValidityMessage : "") }, [formValidityMessage, localized, hasProvider, texts])

  const commit = (text: string) => {
    const d = validate(text)
    const next = d ? formatPickerDate(d, pattern, dateLocale) : text
    s.updateState(d !== null)
    s.setEditing(false)
    s.setValue(next)
    if (d && !phone) lastValid.current = d
    if (next !== s.value) onValueChange?.(next, d ?? null)
    cachePhoneCanonicalValue()
  }
  const setOpen = s.setOpen
  const submit = () => {
    if (!previewDay) return
    const d = new Date(previewDay)
    d.setHours(previewTime.getHours(), previewTime.getMinutes(), previewTime.getSeconds())
    const next = formatPickerDate(d, pattern, dateLocale)
    // DatePicker.js/onBeforeRendering canonicalizes external values; native
    // DateTimePicker.js/_submitClick compares formatted strings, not timestamps
    // (seconds/milliseconds omitted by the format must not seed the cache).
    const accepted = s.value && parsePickerDate(normalizeLocaleDigits(s.value, locale), pattern, dateLocale, "datetime")
    const canonical = accepted ? formatPickerDate(accepted, pattern, dateLocale) : s.value
    if (!phone || canonical !== next) commit(next)
    setOpen(false)
    if (!phone) fieldRef.current?.focus()
  }
  const year = new Date().getFullYear()

  const field = (
    <PickerField
      data-slot="date-time-picker"
      inputRef={fieldRef}
      value={s.text}
      onTextChange={(t) => {
        s.setEditing(true)
        s.setText(t)
        onInput?.(t)
        cachePhoneCanonicalValue()
      }}
      // The phone icon merely opens; external property echoes are not input changes.
      onCommit={(text) => { if (!phone || s.editing) commit(text) }}
      open={s.open}
      onOpenChange={setOpen}
      valueState={s.valueState}
      valueStateMessage={valueStateMessage}
      valueStateDescriptionType={s.valueState === "none" ? undefined : fieldTexts[`${s.valueState}Type`]}
      icon={dateTime}
      // DateTimePickerTemplate.js shares the decorative desktop DatePicker icon.
      decorativeDesktopIcon
      openIconLabel={openIconLabel ?? t("DATEPICKER_OPEN_ICON_TITLE", "Open Picker")}
      closeIconLabel={closeIconLabel ?? t("DATEPICKER_OPEN_ICON_TITLE_OPENED", "Close Picker")}
      roleDescription={fieldTexts.roleDescription}
      pickerLabel={pickerLabel ?? fieldTexts.pickerLabel(fieldName)}
      phoneHeaderText={phoneHeaderText ?? (fieldName || fieldTexts.phoneHeaderText)}
      phoneRegionLabels={{ header: fieldTexts.phoneHeaderRegion, content: fieldTexts.phoneContentRegion, footer: fieldTexts.phoneFooterRegion }}
      desktopValueStateHeader
      // Popup.js:applyFocus falls back to the first enabled control on phone.
      phoneFocusFirst
      // DateTimeInput.js:_placeholder suppresses the example for a populated field.
      placeholder={s.text ? undefined : placeholder ?? examplePlaceholder(formatPickerDate(new Date(year, 11, 31, 23, 59, 59), pattern, dateLocale), fieldTexts.placeholderPrefix)}
      popoverClassName="fiori-date-time-picker-popover"
      onPickerKeyDown={(e, inPopover) => {
        if (inPopover || s.open || (e.key !== "PageUp" && e.key !== "PageDown")) return
        const ctrl = e.ctrlKey || e.metaKey
        if (e.altKey || (ctrl && !e.shiftKey)) return
        e.preventDefault()
        const d = validate(s.text)
        if (!d) return
        const dir = e.key === "PageUp" ? 1 : -1
        const unit = ctrl && e.shiftKey ? "year" : e.shiftKey ? "month" : "day"
        const next = modifyDateBy(d, dir, unit, true, minDate, maxDate)
        next.setHours(d.getHours(), d.getMinutes(), d.getSeconds())
        commit(formatPickerDate(next, pattern, dateLocale))
      }}
      footer={
        // PopoverTemplate.js groups the footer actions. A group preserves the
        // application's unique contentinfo landmark. Dialog owns the phone region.
        <div role={phone ? undefined : "group"} className="fiori-dt-picker-footer">
          <Button variant="emphasized" className="fiori-dt-picker-ok" disabled={!previewDay} texts={{ emphasized: fieldTexts.submitDescription }} onClick={submit}>
            {submitLabel}
          </Button>
          <Button variant="transparent" onClick={() => setOpen(false)}>
            {cancelLabel}
          </Button>
        </div>
      }
      // ui5-datetime-picker has a 15rem min-width.
      wrapperClassName={cn("min-w-60", wrapperClassName)}
      {...props}
    >
      {s.open && (
        <DateTimeSelection
          ref={setSelectionHost}
          phone={phone} phoneView={phoneView} dateLabel={dateLabel} timeLabel={timeLabel}
          onPhoneViewChange={(view) => {
            // DateTimePicker.js:_dateTimeSwitchChange leaves focus on the toggle.
            setFocusTimeOnSelect(false)
            setPhoneView(view)
          }}
          locale={locale}
          pattern={pattern}
          day={previewDay}
          time={previewTime}
          onDayChange={(day) => {
            setPreviewDay(day)
            if (phone) {
              // DateTimePicker.js/onSelectedDatesChange: Date-only view has no clocks;
              // fall back to the last committed valid value, or the current time.
              if (phoneView === "date") setPreviewTime(lastValid.current ?? new Date())
              setFocusTimeOnSelect(true)
              setPhoneView("time")
            }
          }}
          onTimeChange={setPreviewTime}
          minDate={minDate}
          maxDate={maxDate}
          hideWeekNumbers={hideWeekNumbers}
          firstDayOfWeek={firstDayOfWeek}
          calendarWeekNumbering={calendarWeekNumbering}
          specialDates={specialDates}
          calendarLabels={calendarLabels}
          calendarProps={calendarProps}
          clockLabels={clockLabels}
          autoFocus={!phone}
          autoFocusTime={focusTimeOnSelect}
        />
      )}
    </PickerField>
  )
  return (
    <CalendarSelectionAnnouncementContext.Provider value={{ announceOutsideCalendar: announce }}>
      <SegmentedButtonAnnouncementContext.Provider value={announce}>
        {field}
        {announcementTarget && createPortal(region, announcementTarget)}
      </SegmentedButtonAnnouncementContext.Provider>
    </CalendarSelectionAnnouncementContext.Provider>
  )
}

type DateTimeSelectionProps = {
  locale?: string
  /** Date-time pattern (decides the clocks). */
  pattern: string
  day: Date | null
  time: Date
  onDayChange: (d: Date) => void
  onTimeChange: (d: Date) => void
  minDate?: Date
  maxDate?: Date
  hideWeekNumbers?: boolean
  firstDayOfWeek?: number
  /** Non-Default schemes set the week rule and override firstDayOfWeek. */
  calendarWeekNumbering?: CalendarWeekNumbering
  specialDates?: SpecialDate[]
  calendarLabels?: Partial<CalendarLabels>
  calendarProps?: CalendarFieldProps
  clockLabels?: Partial<TimeSelectionLabels>
  /** Enter in the clocks. */
  onSubmit?: () => void
  autoFocus?: boolean
  /** Focus Hours when a selected day moves the phone from Date to Time. */
  autoFocusTime?: boolean
  /** @internal The picker uses this host to locate the owning dialog outlet. */
  ref?: React.Ref<HTMLDivElement>
  phone?: boolean
  phoneView?: string
  onPhoneViewChange?: (view: string) => void
  dateLabel?: string
  timeLabel?: string
}

/** The popover content: calendar | separator | clocks (ui5-dt-picker-content). */
function DateTimeSelection({
  locale: localeProp,
  pattern,
  day,
  time,
  onDayChange,
  onTimeChange,
  minDate,
  maxDate,
  hideWeekNumbers,
  firstDayOfWeek,
  calendarWeekNumbering,
  specialDates,
  calendarLabels,
  calendarProps,
  clockLabels,
  onSubmit,
  autoFocus,
  autoFocusTime,
  ref,
  phone, phoneView = "date", onPhoneViewChange, dateLabel: dateLabelProp, timeLabel: timeLabelProp,
}: DateTimeSelectionProps) {
  const { t, locale: resolvedLocale, localized } = useFioriLocale(localeProp)
  const locale = localized ? resolvedLocale : "en-US"
  const dateLabel = dateLabelProp ?? t("DATETIME_PICKER_DATE_BUTTON", "Date") // UI5 DATETIME_PICKER_DATE_BUTTON
  const timeLabel = timeLabelProp ?? t("DATETIME_PICKER_TIME_BUTTON", "Time") // UI5 DATETIME_PICKER_TIME_BUTTON

  const calendar = <Calendar
        {...calendarFieldExtensions(calendarProps)}
        autoFocus={autoFocus}
        className="fiori-dt-cal"
        locale={locale}
        minDate={minDate}
        maxDate={maxDate}
        hideWeekNumbers={hideWeekNumbers}
        firstDayOfWeek={firstDayOfWeek}
        calendarWeekNumbering={calendarWeekNumbering}
        specialDates={specialDates}
        labels={calendarLabels}
        selectedDates={day ? [day] : []}
        defaultFocusedDate={day ?? undefined}
        onSelectedDatesChange={(ds, detail) => {
          if (ds.length) onDayChange(ds[ds.length - 1])
          calendarProps?.onSelectedDatesChange?.(ds.map(date => new Date(date)), detail)
        }}
      />
  return (
    <>{phone && <div data-slot="date-time-toggle" className="fiori-dt-picker-header"><SegmentedButton className="fiori-dt-picker-toggle-button" value={phoneView} onValueChange={onPhoneViewChange} aria-label={`${dateLabel} / ${timeLabel}`}><SegmentedButtonItem value="date">{dateLabel}</SegmentedButtonItem><SegmentedButtonItem data-phone-view="time" value="time">{timeLabel}</SegmentedButtonItem></SegmentedButton></div>}
    <div ref={ref} data-slot="date-time-selection" className={cn("fiori-dt-picker-content", phone && "fiori-dt-picker-content--phone")}>
      {phone ? <div hidden={phoneView === "time"}>{calendar}</div> : calendar}
      {!phone && <span className="fiori-dt-picker-separator" />}
      {(!phone || phoneView === "time") && <TimeSelectionClocks autoFocus={autoFocusTime ?? (phone && phoneView === "time")} className="fiori-dt-time" value={time} onValueChange={onTimeChange} formatPattern={pattern} locale={locale} onSubmit={onSubmit} labels={clockLabels} />}
    </div></>
  )
}

export { DateTimePicker, DateTimeSelection, type DateTimePickerProps, type DateTimeSelectionProps }

type DateTimePickerTexts = { roleDescription: string; pickerLabel: (name: string) => string; phoneHeaderText: string; placeholderPrefix: string; invalidFormat: (pattern: string) => string; valueMissing: (pattern: string) => string; rangeUnderflow: (minimum: string) => string; rangeOverflow: (maximum: string) => string; negativeType?: string; criticalType?: string; positiveType?: string; informationType?: string; phoneHeaderRegion?: string; phoneContentRegion?: string; phoneFooterRegion?: string; submitDescription?: string }
const defaultDateTimePickerTexts = {
  roleDescription: "Date Time Input", // UI5 DATETIME_DESCRIPTION
  pickerLabel: (name) => `Choose Date and Time for ${name}`.trimEnd(), // UI5 DATETIMEPICKER_POPOVER_ACCESSIBLE_NAME
  phoneHeaderText: "Enter date", // UI5 DATEPICKER_MOBILE_HEADER_TITLE
  phoneHeaderRegion: "Header", // UI5 DIALOG_HEADER_ARIA_LABEL
  phoneContentRegion: "Content", // UI5 DIALOG_CONTENT_ARIA_LABEL
  phoneFooterRegion: "Footer", // UI5 DIALOG_FOOTER_ARIA_LABEL
  submitDescription: "Default Action", // UI5 Button.js:ariaDescriptionText, BUTTON_ARIA_TYPE_EMPHASIZED
  placeholderPrefix: "e.g.", // UI5 DATETIME_COMPONENTS_PLACEHOLDER_PREFIX
  invalidFormat: (pattern) => "This format is not supported. Enter the date and time in the following format: {0}.".replaceAll("{0}", pattern), // UI5 DATETIME_PATTERN_MISMATCH
  valueMissing: (pattern) => "Enter the date and time in the following format: {0}.".replaceAll("{0}", pattern), // UI5 DATETIME_VALUE_MISSING
  rangeUnderflow: (minimum) => "Enter a value higher than the minimum value of {0}.".replaceAll("{0}", minimum), // UI5 DATETIME_RANGEUNDERFLOW
  rangeOverflow: (maximum) => "Enter a value lower than the maximum value of {0}.".replaceAll("{0}", maximum), // UI5 DATETIME_RANGEOVERFLOW
  negativeType: "Value State Error", // UI5 VALUE_STATE_TYPE_ERROR
  criticalType: "Value State Warning", // UI5 VALUE_STATE_TYPE_WARNING
  positiveType: "Value State Success", // UI5 VALUE_STATE_TYPE_SUCCESS
  informationType: "Value State Information", // UI5 VALUE_STATE_TYPE_INFORMATION
} satisfies DateTimePickerTexts
const defaultDateTimePickerTextsKeys = { roleDescription: "DATETIME_DESCRIPTION", pickerLabel: "DATETIMEPICKER_POPOVER_ACCESSIBLE_NAME", phoneHeaderText: "DATEPICKER_MOBILE_HEADER_TITLE", phoneHeaderRegion: "DIALOG_HEADER_ARIA_LABEL", phoneContentRegion: "DIALOG_CONTENT_ARIA_LABEL", phoneFooterRegion: "DIALOG_FOOTER_ARIA_LABEL", submitDescription: "BUTTON_ARIA_TYPE_EMPHASIZED", placeholderPrefix: "DATETIME_COMPONENTS_PLACEHOLDER_PREFIX", invalidFormat: "DATETIME_PATTERN_MISMATCH", valueMissing: "DATETIME_VALUE_MISSING", rangeUnderflow: "DATETIME_RANGEUNDERFLOW", rangeOverflow: "DATETIME_RANGEOVERFLOW", negativeType: "VALUE_STATE_TYPE_ERROR", criticalType: "VALUE_STATE_TYPE_WARNING", positiveType: "VALUE_STATE_TYPE_SUCCESS", informationType: "VALUE_STATE_TYPE_INFORMATION" } as const
