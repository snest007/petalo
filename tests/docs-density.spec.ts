import { expect, test } from "@playwright/test"

test("docs restore the Compact default and explicit Cozy when navigating history", async ({ page }) => {
  await page.goto("/")
  const html = page.locator("html")
  const home = page.locator('main[data-docs-route="home"]')
  await expect(home).toBeVisible()
  await expect(html).toHaveAttribute("data-density", "compact")
  const homeSave = home.locator(".docs-bento-stage").getByRole("button", { name: "Save", exact: true })
  const height = () => homeSave.evaluate((button) => button.getBoundingClientRect().height)
  const compactHeight = await height()

  await home.getByRole("link", { name: "Browse components" }).click()
  const density = page.getByRole("group", { name: "Density" })
  const compact = density.getByRole("button", { name: "Compact" })
  const cozy = density.getByRole("button", { name: "Cozy" })
  await expect(compact).toHaveAttribute("aria-pressed", "true")
  await cozy.click()
  await expect(cozy).toHaveAttribute("aria-pressed", "true")
  await expect(page).toHaveURL(/\?density=cozy#\/button$/)

  await page.goBack()
  await expect(home).toBeVisible()
  await expect(html).toHaveAttribute("data-density", "compact")
  await expect.poll(height).toBe(compactHeight)

  await page.goForward()
  await expect(cozy).toHaveAttribute("aria-pressed", "true")
  await page.reload()
  await expect(cozy).toHaveAttribute("aria-pressed", "true")
  await expect(html).toHaveAttribute("data-density", "cozy")

  const save = page.locator('main[data-docs-route="button"] .docs-example-stage').getByRole("button", { name: "Save", exact: true })
  await expect.poll(() => save.evaluate((button) => button.getBoundingClientRect().height)).toBeGreaterThan(compactHeight)
  await compact.click()
  await expect(compact).toHaveAttribute("aria-pressed", "true")
  await expect(html).toHaveAttribute("data-density", "compact")
  await expect.poll(() => save.evaluate((button) => button.getBoundingClientRect().height)).toBe(compactHeight)
})

test("floorplan iframe and Open full page inherit the Docs display options", async ({ page }) => {
  await page.goto("/?theme=sap_horizon_dark&density=cozy&dir=rtl&locale=ar-EG#/wizard-page")
  const frameHtml = page.frameLocator(".docs-floorplan-frame").locator("html[data-ready=true]")
  const [standalone] = await Promise.all([
    page.waitForEvent("popup"),
    page.getByRole("link", { name: "Open full page" }).click(),
  ])
  for (const html of [frameHtml, standalone.locator("html[data-ready=true]")]) {
    await expect(html).toHaveAttribute("data-theme", "sap_horizon_dark")
    await expect(html).toHaveAttribute("data-density", "cozy")
    await expect(html).toHaveAttribute("dir", "rtl")
    await expect(html).toHaveAttribute("lang", "ar-EG")
  }
})
