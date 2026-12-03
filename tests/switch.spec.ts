import { expect, test } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  await page.goto(`/index.html#/switch`)
  await page.waitForSelector("html[data-ready=true]")
})

test("switch: role and name from its label; Space and Enter toggle", async ({ page }) => {
  const sw = page.getByRole("switch", { name: "Sync" })
  await expect(sw).toHaveAttribute("aria-checked", "false")
  await sw.focus()
  await page.keyboard.press("Space")
  await expect(sw).toHaveAttribute("aria-checked", "true")
  await page.keyboard.press("Enter")
  await expect(sw).toHaveAttribute("aria-checked", "false")
  await page.getByText("Wi-Fi", { exact: false }).first().click()
  await expect(page.getByRole("switch", { name: "Wi-Fi" })).toHaveAttribute("aria-checked", "false")
})

test("switch: track texts are not part of the accessible name", async ({ page }) => {
  await expect(page.getByRole("switch", { name: "Sync" })).toHaveAccessibleName("Sync")
})

test("switch: read-only can't toggle and says so", async ({ page }) => {
  const sw = page.getByRole("switch", { name: "Locked" })
  await expect(sw).toHaveAttribute("aria-readonly", "true")
  await expect(sw).toHaveAccessibleDescription("Read Only")
  await sw.focus()
  await page.keyboard.press("Space")
  await page.keyboard.press("Enter")
  await sw.click()
  await expect(sw).toHaveAttribute("aria-checked", "true")
})

test("switch: disabled", async ({ page }) => {
  await expect(page.getByRole("switch", { name: "Disabled" })).toBeDisabled()
})

test("switch: explicit and referenced names reach the owning switch", async ({ page }) => {
  for (const [id, name] of [["switch", "Switch"], ["switch-name-ref", "Switch from reference"]]) {
    await page.goto(`/index.html?fixtures&only=${id}`)
    await page.waitForSelector("html[data-ready=true]")
    await expect(page.locator(`[data-fixture="${id}"]`).getByRole("switch")).toHaveAccessibleName(name)
  }
})

for (const locale of ["de-DE", "zh-CN", "ar-EG"]) {
  test(`switch: ${locale} native required validity and readonly description`, async ({ page, context }) => {
    const native = await context.newPage()
    const dir = locale === "ar-EG" ? "rtl" : "ltr"
    const fixture = "switch-required-form"
    const query = `?fixtures&only=${fixture}&locale=${locale}&dir=${dir}`
    await Promise.all([page.goto(`/index.html${query}`), native.goto(`/ui5.html${query}`)])
    await Promise.all([page.waitForSelector("html[data-ready=true]"), native.waitForSelector("html[data-ready=true]")])
    const form = page.locator(`[data-fixture="${fixture}"] form`)
    const sw = form.getByRole("switch")
    const input = form.locator("input")
    const ui5 = native.locator("ui5-switch")
    await expect(sw).toHaveAttribute("aria-required", "true")
    await expect(input).toHaveJSProperty("validationMessage", await ui5.evaluate(el => (el as HTMLElement & { formValidityMessage: string }).formValidityMessage))
    await sw.focus()
    await expect(sw).toBeFocused()
    await sw.press("Enter")
    await expect(sw).toHaveAttribute("aria-checked", "true")
    await expect(input).toHaveJSProperty("validationMessage", "")
    expect(await form.evaluate(el => new FormData(el as HTMLFormElement).get("sync"))).toBe("on")

    const state = query.replace(fixture, "switch-readonly")
    await Promise.all([page.goto(`/index.html${state}`), native.goto(`/ui5.html${state}`)])
    await Promise.all([page.waitForSelector("html[data-ready=true]"), native.waitForSelector("html[data-ready=true]")])
    const message = await native.locator("ui5-switch .ui5-switch-text--readonly").textContent()
    expect(message).toBeTruthy()
    await expect(page.locator('[data-fixture="switch-readonly"]').getByRole("switch")).toHaveAccessibleDescription(message!)
  })
}

test("switch: suppresses only the localized duplicate track labels", async ({ page }) => {
  for (const [id, locale, hidden] of [["switch-text", "en", true], ["switch-custom-track", "en", false], ["switch-duplicate-de", "de-DE", true]] as const) {
    await page.goto(`/index.html?fixtures&only=${id}&locale=${locale}`)
    await page.waitForSelector("html[data-ready=true]")
    const switchControl = page.locator(`[data-fixture="${id}"]`).getByRole("switch")
    const track = switchControl.locator(".fiori-switch__text--off")
    if (hidden) await expect(track).toHaveAttribute("aria-hidden", "true")
    else await expect(track).not.toHaveAttribute("aria-hidden")
    await expect(switchControl).toHaveAccessibleName("Switch")
  }
})

test("switch: Escape during held Space matches UI5 without toggling", async ({ page, context }) => {
  const native = await context.newPage()
  const fixture = "switch-required-form"
  const query = `?fixtures&only=${fixture}`
  await Promise.all([page.goto(`/index.html${query}`), native.goto(`/ui5.html${query}`)])
  for (const tab of [native, page]) {
    await tab.waitForSelector("html[data-ready=true]")
    const control = tab.locator(`[data-fixture="${fixture}"]`).getByRole("switch").first()
    await control.focus()
    await expect(control).toBeFocused()
    await expect(control).toHaveAttribute("aria-checked", "false")
    await tab.keyboard.down("Space")
    await expect(control).toHaveAttribute("aria-checked", "false")
    await tab.keyboard.press("Escape")
    await tab.keyboard.up("Space")
    await expect(control).toHaveAttribute("aria-checked", "false", { timeout: 800 })
    await expect(control).toBeFocused()
    await tab.keyboard.press("Space")
    await expect(control).toHaveAttribute("aria-checked", "true")
    await tab.keyboard.press("Enter")
    await expect(control).toHaveAttribute("aria-checked", "false")
  }
})
