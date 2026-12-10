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
