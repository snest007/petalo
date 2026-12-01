import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { expect, test, type Page } from "@playwright/test"
import pixelmatch from "pixelmatch"
import { PNG } from "pngjs"
import { calendarWeekNumber, getCalendarWeekInfo, getWeekInfo } from "../registry/lib/fiori-dates"
import { fioriWeekData } from "../registry/lib/fiori-week-data"
import { calendarWeekMonths, calendarWeekSchemes, nativeCalendarWeeks } from "./calendar-week-cases"

// Scoped to the Calendar demo (#calendar-demo); the date pickers' popovers render their own calendars.
const demo = (page: Page) => page.locator("#calendar-demo")
const cell = (page: Page) => demo(page).locator('[role=gridcell][tabindex="0"]')
const key = (d: Date) => String(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate())
const shift = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days)
const today = () => {
  const n = new Date()
  return new Date(n.getFullYear(), n.getMonth(), n.getDate())
}

test.describe("Calendar (Fiori model)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/index.html#/calendar")
    await page.waitForSelector("html[data-ready=true]")
    await demo(page).locator('[role=gridcell][tabindex="0"]').focus()
  })

  test("grid ARIA: one tab stop, today focused and labelled", async ({ page }) => {
    const grid = demo(page).getByRole("grid")
    await expect(grid).toHaveAttribute("aria-roledescription", "Gregorian calendar")
    await expect(demo(page).locator('[role=gridcell][tabindex="0"]')).toHaveCount(1)
    await expect(cell(page)).toHaveAttribute("data-date", key(today()))
    await expect(cell(page)).toHaveAttribute("aria-label", /Today/)
    await expect(cell(page)).toHaveClass(/fiori-dp-item--now/)
    await expect(demo(page).getByRole("columnheader")).toHaveCount(8)
    await expect(demo(page).getByRole("rowheader").first()).toHaveAttribute("aria-label", /Calendar Week \d+/)
  })

  test("arrows, PageUp/PageDown, Shift+PageUp/Down and Home/End move the focused day", async ({ page }) => {
    const t = today()
    await page.keyboard.press("ArrowRight")
    await expect(cell(page)).toHaveAttribute("data-date", key(shift(t, 1)))
    await expect(cell(page)).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await expect(cell(page)).toHaveAttribute("data-date", key(shift(t, 8)))
    await page.keyboard.press("ArrowUp")
    await page.keyboard.press("ArrowLeft")
    await expect(cell(page)).toHaveAttribute("data-date", key(t))
    await page.keyboard.press("PageDown")
    const m = new Date(t.getFullYear(), t.getMonth() + 1, 1)
    const expected = new Date(m.getFullYear(), m.getMonth(), Math.min(t.getDate(), new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate()))
    await expect(cell(page)).toHaveAttribute("data-date", key(expected))
    await page.keyboard.press("PageUp")
    await page.keyboard.press("Shift+PageDown")
    await expect(cell(page)).toHaveAttribute("data-date", new RegExp(`^${t.getFullYear() + 1}`))
    await page.keyboard.press("Shift+PageUp")
    await page.keyboard.press("Home")
    const firstDay = await cell(page).getAttribute("data-date")
    await page.keyboard.press("End")
    const lastDay = await cell(page).getAttribute("data-date")
    expect(Number(lastDay) > Number(firstDay)).toBe(true)
    await expect(cell(page)).toBeFocused()
  })

  test("Enter and Space select; header shows the month", async ({ page }) => {
    await page.keyboard.press("Enter")
    await expect(cell(page)).toHaveAttribute("aria-selected", "true")
    await expect(page.getByTestId("calendar-selected")).toHaveText(today().toDateString())
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("Space")
    await expect(page.getByTestId("calendar-selected")).toHaveText(shift(today(), 1).toDateString())
  })

  test("F4 shows the month picker, Shift+F4 the year then year-range picker; choosing returns to days", async ({ page }) => {
    await page.keyboard.press("F4")
    const months = demo(page).locator('[data-picker="month"]')
    await expect(months).toBeVisible()
    await expect(months.getByRole("gridcell")).toHaveCount(12)
    await expect(months.locator('[tabindex="0"]')).toBeFocused()
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("Enter")
    await expect(demo(page).locator('[data-picker="day"]')).toBeVisible()
    await page.keyboard.press("Shift+F4")
    const years = demo(page).locator('[data-picker="year"]')
    await expect(years.getByRole("gridcell")).toHaveCount(20)
    await page.keyboard.press("Shift+F4")
    await expect(demo(page).locator('[data-picker="yearrange"]').getByRole("gridcell")).toHaveCount(8)
    await page.keyboard.press("Enter")
    await expect(years).toBeVisible()
    await page.keyboard.press("Enter")
    await expect(demo(page).locator('[data-picker="day"]')).toBeVisible()
  })

  test("header arrows page months; the month button opens the month picker", async ({ page }) => {
    const header = demo(page).locator("[data-slot=calendar-month-button]")
    const before = await header.textContent()
    await demo(page).locator("[data-slot=calendar-next]").click()
    await expect(header).not.toHaveText(before!)
    await demo(page).locator("[data-slot=calendar-previous]").click()
    await expect(header).toHaveText(before!)
    await header.click()
    await expect(demo(page).locator('[data-picker="month"]')).toBeVisible()
  })

  test("range mode: two clicks select a range, days between are marked", async ({ page }) => {
    await demo(page).locator("#calendar-mode").getByRole("option", { name: "Range" }).click()
    const t = today()
    const a = shift(t, -t.getDate() + 3)
    const b = shift(a, 5)
    await demo(page).locator(`[data-date="${key(a)}"]`).click()
    await demo(page).locator(`[data-date="${key(b)}"]`).click()
    await expect(demo(page).locator(".fiori-dp-item--selected-between")).toHaveCount(4)
    await expect(demo(page).locator(`[data-date="${key(b)}"]`)).toHaveAttribute("aria-label", /Last date of range/)
    await expect(page.getByTestId("calendar-selected")).toHaveText(`${a.toDateString()}, ${b.toDateString()}`)
  })

  test("multiple mode toggles days", async ({ page }) => {
    await demo(page).locator("#calendar-mode").getByRole("option", { name: "Multiple" }).click()
    const t = today()
    const a = shift(t, -t.getDate() + 3)
    await demo(page).locator(`[data-date="${key(a)}"]`).click()
    await demo(page).locator(`[data-date="${key(shift(a, 2))}"]`).click()
    await expect(demo(page).locator("[role=gridcell][aria-selected=true]")).toHaveCount(2)
    await demo(page).locator(`[data-date="${key(a)}"]`).click()
    await expect(demo(page).locator("[role=gridcell][aria-selected=true]")).toHaveCount(1)
  })
})


test("calendar: RTL retains UI5's chronological horizontal keys", async ({ page }) => {
  // DayPicker.js/MonthPicker.js _onkeydown deliberately use -1/+1 in both directions.
  for (const native of [false, true]) {
    await page.goto(native ? "/ui5.html?dir=rtl&only=calendar-single" : "/index.html?fixtures&dir=rtl&only=calendar-single")
    await page.waitForSelector("html[data-ready=true]")
    const root = page.locator('[data-fixture="calendar-single"]')
    const current = () => root.locator(native ? '.ui5-dp-item[tabindex="0"]' : '[data-picker="day"] [role=gridcell][tabindex="0"]')
    const value = Number(await current().getAttribute(native ? "data-sap-timestamp" : "data-date"))
    const unit = native ? 86400 : 1
    await current().focus()
    await expect(current()).toBeFocused()
    await page.keyboard.press("ArrowRight")
    await expect(current()).toHaveAttribute(native ? "data-sap-timestamp" : "data-date", String(value + unit))
    await expect(current()).toBeFocused()
    await page.keyboard.press("ArrowLeft")
    await expect(current()).toHaveAttribute(native ? "data-sap-timestamp" : "data-date", String(value))
    await page.keyboard.press("F4")
    const months = root.locator(native ? "ui5-monthpicker" : '[data-picker="month"]')
    const month = months.locator('[role=gridcell][tabindex="0"]')
    await expect(month).toBeFocused()
    const original = await month.textContent()
    await page.keyboard.press("ArrowRight")
    await expect(month).not.toHaveText(original!)
    await expect(month).toBeFocused()
    await page.keyboard.press("ArrowLeft")
    await expect(month).toHaveText(original!)
  }
})


test("Calendar year header keeps visible range and purpose through paging", async ({ page }) => {
  await page.goto("/index.html?fixtures&only=calendar-year-picker")
  await page.waitForSelector("html[data-ready=true]")
  const cell = page.locator('[data-fixture="calendar-year-picker"]')
  const range = cell.locator('[data-slot="calendar-year-range-button"]')
  for (let step = 0; step < 2; step++) {
    const visible = await range.locator('span').first().innerText()
    const purpose = await range.getAttribute("aria-label")
    await expect(range).toHaveAccessibleName(`${visible} ${purpose}`)
    await expect(range).toHaveAccessibleDescription(purpose!)
    const ids = (await range.getAttribute("aria-labelledby"))!.split(" ")
    expect(ids).toHaveLength(2)
    for (const id of ids) expect(await page.locator(`[id="${id}"]`).count()).toBe(1)
    if (!step) await cell.getByRole("button", { name: "Next Year Range", exact: true }).click()
  }
  await range.focus()
  await expect(range).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(cell.locator('[data-picker="yearrange"]')).toBeVisible()
})

test("Calendar header arrows preserve UI5 descriptions and localized shortcuts in every picker and direction", async ({ page }) => {
  const modes = [
    { picker: "single", period: "Month", grid: "Gregorian calendar" },
    { picker: "month-picker", period: "Year", grid: "Month Picker" },
    { picker: "year-picker", period: "Year Range", grid: "Year Picker" },
    { picker: "yearrange-picker", period: "Year Range", grid: "Year Range Picker" },
  ]
  for (const dir of ["ltr", "rtl"]) for (const { picker, period, grid } of modes) for (const native of [false, true]) {
    const id = `calendar-${picker === "yearrange-picker" ? "year-picker" : picker}`
    await page.goto(native ? `/ui5.html?dir=${dir}&only=${id}` : `/index.html?fixtures&dir=${dir}&only=${id}`)
    await page.waitForSelector("html[data-ready=true]")
    const cell = page.locator(`[data-fixture="${id}"]`)
    if (picker === "yearrange-picker") await cell.locator(native ? '[data-ui5-cal-header-btn-year-range]' : '[data-slot="calendar-year-range-button"]').click()
    await expect(cell.getByRole("grid")).toHaveAttribute("aria-roledescription", grid)
    for (const [direction, title, shortcut] of [["previous", "Previous", "Pagedown"], ["next", "Next", "Pageup"]]) {
      const button = cell.locator(native ? `[data-ui5-cal-header-btn-${direction === "previous" ? "prev" : "next"}]` : `[data-slot="calendar-${direction}"]`)
      const label = `${title} ${period}`
      await expect(button).toHaveAccessibleName(label)
      await expect(button).toHaveAccessibleDescription(label)
      await expect(button).toHaveAttribute("aria-keyshortcuts", shortcut)
      await expect(button).toHaveAttribute("title", `${label} (${shortcut})`)
    }
    if (picker === "single") {
      const month = cell.getByRole("button", { name: "Month March", exact: true })
      await expect(month).toHaveAccessibleDescription("Month March")
      await expect(month).toHaveAttribute("aria-keyshortcuts", "F4")
    }
    if (picker === "single" || picker === "month-picker") {
      const year = cell.getByRole("button", { name: "Year 2024", exact: true })
      await expect(year).toHaveAccessibleDescription("Year 2024")
      await expect(year).toHaveAttribute("aria-keyshortcuts", native ? "Shift + F4" : "Shift+F4")
    }
    if (picker === "year-picker") {
      const purpose = "Year range from 2015 to 2034"
      const range = cell.getByRole("button", { name: native ? purpose : `2015 - 2034 ${purpose}`, exact: true })
      await expect(range).toHaveAccessibleDescription(purpose)
      await expect(range).toHaveAttribute("aria-keyshortcuts", native ? "Shift + F4" : "Shift+F4")
    }
  }
})

for (const dir of ["ltr", "rtl"]) test(`Calendar ${dir} boundary arrows stay disabled and cannot page past the date range`, async ({ page }) => {
  const id = "calendar-min-max"
  for (const native of [false, true]) {
    await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=${id}&dir=${dir}`)
    await page.waitForSelector("html[data-ready=true]")
    const calendar = page.locator(`[data-fixture="${id}"]`)
    const month = calendar.locator(native ? "[data-ui5-cal-header-btn-month]" : '[data-slot="calendar-month-button"]')
    for (const name of ["Previous Month", "Next Month"]) {
      const arrow = calendar.getByRole("button", { name, exact: true })
      await expect(arrow).toHaveAttribute("tabindex", "-1")
      if (native) await expect(arrow).not.toHaveAttribute("aria-disabled")
      else await expect(arrow).toHaveAttribute("aria-disabled", "true")
      await arrow.dispatchEvent("mousedown", { button: 0 })
      await expect(month).toHaveAccessibleName("Month March")
      await arrow.press("Enter")
      await expect(month).toHaveAccessibleName("Month March")
    }
  }
})

for (const id of ["calendar-multiple", "calendar-range", "calendar-special", "calendar-today"]) test(`calendar: ${id} preserves native grid selection channels and legend day names`, async ({ page, browser }) => {
  const reference = await browser.newPage()
  try {
    for (const [current, native] of [[page, false], [reference, true]] as const) {
      if (id === "calendar-today") await current.clock.setFixedTime(new Date(2024, 2, 12, 12))
      await current.goto(`/${native ? "ui5" : "index"}.html?${native ? "" : "fixtures&"}only=${id}`)
      await current.waitForSelector("html[data-ready=true]")
      const cell = current.locator(`[data-fixture="${id}"]`)
      const grid = cell.getByRole("grid")
      await expect(grid).not.toHaveAttribute("aria-multiselectable")
      if (id === "calendar-special") {
        for (const [name, description] of [["March 4, 2024 Holiday", "Holiday"], ["March 13, 2024 Training", "Training"]]) {
          const day = grid.getByRole("gridcell", { name, exact: true })
          await expect(day).toHaveAccessibleDescription(description)
          await expect(day).toHaveAttribute("title", description)
        }
        const legend = cell.getByRole("list")
        await expect(legend).toHaveAttribute("aria-roledescription", "Calendar Legend")
        // The native template slots the custom items. The four built-in labels
        // are owned by the list itself in both implementations.
        for (const name of ["Today", "Selected Day", "Working Day", "Non-Working Day"]) {
          await expect(legend.getByText(name, { exact: true })).toBeVisible()
        }
      } else if (id === "calendar-today") {
        await expect(grid.getByRole("columnheader", { name: "Week Number", exact: true })).toBeVisible()
        await expect(grid.getByRole("rowheader", { name: /^Calendar Week \d+$/ }).first()).toBeVisible()
        await expect(grid.getByRole("gridcell", { name: "March 12, 2024 Today", exact: true })).toBeVisible()
        await expect(grid.getByRole("gridcell", { name: "March 16, 2024 Non-Working Day", exact: true })).toBeVisible()
      } else {
        await expect(grid.getByRole("gridcell", { selected: true })).toHaveCount(id === "calendar-range" ? 10 : 3)
        if (id === "calendar-range") {
          for (const name of ["March 5, 2024 First date of range", "March 6, 2024 in a selected range", "March 14, 2024 Last date of range"]) {
            await expect(grid.getByRole("gridcell", { name, exact: true, selected: true })).toBeVisible()
          }
        }
      }
    }
  } finally { await reference.close() }
})

for (const direction of ["ltr", "rtl"]) for (const mode of ["single", "range", "multiple"]) test(`Calendar ${direction} ${mode} selection announces with native conditions and assertive politeness`, async ({ page, browser }) => {
  const reference = await browser.newPage()
  const id = mode === "range" ? "calendar-announcement-range-start" : `calendar-${mode}`
  try {
    for (const [current, native] of [[page, false], [reference, true]] as const) {
      await current.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=${id}&dir=${direction}`)
      await current.waitForSelector("html[data-ready=true]")
      const holder = current.locator(`[data-fixture="${id}"]`)
      const day = holder.locator(native ? `[role="gridcell"][data-sap-timestamp="${Date.UTC(2024, 2, 13) / 1000}"]` : '[role="gridcell"][data-date="20240313"]')
      const region = current.locator(native ? '.ui5-invisiblemessage-assertive' : '[data-slot="calendar-announcement"]')
      await expect(region).toHaveAttribute("aria-live", "assertive")
      await expect(region).toHaveAttribute("role", "alert")
      await day.focus(); await expect(day).toBeFocused()
      await current.keyboard.press("Enter")
      await expect(day).toHaveAttribute("aria-selected", "true")
      await expect(region).toHaveText("Selected")
      // Negative conditions use mutation counts: no sleeps and no stale text
      // mistaken for a fresh announcement. Selection state settles first.
      await region.evaluate((node) => { (window as any).__calendarAnnouncements = 0; new MutationObserver(() => (window as any).__calendarAnnouncements++).observe(node, { childList: true, subtree: true, characterData: true }) })
      await current.keyboard.press("Enter")
      await expect(day).toHaveAttribute("aria-selected", mode === "multiple" ? "false" : "true")
      if (mode === "multiple") {
        expect(await current.evaluate(() => (window as any).__calendarAnnouncements)).toBe(0)
        await current.keyboard.press("Shift+Enter")
        await expect(day).toHaveAttribute("aria-selected", "true")
        await expect.poll(() => current.evaluate(() => (window as any).__calendarAnnouncements)).toBeGreaterThan(0)
        await current.evaluate(() => (window as any).__calendarAnnouncements = 0)
        const outside = holder.getByRole("gridcell", { name: "March 25, 2024", exact: true })
        await outside.focus(); await expect(outside).toBeFocused()
        await current.keyboard.press("Shift+Enter")
        await expect(outside).toHaveAttribute("aria-selected", "true")
        expect(await current.evaluate(() => (window as any).__calendarAnnouncements)).toBe(0)
        await current.keyboard.press("Shift+Space")
        await expect(holder.getByRole("gridcell", { name: "March 26, 2024", exact: true })).toHaveAttribute("aria-selected", "true")
        expect(await current.evaluate(() => (window as any).__calendarAnnouncements)).toBe(0)
      } else await expect.poll(() => current.evaluate(() => (window as any).__calendarAnnouncements)).toBeGreaterThan(0)
    }
  } finally { await reference.close() }
})

test("Calendar selection text override reaches the assertive announcement", async ({ page }) => {
  await page.goto('/index.html?fixtures&only=calendar-announcement-override')
  await page.waitForSelector("html[data-ready=true]")
  const day = page.locator('[data-fixture="calendar-announcement-override"]').getByRole("gridcell", { name: "March 13, 2024", exact: true })
  await day.click()
  await expect(day).toHaveAttribute("aria-selected", "true")
  await expect(page.locator('[data-slot="calendar-announcement"]')).toHaveText("Delivery date selected")
})

for (const [locale, selected] of [["de-DE", "Ausgewählt"], ["zh-CN", "已选择"], ["ar-EG", "محدد"]]) {
  test(`Calendar ${locale} announces the localized selected state from its provider`, async ({ page }) => {
    const id = `calendar-l10n-${locale}`
    const dir = locale === "ar-EG" ? "rtl" : "ltr"
    for (const native of [false, true]) {
      await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=${id}&locale=${locale}&dir=${dir}`)
      await page.waitForSelector("html[data-ready=true]")
      const day = page.locator(`[data-fixture="${id}"]`).locator(native ?
        `[role="gridcell"][data-sap-timestamp="${Date.UTC(2024, 2, 13) / 1000}"]` : '[role="gridcell"][data-date="20240313"]')
      const region = page.locator(native ? ".ui5-invisiblemessage-assertive" : '[data-slot="calendar-announcement"]')
      await day.click()
      await expect(day).toHaveAttribute("aria-selected", "true")
      await expect(region).toHaveAttribute("aria-live", "assertive")
      await expect(region).toHaveText(selected)
    }
  })
}

for (const dir of ["ltr", "rtl"]) test(`Calendar ${dir} repeated Selected keeps UI5's earlier clear timer`, async ({ page, browser }) => {
  const reference = await browser.newPage()
  try {
    for (const [current, native] of [[page, false], [reference, true]] as const) {
      await current.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=calendar-single&dir=${dir}`)
      await current.waitForSelector("html[data-ready=true]")
      const now = new Date("2024-03-13T12:00:00Z")
      await current.clock.install({ time: now })
      await current.clock.pauseAt(now)
      // UI5's selected cell name changes after activation; keep the owning date
      // locator stable while asserting the state and announcement independently.
      const day = current.locator('[data-fixture="calendar-single"]').locator(native ? `[role="gridcell"][data-sap-timestamp="${Date.UTC(2024, 2, 13) / 1000}"]` : '[role="gridcell"][data-date="20240313"]')
      const region = current.locator(native ? ".ui5-invisiblemessage-assertive" : '[data-slot="calendar-announcement"]')
      await day.focus(); await expect(day).toBeFocused()
      await day.press("Enter")
      await current.clock.runFor(20)
      await expect(day).toHaveAttribute("aria-selected", "true")
      await expect(region).toHaveText("Selected")
      await current.clock.runFor(1000)
      await day.press("Enter")
      await current.clock.runFor(20)
      await expect(region).toHaveText("Selected")
      await current.clock.runFor(2100)
      await expect(region).toBeEmpty()
      // Once both outstanding timers have fired, a fresh selection has its own
      // full lifetime. Time is virtual; no wall-clock sleeps or retries.
      await current.clock.runFor(1000)
      await day.press("Enter")
      await current.clock.runFor(20)
      await expect(region).toHaveText("Selected")
      await current.clock.runFor(3100)
      await expect(region).toBeEmpty()
    }
  } finally { await reference.close() }
})

test("CalendarLegend standalone hides defaults and exposes one roving item", async ({ page }) => {
  await page.goto("/index.html?fixtures&only=calendar-legend-custom-only")
  const legend = page.locator('[data-fixture="calendar-legend-custom-only"]').getByRole("list")
  await expect(legend).toHaveAttribute("aria-roledescription", "Calendar Legend")
  const items = legend.getByRole("listitem")
  await expect(items).toHaveText(["Delivery", "Stocktake"])
  await expect(items.first()).toHaveAttribute("tabindex", "0")
  await items.first().focus()
  await page.keyboard.press("ArrowDown")
  await expect(items.last()).toBeFocused()
  await expect(items.first()).toHaveAttribute("tabindex", "-1")
  await page.keyboard.press("ArrowUp")
  await expect(items.first()).toBeFocused()
})

async function extensionCalendar(page: Page, mode: string, query = "") {
  await page.goto(`/index.html?fixtures&only=calendar-extension-neutral&calendar-h6=${mode}${query}`)
  await page.waitForSelector("html[data-ready=true]")
  return page.locator("#calendar-extension-probe")
}

async function expectOwnedDayGrid(root: ReturnType<Page["locator"]>) {
  const grid = root.getByRole("grid")
  await expect(grid).toHaveCount(1)
  await expect(grid.getByRole("row")).toHaveCount(7)
  await expect(grid.getByRole("gridcell")).toHaveCount(42)
  await expect(grid.locator('[role="gridcell"][tabindex="0"]')).toHaveCount(1)
}

test("Calendar H6 neutral replacement preserves the tree and roving tab stop", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 10, 18, 12))
  for (const dir of ["ltr", "rtl"]) {
    await page.goto(`/index.html?fixtures&only=calendar-single&dir=${dir}`)
    const baseline = page.locator('[data-fixture="calendar-single"]')
    await expectOwnedDayGrid(baseline)
    const tree = await baseline.ariaSnapshot()
    await page.goto(`/index.html?fixtures&only=calendar-extension-neutral&dir=${dir}`)
    const replaced = page.locator('[data-fixture="calendar-extension-neutral"]')
    await expectOwnedDayGrid(replaced)
    expect(await replaced.ariaSnapshot()).toBe(tree)
  }
  const invalid = await extensionCalendar(page, "broken")
  // An invalid replacement that omits the owned grid cannot satisfy the same contract.
  await expect(invalid.getByText("Calendar cells without wrappers")).toBeVisible()
  await expect(invalid.getByRole("grid")).toHaveCount(0)
})

test("Calendar H6 keeps ownership when extras try to overwrite the cell and intercept keyboard input", async ({ page }) => {
  const root = await extensionCalendar(page, "custom")
  await expectOwnedDayGrid(root)
  const day = root.locator('[data-slot="calendar-day"][data-date="20240312"]')
  await expect(day).toHaveAttribute("role", "gridcell")
  await expect(day).toHaveAttribute("aria-selected", "true")
  await expect(day).toHaveAttribute("tabindex", "0")
  await expect(day).not.toHaveAttribute("id")
  await expect(day).toHaveAccessibleName(/March 12, 2024.*Delivery.*Delivery window/)
  await expect(day).toHaveAccessibleDescription("Warehouse schedule")
  await expect(day).toHaveClass(/probe-part-cell.*probe-consumer-cell/)
  await expect(day).toHaveAttribute("style", /--sapLinkColor/)
  await expect(root.getByTestId("calendar-getter")).toContainText('"role":"gridcell"')
  await expect(root.getByTestId("calendar-getter")).toContainText('"selected":true')
  await expect(root.getByTestId("calendar-getter")).toContainText('"tabIndex":0')
  await expect(root.getByTestId("calendar-getter")).toContainText('"roles":["grid","row","rowheader","button"]')
  await expect(root.getByTestId("calendar-facade")).toContainText("getHeaderButtonProps")
  await expect(root.getByTestId("calendar-facade")).not.toContainText(/activate|factory|navElement|extraDayProps/)
  await expect(day.getByRole("button", { name: "Details" })).toHaveAttribute("tabindex", "-1")
  await day.focus()
  await day.press("ArrowRight")
  const following = root.locator('[data-date="20240313"]')
  await expect(following).toBeFocused()
  await expect(root.getByTestId("calendar-observer")).toHaveText("1")
  await following.getByRole("button", { name: "Details" }).click()
  await expect(following).toBeFocused()
  await expect(following).toHaveAttribute("aria-selected", "true")
  await expect(root.getByTestId("calendar-observer")).toHaveText("2")

  const legend = root.getByRole("list")
  const delivery = legend.getByRole("listitem", { name: "Delivery" })
  await expect(delivery.getByRole("button", { name: "Delivery details" })).toHaveAttribute("tabindex", "-1")
  await expect(delivery.locator('[data-slot="calendar-legend-marker"]')).toHaveAttribute("aria-hidden", "true")
  await delivery.focus()
  await expect(root.locator('[data-special-day="Type05"]')).toHaveCount(0)
  await delivery.press("ArrowDown")
  await expect(legend.locator('[data-type="Type05"]')).toBeFocused()
  await expect(root.locator('[data-special-day="Type05"]')).toHaveCount(1)
  await following.focus()
  await following.press("F4")
  await expect(root.locator('[data-picker="month"] [data-focus-ref]')).toBeFocused()
})

test("Calendar H6 controls its Gregorian view and shares the custom paging policy", async ({ page }) => {
  const root = await extensionCalendar(page, "controlled-view", "&locale=de-DE")
  const focused = () => root.locator('[data-focus-ref]')
  const previous = root.locator('[data-slot="calendar-previous"]')
  const next = root.locator('[data-slot="calendar-next"]')
  await expect(previous).toHaveAttribute("aria-disabled", "true")
  await expect(previous).toHaveAttribute("aria-keyshortcuts", "Alt+PageUp")
  await expect(next).toHaveAttribute("aria-keyshortcuts", "Shift+PageDown")
  await next.click()
  await expect(focused()).toHaveAttribute("data-date", "20240319")
  await expect(focused()).toBeFocused()
  await focused().press("PageDown")
  await expect(focused()).toHaveAttribute("data-date", "20240326")
  await expect(focused()).toBeFocused()
  await focused().press("PageUp")
  await expect(focused()).toHaveAttribute("data-date", "20240326")
  await focused().press("F4")
  await expect(focused().getByTestId("calendar-custom-month")).toHaveAttribute("data-locale", "de-DE")
  await expect(focused()).toBeFocused()
  await root.locator('[data-slot="calendar-year-button"]').click()
  await expect(focused().getByTestId("calendar-custom-year")).toHaveAttribute("data-locale", "de-DE")
  await expect(focused()).toBeFocused()
})

for (const dir of ["ltr", "rtl"]) {
  test(`Calendar H6 keyed model preserves partial rows, focus and selection in ${dir}`, async ({ page }) => {
    const root = await extensionCalendar(page, dir === "rtl" ? "controlled-items" : "items", `&dir=${dir}`)
    const grid = root.getByRole("grid", { name: "Calendar items" })
    const item = (key: number) => grid.getByTestId(`item-${key}`)
    await expect(grid.getByRole("row")).toHaveCount(4)
    await expect(grid.getByRole("gridcell")).toHaveCount(10)
    await expect(item(1)).toHaveAttribute("aria-disabled", "true")
    await item(0).focus()
    await item(0).press(dir === "rtl" ? "ArrowLeft" : "ArrowRight")
    await expect(item(2)).toBeFocused()
    await item(2).press("Home")
    await expect(item(0)).toBeFocused()
    await item(0).press("End")
    await expect(item(2)).toBeFocused()
    await item(2).press("Control+End")
    await expect(item(9)).toBeFocused()
    await item(9).press("End")
    await expect(item(9)).toBeFocused()
    await item(9).press("Enter")
    await expect(root.getByTestId("calendar-item-selection")).toHaveText("9")
    await expect(item(9)).toHaveAttribute("aria-selected", "true")
    await expect(grid.locator('[role="gridcell"][tabindex="0"]')).toHaveCount(1)
    await item(9).press("Control+Home")
    await expect(item(0)).toBeFocused()
    await item(0).press("Space")
    await expect(root.getByTestId("calendar-item-selection")).toHaveText("0")
    await item(2).click()
    await expect(root.getByTestId("calendar-item-selection")).toHaveText("2")
    await expect(item(2)).toBeFocused()
    await item(2).press("F4")
    await expect(grid).toHaveCount(1)
    await expect(item(2)).toBeFocused()
    await item(2).press("PageDown")
    await expect(root.locator('[data-slot="calendar-previous"]')).toHaveAttribute("aria-disabled", "true")
    await root.getByRole("button", { name: "Replace items" }).click()
    await expect(item(10)).toHaveAttribute("tabindex", "0")
    await expect(grid.locator('[role="gridcell"][tabindex="0"]')).toHaveCount(1)
    await root.getByRole("button", { name: "Remove items" }).click()
    await expect(grid.getByRole("gridcell")).toHaveCount(0)
    await expect(grid).toHaveAttribute("tabindex", "0")
  })
}

for (const [kind, locale, dir] of [
  ["date-picker", "de-DE", "ltr"],
  ["date-range-picker", "zh-CN", "ltr"],
  ["date-time-picker", "ar-EG", "rtl"],
] as const) {
  test(`Calendar H6 ${kind} supports custom content with ${locale} and keeps the field in control`, async ({ page }) => {
    await page.goto(`/index.html?fixtures&only=${kind}-value&calendar-field-extension&locale=${locale}&dir=${dir}`)
    const holder = page.locator(`#${kind}-extension-probe`)
    const field = holder.getByRole("textbox", { name: "Booking value" })
    await expect(field).toBeVisible()
    const original = await field.inputValue()
    await field.press("F4")
    const dialog = page.getByRole("dialog", { name: "Booking calendar" })
    const target = dialog.locator('[data-date="20240318"]')
    await expect(target).toHaveAccessibleName(/Warehouse delivery day/)
    await expect(target).toHaveClass(/extension-day-cell/)
    await expect(target.locator("[data-calendar-content-locale]")).toHaveAttribute("data-calendar-content-locale", locale)
    await expect(dialog.getByRole("grid", { name: "Foreign item grid" })).toHaveCount(0)
    const weekText = await dialog.locator('[data-slot="calendar-week-number"] .fiori-dp-weekname').first().textContent()
    expect(weekText).toMatch(/^\p{Decimal_Number}{3}$/u)
    await expect(dialog.locator('[data-date="20240309"]')).toHaveAttribute("aria-disabled", "true")
    await expect(dialog.locator('[data-date="20240312"]')).toHaveAttribute("aria-selected", "true")
    await target.click()
    const events = holder.getByTestId("calendar-field-events")
    if (kind === "date-range-picker") {
      await expect(field).toHaveValue(original)
      await expect(events).toHaveText("calendar:18:18:day:pointer")
      await dialog.locator('[data-date="20240320"]').click()
      await expect(field).toHaveValue("2024-03-18 - 2024-03-20")
      await expect(events).toHaveText("calendar:18:18:day:pointer|field:2024-03-18 - 2024-03-20|calendar:18,20:20:day:pointer")
    } else if (kind === "date-time-picker") {
      await expect(field).toHaveValue(original)
      await expect(events).toHaveText("calendar:18:18:day:pointer")
      await dialog.locator(".fiori-dt-picker-ok").click()
      await expect(field).toHaveValue("2024-03-18 15:25:40")
      await expect(events).toHaveText("calendar:18:18:day:pointer|field:2024-03-18 15:25:40")
    } else {
      await expect(field).toHaveValue("2024-03-18")
      await expect(events).toHaveText("field:2024-03-18|calendar:18:18:day:pointer")
    }
    await expect(dialog).toHaveCount(0)
    await expect(field).toBeFocused()
    await field.fill("not a date")
    await field.press("Tab")
    await expect(field).toHaveAttribute("aria-invalid", "true")
  })
}


async function policyCalendar(page: Page, mode: string, options = "") {
  await page.goto(`/index.html?fixtures&only=calendar-extension-neutral&calendar-h6b=${mode}${options}`)
  const holder = page.locator("#calendar-policy-probe")
  await expect(holder.getByRole("grid")).toBeVisible()
  return holder
}

test("Calendar H6b reports the activated day through pointer, Enter, Space and context", async ({ page }) => {
  const root = await policyCalendar(page, "day")
  const event = root.getByTestId("calendar-policy-selection")
  const cell = (date: number) => root.locator(`[data-date="${date}"]`)
  await cell(20240307).click()
  await expect(event).toHaveText("2024/3/7 day pointer | 2024/3/7")
  await cell(20240308).press("Enter")
  await expect(event).toHaveText("2024/3/8 day keyboard | 2024/3/8")
  await cell(20240309).press("Space")
  await expect(event).toHaveText("2024/3/9 day keyboard | 2024/3/9")
  await root.getByRole("button", { name: "Select from custom header" }).click()
  await expect(event).toHaveText("2024/3/19 day pointer | 2024/3/19")
  await expect(cell(20240319)).toHaveAttribute("aria-selected", "true")
})

test("Calendar H6b keeps an earlier activation separate from the ordered range", async ({ page }) => {
  const root = await policyCalendar(page, "range")
  const event = root.getByTestId("calendar-policy-selection")
  await root.locator('[data-date="20240307"]').click({ modifiers: ["Shift"] })
  await expect(event).toHaveText("2024/3/7 day pointer | 2024/3/7,2024/3/12")
  await root.locator('[data-date="20240315"]').press("Shift+Enter")
  await expect(event).toHaveText("2024/3/15 day keyboard | 2024/3/15")
  await root.locator('[data-date="20240311"]').press("Shift+Enter")
  await expect(event).toHaveText("2024/3/11 day keyboard | 2024/3/11,2024/3/15")
})

test("Calendar H6b keeps the focused day in the Shift+Space week activation", async ({ page }) => {
  const root = await policyCalendar(page, "multiple", "&dir=rtl")
  const event = root.getByTestId("calendar-policy-selection")
  const anchor = root.locator('[data-date="20240312"]')
  await anchor.press("Shift+Space")
  await expect(event).toHaveText(/2024\/3\/12 day keyboard \| .*2024\/3\/16$/)
  await anchor.press("Shift+Space")
  await expect(event).toHaveText("2024/3/12 day keyboard |")
})

for (const [picker, target, date, source] of [
  ["month", 3, "2024/4/12", "pointer"],
  ["year", 2025, "2025/3/12", "keyboard"],
] as const) {
  test(`Calendar H6b reports the selected ${picker} item`, async ({ page }) => {
    const root = await policyCalendar(page, picker)
    const item = root.locator(`[data-key="${target}"]`)
    if (source === "pointer") await item.click()
    else await item.press("Space")
    await expect(root.getByTestId("calendar-policy-selection")).toHaveText(`${date} ${picker} ${source} | ${date}`)
  })
}

for (const [locale, dir, expected] of [
  ["en-US", "ltr", [1, 2]],
  ["de-DE", "rtl", [53, 1]],
] as const) {
  test(`Calendar H6b resolves week names while preserving the original ${locale} numbers in ${dir}`, async ({ page }) => {
    const root = await policyCalendar(page, "week", `&locale=${locale}&dir=${dir}`)
    for (const [index, day] of ["20261228", "20270104"].entries()) {
      const row = root.getByRole("row").filter({ has: page.locator(`[data-date="${day}"]`) })
      const number = expected[index] + 100
      const header = row.getByRole("rowheader", { name: `Delivery week ${number}` })
      await expect(header).toHaveText(String(number))
      await expect(header.locator("[data-default-week]")).toHaveAttribute("data-default-week", String(expected[index]))
      await expect(header.locator("[data-resolved-week]")).toHaveAttribute("data-resolved-week", String(number))
      const headerBox = await header.boundingBox()
      const dayBox = await row.getByRole("gridcell").first().boundingBox()
      expect(headerBox).not.toBeNull()
      expect(dayBox).not.toBeNull()
      expect(Math.sign(headerBox!.x - dayBox!.x)).toBe(dir === "rtl" ? 1 : -1)
    }
  })
}


test("Calendar H6c generated week data matches every pinned UI5 CLDR locale", () => {
  const require = createRequire(import.meta.url)
  const ui5 = createRequire(require.resolve("@ui5/webcomponents/package.json"))
  const cldr = join(dirname(ui5.resolve("@ui5/webcomponents-localization/package.json")), "dist/generated/assets/cldr")
  const expected: Record<string, number[]> = { "001": [1, 1] }
  for (const file of readdirSync(cldr).filter(file => file.endsWith(".json"))) {
    const data = JSON.parse(readFileSync(join(cldr, file), "utf8"))
    expected[file.slice(0, -5).replaceAll("_", "-")] = [data["weekData-firstDay"], data["weekData-minDays"]]
  }
  expect(fioriWeekData).toEqual(expected)
  expect(getWeekInfo("de-Latn-DE-u-ca-gregory").minimalDays).toBe(4)
  expect(getWeekInfo("zh-Hant").firstDay).toBe(0)
  expect(getWeekInfo("pt-Latn-PT").minimalDays).toBe(4)
  expect(getWeekInfo("und").minimalDays).toBe(1)
})

for (const [locale, capture] of Object.entries(nativeCalendarWeeks)) {
  test(`Calendar H6c matches the native six-week rows for ${locale}`, () => {
    // The explicit-column matrix is isolated from UI5's shared formatSettings.
    // Its literals come from the pinned UniversalDate model used by DayPicker.
    for (const [schemeIndex, scheme] of calendarWeekSchemes.entries()) {
      for (const [overrideIndex, firstDayOfWeek] of [undefined, 0, 1].entries()) {
        const config = getCalendarWeekInfo(locale, scheme, firstDayOfWeek)
        for (const [monthIndex, [year, month]] of calendarWeekMonths.entries()) {
          const offset = (new Date(year, month - 1, 1).getDay() - config.firstDay + 7) % 7
          const actual = Array.from({ length: 6 }, (_, row) => calendarWeekNumber(new Date(year, month - 1, 7 - offset + row * 7), config))
          expect(actual.join(" "), `${scheme}, firstDay ${firstDayOfWeek}, ${year}-${month}`).toBe(capture[schemeIndex * 3 + overrideIndex][monthIndex])
        }
      }
    }
  })
}

const weekFixtureChecks = [
  ["de-DE", "de-DE", "ltr"],
  ["zh-CN", "zh-CN", "ltr"],
  ["en-US", "en-US", "ltr"],
  ["ar-EG", "ar-EG", "rtl"],
  ["iso", "en-US", "ltr"],
  ["middle-eastern", "de-DE", "ltr"],
] as const

for (const theme of ["sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"]) {
  for (const density of ["cozy", "compact"]) {
    test(`Calendar H6c paired year-boundary weeks match UI5 in ${theme} ${density}`, async ({ browser }, info) => {
      test.setTimeout(150_000)
      mkdirSync(info.outputPath(), { recursive: true })
      const ours = await browser.newPage()
      const native = await browser.newPage()
      try {
        await Promise.all([ours, native].map(page => page.clock.setFixedTime(new Date(2026, 10, 18, 12))))
        const failures: string[] = []
        for (const [name, locale, dir] of weekFixtureChecks) {
          for (const suffix of ["", "-dec-2020"]) {
            const id = `calendar-weeks-${name}${suffix}`
            const query = `theme=${theme}&density=${density}&locale=${locale}&dir=${dir}&only=${id}`
            const capture = async (page: Page, path: string) => {
              await page.goto(`/${path}.html?fixtures&${query}`)
              await page.waitForSelector("html[data-ready=true]")
              const fixture = page.locator(`[data-fixture="${id}"]`)
              const headers = fixture.getByRole("rowheader")
              await expect(headers).toHaveCount(6)
              const rows = await Promise.all((await headers.all()).map(header => header.ariaSnapshot()))
              await page.mouse.move(0, 0)
              const image = await fixture.screenshot({ animations: "disabled", caret: "hide" })
              return { rows, image }
            }
            const [react, ui5] = await Promise.all([capture(ours, "index"), capture(native, "ui5")])
            expect.soft(react.rows, `${id} row-header trees`).toEqual(ui5.rows)
            const actual = PNG.sync.read(react.image)
            const expected = PNG.sync.read(ui5.image)
            if (actual.width === expected.width && actual.height === expected.height) {
              const diff = new PNG({ width: actual.width, height: actual.height })
              const ratio = pixelmatch(actual.data, expected.data, diff.data, actual.width, actual.height, { threshold: 0.1 }) / (actual.width * actual.height)
              if (ratio <= 0.02) continue
              failures.push(`${id} ${(100 * ratio).toFixed(2)}% differs`)
              writeFileSync(info.outputPath(`${id}-diff.png`), PNG.sync.write(diff))
            } else failures.push(`${id} ${actual.width}x${actual.height} vs ${expected.width}x${expected.height}`)
            writeFileSync(info.outputPath(`${id}-react.png`), react.image)
            writeFileSync(info.outputPath(`${id}-ui5.png`), ui5.image)
          }
        }
        expect(failures).toEqual([])
      } finally {
        await Promise.all([ours.close(), native.close()])
      }
    })
  }
}

for (const kind of ["date-picker", "date-range-picker", "date-time-picker"]) {
  test(`Calendar H6c forwards the same week policy through ${kind}`, async ({ page }) => {
    for (const [numbering, firstVisibleDay] of [["Default", "20261227"], ["MiddleEastern", "20261226"]]) {
      await page.goto(`/index.html?fixtures&only=${kind}-value&calendar-field-weeks=${numbering}`)
      const probe = page.locator(`#${kind}-week-probe`)
      const reference = probe.locator("[data-week-reference]")
      await expect(reference.getByRole("gridcell").first()).toHaveAttribute("data-date", firstVisibleDay)
      await probe.getByRole("textbox").press("F4")
      const dialog = page.getByRole("dialog")
      await expect(dialog.getByRole("gridcell").first()).toHaveAttribute("data-date", firstVisibleDay)
      const snapshots = async (root: ReturnType<Page["locator"]>) => {
        await expect(root.getByRole("rowheader")).toHaveCount(6)
        return Promise.all((await root.getByRole("rowheader").all()).map(header => header.ariaSnapshot()))
      }
      expect(await snapshots(dialog)).toEqual(await snapshots(reference))
    }
  })
}
