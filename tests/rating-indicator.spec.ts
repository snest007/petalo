import { readFileSync } from "node:fs"
import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  await page.goto(`/index.html#/rating-indicator`)
  await page.waitForSelector("html[data-ready=true]")
})

test("rating-indicator: role slider with value text", async ({ page }) => {
  const r = page.locator("#rating-indicator-demo")
  await expect(r).toHaveAttribute("role", "slider")
  await expect(r).toHaveAccessibleName("Your rating")
  await expect(r).toHaveAttribute("aria-valuenow", "3")
  await expect(r).toHaveAttribute("aria-valuemax", "5")
  await expect(r).toHaveAttribute("aria-valuetext", "3 of 5")
  await expect(r).toHaveAttribute("aria-roledescription", "Rating Indicator")
})

test("rating-indicator: keyboard model (UI5)", async ({ page }) => {
  const r = page.locator("#rating-indicator-demo")
  const v = page.locator("#rating-indicator-demo-value")
  await r.focus()
  await page.keyboard.press("ArrowRight")
  await expect(v).toHaveText("4")
  await page.keyboard.press("ArrowUp")
  await expect(v).toHaveText("5")
  await page.keyboard.press("ArrowUp") // capped at max
  await expect(v).toHaveText("5")
  await page.keyboard.press("Space") // past max wraps to 0
  await expect(v).toHaveText("0")
  await page.keyboard.press("Enter")
  await expect(v).toHaveText("1")
  await page.keyboard.press("ArrowLeft")
  await expect(v).toHaveText("0")
  await page.keyboard.press("ArrowDown") // floor 0
  await expect(v).toHaveText("0")
  await page.keyboard.press("End")
  await expect(v).toHaveText("5")
  await page.keyboard.press("Home")
  await expect(v).toHaveText("0")
  await page.keyboard.press("3")
  await expect(v).toHaveText("3")
  await page.keyboard.press("9") // capped at max
  await expect(v).toHaveText("5")
})

test("rating-indicator: click sets the value; clicking the current value clears it", async ({ page }) => {
  const stars = page.locator("#rating-indicator-demo li")
  await stars.nth(1).click()
  await expect(page.locator("#rating-indicator-demo-value")).toHaveText("2")
  await stars.nth(1).click()
  await expect(page.locator("#rating-indicator-demo-value")).toHaveText("0")
})

test("rating-indicator: read-only is focusable but ignores keys", async ({ page }) => {
  const ro = page.locator("#rating-indicator-demo-ro")
  await expect(ro).toHaveAttribute("aria-readonly", "true")
  await ro.focus()
  await expect(ro).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(ro).toHaveAttribute("aria-valuenow", "2.5")
  // 2.5 renders two full stars and a half star.
  await expect(ro.locator("li[data-selected]")).toHaveCount(2)
  await expect(ro.locator("li[data-half]")).toHaveCount(1)
})


test("rating-indicator: direct and external names reach the owned slider", async ({ page }) => {
  const rating = page.locator("#rating-indicator-demo")
  await expect(rating).toHaveAttribute("aria-labelledby", "rating-indicator-demo-name")
  await expect(rating).toHaveAccessibleName("Your rating")
  await page.locator("#rating-indicator-demo-name").evaluate(label => { label.textContent = "Updated rating" })
  await expect(rating).toHaveAccessibleName("Updated rating")

  await page.goto("/ui5.html?only=rating-indicator-required")
  await page.waitForSelector("html[data-ready=true]")
  const cell = page.locator('[data-fixture="rating-indicator-required"]')
  const native = cell.getByRole("slider")
  await expect(native).toHaveAccessibleName("Rating")
  await cell.locator("ui5-rating-indicator").evaluate(control => {
    const label = document.createElement("span")
    label.id = "rating-indicator-native-name"
    label.textContent = "Updated rating"
    label.hidden = true
    control.before(label)
    control.setAttribute("accessible-name-ref", label.id)
  })
  await expect(native).toHaveAccessibleName("Updated rating")
})

for (const [locale, dir, pack] of [["de-DE", "ltr", "de"], ["zh-CN", "ltr", "zh-CN"], ["ar-EG", "rtl", "ar"]] as const) {
  test(`rating-indicator: ${locale} required text, tooltip and keyboard match UI5`, async ({ page }) => {
    const strings: Record<string, string> = JSON.parse(readFileSync(`registry/i18n/${pack}.json`, "utf8"))
    for (const native of [true, false]) {
      const path = native ? "/ui5.html?" : "/index.html?fixtures&"
      const fixture = "rating-indicator-required"
      await page.goto(`${path}only=${fixture}&locale=${locale}&dir=${dir}`)
      await page.waitForSelector("html[data-ready=true]")
      const owner = page.locator(`[data-fixture="${fixture}"]`)
      const rating = owner.getByRole("slider", { name: "Rating", exact: true })
      await expect(rating).toHaveAccessibleDescription(strings.RATING_INDICATOR_ARIA_DESCRIPTION)
      await expect(rating).toHaveAttribute("aria-roledescription", strings.RATING_INDICATOR_TEXT)
      await expect(rating).toHaveAttribute("title", strings.RATING_INDICATOR_TOOLTIP_TEXT)
      await expect(rating).toHaveAttribute("aria-valuetext", "3 of 5")
      await rating.focus()
      await expect(rating).toBeFocused()
      for (const [key, value] of [["Control+ArrowRight", 3], ["ArrowRight", 4], ["ArrowLeft", 3], ["End", 5], ["Space", 0], ["2", 2]] as const) {
        await rating.press(key)
        await expect(rating).toHaveAttribute("aria-valuenow", String(value))
        await expect(rating).toHaveAttribute("aria-valuetext", `${value} of 5`)
      }
      if (!native) expect((await new AxeBuilder({ page }).include(`[data-fixture="${fixture}"]`).analyze()).violations).toEqual([])
    }
  })
}
