import { expect, test, type Page } from "@playwright/test"

const floorplan = "flexible-column-layout-floorplan"

test("search keeps one focus ring and distinguishes a category from its first component", async ({ page }) => {
  await page.goto("/#/button")
  const trigger = page.getByRole("button", { name: "Search documentation" })
  await trigger.click()
  const dialog = page.getByRole("dialog", { name: "Search documentation" })
  const input = dialog.getByRole("combobox")
  await expect(input).toBeFocused()
  await expect(input).toHaveCSS("outline-style", "none")
  await expect(dialog.locator(".docs-search-field")).toHaveCSS("outline-style", "solid")
  const options = dialog.getByRole("option")
  await expect(options).toHaveCount(12)
  await expect(input).toHaveAttribute("aria-activedescendant", (await options.first().getAttribute("id"))!)

  // Both rows lead to #/button. Using the route as the value would select both.
  await input.fill("button")
  const selected = dialog.getByRole("option", { selected: true })
  await expect(selected).toHaveText("ActionsComponent category")
  await input.press("ArrowDown")
  await expect(selected).toHaveText("ButtonActions")
  await expect(input).toHaveAttribute("aria-activedescendant", (await options.nth(1).getAttribute("id"))!)
  await input.press("Escape")
  await expect(trigger).toBeFocused()
  await page.keyboard.press("Meta+k")
  await expect(input).toBeFocused()
  await expect(input).toHaveValue("")
  await input.press("Tab")
  const close = dialog.getByRole("button", { name: /Close search/ })
  await expect(close).toBeFocused()
  await expect(dialog.locator(".docs-search-field")).toHaveCSS("outline-style", "none")
  await close.press("Enter")
  await expect(trigger).toBeFocused()
  await expect(page).toHaveURL(/#\/button$/)
})

test.describe("search from the mobile navigation drawer", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test("empty results clear selection and tapping the icon opens its filtered page", async ({ page }) => {
    await page.goto("/#/button")
    await page.getByRole("button", { name: "Toggle component navigation" }).tap()
    await page.getByRole("button", { name: "Search documentation" }).tap()
    const dialog = page.getByRole("dialog", { name: "Search documentation" })
    const input = dialog.getByRole("combobox")
    await expect(input).toBeFocused()
    await input.fill("@petalo/")
    await expect(dialog.getByRole("option")).toHaveCount(30)
    await input.press("ArrowUp")
    await expect(dialog.getByRole("option").last()).toHaveAttribute("aria-selected", "true")
    await expect(dialog.getByRole("option").last()).toBeInViewport({ ratio: 1 })
    await input.fill("@petalo/no-such-item")
    await expect(dialog.getByRole("status")).toHaveText("No matches found.")
    await expect(input).not.toHaveAttribute("aria-activedescendant", /.+/)
    await input.press("Enter")
    await expect(input).toBeFocused()
    await input.fill("search")
    await expect(dialog.getByRole("option")).toHaveText(["SearchNavigation", "searchIcons"])
    await dialog.getByRole("option", { name: "search Icons", exact: true }).tap()
    await expect(page).toHaveURL(/#\/icons\?icon=search$/)
    await expect(page.getByLabel("Filter icons")).toHaveValue("search")
  })
})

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
