import { basename, join } from "node:path"
import AxeBuilder from "@axe-core/playwright"
import { devices, expect, test, type Locator, type Page } from "@playwright/test"
import pixelmatch from "pixelmatch"
import { PNG } from "pngjs"

async function supplierField(page: Page, direction: "ltr" | "rtl" = "ltr") {
  await page.goto("/#/input-table-suggest")
  const demo = page.locator("#input-table-suggest-demo")
  await demo.evaluate((node, dir) => { node.setAttribute("dir", dir) }, direction)
  return {
    demo,
    input: demo.getByRole("textbox", { name: "Supplier", exact: true }),
    grid: demo.getByRole("dialog", { name: "Available Values" }).getByRole("grid"),
    receipt: demo.locator("output[aria-label='Selected supplier ID']"),
  }
}

for (const direction of ["ltr", "rtl"] as const) {
  test(`Input Table Suggest ${direction}: previews a row, restores typed text, then commits the second same-name ID`, async ({ page }) => {
    const { demo, input, grid, receipt } = await supplierField(page, direction)
    await input.focus()
    await expect(input).toBeFocused()
    await expect(grid).toHaveCount(0)
    await input.pressSequentially("Nor")
    await expect(input).toHaveValue("Northwind")
    await expect(grid.getByRole("columnheader")).toHaveText(["Name", "Supplier ID", "City"])
    await expect(grid.getByRole("row", { selected: true })).toContainText("SUP-014")
    await input.press("ArrowDown")
    await expect(grid.getByRole("row", { selected: true })).toContainText("SUP-052")
    await expect(input).toBeFocused()
    const rowId = await grid.getByRole("row", { selected: true }).getAttribute("id")
    await expect(input).toHaveAttribute("aria-activedescendant", rowId!)
    await expect(demo.locator('[aria-live="polite"][role="status"]')).toContainText("2 of 3. Name: Northwind, Supplier ID: SUP-052, City: Shanghai")
    await expect(receipt).toHaveText("—")
    await input.press("Escape")
    await expect(grid).toHaveCount(0)
    await expect(input).toHaveValue("Nor")
    await expect(input).toBeFocused()
    await input.press("End")
    await input.pressSequentially("t")
    await expect(grid.getByRole("row", { selected: true })).toContainText("SUP-014")
    await input.press("ArrowDown")
    await expect(grid.getByRole("row", { selected: true })).toContainText("SUP-052")
    await input.press("Enter")
    await expect(input).toHaveValue("Northwind")
    await expect(grid).toHaveCount(0)
    await expect(receipt).toHaveText("SUP-052")
    const box = await input.boundingBox()
    expect(box?.width).toBeGreaterThan(0)
    await input.fill("unknown")
    await expect(grid).toHaveCount(0)
    await expect(receipt).toHaveText("—")
    await expect(demo.locator('[aria-live="polite"]:not([role])')).toContainText("No results")
  })
}

test("Input Table Suggest distinguishes an ID and a pop-in city using the whole row", async ({ page }) => {
  await page.setViewportSize({ width: 420, height: 840 })
  const { input, grid, receipt } = await supplierField(page)
  await input.fill("Shanghai")
  await expect(grid.getByRole("row")).toHaveCount(2)
  const city = grid.getByRole("gridcell", { name: /City: Shanghai/ })
  await expect(city.getByText("City:")).toBeVisible()
  await city.getByText("Shanghai").click()
  await expect(input).toHaveValue("Northwind")
  await expect(input).toBeFocused()
  await expect(receipt).toHaveText("SUP-052")
  await expect(grid).toHaveCount(0)
})

test("Input Table Suggest preserves free text, boundaries and outside focus", async ({ page }) => {
  const { input, grid, receipt } = await supplierField(page)
  await input.fill("SUP-")
  await expect(grid.getByRole("gridcell", { name: "SUP-201" })).toBeVisible()
  await input.press("ArrowDown")
  await expect(input).toHaveValue("Northwind")
  await input.press("ArrowUp")
  await expect(input).toHaveValue("SUP-")
  await input.press("End")
  await expect(input).toHaveValue("Westwind")
  await input.press("Home")
  await expect(input).toHaveValue("Northwind")
  await input.press("Tab")
  await expect(grid).toHaveCount(0)
  await expect(input).not.toBeFocused()
  await expect(receipt).toHaveText("SUP-014")
  await input.fill("Unknown")
  await input.press("Tab")
  await expect(input).toHaveValue("Unknown")
  await expect(receipt).toHaveText("—")
})

test("Input Table Suggest keeps native name, description and owned semantics in styled fixtures", async ({ page }) => {
  await page.goto("/index.html?fixtures-sapui5&only=input-table-suggest-custom")
  await page.waitForSelector("html[data-ready=true]")
  const cell = page.locator('[data-fixture="input-table-suggest-custom"]')
  const host = cell.locator(".input-table-suggest-custom-host")
  const input = host.getByRole("textbox", { name: "Supplier" })
  const grid = host.getByRole("grid")
  await expect(grid).toHaveAccessibleName("Available Values")
  await expect(grid.locator(".input-table-suggest-custom-cell")).toHaveCount(9)
  await expect(input).toHaveAccessibleDescription("Suggestions Available")
  await expect(input).toHaveAttribute("aria-controls", (await host.getByRole("dialog").getAttribute("id"))!)
  await input.focus()
  await expect(input).toBeFocused()
  await input.press("ArrowDown")
  const first = grid.getByRole("row", { selected: true })
  await expect(first).toContainText("SUP-014")
  await expect(input).toHaveAttribute("aria-activedescendant", (await first.getAttribute("id"))!)
  await expect(first.getByRole("gridcell", { name: "Berlin" })).toHaveAttribute("aria-colindex", "3")
  const axe = await new AxeBuilder({ page }).include('[data-fixture="input-table-suggest-custom"]').analyze()
  expect(axe.violations.map(violation => ({ id: violation.id, nodes: violation.nodes.map(node => node.target) }))).toEqual([])
})

for (const [locale, dir, popup, hint, results] of [
  ["de-DE", "ltr", "Verfügbare Werte", "Es sind Vorschläge verfügbar", "3 Ergebnisse sind verfügbar"],
  ["zh-CN", "ltr", "可用值", "有可用建议", "3 个结果可用"],
  ["ar-EG", "rtl", "القيم المتوفرة", "اقترحات متوفرة", "3 النتائج متوفرة"],
] as const) {
  test(`Input Table Suggest localizes suggestion names and results in ${locale}`, async ({ page }) => {
    await page.goto(`/index.html?fixtures-sapui5&only=input-table-suggest-open&locale=${locale}&dir=${dir}`)
    await page.waitForSelector("html[data-ready=true]")
    const cell = page.locator('[data-fixture="input-table-suggest-open"]')
    const input = cell.getByRole("textbox", { name: "Supplier" })
    const dialog = cell.getByRole("dialog")
    await expect(dialog).toHaveAccessibleName(popup)
    await expect(input).toHaveAccessibleDescription(new RegExp(hint))
    await expect(cell.locator('[aria-live="polite"]:not([role])')).toContainText(results)
    await expect(dialog).toHaveCSS("direction", dir)
    await input.focus()
    await expect(input).toBeFocused()
    await input.press("ArrowDown")
    await expect(dialog.getByRole("row", { selected: true })).toContainText("SUP-014")
    await input.press("ArrowDown")
    await expect(dialog.getByRole("row", { selected: true })).toContainText("SUP-052")
    await expect(cell.locator('[role="status"][aria-live="polite"]')).toContainText(
      `Supplier ID${locale === "zh-CN" ? "：" : ":"} SUP-052`)
  })
}

for (const [state, label, message] of [
  ["negative", "Value State Error", "Invalid entry"],
  ["critical", "Value State Warning", "Warning issued"],
  ["positive", "Value State Success", "Entry successfully validated"],
  ["information", "Value State Information", "Informative entry"],
]) test(`Input Table Suggest describes its ${state} value state and default message`, async ({ page }) => {
  await page.goto(`/index.html?fixtures-sapui5&only=input-table-suggest-open&suggestion-state=value-state&state=${state}`)
  await page.waitForSelector("html[data-ready=true]")
  const cell = page.locator('[data-fixture="input-table-suggest-open"]')
  const input = cell.getByRole("textbox", { name: "Supplier", exact: true })
  await expect(input).toHaveAccessibleDescription(`Suggestions Available ${label} ${message}`)
  await expect(cell.locator('[data-slot="input-table-suggest-message"]')).toHaveText(message)
  if (state === "negative") await expect(input).toHaveAttribute("aria-invalid", "true")
  else await expect(input).not.toHaveAttribute("aria-invalid")
})

for (const [platform, shortcut, modifier] of [["MacIntel", "Meta+Alt+F8", "Command"], ["Win32", "Control+Alt+F8", "Control"]] as const) {
  for (const multiple of [false, true]) test(`Input Table Suggest combines descriptions and navigates validation links on ${platform} (multiple=${multiple})`, async ({ page }) => {
    await page.addInitScript(value => Object.defineProperty(navigator, "platform", { value }), platform)
    await page.goto(`/index.html?fixtures-sapui5&only=input-table-suggest-open&suggestion-state=validation-links${multiple ? "&multi" : ""}`)
    await page.waitForSelector("html[data-ready=true]")
    const cell = page.locator('[data-fixture="input-table-suggest-open"]')
    const input = cell.getByRole("textbox", { name: "Supplier", exact: true })
    const first = cell.getByRole("link", { name: "Inspect mismatch" })
    const second = cell.getByRole("link", { name: "Check the city" })
    const hint = `Inspect ${multiple ? "all " : ""}with ${modifier}`
    await expect(input).toHaveAccessibleDescription(`See the city Read the supplier number Suggestions Available Supplier error Inspect mismatch ${multiple ? "Check the city " : ""}${hint}`)
    await expect(input).toHaveAttribute("aria-invalid", "true")
    await input.focus()
    await expect(input).toBeFocused()
    await input.press("End")
    await expect(cell.getByRole("row", { selected: true })).toContainText("SUP-183")
    await expect(cell.locator('[role="status"][aria-live="polite"]')).toContainText("Supplier ID： SUP-183")
    await input.press(shortcut)
    await expect(first).toBeFocused()
    await expect(input).toHaveValue("Nor")
    await expect(input).not.toHaveAttribute("aria-activedescendant")
    if (multiple) {
      await first.press("Tab")
      await expect(second).toBeFocused()
      await second.press("Shift+Tab")
      await expect(first).toBeFocused()
    }
    await first.press("Escape")
    await expect(first).toBeFocused()
    await first.press("ArrowDown")
    await expect(input).toBeFocused()
    await expect(cell.getByRole("row", { selected: true })).toContainText("SUP-014")
    await input.press(shortcut)
    await expect(first).toBeFocused()
    await first.press("Shift+Tab")
    await expect(input).toBeFocused()
  })
}

async function tapAtCenter(page: Page, locator: Locator) {
  const point = await locator.evaluate(node => {
    const rect = node.getBoundingClientRect()
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2
    return { x, y, visible: rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight,
      hit: node.contains(document.elementFromPoint(x, y)) }
  })
  expect(point).toMatchObject({ visible: true, hit: true })
  await page.touchscreen.tap(point.x, point.y)
}

const phoneCases = (["Pixel 5", "iPhone 13"] as const).flatMap(device =>
  (["ltr", "rtl"] as const).map(direction => ({ device, direction })))

for (const { device, direction } of phoneCases)
test(`Input Table Suggest phone controls hit on first touch and restore focus (${device}, ${direction})`, async ({ browser }) => {
  const page = await browser.newPage({ ...devices[device], deviceScaleFactor: 1 })
  try {
    const { demo, input, receipt } = await supplierField(page, direction)
    const scroll = await page.evaluate(() => scrollY)
    await tapAtCenter(page, input)
    const dialog = demo.getByRole("dialog", { name: "Available Values" })
    const editor = dialog.getByRole("textbox", { name: "Supplier" })
    await expect(editor).toBeFocused()
    await expect.poll(() => dialog.evaluate(node => {
      const rect = node.getBoundingClientRect()
      return [rect.left, rect.top, rect.right - innerWidth, rect.bottom - innerHeight, scrollY]
    })).toEqual([0, 0, 0, 0, scroll])
    await expect(dialog).toHaveCSS("direction", direction)
    await expect(dialog.getByRole("region", { name: "Header" })).toBeVisible()
    await expect(dialog.getByRole("region", { name: "Content" })).toBeVisible()
    await expect(dialog.getByRole("region", { name: "Footer" })).toBeVisible()
    await expect(dialog.getByRole("button", { name: "OK" })).toHaveAccessibleDescription("Default Action")
    await editor.fill("Shanghai")
    const grid = dialog.getByRole("grid")
    await expect(grid.getByRole("gridcell", { name: /Shanghai/ })).toBeVisible()
    await expect(editor).toHaveAttribute("aria-controls", (await grid.getAttribute("id"))!)
    await tapAtCenter(page, dialog.getByRole("button", { name: "Cancel" }))
    await expect(dialog).toHaveCount(0)
    await expect(input).toBeFocused()
    await expect(input).toHaveValue("")
    await tapAtCenter(page, input)
    await expect(editor).toBeFocused()
    await editor.fill("Shanghai")
    await editor.press("ArrowDown")
    const selected = dialog.getByRole("row", { selected: true })
    await expect(selected).toContainText("SUP-052")
    await expect(editor).toHaveAttribute("aria-activedescendant", (await selected.getAttribute("id"))!)
    await expect(dialog.locator('[role="status"][aria-live="polite"]')).toContainText("Shanghai")
    await tapAtCenter(page, dialog.getByRole("button", { name: "OK" }))
    await expect(dialog).toHaveCount(0)
    await expect(input).toBeFocused()
    await expect(input).toHaveValue("Northwind")
    await expect(receipt).toHaveText("SUP-052")
  } finally {
    await page.close()
  }
})

const fontDirectory = "node_modules/@sap-theming/theming-base-content/content/Base/baseLib/baseTheme/fonts"
const referenceOrigin = `http://localhost:${Number(process.env.SAPUI5_PORT ?? 4174)}`

async function capturePhoneSuggestions(page: Page, url: string, reference: boolean) {
  const externalRequests: string[] = []
  await page.route("**/*", route => {
    const request = new URL(route.request().url())
    if (["127.0.0.1", "localhost", "[::1]"].includes(request.hostname)) return route.continue()
    if (!reference && request.hostname === "cdn.jsdelivr.net" && /\/fonts\/72-[\w-]+\.woff2$/.test(request.pathname)) {
      return route.fulfill({ path: join(fontDirectory, basename(request.pathname)), contentType: "font/woff2",
        headers: { "access-control-allow-origin": "*" } })
    }
    externalRequests.push(request.href)
    return route.abort()
  })
  await page.goto(url)
  await page.waitForSelector("html[data-ready=true]")
  if (reference) expect(await page.evaluate(() => (window as any).sap.ui.version)).toBe("1.154.0")
  const field = page.locator('[data-fixture="input-table-suggest-default"]').getByRole("textbox", { name: "Supplier", exact: true })
  await tapAtCenter(page, field)
  const dialog = page.getByRole("dialog")
  const editor = dialog.getByRole("textbox")
  if (reference) {
    await expect(editor).toBeVisible()
    await tapAtCenter(page, editor)
  }
  await expect(editor).toBeFocused()
  await editor.fill("Nor")
  const grid = dialog.getByRole("grid")
  await expect(grid.getByRole("row")).toHaveCount(4)
  await expect(grid.getByRole("gridcell", { name: /City\s*:\s*Shanghai/ })).toBeVisible()
  const viewport = page.viewportSize()!
  await expect.poll(() => dialog.boundingBox()).toEqual({ x: 0, y: 0, ...viewport })
  expect(await page.evaluate(() => [innerWidth, innerHeight, scrollX, scrollY, devicePixelRatio]))
    .toEqual([viewport.width, viewport.height, 0, 0, 1])
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready
    return Array.from(document.fonts).filter(face => face.status === "loaded").map(face => face.family)
  })
  expect(fonts).toContain("72")
  const gridTop = await grid.evaluate(node => node.getBoundingClientRect().top)
  const screenshot = await page.screenshot({ animations: "disabled", caret: "hide" })
  expect(externalRequests).toEqual([])
  return { screenshot, gridTop }
}

for (const theme of ["sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"]) {
  for (const density of ["compact", "cozy"]) test(`Input Table Suggest phone full viewport matches SAPUI5 ${theme} ${density}`, async ({ browser, baseURL }, info) => {
    test.setTimeout(120_000)
    for (const { device, direction } of phoneCases) {
      const context = await browser.newContext({ ...devices[device], deviceScaleFactor: 1 })
      try {
        const query = `?only=input-table-suggest-default&theme=${theme}&density=${density}&dir=${direction}&suggestion-state=phone`
        const native = await capturePhoneSuggestions(await context.newPage(), `${referenceOrigin}/index.html${query}`, true)
        const react = await capturePhoneSuggestions(await context.newPage(), `${baseURL}/index.html${query}&fixtures-sapui5`, false)
        const a = PNG.sync.read(react.screenshot), b = PNG.sync.read(native.screenshot)
        const id = `${device} ${direction}`
        expect([a.width, a.height], id).toEqual([b.width, b.height])
        expect.soft(react.gridTop, `${id} grid top`).toEqual(native.gridTop)
        const diff = new PNG({ width: a.width, height: a.height })
        const ratio = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 }) / (a.width * a.height)
        if (ratio > 0.02) for (const [side, body] of [["Petalo", react.screenshot], ["OpenUI5", native.screenshot], ["Difference", PNG.sync.write(diff)]] as const) {
          await info.attach(`${id} ${side}`, { body, contentType: "image/png" })
        }
        expect.soft(ratio, id).toBeLessThanOrEqual(0.02)
      } finally {
        await context.close()
      }
    }
  })
}
