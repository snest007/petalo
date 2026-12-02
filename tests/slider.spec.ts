import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"
import pixelmatch from "pixelmatch"
import { PNG } from "pngjs"

test.beforeEach(async ({ page }) => {
  await page.goto(`/index.html#/slider`)
  await page.waitForSelector("html[data-ready=true]")
})

test("slider: handle is a slider with aria values", async ({ page }) => {
  const h = page.locator("#slider-demo [role=slider]")
  await expect(h).toHaveAttribute("aria-valuemin", "0")
  await expect(h).toHaveAttribute("aria-valuemax", "100")
  await expect(h).toHaveAttribute("aria-valuenow", "20")
  await expect(h).toHaveAccessibleName("Volume Slider handle")
})

test("slider: keyboard steps, big steps, Home/End, Escape restores; commit on key up", async ({ page }) => {
  const h = page.locator("#slider-demo [role=slider]")
  const v = page.locator("#slider-demo-value")
  await h.focus()
  await page.keyboard.press("ArrowRight")
  await expect(v).toHaveText("21")
  await expect(page.locator("#slider-demo-committed")).toHaveText("21")
  await page.keyboard.press("ArrowUp")
  await expect(v).toHaveText("22")
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("ArrowLeft")
  await expect(v).toHaveText("20")
  await page.keyboard.press("PageUp") // 100 steps > 10: a tenth of the range
  await expect(v).toHaveText("30")
  await page.keyboard.press("Control+ArrowRight")
  await expect(v).toHaveText("40")
  await page.keyboard.press("PageDown")
  await expect(v).toHaveText("30")
  await page.keyboard.press("End")
  await expect(v).toHaveText("100")
  await page.keyboard.press("ArrowRight") // clipped
  await expect(v).toHaveText("100")
  await page.keyboard.press("Home")
  await expect(v).toHaveText("0")
  await page.keyboard.press("Escape") // back to the value at focus
  await expect(v).toHaveText("20")
  await expect(h).toHaveAttribute("aria-valuenow", "20")
})

test("slider: a range of 10 steps uses the normal step for PageUp", async ({ page }) => {
  const h = page.locator("#slider-demo-ticks [role=slider]")
  await h.focus()
  await page.keyboard.press("PageUp")
  await expect(h).toHaveAttribute("aria-valuenow", "5")
  await expect(page.locator("#slider-demo-ticks .fiori-slider__tickmark")).toHaveCount(11)
  await expect(page.locator("#slider-demo-ticks .fiori-slider__tickmark-label")).toHaveText(["0", "2", "4", "6", "8", "10"])
})

test("slider: clicking the track sets the value", async ({ page }) => {
  const scale = page.locator("#slider-demo [data-slot=slider-scale]")
  await scale.scrollIntoViewIfNeeded()
  const box = (await scale.boundingBox())!
  await page.mouse.click(box.x + box.width * 0.75, box.y + box.height / 2)
  await expect(page.locator("#slider-demo-value")).toHaveText("75")
  await expect(page.locator("#slider-demo-committed")).toHaveText("75")
  await expect(page.locator("#slider-demo [role=slider]")).toBeFocused()
})

test("range-slider: range then handles in tab order; keys move the range or one handle", async ({ page }) => {
  const sliders = page.locator("#slider-demo-range [role=slider]")
  await expect(sliders).toHaveCount(3)
  const [range, start, end] = [sliders.nth(0), sliders.nth(1), sliders.nth(2)]
  await expect(range).toHaveAccessibleName("Price Range")
  await expect(range).toHaveAttribute("aria-valuetext", "From 20 to 60")
  await expect(start).toHaveAccessibleName("Price Minimum")
  await expect(end).toHaveAccessibleName("Price Maximum")
  const v = page.locator("#slider-demo-range-value")
  await range.focus()
  await page.keyboard.press("ArrowRight")
  await expect(v).toHaveText("21 – 61")
  await page.keyboard.press("End") // whole range to the end
  await expect(v).toHaveText("60 – 100")
  await page.keyboard.press("Home")
  await expect(v).toHaveText("0 – 40")
  await page.keyboard.press("Tab")
  await expect(start).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(v).toHaveText("1 – 40")
  await page.keyboard.press("Tab")
  await expect(end).toBeFocused()
  await page.keyboard.press("Home") // past the start handle: values swap, focus follows
  await expect(v).toHaveText("0 – 1")
  await expect(start).toBeFocused()
})

test("slider: a press in the handle's column (above/below it) keeps the value (Slider.js _isHandlePressed)", async ({ page }) => {
  const handle = page.locator("#slider-demo [role=slider]")
  const root = page.locator("#slider-demo .fiori-slider__root")
  await root.scrollIntoViewIfNeeded()
  const before = await page.locator("#slider-demo-value").textContent()
  const h = (await handle.boundingBox())!
  const r = (await root.boundingBox())!
  // Same x as the handle's right edge zone, but on the root's top edge — not on the handle element itself.
  await page.mouse.click(h.x + h.width - 1, r.y + 1)
  await expect(handle).toBeFocused()
  await expect(page.locator("#slider-demo-value")).toHaveText(before!)
})


test("slider: RTL mirrors horizontal keyboard navigation", async ({ page }) => {
  await page.goto("/index.html?dir=rtl#/slider")
  await page.waitForSelector("html[data-ready=true]")
  const handle = page.locator("#slider-demo [role=slider]")
  await handle.focus()
  await expect(handle).toBeFocused()
  await page.keyboard.press("ArrowLeft")
  await expect(handle).toHaveAttribute("aria-valuenow", "21")
  await page.keyboard.press("ArrowRight")
  await expect(handle).toHaveAttribute("aria-valuenow", "20")
  const range = page.locator("#slider-demo-range [role=slider]").first()
  await range.focus()
  await expect(range).toBeFocused()
  await page.keyboard.press("ArrowLeft")
  // RangeSliderTemplate.js exposes interval width as aria-valuenow and endpoints
  // as aria-valuetext; translating the range keeps its width unchanged.
  await expect(range).toHaveAttribute("aria-valuetext", "From 21 to 61")
  await page.keyboard.press("ArrowRight")
  await expect(range).toHaveAttribute("aria-valuetext", "From 20 to 60")
})


for (const [locale, dir, pack, entered] of [
  ["de-DE", "ltr", "de", "1,25"],
  ["zh-CN", "ltr", "zh-CN", "1.25"],
  ["ar-EG", "rtl", "ar", "١٫٢٥"],
] as const) {
  test(`slider: ${locale} range names, editable tooltip validation and focus match UI5`, async ({ page }) => {
    const translations: Record<string, string> = JSON.parse(readFileSync(`registry/i18n/${pack}.json`, "utf8"))
    for (const native of [true, false]) {
      const side = native ? "ui5.html" : "index.html?fixtures"
      const separator = native ? "?" : "&"
      const fixture = "slider-editable-range"
      await page.goto(`/${side}${separator}only=${fixture}&locale=${locale}&dir=${dir}`)
      await page.waitForSelector("html[data-ready=true]")
      const owner = page.locator(`[data-fixture="${fixture}"]`)
      const range = owner.locator(native ? '[part="progress"][role="slider"]' : '.fiori-slider__progress[role="slider"]')
      const start = owner.locator(native ? 'ui5-slider-handle[handle-type="Start"]' : '[data-handle="start"]')
      const end = owner.locator(native ? 'ui5-slider-handle[handle-type="End"]' : '[data-handle="end"]')
      await expect(range).toHaveAccessibleName(translations.RANGE_SLIDER_ARIA_DESCRIPTION)
      await expect(range).toHaveAttribute("aria-valuetext", "From 0.5 to 1.5")
      await expect(range).toHaveAttribute("aria-valuenow", "1")
      await expect(start).toHaveAccessibleName(dir === "rtl" ? translations.RANGE_SLIDER_END_HANDLE_DESCRIPTION : translations.RANGE_SLIDER_START_HANDLE_DESCRIPTION)
      await expect(end).toHaveAccessibleName(dir === "rtl" ? translations.RANGE_SLIDER_START_HANDLE_DESCRIPTION : translations.RANGE_SLIDER_END_HANDLE_DESCRIPTION)
      await expect(start).toHaveAccessibleDescription(translations.SLIDER_TOOLTIP_INPUT_DESCRIPTION)
      await expect(end).toHaveAccessibleDescription(translations.SLIDER_TOOLTIP_INPUT_DESCRIPTION)
      await start.focus()
      await expect(start).toBeFocused()
      if (native) await expect(owner.locator("ui5-slider-tooltip[data-sap-ui-start-value]")).toBeVisible()
      await start.press("F2")
      const input = owner.locator(native ? "ui5-slider-tooltip[data-sap-ui-start-value] input" : '[data-handle-tooltip="start"] input')
      await expect(input).toBeFocused()
      await expect(input).toHaveAccessibleName(translations.SLIDER_TOOLTIP_INPUT_LABEL)
      await input.fill("3")
      await input.press("Enter")
      await expect(input).toHaveAttribute("aria-invalid", "true")
      await expect(input).toHaveAccessibleDescription(`${translations.VALUE_STATE_TYPE_ERROR} ${translations.VALUE_STATE_ERROR}`)
      await expect(start).toHaveAttribute("aria-valuenow", "0.5")
      await input.fill(native ? "1.25" : entered)
      await input.press("Enter")
      await expect(start).toHaveAttribute("aria-valuenow", "1.25")
      await expect(input).not.toHaveAttribute("aria-invalid", "true")
      await input.press("F2")
      await expect(start).toBeFocused()
      if (!native) expect((await new AxeBuilder({ page }).include(`[data-fixture="${fixture}"]`).analyze()).violations).toEqual([])
    }
  })
}


const displayTooltipAxes = [
  ...["sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"].flatMap(theme =>
    ["cozy", "compact"].map(density => ({ theme, density, dir: "ltr" }))),
  { theme: "sap_horizon", density: "cozy", dir: "rtl" },
]

for (const { theme, density, dir } of displayTooltipAxes) {
  test(`slider: open display tooltip matches UI5 pixels and text (${theme} ${density} ${dir})`, async ({ page }, testInfo) => {
    const fixture = "slider-display-tooltip"
    const query = `only=${fixture}&theme=${theme}&density=${density}&dir=${dir}`
    const images: PNG[] = []
    mkdirSync(testInfo.outputDir, { recursive: true })
    for (const native of [true, false]) {
      await page.goto(`/${native ? "ui5.html?" : "index.html?fixtures&"}${query}`)
      await page.waitForSelector("html[data-ready=true]")
      await page.mouse.move(0, 0)
      const owner = page.locator(`[data-fixture="${fixture}"]`)
      const handle = owner.getByRole("slider", { name: "Value Slider handle" })
      const tooltip = owner.locator(native ? ".ui5-slider-tooltip-value" : ".fiori-slider__tooltip")
      await handle.focus()
      await expect(handle).toBeFocused()
      await expect(tooltip).toBeVisible()
      await expect(owner).toMatchAriaSnapshot('- slider "Value Slider handle"\n- text: "40"')
      const shot = await owner.screenshot({ animations: "disabled" })
      writeFileSync(testInfo.outputPath(native ? "sap.png" : "react.png"), shot)
      images.push(PNG.sync.read(shot))
      await handle.press(dir === "rtl" ? "ArrowLeft" : "ArrowRight")
      await expect(handle).toHaveAttribute("aria-valuenow", "41")
      await expect(owner).toMatchAriaSnapshot('- slider "Value Slider handle"\n- text: "41"')
    }
    const [sap, react] = images
    expect([react.width, react.height]).toEqual([sap.width, sap.height])
    const diff = new PNG({ width: react.width, height: react.height })
    const ratio = pixelmatch(react.data, sap.data, diff.data, react.width, react.height, { threshold: 0.1 }) / (react.width * react.height)
    writeFileSync(testInfo.outputPath("diff.png"), PNG.sync.write(diff))
    writeFileSync(testInfo.outputPath("report.json"), JSON.stringify({ ratio, width: react.width, height: react.height }) + "\n")
    expect(ratio).toBeLessThanOrEqual(0.02)
  })
}
