import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

async function openFormFixture(page: Page, side: "react" | "native", id: string, options = "") {
  await page.goto(`/${side === "native" ? "ui5" : "index"}.html?fixtures&only=${id}${options}`)
  await expect(page.locator("html")).toHaveAttribute("data-ready", "true")
  return page.locator(`[data-fixture="${id}"]`)
}

test.describe("paired Form acceptance", () => {
  for (const dir of ["ltr", "rtl"] as const) {
    test(`form: ${dir} required label focuses the field and Tab follows group order`, async ({ page }) => {
      const reference = await page.context().newPage()
      const order = ["Name", "Street", "City", "Phone", "Email"]
      for (const [side, fixturePage] of [["react", page], ["native", reference]] as const) {
        const cell = await openFormFixture(fixturePage, side, "form-edit", `&dir=${dir}`)
        const region = cell.getByRole("region", { name: "Supplier" })
        const address = region.getByRole("form", { name: "Address" })
        const contact = region.getByRole("form", { name: "Contact" })
        // The HTML controls are light-DOM siblings of UI5's shadow group host.
        // Scope via the fixture; the tree test checks their AX group ownership.
        const first = cell.getByRole("textbox", { name: "Name", exact: true })
        await expect(first).toHaveAttribute("required", "")
        await cell.getByText("Name", { exact: true }).click()
        await expect(first).toBeFocused()
        for (const name of order.slice(1)) {
          await fixturePage.keyboard.press("Tab")
          await expect(cell.getByRole("textbox", { name, exact: true })).toBeFocused()
        }
        await fixturePage.keyboard.press("Shift+Tab")
        await expect(cell.getByRole("textbox", { name: "Phone" })).toBeFocused()
        const [a, b] = await Promise.all([address.boundingBox(), contact.boundingBox()])
        expect(a).not.toBeNull()
        expect(b).not.toBeNull()
        expect(a!.x < b!.x).toBe(dir === "ltr")
      }
      expect((await new AxeBuilder({ page }).include('[data-fixture="form-edit"]').analyze()).violations).toEqual([])
    })
  }

  test("form: explicit names and external references reach the native owning elements", async ({ page }) => {
    const reference = await page.context().newPage()
    for (const [side, fixturePage] of [["react", page], ["native", reference]] as const) {
      const cell = await openFormFixture(fixturePage, side, "form-name-refs")
      const root = cell.getByRole("region", { name: "Vendor record" })
      await expect(root.getByRole("heading", { name: "Supplier" })).toBeVisible()
      await expect(root.locator("dl").first()).toHaveAccessibleName("Warehouse")
      await expect(root.locator("dl").last()).toHaveAccessibleName("Supplier contact")
    }
    await page.locator("#form-fx-root-label").evaluate((label) => { label.textContent = "Updated vendor record" })
    await expect(page.getByRole("region", { name: "Updated vendor record" })).toBeVisible()
  })

  test("form: explicitly named wrapper roles keep their ARIA channels", async ({ page }) => {
    const cell = await openFormFixture(page, "react", "form-name-refs", "&form-explicit-roles")
    const search = cell.getByRole("search", { name: "Supplier search" })
    await expect(search).toHaveAccessibleDescription("Use the fields to find a supplier")
    const group = search.getByRole("group", { name: "Warehouse" })
    await expect(group).toHaveAccessibleDescription("Use the fields to find a supplier")
    const region = search.getByRole("region", { name: "Supplier" })
    await expect(region.locator("dl").first()).toHaveAccessibleName("Address")
  })

  for (const [locale, direction, rootName, groupName] of [
    ["de-DE", "ltr", "Formular", "Gruppe"],
    ["zh-CN", "ltr", "表单", "组"],
    ["ar-EG", "rtl", "النموذج", "المجموعة"],
  ] as const) {
    test(`form: ${locale} fallback names match UI5 and text overrides win`, async ({ page }) => {
      const reference = await page.context().newPage()
      for (const [side, fixturePage] of [["react", page], ["native", reference]] as const) {
        const options = `&locale=${locale}&dir=${direction}`
        const cell = await openFormFixture(fixturePage, side, "form-unnamed-groups", options)
        const root = cell.getByRole("region", { name: rootName })
        await expect(root.locator("dl").first()).toHaveAccessibleName(`${groupName} 1`)
        await expect(root.locator("dl").last()).toHaveAccessibleName(`${groupName} 2`)
        const custom = await openFormFixture(fixturePage, side, "form-custom-texts", options)
        const customRoot = custom.getByRole("region", { name: "Vendor details" })
        await expect(customRoot.locator("dl").first()).toHaveAccessibleName("Section 1")
        await expect(customRoot.locator("dl").last()).toHaveAccessibleName("Section 2")
      }
    })
  }
})


test.describe("Form and ObjectStatus demos", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/index.html#/all`)
    await page.waitForSelector("html[data-ready=true]")
  })

  test("form: display mode is a definition list inside a labelled region", async ({ page }) => {
    const form = page.locator("#form-demo")
    await expect(form.getByRole("region", { name: "Supplier" })).toBeVisible()
    await expect(form.locator("dl")).toHaveCount(2)
    await expect(form.locator("dl").first()).toHaveAccessibleName("Address")
    await expect(form.locator("dt").first()).toHaveText("Name:")
    await expect(form.locator("dd").first()).toHaveText("Red Point Stores")
    // Group titles are headings (H3 under the form's H2).
    await expect(form.getByRole("heading", { level: 2, name: "Supplier" })).toBeVisible()
    await expect(form.getByRole("heading", { level: 3, name: "Contact" })).toBeVisible()
  })

  test("form: edit mode uses form groups and labelled inputs", async ({ page }) => {
    await page.locator("#form-demo-toggle").click()
    const form = page.locator("#form-demo")
    await expect(form.locator("dl")).toHaveCount(0)
    await expect(form.getByRole("form", { name: "Address" })).toBeVisible()
    await form.getByLabel("City").fill("Berlin")
    await page.locator("#form-demo-toggle").click()
    await expect(form.locator("dd").nth(2)).toHaveText("Berlin")
  })

  test("form: responsive columns and label placement follow the form width", async ({ page }) => {
    const form = page.locator("#form-demo")
    const columns = form.locator(".fiori-form__column")
    const layout = async () => {
      const [a, b] = await columns.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()))
      const label = (await form.locator("dt").first().boundingBox())!
      const value = (await form.locator("dd").first().boundingBox())!
      return { sideBySide: Math.abs(a.y - b.y) < 1, labelBeside: label.x + label.width <= value.x + 1 }
    }
    // M range (≥ 600px): 2 columns ("M2"), label beside its field ("M4").
    await form.evaluate((e) => (e.style.width = "700px"))
    expect(await layout()).toEqual({ sideBySide: true, labelBeside: true })
    // S range: 1 column, label above ("S12").
    await form.evaluate((e) => (e.style.width = "500px"))
    expect(await layout()).toEqual({ sideBySide: false, labelBeside: false })
  })

  test("object-status: states are announced; active status is a button", async ({ page }) => {
    const demo = page.locator("#object-status-demo")
    const status = demo.locator("[data-slot=object-status]").first()
    await expect(status).toContainText("Status:")
    await expect(status.locator(".sr-only")).toHaveText(["Object Status", "Entry successfully validated"])
    const active = demo.getByRole("button", { name: "3 Issues Invalid entry" })
    await expect(active).toHaveAttribute("id", "object-status-demo-active")
    const presses = demo.locator("#object-status-demo-presses")
    await active.click()
    await expect(presses).toHaveText("Pressed 1 times")
    await active.press("Enter")
    await expect(presses).toHaveText("Pressed 2 times")
    await active.press("Space")
    await expect(presses).toHaveText("Pressed 3 times")
    await expect(demo.getByRole("link", { name: "Robotech (234242343)" })).toBeVisible()
  })
})
