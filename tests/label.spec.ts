import { expect, test } from "@playwright/test"

test("label: custom host retains the owned field association and hidden colon/required marker", async ({ page, browser }) => {
  const reference = await browser.newPage()
  try {
    for (const [current, native] of [[page, false], [reference, true]] as const) {
      await current.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=label-custom-host`)
      await current.waitForSelector("html[data-ready=true]")
      const holder = current.locator('[data-fixture="label-custom-host"]')
      const input = holder.getByRole("textbox", { name: "Company name", exact: true })
      await expect.poll(() => input.evaluate((node) => node.matches(":required") || node.getAttribute("aria-required") === "true")).toBe(true)
      const label = holder.locator(native ? "ui5-label" : '[data-custom-host="label"]')
      await expect(label).toHaveAttribute("for", "label-custom-host-input")
      await expect(label).not.toHaveAttribute("tabindex")
      await label.click()
      await expect(input).toBeFocused()
      await expect(input).toHaveAccessibleName("Company name")
    }
  } finally { await reference.close() }
})

for (const [locale, dir, colon] of [["de-DE", "ltr", ":"], ["zh-CN", "ltr", "："], ["ar-EG", "rtl", ":"]]) {
  test(`label: the localized colon is visible and stays out of the linked field name in ${locale}`, async ({ page, browser }) => {
    const reference = await browser.newPage()
    try {
      for (const [current, native] of [[page, false], [reference, true]] as const) {
        await current.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=label-custom-host&locale=${locale}&dir=${dir}`)
        await current.waitForSelector("html[data-ready=true]")
        const holder = current.locator('[data-fixture="label-custom-host"]')
        const marker = holder.locator(native ? "ui5-label [data-ui5-colon]" : '[data-slot="label"] [aria-hidden="true"]')
        await expect(marker).toHaveAttribute("aria-hidden", "true")
        if (native) {
          await expect(marker).toHaveAttribute("data-ui5-colon", colon)
          await expect.poll(() => marker.evaluate(node => getComputedStyle(node, "::before").content)).toBe(JSON.stringify(colon))
        } else {
          await expect(marker).toHaveText(`${colon}*`)
        }
        await expect(holder.getByRole("textbox")).toHaveAccessibleName("Company name")
      }
    } finally { await reference.close() }
  })
}
