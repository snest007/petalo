import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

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
  })
}

test("Input Table Suggest phone keeps one editing field in the dialog and restores focus on cancel", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
  await page.addInitScript(() => {
    new MutationObserver((_, observer) => {
      if (!document.documentElement) return
      document.documentElement.dataset.fioriDevice = "phone"
      observer.disconnect()
    }).observe(document, { childList: true, subtree: true })
  })
  try {
    const { demo, input, receipt } = await supplierField(page)
    await input.tap()
    const dialog = demo.getByRole("dialog", { name: "Available Values" })
    const editor = dialog.getByRole("textbox", { name: "Supplier" })
    await expect(editor).toBeFocused()
    await editor.fill("Shanghai")
    await expect(dialog.getByRole("gridcell", { name: /Shanghai/ })).toBeVisible()
    await dialog.getByRole("button", { name: "Cancel" }).tap()
    await expect(dialog).toHaveCount(0)
    await expect(input).toBeFocused()
    await expect(input).toHaveValue("")
    await input.tap()
    await expect(editor).toBeFocused()
    await editor.fill("Shanghai")
    await dialog.getByRole("gridcell", { name: /Shanghai/ }).tap()
    await expect(dialog).toHaveCount(0)
    await expect(input).toHaveValue("Northwind")
    await expect(receipt).toHaveText("SUP-052")
  } finally {
    await page.close()
  }
})
