import { readFileSync } from "node:fs"
import { devices, expect, test, type Page } from "@playwright/test"
import { treeBaselineDate } from "./a11y-tree-baseline"

const de: Record<string, string> = JSON.parse(readFileSync("registry/i18n/de.json", "utf8"))
const zh: Record<string, string> = JSON.parse(readFileSync("registry/i18n/zh-CN.json", "utf8"))
const ar: Record<string, string> = JSON.parse(readFileSync("registry/i18n/ar.json", "utf8"))
const rangeValue = "Mar 5, 2024 - Mar 14, 2024"

async function rangeField(page: Page, native: boolean, state = "value", query = "") {
  const id = `date-range-picker-${state}`
  await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=${id}${query}`)
  await page.waitForSelector("html[data-ready=true]")
  return page.locator(`[data-fixture="${id}"]`)
}

for (const direction of ["ltr", "rtl"]) {
  test(`DateRangePicker ${direction} owns input name and description channels and names the live dialog`, async ({ page }) => {
    for (const native of [true, false]) for (const mode of ["direct", "references", "label"]) {
      const fixture = await rangeField(page, native, "value", `&dir=${direction}&date-range-picker-aria=${mode}`)
      const input = fixture.getByRole("textbox")
      await expect(input).toHaveAccessibleName("Travel dates")
      await expect(input).toHaveAccessibleDescription("Select the start and end dates")
      await expect(input).toHaveAttribute("aria-roledescription", "Date Range Input")
      await expect(input).toHaveAttribute("aria-haspopup", "grid")
      await input.press("F4")
      const dialog = page.getByRole("dialog", { name: "Choose Date Range for Travel dates", exact: true })
      await expect(dialog).toBeVisible()
      await expect((native ? fixture : dialog).getByRole("grid")).toBeVisible()
      if (!native && mode === "references") {
        await fixture.locator("#date-range-picker-a11y-name").evaluate((node) => { node.textContent = "Flight dates" })
        await expect(page.getByRole("dialog")).toHaveAccessibleName("Choose Date Range for Flight dates")
      }
    }
  })

  test(`DateRangePicker ${direction} exposes the native date hint and closed value-state descriptions`, async ({ page }) => {
    await page.clock.setFixedTime(treeBaselineDate)
    for (const native of [true, false]) {
      for (const state of ["empty", "value"]) {
        const fixture = await rangeField(page, native, state, `&dir=${direction}`)
        const input = fixture.getByRole("textbox", { name: "Date range", exact: true })
        await expect(input).toHaveValue(state === "value" ? rangeValue : "")
        await expect(input).toHaveJSProperty("placeholder", state === "empty" ? "e.g. Dec 24, 2026 - Dec 31, 2026" : "")
        await expect(fixture.getByRole("button", { name: "Open Picker" })).toHaveCount(0)
      }
      for (const [state, description] of [
        ["negative", "Value State Error Invalid entry"],
        ["critical", "Value State Warning Warning issued"],
        ["positive", "Value State Success"],
        ["information", "Value State Information Informative entry"],
      ] as const) {
        const fixture = await rangeField(page, native, state, `&dir=${direction}`)
        const input = fixture.getByRole("textbox")
        await expect(input).toHaveAccessibleDescription(description)
        if (state === "negative") {
          const icon = fixture.locator(native ? 'ui5-icon[slot="icon"]' : '[data-slot="picker-field-icon"]')
          await icon.click()
          const dialog = page.getByRole("dialog", { name: "Choose Date Range for Date range" })
          const header = native ? dialog.getByRole("banner") : dialog.locator('header[role="group"]')
          await expect(header).toMatchAriaSnapshot(`- ${native ? "banner" : "group"}: Invalid entry`)
          await expect(input).toHaveAccessibleDescription("Value State Error")
        }
      }
    }
  })

  test(`DateRangePicker ${direction} keeps disabled interaction blocked`, async ({ page }) => {
    for (const native of [true, false]) {
      const fixture = await rangeField(page, native, "disabled", `&dir=${direction}`)
      await expect(fixture.getByRole("textbox")).toBeDisabled()
      await fixture.evaluate((node) => {
        const before = document.createElement("button")
        before.textContent = "Before range"
        node.before(before)
        const after = document.createElement("button")
        after.textContent = "After range"
        node.after(after)
      })
      const before = page.getByRole("button", { name: "Before range" })
      const after = page.getByRole("button", { name: "After range" })
      const icon = fixture.locator(native ? 'ui5-icon[slot="icon"]' : '[data-slot="picker-field-icon"]')
      const wrapper = fixture.locator(native ? ".ui5-input-icon-root" : ".fiori-picker-field__icon-root")
      const dialog = page.getByRole("dialog")
      await before.focus()
      await page.keyboard.press("Tab")
      await expect(after).toBeFocused()
      await expect(icon).toHaveCSS("pointer-events", "none")
      const box = await icon.boundingBox()
      expect(box).not.toBeNull()
      await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2)
      await expect(dialog).toHaveCount(0)
      for (const host of [wrapper, icon]) {
        await before.focus()
        await host.evaluate((node) => HTMLElement.prototype.focus.call(node))
        if (native) {
          await expect(host).toBeFocused()
          await expect(host).toHaveAttribute("tabindex", "-1")
        } else await expect(before).toBeFocused()
        await page.keyboard.press("F4")
        if (native) {
          await expect(dialog).toBeVisible()
          await fixture.locator("ui5-daterange-picker").evaluate((node: HTMLElement & { open?: boolean }) => { node.open = false })
        }
        await expect(dialog).toHaveCount(0)
      }
    }
  })

  test(`DateRangePicker ${direction} announces selections through desktop close`, async ({ page }) => {
    for (const native of [true, false]) {
      const fixture = await rangeField(page, native, "value", `&dir=${direction}`)
      const input = fixture.getByRole("textbox")
      await input.press("F4")
      const dialog = page.getByRole("dialog", { name: "Choose Date Range for Date range" })
      await expect(dialog).toBeVisible()
      const cells = native ? fixture : dialog
      const outlet = page.locator(native ? ".ui5-invisiblemessage-assertive" : 'body > [data-slot="calendar-announcement"]')
      await expect(outlet).toHaveAttribute("aria-live", "assertive")
      await expect(outlet).toBeEmpty()
      // The second selection must replace the announcement even when the text repeats.
      await outlet.evaluate((node) => {
        node.setAttribute("data-announcement-count", "0")
        new MutationObserver(() => {
          if (node.isConnected && node.textContent) {
            node.setAttribute("data-announcement-count", String(Number(node.getAttribute("data-announcement-count")) + 1))
          }
        }).observe(node, { childList: true, subtree: true, characterData: true })
      })
      await cells.getByRole("gridcell", { name: "March 18, 2024", exact: true }).click()
      await expect(outlet).toHaveAttribute("data-announcement-count", "1")
      await expect(dialog).toBeVisible()
      await cells.getByRole("gridcell", { name: "March 20, 2024", exact: true }).click()
      await expect(dialog).toHaveCount(0)
      await expect(input).toHaveValue("Mar 18, 2024 - Mar 20, 2024")
      await expect(outlet).toHaveText("Selected")
      await expect(outlet).toHaveAttribute("data-announcement-count", "2")
    }
  })
}

test("DateRangePicker phone names its dialog and regions and uses the native first focus", async ({ browser }) => {
  const page = await browser.newPage({ ...devices["Pixel 7"], deviceScaleFactor: 1 })
  try {
    await page.clock.setFixedTime(treeBaselineDate)
    for (const native of [true, false]) {
      await page.goto(`/${native ? "ui5" : "index"}.html?fixtures-phone&only=date-range-picker-phone-negative`)
      await page.waitForSelector("html[data-ready=true]")
      const dialog = page.getByRole("dialog", { name: "Choose Date Range for Appointment", exact: true })
      await expect(dialog).toHaveAttribute("aria-modal", "true")
      for (const name of ["Header", "Content", "Footer"]) {
        await expect(dialog.getByRole("region", { name, exact: true })).toBeVisible()
      }
      // UI5 slots the title, validation and actions from the picker host.
      const contents = native ? page.locator("#date-range-picker-phone-demo") : dialog
      const title = native ? contents : dialog.getByRole("region", { name: "Header", exact: true })
      await expect(title.getByText("Appointment", { exact: true })).toBeVisible()
      await expect(contents.getByText("Invalid entry", { exact: true })).toBeVisible()
      const submit = contents.getByRole("button", { name: "OK", exact: true })
      await expect(submit).toBeEnabled()
      await expect(submit).toHaveAccessibleDescription("Default Action")
      await expect(contents.getByRole("button", { name: "Cancel", exact: true })).toBeVisible()
      await expect(page.getByRole("button", { name: "Previous Month", exact: true })).toBeFocused()
    }
  } finally {
    await page.close()
  }
})


for (const [locale, direction, pack] of [["de-DE", "ltr", de], ["zh-CN", "ltr", zh], ["ar-EG", "rtl", ar]] as const) {
  test(`DateRangePicker phone localizes footer and dialog regions in ${locale}`, async ({ browser }) => {
    const page = await browser.newPage({ ...devices["Pixel 7"], deviceScaleFactor: 1 })
    try {
      for (const native of [true, false]) {
        const field = await rangeField(page, native, "empty", `&locale=${locale}&dir=${direction}`)
        const input = field.getByRole("textbox", { name: "Date range", exact: true })
        await expect(input).toHaveAttribute("aria-roledescription", pack.DATERANGE_DESCRIPTION)
        expect(await input.getAttribute("placeholder")).toEqual(expect.stringContaining(pack.DATETIME_COMPONENTS_PLACEHOLDER_PREFIX))
        await field.getByRole("button", { name: pack.DATEPICKER_OPEN_ICON_TITLE, exact: true }).click()
        const dialog = page.getByRole("dialog", { name: pack.DATERANGEPICKER_POPOVER_ACCESSIBLE_NAME.replace("{0}", "Date range"), exact: true })
        for (const name of [pack.DIALOG_HEADER_ARIA_LABEL, pack.DIALOG_CONTENT_ARIA_LABEL, pack.DIALOG_FOOTER_ARIA_LABEL]) {
          await expect(dialog.getByRole("region", { name, exact: true })).toBeVisible()
        }
        const contents = native ? field : dialog
        const submit = contents.getByRole("button", { name: pack.CALENDAR_FOOTER_OK_BUTTON, exact: true })
        await expect(submit).toBeDisabled()
        await expect(submit).toHaveAccessibleDescription(pack.BUTTON_ARIA_TYPE_EMPHASIZED)
        await expect(contents.getByRole("button", { name: pack.CALENDAR_FOOTER_CANCEL_BUTTON, exact: true })).toBeVisible()
      }
    } finally {
      await page.close()
    }
  })
}
