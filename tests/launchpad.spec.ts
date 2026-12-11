import { expect, test } from "@playwright/test"

// The app-shell block with a real SideNavigation in its slot (the two were built in parallel).
test.beforeEach(async ({ page }) => {
  await page.goto(`/block.html?name=launchpad`)
  await page.waitForSelector("html[data-ready=true]")
})

test("launchpad: the side navigation drives the page", async ({ page }) => {
  const nav = page.locator("[data-slot=launchpad-navigation]")
  const pageTitle = page.locator("[data-slot=launchpad-page] h2")
  await expect(pageTitle).toHaveText("Home")
  await nav.getByText("Products", { exact: true }).click()
  await expect(pageTitle).toHaveText("Products")
  await nav.getByText("Active customers", { exact: true }).click()
  await expect(pageTitle).toHaveText("Active customers")
})

test("launchpad: the shell bar's menu button collapses and expands the side navigation", async ({ page }) => {
  const nav = page.locator("[data-slot=launchpad-navigation] [data-slot=side-navigation]").first()
  const toggle = page.getByRole("button", { name: "Collapse navigation" })
  const expandedWidth = (await nav.boundingBox())!.width
  await toggle.click()
  await expect(page.getByRole("button", { name: "Expand navigation" })).toHaveAttribute("aria-expanded", "false")
  await expect.poll(async () => (await nav.boundingBox())!.width).toBeLessThan(expandedWidth)
  // Collapsed: still navigable (icons), and the page follows.
  await page.locator("[data-slot=launchpad-navigation]").getByRole("menuitemradio", { name: /Home/ }).click()
  await expect(page.locator("[data-slot=launchpad-page] h2")).toHaveText("Home")
  await page.getByRole("button", { name: "Expand navigation" }).click()
  await expect.poll(async () => (await nav.boundingBox())!.width).toBe(expandedWidth)
})

test("launchpad: overflow navigation updates the page at a short viewport height", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 280 })
  await page.getByRole("button", { name: "Collapse navigation" }).click()
  const nav = page.locator("[data-slot=launchpad-navigation]")
  const more = nav.getByRole("menuitem", { name: "More Items", exact: true })
  await expect(more).toBeVisible()
  await more.click()
  const menu = page.getByRole("menu", { name: "Additional Navigation Items", exact: true })
  await menu.getByRole("menuitem", { name: "Sales orders", exact: true }).click()
  await expect(menu).toHaveCount(0)
  await expect(page.locator("[data-slot=launchpad-page] h2")).toHaveText("Sales orders")
  await expect(nav.getByRole("menuitemradio", { name: "Sales orders", exact: true })).toHaveAttribute("aria-checked", "true")
})

test("launchpad: app tiles navigate and the phone menu overlays the full page", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 760 })
  const nav = page.locator("[data-slot=launchpad-navigation]")
  const pageTitle = page.locator("[data-slot=launchpad-page] h2")
  const main = page.getByRole("main")
  const menu = page.getByRole("button", { name: "Expand navigation", exact: true })
  await expect(nav).toBeHidden()
  expect((await main.boundingBox())?.width).toBe(390)
  await main.getByRole("button", { name: "Products", exact: true }).press("Enter")
  await expect(pageTitle).toHaveText("Products")
  await expect(pageTitle).toBeFocused()
  await menu.press("Enter")
  await expect(nav).toBeVisible()
  expect((await nav.boundingBox())?.width).toBe(390)
  await nav.getByText("Home", { exact: true }).click()
  await expect(nav).toBeHidden()
  await expect(pageTitle).toHaveText("Home")
  await expect(menu).toBeFocused()
  await expect(main.getByRole("button", { name: "Products", exact: true })).toBeVisible()
  await page.setViewportSize({ width: 320, height: 760 })
  const [first, second] = await main.getByRole("region", { name: "Business Applications" }).getByRole("button").evaluateAll((items) => items.map((item) => ({
    y: item.getBoundingClientRect().y,
    end: item.getBoundingClientRect().right,
  })))
  expect(first.y).toBe(second.y)
  expect(second.end).toBeLessThanOrEqual(320)
})
