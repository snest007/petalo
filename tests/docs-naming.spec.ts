import { expect, test, type Page } from "@playwright/test"

const floorplan = "flexible-column-layout-floorplan"

test("component search recognizes UI5 terminology and opens the existing Tab Bar route", async ({ page }) => {
  await page.goto("/#/filter-bar")
  await expect(page.getByRole("heading", { name: "Filter Bar", level: 1 })).toBeVisible()
  await expect(page.locator(".docs-trail")).toContainText("Filter Bar")
  await expect(page.locator('#docs-navigation a[href="#/navigation-menu"]')).toHaveText("Navigation Menu")
  await page.keyboard.press("Control+k")
  const search = page.getByRole("combobox", { name: "Search documentation" })
  await expect(search).toBeFocused()
  await search.fill("IconTabBar")
  await expect(page.getByRole("option", { name: "Tab Bar Navigation" })).toBeVisible()
  await search.press("Enter")
  await expect(page).toHaveURL(/#\/tabs$/)
  await expect(page.getByRole("heading", { name: "Tab Bar", level: 1 })).toBeVisible()
  await expect(page.getByText(/known as Icon Tab Bar in SAPUI5/)).toBeVisible()
})

test("legacy floorplan URL and install search resolve to one canonical floorplan", async ({ page }) => {
  await page.goto("/#/master-detail")
  await expect(page.getByRole("heading", { name: "Flexible Column Layout", level: 1 })).toBeVisible()
  await expect(page.locator(".docs-trail").getByRole("link", { name: "Floorplans" })).toBeVisible()
  await expect(page.locator("#docs-navigation a[href='#/master-detail']")).toHaveCount(0)
  await expect(page.locator(`#docs-navigation a[href='#/${floorplan}']`)).toHaveCount(1)
  await page.keyboard.press("Control+k")
  const search = page.getByRole("combobox", { name: "Search documentation" })
  await search.fill("@petalo/master-detail")
  await expect(page.getByRole("option")).toHaveCount(1)
  await expect(page.getByRole("option")).toHaveText("Flexible Column LayoutFloorplans")
  await search.press("Enter")
  await expect(page).toHaveURL(new RegExp(`#/${floorplan}$`))

  await page.goto("/block.html?name=master-detail")
  await expect(page).toHaveTitle("Flexible Column Layout · Petalo")
  await expect(page.getByRole("region", { name: "Products", exact: true })).toBeVisible()
})

async function openHomeSearch(page: Page) {
  await page.goto("/#/")
  await expect(page.locator("html[data-ready=true]")).toBeAttached()
  await page.keyboard.press("Control+k")
  const search = page.getByRole("combobox", { name: "Search documentation" })
  await expect(search).toBeFocused()
  return search
}

for (const width of [1440, 390]) {
  test.describe(`catalog search and floorplan titles at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 }, isMobile: width === 390, hasTouch: width === 390 })

    for (const [query, result, route] of [
      ["Tabs (IconTabBar)", "Tab Bar Navigation", "tabs"],
      ["Master-Detail (Flexible Column Layout)", "Flexible Column Layout Floorplans", floorplan],
      ["ObjectPage", "Object Page Layout", "object-page"],
      ["@petalo/flexible-column-layout", "Flexible Column Layout Layout", "flexible-column-layout"],
      [`@petalo/${floorplan}`, "Flexible Column Layout Floorplans", floorplan],
      ["@petalo/master-detail", "Flexible Column Layout Floorplans", floorplan],
      ["@petalo/object-page", "Object Page Layout", "object-page"],
      ["@petalo/object-page-floorplan", "Object Page Floorplans", "object-page-floorplan"],
      ["@petalo/table", "Table Data", "table"],
      ["@petalo/icons", "SAP Horizon icons Pages", "icons"],
    ] as const) {
      test(`${query} selects and opens the expected item`, async ({ page }) => {
        const search = await openHomeSearch(page)
        await search.fill(query)
        await expect(page.getByRole("option")).toHaveCount(1)
        const option = page.getByRole("option", { name: result, exact: true, selected: true })
        await expect(option).toBeVisible()
        await expect(search).toHaveAttribute("aria-activedescendant", (await option.getAttribute("id"))!)
        await search.press("Enter")
        await expect(page).toHaveURL(new RegExp(`#/${route}$`))
      })
    }

    test("namespaced search offers prefixes as the install name is typed", async ({ page }) => {
      const search = await openHomeSearch(page)
      await search.pressSequentially("@petalo")
      await expect(page.getByRole("option").first()).toBeVisible()
      await search.pressSequentially("/flexible-column-lay")
      await expect(page.getByRole("option")).toHaveCount(2)
      await search.pressSequentially("out")
      await expect(page.getByRole("option")).toHaveCount(1)
      await expect(page.getByRole("option", { name: "Flexible Column Layout Layout", selected: true })).toBeVisible()
      await search.pressSequentially("-f")
      await expect(page.getByRole("option")).toHaveCount(1)
      await expect(page.getByRole("option", { name: "Flexible Column Layout Floorplans", selected: true })).toBeVisible()
      await search.pressSequentially("loorplan")
      await search.press("Enter")
      await expect(page).toHaveURL(new RegExp(`#/${floorplan}$`))
    })

    test("Object Page offers the component and floorplan by category", async ({ page }) => {
      const search = await openHomeSearch(page)
      await search.fill("Object Page")
      const block = page.getByRole("option", { name: "Object Page Floorplans", exact: true })
      const component = page.getByRole("option", { name: "Object Page Layout", exact: true })
      await expect(block).toBeVisible()
      await expect(component).toBeVisible()
      await expect(block).toHaveAttribute("aria-selected", "true")
      await search.press("ArrowDown")
      await expect(component).toHaveAttribute("aria-selected", "true")
      await search.press("Enter")
      await expect(page).toHaveURL(/#\/object-page$/)
    })

    for (const [name, title] of [["wizard-page", "Wizard Floorplan"], ["empty-states", "Empty States"]]) {
      test(`${title} is consistent on home, the directory and detail`, async ({ page }) => {
        await page.goto("/#/")
        const tab = page.getByRole("tab", { name: title, exact: true })
        await expect(tab).toBeVisible()
        await tab.click()
        await expect(page.getByRole("tabpanel").getByText(title, { exact: true })).toBeVisible()
        await page.goto("/#/floorplans")
        const card = page.locator(".docs-floorplan-card").filter({ has: page.getByRole("heading", { name: title, exact: true }) })
        await expect(card).toHaveCount(1)
        const link = card.getByRole("link", { name: `View ${title} docs` })
        await expect(link).toHaveAttribute("href", `#/${name}`)
        await link.click()
        await expect(page.locator(`main[data-docs-route="${name}"] h1`)).toHaveText(title)
        await expect(page.locator(".docs-trail")).toContainText(title)
      })
    }
  })
}
