import { AxeBuilder } from "@axe-core/playwright"
import { expect, test } from "@playwright/test"
import { DynamicDateRange } from "@/components/ui/dynamic-date-range"
import { currentQuarterOptions } from "@/docs/demos/dynamic-date-range"

const name = "Dynamic Date Range"
const quarterDemo = "#dynamic-date-range-current-quarter-demo"

for (const dir of ["ltr", "rtl"]) {
  test(`DynamicDateRange opens, selects a preset and returns focus in ${dir}`, async ({ page }) => {
    await page.goto(`/?dir=${dir}#/dynamic-date-range`)
    const field = page.getByRole("textbox", { name: "Period", exact: true })
    await field.press("F4")
    const dialog = page.getByRole("dialog", { name })
    await expect(dialog.getByText("Today", { exact: true }).locator("xpath=ancestor::li")).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await expect(dialog.getByText("Yesterday", { exact: true }).locator("xpath=ancestor::li")).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(field).toHaveValue("Yesterday")
    await expect(field).toBeFocused()
    await field.press("Alt+ArrowDown")
    await expect(dialog).toBeVisible()
    await dialog.getByText("Date", { exact: true }).click()
    await expect(dialog.getByRole("button", { name: "Navigate Back" })).toBeFocused()
    await dialog.getByRole("button", { name: "Navigate Back" }).click()
    await expect(dialog.getByText("Date", { exact: true }).locator("xpath=ancestor::li")).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(field).toBeFocused()
  })
}

test("DynamicDateRange parses a typed expression and permits a registered preset", async ({ page }) => {
  await page.goto("/#/dynamic-date-range")
  const demo = page.locator("#dynamic-date-range-demo")
  const field = demo.getByRole("textbox", { name: "Period", exact: true })
  const result = demo.getByRole("status", { name: "Selected date expression" })
  await field.fill("Next 8 Weeks")
  await field.press("Enter")
  await expect(result).toHaveText("NEXTWEEKS")
  await field.fill("Last 7 Days")
  await field.press("Enter")
  await expect(field).toHaveValue("Last 7 Days")
  await expect(result).toHaveText("LASTDAYS")
  const custom = demo.getByRole("textbox", { name: "Activity period" })
  await expect(custom).toHaveValue("Yesterday and today")
  await custom.press("F4")
  const dialog = page.getByRole("dialog", { name })
  await dialog.getByText("Today", { exact: true }).click()
  await expect(custom).toHaveValue("Today")
  await custom.press("F4")
  await dialog.getByText("Yesterday and today", { exact: true }).click()
  await expect(custom).toHaveValue("Yesterday and today")
})

test.describe("This Quarter boundaries", () => {
  test.use({ locale: "en-US", timezoneId: "America/New_York" })
  const q2 = { start: new Date(2026, 3, 1), end: new Date(2026, 5, 30, 23, 59, 59, 999), display: "Apr 1 – Jun 30, 2026" }
  for (const { instant, now, start, end, display } of [
    { instant: "2026-05-15T12:00:00-04:00", now: new Date(2026, 4, 15, 12), ...q2 },
    { instant: "2026-04-01T00:00:00-04:00", now: new Date(2026, 3, 1), ...q2 },
    { instant: "2026-06-30T23:59:59.999-04:00", now: new Date(2026, 5, 30, 23, 59, 59, 999), ...q2 },
    { instant: "2026-07-01T00:00:00-04:00", now: new Date(2026, 6, 1), start: new Date(2026, 6, 1), end: new Date(2026, 8, 30, 23, 59, 59, 999), display: "Jul 1 – Sep 30, 2026" },
    { instant: "2026-12-31T23:59:59.999-05:00", now: new Date(2026, 11, 31, 23, 59, 59, 999), start: new Date(2026, 9, 1), end: new Date(2026, 11, 31, 23, 59, 59, 999), display: "Oct 1 – Dec 31, 2026" },
    { instant: "2027-01-01T00:00:00-05:00", now: new Date(2027, 0, 1), start: new Date(2027, 0, 1), end: new Date(2027, 2, 31, 23, 59, 59, 999), display: "Jan 1 – Mar 31, 2027" },
  ]) {
    test(`resolves the whole local quarter at ${instant}`, async ({ page }) => {
      expect(DynamicDateRange.toDates({ operator: "THIS_QUARTER" }, { now, customOptions: currentQuarterOptions })).toEqual([start, end])
      await page.clock.setFixedTime(instant)
      await page.goto("/#/dynamic-date-range")
      const demo = page.locator(quarterDemo)
      const field = demo.getByRole("textbox", { name: "Quarter period" })
      await field.fill("This Quarter")
      await field.press("Enter")
      await expect(field).toHaveValue("This Quarter")
      await expect(demo.getByRole("status", { name: "Resolved date range" })).toHaveText(display)
    })
  }
})

test("built-in relative quarters and Last 7 Days remain anchored to today", () => {
  const now = new Date(2026, 4, 15, 12)
  const startToday = new Date(2026, 4, 15)
  const endToday = new Date(2026, 4, 15, 23, 59, 59, 999)
  // UI5 toDates.js lastToDates/nextToDates anchor the current side at today.
  expect(DynamicDateRange.toDates({ operator: "LASTQUARTERS", values: [2] }, { now })).toEqual([new Date(2026, 0, 1), endToday])
  expect(DynamicDateRange.toDates({ operator: "NEXTQUARTERS", values: [2] }, { now })).toEqual([startToday, new Date(2026, 8, 30, 23, 59, 59, 999)])
  expect(DynamicDateRange.toDates({ operator: "LASTDAYS", values: [7] }, { now })).toEqual([new Date(2026, 4, 9), endToday])
})

for (const { locale, dir, label, today, quarter, display } of [
  { locale: "de-DE", dir: "ltr", label: "Quartalszeitraum", today: "Heute", quarter: "Dieses Quartal", display: "01.04. – 30.06.2026" },
  { locale: "zh-CN", dir: "ltr", label: "季度时段", today: "今天", quarter: "本季度", display: "2026/4/1 – 2026/6/30" },
  { locale: "ar-EG", dir: "rtl", label: "فترة الربع", today: "اليوم", quarter: "هذا الربع", display: "١\u200f/٤\u200f/٢٠٢٦ – ٣٠\u200f/٦\u200f/٢٠٢٦" },
]) {
  test.describe(locale, () => {
    test.use({ locale, timezoneId: "America/New_York" })
    test("This Quarter parses, navigates the option list and cancels without committing", async ({ page }) => {
      await page.clock.setFixedTime("2026-05-15T12:00:00-04:00")
      await page.goto(`/?dir=${dir}#/dynamic-date-range`)
      const demo = page.locator(quarterDemo)
      const field = demo.getByRole("textbox", { name: label })
      const result = demo.getByRole("status")
      await expect(field).toHaveValue(today)
      const initial = await result.innerText()

      await field.press("F4")
      const dialog = page.getByRole("dialog", { name })
      const todayRow = dialog.getByRole("listitem", { name: new RegExp(today) })
      const quarterRow = dialog.getByRole("listitem", { name: new RegExp(quarter) })
      await expect(dialog).toHaveCSS("direction", dir)
      await expect(todayRow).toBeFocused()
      await page.keyboard.press("ArrowDown")
      await expect(quarterRow).toBeFocused()
      await page.keyboard.press("Escape")
      await expect(dialog).toHaveCount(0)
      await expect(field).toBeFocused()
      await expect(field).toHaveValue(today)
      await expect(result).toHaveText(initial)

      await field.fill(quarter.toLocaleLowerCase(locale))
      await field.press("Enter")
      await expect(field).toHaveValue(quarter)
      await expect(result).toHaveText(display)

      await field.press("F4")
      await expect(quarterRow).toBeFocused()
      await todayRow.click()
      await expect(field).toHaveValue(today)
      await expect(result).toHaveText(initial)

      await field.press("F4")
      await expect(todayRow).toBeFocused()
      await page.keyboard.press("ArrowDown")
      await expect(quarterRow).toBeFocused()
      await page.keyboard.press("Enter")
      await expect(dialog).toHaveCount(0)
      await expect(field).toBeFocused()
      await expect(field).toHaveValue(quarter)
      await expect(result).toHaveText(display)
    })
  })
}

test("DynamicDateRange Docs copies the runnable configuration shown on the React tab", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/#/dynamic-date-range")
  const example = page.locator("#sec-example")
  await example.getByRole("tab", { name: "React" }).click()
  const source = example.getByLabel("React example source")
  await expect(source).toContainText("customOptions: currentQuarterOptions")
  await expect(source).toContainText("customOptions={currentQuarterOptions}")
  await expect(source).toContainText("export default Demo")
  await expect(source).not.toContainText("defineDemo")
  await example.getByRole("button", { name: "Copy React example" }).click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(await source.textContent())
})

for (const theme of ["sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"]) {
  test(`This Quarter selects by pointer in ${theme} compact and cozy`, async ({ page }) => {
    await page.clock.setFixedTime("2026-05-15T12:00:00")
    for (const density of ["compact", "cozy"]) {
      await page.goto(`/?theme=${theme}&density=${density}#/dynamic-date-range`)
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme)
      await expect(page.locator("html")).toHaveAttribute("data-density", density)
      const demo = page.locator(quarterDemo)
      const field = demo.getByRole("textbox", { name: "Quarter period" })
      await demo.locator('[data-slot="dynamic-date-range-trigger"]').click()
      await page.getByRole("dialog", { name }).getByRole("listitem", { name: /This Quarter/ }).click()
      await expect(field).toHaveValue("This Quarter")
      await expect(demo.getByRole("status")).toHaveText("Apr 1 – Jun 30, 2026")
    }
  })

  test(`DynamicDateRange axe ${theme}`, async ({ page }) => {
    for (const density of ["cozy", "compact"]) {
      for (const dir of ["ltr", "rtl"]) {
        await page.goto(`/index.html?fixtures&only=dynamic-date-range-options&dir=${dir}&theme=${theme}&density=${density}`)
        await expect(page.getByRole("dialog", { name })).toBeVisible()
        const result = await new AxeBuilder({ page }).include('[aria-label="Dynamic Date Range"]').analyze()
        expect(result.violations).toEqual([])
      }
    }
  })
}

test("DynamicDateRange resolves the field name at the native input", async ({ page }) => {
  await page.goto("/#/dynamic-date-range")
  const field = page.locator("input#dynamic-date-range-period")
  await expect(field).toHaveAttribute("aria-labelledby", "dynamic-date-range-label")
  await expect(field).toHaveAccessibleName("Period")
  await field.press("F4")
  const dialog = page.getByRole("dialog", { name })
  await dialog.getByText("Date", { exact: true }).click()
  const header = dialog.getByRole("heading", { name: "Date", level: 2 })
  await expect(header).toBeVisible()
  await expect(dialog.getByRole("button", { name: "Submit" })).toHaveAccessibleDescription("Default Action")
  await expect(dialog.getByRole("button", { name: "Navigate Back" })).toBeFocused()
})

test("DynamicDateRange date-time editor switches to the Time view after picking a date", async ({ page }) => {
  await page.goto("/#/dynamic-date-range")
  const field = page.getByRole("textbox", { name: "Period", exact: true })
  await field.press("F4")
  const dialog = page.getByRole("dialog", { name })
  await dialog.getByText("From (Date Time)", { exact: true }).click()
  const toggle = dialog.getByRole("listbox", { name: "Date / Time" })
  await expect(toggle.getByRole("option", { name: "Date" })).toHaveAttribute("aria-selected", "true")
  await dialog.getByRole("grid").getByRole("gridcell").filter({ hasText: /^15$/ }).click()
  await expect(toggle.getByRole("option", { name: "Time" })).toHaveAttribute("aria-selected", "true")
  await expect(dialog.getByRole("spinbutton", { name: "Hours" })).toBeVisible()
  await expect(dialog.locator('[data-slot="dynamic-date-range-preview"]')).toContainText("Selected: From")
})

for (const dir of ["ltr", "rtl"]) {
  test(`DynamicDateRange ${dir} keeps named amount, unit and range controls interactive`, async ({ page }) => {
    await page.goto(`/?dir=${dir}#/dynamic-date-range`)
    const demo = page.locator("#dynamic-date-range-demo")
    const field = demo.getByRole("textbox", { name: "Period", exact: true })
    const dialog = page.getByRole("dialog", { name })
    await field.press("F4")
    await dialog.getByRole("listitem", { name: /Last X Days/ }).click()
    const amount = dialog.getByRole("spinbutton", { name: "Value for X" })
    await expect(amount).toHaveAttribute("aria-valuemin", "1")
    await expect(amount).toHaveAttribute("aria-valuemax", "9999")
    await amount.press("ArrowUp")
    await expect(amount).toHaveValue("2")
    await dialog.getByRole("button", { name: "Increase", exact: true }).click()
    await expect(amount).toHaveValue("3")
    const unit = dialog.getByRole("combobox", { name: "Unit of Time" })
    await unit.press("Enter")
    await page.getByRole("option", { name: "Weeks", exact: true }).click()
    await expect(unit).toHaveText("Weeks")
    await dialog.getByRole("button", { name: "Submit" }).click()
    await expect(field).toHaveValue("Last 3 Weeks")
    await expect(field).toBeFocused()

    await field.press("F4")
    await dialog.getByRole("listitem", { name: /From \/ To \(Date and Time\)/ }).click()
    for (const label of ["From", "To"]) {
      const endpoint = dialog.getByRole("textbox", { name: label, exact: true })
      await endpoint.focus()
      await expect(endpoint).toBeFocused()
      await expect(endpoint).toHaveAttribute("aria-haspopup", "grid")
      await endpoint.press("F4")
      const picker = page.getByRole("dialog", { name: `Choose Date and Time for ${label}`, exact: true })
      await expect(picker.getByRole("grid")).toBeVisible()
      await page.keyboard.press("Escape")
      await expect(picker).toHaveCount(0)
      await expect(endpoint).toBeFocused()
    }
    await expect(dialog.locator('[data-slot="picker-field-icon"][aria-hidden="true"]')).toHaveCount(2)
    expect((await new AxeBuilder({ page }).include('[aria-label="Dynamic Date Range"]').analyze()).violations).toEqual([])
    await page.keyboard.press("Escape")
    await expect(field).toBeFocused()
  })

  for (const native of [true, false]) {
    test(`DynamicDateRange ${native ? "UI5" : "React"} ${dir} announces a picked day in the open editor`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(2026, 10, 18, 12))
      await page.goto(native ? `/ui5.html?only=dynamic-date-range-date&dir=${dir}` : `/?dir=${dir}#/dynamic-date-range`)
      await page.waitForSelector("html[data-ready=true]")
      const owner = page.locator(native ? '[data-fixture="dynamic-date-range-date"]' : "#dynamic-date-range-demo")
      const field = owner.getByRole("textbox", { name: "Period", exact: true })
      await field.press("F4")
      const dialog = page.getByRole("dialog", { name })
      const popup = native ? owner.locator("ui5-responsive-popover[open]") : dialog
      await expect(dialog).toBeVisible()
      await popup.getByRole("listitem", { name: /^Date Navigation/ }).click()
      const grid = popup.getByRole("grid")
      const target = grid.getByRole("gridcell", { name: /November 20, 2026/ })
      await target.press("Enter")
      await expect(target).toHaveAttribute("aria-selected", "true")
      const announcement = native
        ? page.locator(".ui5-invisiblemessage-assertive").filter({ hasText: /^Selected$/ })
        : dialog.locator('[data-slot="calendar-announcement"]')
      await expect(announcement).toHaveAttribute("aria-live", "assertive")
      await expect(announcement).toHaveText("Selected")
      await target.press("Shift+F4")
      await expect(popup.getByRole("gridcell", { name: "2027", exact: true })).toBeVisible()
      await popup.getByRole("button", { name: "Submit", exact: true }).click()
      await expect(field).toBeFocused()
    })
  }
}
