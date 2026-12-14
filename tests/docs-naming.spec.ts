import { expect, test } from "@playwright/test"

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
