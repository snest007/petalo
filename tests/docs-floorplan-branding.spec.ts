import { expect, test, type FrameLocator } from "@playwright/test"

async function expectPetaloBranding(frame: FrameLocator, markSrc: string) {
  const branding = frame.getByRole("link", { name: "Corporate Portal", exact: true })
  await expect(branding).toHaveAttribute("href", "#")
  const logo = branding.locator("img")
  await expect(logo).toHaveAttribute("src", markSrc)
  await expect(logo).toHaveAttribute("alt", "")
  await expect(logo).toBeVisible()
  await expect.poll(() => logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  await expect(branding.getByRole("img")).toHaveCount(0)
}

for (const title of ["App Shell", "Launchpad"]) {
  test(`${title} uses the Docs brand in both floorplan previews`, async ({ page }) => {
    await page.goto("/")
    const markSrc = await page.locator(".docs-home-header .docs-mark").getAttribute("src")
    expect(markSrc).toMatch(/\/petalo-mark\.svg$/)

    await page.getByRole("tab", { name: title, exact: true }).click()
    const preview = page.frameLocator(`iframe[title="${title} floorplan preview"]`)
    await expectPetaloBranding(preview, markSrc!)

    await page.getByRole("link", { name: "Floorplans", exact: true }).first().click()
    const card = page.locator(".docs-floorplan-card").filter({ has: page.getByRole("heading", { name: title, exact: true }) })
    await card.getByText("Show interactive preview", { exact: true }).click()
    await card.getByRole("button", { name: "Mobile", exact: true }).click()
    await expectPetaloBranding(preview, markSrc!)
  })
}
