import { expect, test } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  await page.goto(`/index.html#/checkbox`)
  await page.waitForSelector("html[data-ready=true]")
})

test("checkbox: role, name, Space and Enter toggle", async ({ page }) => {
  const cb = page.locator("#notify-email")
  await expect(cb).toHaveRole("checkbox")
  await expect(cb).toHaveAccessibleName("Email")
  await expect(cb).toHaveAttribute("aria-checked", "true")
  await cb.focus()
  await page.keyboard.press("Space")
  await expect(cb).toHaveAttribute("aria-checked", "false")
  await page.keyboard.press("Enter")
  await expect(cb).toHaveAttribute("aria-checked", "true")
  await page.locator("#notify-sms").getByText("SMS").click() // the label is part of the control
  await expect(page.locator("#notify-sms")).toHaveAttribute("aria-checked", "true")
})

test("checkbox: indeterminate is announced as mixed and becomes checked", async ({ page }) => {
  const all = page.locator("#notify-all")
  await expect(all).toHaveAttribute("aria-checked", "mixed")
  await all.focus()
  await page.keyboard.press("Space")
  await expect(all).toHaveAttribute("aria-checked", "true")
  for (const k of ["email", "sms", "push"]) await expect(page.locator(`#notify-${k}`)).toHaveAttribute("aria-checked", "true")
})

test("checkbox: read-only stays focusable but can't change", async ({ page }) => {
  const ro = page.locator("#cb-readonly")
  await expect(ro).toHaveAttribute("aria-readonly", "true")
  await ro.focus()
  await expect(ro).toBeFocused()
  await page.keyboard.press("Space")
  await page.keyboard.press("Enter")
  await ro.click()
  await expect(ro).toHaveAttribute("aria-checked", "true")
})

test("checkbox: disabled is skipped and value state is described", async ({ page }) => {
  await expect(page.locator("#cb-disabled")).toBeDisabled()
  await expect(page.locator("#cb-disabled")).toHaveAccessibleName("Disabled")
  const terms = page.locator("#terms")
  await expect(terms).toHaveAttribute("aria-required", "true")
  await expect(terms).toHaveAccessibleDescription("Warning issued")
})

test("checkbox: focus ring only for keyboard", async ({ page }) => {
  const cb = page.locator("#notify-push")
  await cb.click()
  expect(await cb.evaluate((el) => getComputedStyle(el, "::before").content)).toBe("none")
  await page.keyboard.press("Shift+Tab")
  await page.keyboard.press("Tab")
  await expect(cb).toBeFocused()
  expect(await cb.evaluate((el) => getComputedStyle(el, "::before").content)).not.toBe("none")
})

test("checkbox: explicit and referenced names reach the owning checkbox", async ({ page }) => {
  for (const [id, name] of [["checkbox", "Checkbox"], ["checkbox-name-ref", "Checkbox from reference"]]) {
    await page.goto(`/index.html?fixtures&only=${id}`)
    await page.waitForSelector("html[data-ready=true]")
    await expect(page.locator(`[data-fixture="${id}"]`).getByRole("checkbox")).toHaveAccessibleName(name)
  }
})

for (const locale of ["de-DE", "zh-CN", "ar-EG"]) {
  test(`checkbox: ${locale} native required validity and state description`, async ({ page, context }) => {
    const native = await context.newPage()
    const dir = locale === "ar-EG" ? "rtl" : "ltr"
    const fixture = "checkbox-required-form"
    const query = `?fixtures&only=${fixture}&locale=${locale}&dir=${dir}`
    await Promise.all([page.goto(`/index.html${query}`), native.goto(`/ui5.html${query}`)])
    await Promise.all([page.waitForSelector("html[data-ready=true]"), native.waitForSelector("html[data-ready=true]")])
    const form = page.locator(`[data-fixture="${fixture}"] form`)
    const checkbox = form.getByRole("checkbox")
    const input = form.locator("input")
    const ui5 = native.locator("ui5-checkbox")
    await expect(checkbox).toHaveAttribute("aria-required", "true")
    await expect(input).toHaveJSProperty("validationMessage", await ui5.evaluate(el => (el as HTMLElement & { formValidityMessage: string }).formValidityMessage))
    await checkbox.focus()
    await expect(checkbox).toBeFocused()
    await checkbox.press("Space")
    await expect(checkbox).toHaveAttribute("aria-checked", "true")
    await expect(input).toHaveJSProperty("validationMessage", "")
    expect(await form.evaluate(el => new FormData(el as HTMLFormElement).get("terms"))).toBe("on")

    const state = query.replace(fixture, "checkbox-critical-checked")
    await Promise.all([page.goto(`/index.html${state}`), native.goto(`/ui5.html${state}`)])
    await Promise.all([page.waitForSelector("html[data-ready=true]"), native.waitForSelector("html[data-ready=true]")])
    const message = await native.locator("ui5-checkbox .ui5-hidden-text").textContent()
    expect(message).toBeTruthy()
    await expect(page.locator('[data-fixture="checkbox-critical-checked"]').getByRole("checkbox")).toHaveAccessibleDescription(message!)
  })
}

test("checkbox: Shift+Enter matches UI5 without toggling", async ({ page, context }) => {
  const native = await context.newPage()
  const fixture = "checkbox-required-form"
  const query = `?fixtures&only=${fixture}`
  await Promise.all([page.goto(`/index.html${query}`), native.goto(`/ui5.html${query}`)])
  for (const tab of [native, page]) {
    await tab.waitForSelector("html[data-ready=true]")
    const control = tab.locator(`[data-fixture="${fixture}"]`).getByRole("checkbox").first()
    await control.focus()
    await expect(control).toBeFocused()
    await expect(control).toHaveAttribute("aria-checked", "false")
    await tab.keyboard.press("Shift+Enter")
    await expect(control).toHaveAttribute("aria-checked", "false", { timeout: 800 })
    await expect(control).toBeFocused()
    await tab.keyboard.press("Space")
    await expect(control).toHaveAttribute("aria-checked", "true")
    await tab.keyboard.press("Enter")
    await expect(control).toHaveAttribute("aria-checked", "false")
  }
})
