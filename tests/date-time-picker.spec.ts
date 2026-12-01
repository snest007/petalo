import { readFileSync } from "node:fs"
import { devices, expect, test, type Page } from "@playwright/test"
import { treeBaselineDate } from "./a11y-tree-baseline"

async function dateTimeField(page: Page, native: boolean, state: string, query = "") {
  const id = `date-time-picker-${state}`
  await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=${id}${query}`)
  await page.waitForSelector("html[data-ready=true]")
  return page.locator(`[data-fixture="${id}"]`)
}

for (const dir of ["ltr", "rtl"]) {
  test(`DateTimePicker ${dir} names the input and the live dialog from each native label channel`, async ({ page }) => {
    for (const native of [true, false]) for (const mode of ["direct", "references", "label"]) {
      const field = await dateTimeField(page, native, "value", `&dir=${dir}&date-time-picker-aria=${mode}`)
      const input = field.getByRole("textbox")
      await expect(input).toHaveAccessibleName("Appointment")
      await expect(input).toHaveAccessibleDescription("Select the date and time")
      await expect(input).toHaveAttribute("aria-roledescription", "Date Time Input")
      await expect(input).toHaveAttribute("aria-haspopup", "grid")
      await input.press("F4")
      const dialog = page.getByRole("dialog", { name: "Choose Date and Time for Appointment", exact: true })
      await expect(dialog).toBeVisible()
      if (!native && mode === "references") {
        await field.locator("#date-time-picker-a11y-name").evaluate((node) => { node.textContent = "Meeting" })
        await expect(page.getByRole("dialog")).toHaveAccessibleName("Choose Date and Time for Meeting")
      }
      const calendar = native ? field : page.getByRole("dialog")
      const current = calendar.getByRole("gridcell", { selected: true })
      await expect(current).toBeFocused()
      // DayPicker.js:_onkeydown uses chronological arrows in both directions.
      await current.press("ArrowRight")
      const next = calendar.getByRole("gridcell", { name: "March 13, 2024", exact: true })
      await expect(next).toBeFocused()
      await next.press("Enter")
      const announcement = page.locator(native ? ".ui5-invisiblemessage-assertive" : 'body > [data-slot="calendar-announcement"]')
      await expect(announcement).toHaveAttribute("aria-live", "assertive")
      await expect(announcement).toHaveText("Selected")
      await expect(input).toHaveValue(/Mar 12/)
    }
  })

  test(`DateTimePicker ${dir} keeps the disabled field closed in Petalo`, async ({ page }) => {
    for (const native of [true, false]) {
      const field = await dateTimeField(page, native, "disabled", `&dir=${dir}`)
      await expect(field.getByRole("textbox")).toBeDisabled()
      for (const selector of native
        ? [".ui5-input-icon-root", 'ui5-icon[slot="icon"]']
        : [".fiori-picker-field__icon-root", '[data-slot="picker-field-icon"]']) {
        const host = field.locator(selector)
        await host.evaluate((node) => HTMLElement.prototype.focus.call(node))
        if (native) {
          await expect(host).toBeFocused()
          await expect(host).toHaveAttribute("tabindex", "-1")
        } else await expect(host).not.toBeFocused()
        await page.keyboard.press("F4")
        const dialog = page.getByRole("dialog")
        if (native) {
          await expect(dialog).toBeVisible()
          await field.locator("ui5-datetime-picker").evaluate((node: HTMLElement & { open?: boolean }) => { node.open = false })
        }
        await expect(dialog).toHaveCount(0)
      }
    }
  })
}

for (const [locale, file, dir] of [["de-DE", "de", "ltr"], ["zh-CN", "zh-CN", "ltr"], ["ar-EG", "ar", "rtl"]]) {
  test(`DateTimePicker phone localizes the live dialog and toggle in ${locale}`, async ({ browser }) => {
    const labels: Record<string, string> = JSON.parse(readFileSync(`registry/i18n/${file}.json`, "utf8"))
    const page = await browser.newPage(devices["Pixel 7"])
    try {
      await page.clock.setFixedTime(treeBaselineDate)
      for (const native of [true, false]) {
        const field = await dateTimeField(page, native, "empty", `&locale=${locale}&dir=${dir}`)
        const input = field.getByRole("textbox", { name: "Date and time" })
        await expect(input).toHaveAttribute("aria-roledescription", labels.DATETIME_DESCRIPTION)
        await expect(input).toHaveAttribute("placeholder", expect.stringContaining(labels.DATETIME_COMPONENTS_PLACEHOLDER_PREFIX))
        await field.getByRole("button", { name: labels.DATEPICKER_OPEN_ICON_TITLE, exact: true }).click()
        const dialog = page.getByRole("dialog", { name: labels.DATETIMEPICKER_POPOVER_ACCESSIBLE_NAME.replace("{0}", "Date and time"), exact: true })
        for (const key of ["DIALOG_HEADER_ARIA_LABEL", "DIALOG_CONTENT_ARIA_LABEL", "DIALOG_FOOTER_ARIA_LABEL"]) {
          await expect(dialog.getByRole("region", { name: labels[key], exact: true })).toBeVisible()
        }
        const contents = native ? field : dialog
        const date = contents.getByRole("option", { name: labels.DATETIME_PICKER_DATE_BUTTON, exact: true })
        const time = contents.getByRole("option", { name: labels.DATETIME_PICKER_TIME_BUTTON, exact: true })
        await expect(date).toBeFocused()
        await time.click()
        await expect(time).toBeFocused()
        await expect(time).toHaveAttribute("aria-selected", "true")
        const submit = contents.getByRole("button", { name: labels.TIMEPICKER_SUBMIT_BUTTON, exact: true })
        await expect(submit).toBeDisabled()
        await expect(submit).toHaveAccessibleDescription(labels.BUTTON_ARIA_TYPE_EMPHASIZED)
        const cancel = contents.getByRole("button", { name: labels.TIMEPICKER_CANCEL_BUTTON, exact: true })
        await cancel.click()
        await expect(dialog).toHaveCount(0)
        await expect(input).toHaveValue("")
      }
    } finally { await page.close() }
  })
}


test("DateTimePicker seeds each controlled opening from the current value", async ({ page }) => {
  const field = await dateTimeField(page, false, "value", "&date-time-picker-controlled")
  const dialog = page.getByRole("dialog", { name: "Choose Date and Time for Appointment", exact: true })
  await field.getByRole("button", { name: "Open from parent" }).click()
  await expect(dialog.getByRole("gridcell", { selected: true })).toHaveAccessibleName("March 12, 2024")
  await expect(dialog.getByRole("spinbutton", { name: "Hours", exact: true })).toHaveAttribute("aria-valuenow", "3")
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click()
  await expect(dialog).toHaveCount(0)
  await field.getByRole("button", { name: "Open with updated value" }).click()
  await expect(dialog.getByRole("gridcell", { selected: true })).toHaveAccessibleName("April 8, 2024")
  await expect(dialog.getByRole("spinbutton", { name: "Hours", exact: true })).toHaveAttribute("aria-valuenow", "9")
  await expect(dialog.getByRole("spinbutton", { name: "Minutes", exact: true })).toHaveAttribute("aria-valuenow", "45")
})
