import { expect, test } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  await page.goto(`/index.html#/radio-group`)
  await page.waitForSelector("html[data-ready=true]")
})

test("radio group: roles, one tab stop on the checked item", async ({ page }) => {
  const group = page.getByRole("radiogroup", { name: "Shipping" })
  const radios = group.getByRole("radio")
  await expect(radios).toHaveCount(4)
  await expect(group.getByRole("radio", { name: "Standard" })).toHaveAttribute("aria-checked", "true")
  await expect(group.getByRole("radio", { name: "Express" })).toHaveAttribute("aria-checked", "false")
  // Roving tabindex: Tab into the group lands on the checked radio, and once the group has been
  // entered only that radio is in the tab order.
  // Tab in from the element right before the group (independent of what else is on the docs page).
  await group.evaluate((g) => {
    const before = document.createElement("button")
    before.id = "before-shipping"
    before.textContent = "before"
    g.before(before)
  })
  await page.locator("#before-shipping").focus()
  await page.keyboard.press("Tab")
  await expect(group.getByRole("radio", { name: "Standard" })).toBeFocused()
  const tabbable = await radios.evaluateAll((els) => els.map((e) => e.getAttribute("tabindex")))
  expect(tabbable).toEqual(["0", "-1", "-1", "-1"])
})

test("radio group: arrow keys move focus and selection, skip disabled, wrap", async ({ page }) => {
  const group = page.getByRole("radiogroup", { name: "Shipping" })
  const r = (name: string) => group.getByRole("radio", { name })
  await r("Standard").focus()
  await page.keyboard.press("ArrowDown")
  await expect(r("Express")).toBeFocused()
  await expect(r("Express")).toHaveAttribute("aria-checked", "true")
  await expect(r("Standard")).toHaveAttribute("aria-checked", "false")
  await page.keyboard.press("ArrowRight") // skips the disabled "Pick-up"
  await expect(r("Overnight")).toBeFocused()
  await expect(r("Overnight")).toHaveAttribute("aria-checked", "true")
  await page.keyboard.press("ArrowDown") // wraps to the first
  await expect(r("Standard")).toBeFocused()
  await expect(r("Standard")).toHaveAttribute("aria-checked", "true")
  await page.keyboard.press("ArrowUp") // wraps back
  await expect(r("Overnight")).toHaveAttribute("aria-checked", "true")
  await page.keyboard.press("ArrowLeft")
  await expect(r("Express")).toHaveAttribute("aria-checked", "true")
  const tabbable = await group.getByRole("radio").evaluateAll((els) => els.map((e) => e.getAttribute("tabindex")))
  expect(tabbable).toEqual(["-1", "0", "-1", "-1"])
})

test("radio group: Tab leaves the group, Shift+Tab returns to the checked radio", async ({ page }) => {
  const group = page.getByRole("radiogroup", { name: "Shipping" })
  await group.getByRole("radio", { name: "Standard" }).focus()
  await page.keyboard.press("Tab")
  await expect(page.getByRole("radiogroup", { name: "Payment" }).getByRole("radio", { name: "Card" })).toBeFocused()
  await page.keyboard.press("Shift+Tab")
  await expect(group.getByRole("radio", { name: "Standard" })).toBeFocused()
})

test("radio group: Space and Enter select the focused radio", async ({ page }) => {
  const group = page.getByRole("radiogroup", { name: "Payment" })
  const invoice = group.getByRole("radio", { name: "Invoice" })
  await expect(invoice).toHaveAttribute("aria-invalid", "true")
  await expect(invoice).toHaveAccessibleDescription("Invalid entry")
  await invoice.click()
  await expect(invoice).toHaveAttribute("aria-checked", "true")
  await group.getByRole("radio", { name: "Card" }).click()
  await invoice.evaluate((el) => (el as HTMLElement).focus())
  await page.keyboard.press("Enter")
  await expect(invoice).toHaveAttribute("aria-checked", "true")
})

test("radio group: read-only can't change selection", async ({ page }) => {
  const group = page.getByRole("radiogroup", { name: "Plan" })
  await expect(group).toHaveAttribute("aria-readonly", "true")
  const free = group.getByRole("radio", { name: "Free" })
  await expect(free).toHaveAttribute("aria-disabled", "true")
  await free.dispatchEvent("click")
  await expect(group.getByRole("radio", { name: "Pro" })).toHaveAttribute("aria-checked", "true")
  await group.getByRole("radio", { name: "Pro" }).focus()
  await page.keyboard.press("ArrowLeft")
  await expect(free).toBeFocused()
  await expect(group.getByRole("radio", { name: "Pro" })).toHaveAttribute("aria-checked", "true")
  await expect(group.getByRole("radio", { name: "Free" })).toHaveAttribute("aria-checked", "false")
})


test("radio-group: RTL mirrors horizontal keyboard navigation", async ({ page }) => {
  await page.goto("/index.html?dir=rtl#/radio-group")
  await page.waitForSelector("html[data-ready=true]")
  const root = page.locator("#shipping")
  const first = root.getByRole("radio", { name: "Standard", exact: true }), next = root.getByRole("radio", { name: "Express", exact: true })
  await first.focus()
  await expect(first).toBeFocused()
  await page.keyboard.press("ArrowLeft")
  await expect(next).toBeFocused()
  await expect(next).toHaveAttribute("aria-checked", "true")
  await page.keyboard.press("ArrowRight")
  await expect(first).toBeFocused()
  await expect(first).toHaveAttribute("aria-checked", "true")
})

test("radio group: explicit and referenced names reach the owning radio", async ({ page }) => {
  for (const [id, name] of [["radio-group", "Radio"], ["radio-group-name-ref", "Radio from reference"]]) {
    await page.goto(`/index.html?fixtures&only=${id}`)
    await page.waitForSelector("html[data-ready=true]")
    await expect(page.locator(`[data-fixture="${id}"]`).getByRole("radio")).toHaveAccessibleName(name)
  }
})

for (const locale of ["de-DE", "zh-CN", "ar-EG"]) {
  test(`radio group: ${locale} native required validity, roving selection and state description`, async ({ page, context }) => {
    const native = await context.newPage()
    const dir = locale === "ar-EG" ? "rtl" : "ltr"
    const fixture = "radio-group-required-form"
    const query = `?fixtures&only=${fixture}&locale=${locale}&dir=${dir}`
    await Promise.all([page.goto(`/index.html${query}`), native.goto(`/ui5.html${query}`)])
    await Promise.all([page.waitForSelector("html[data-ready=true]"), native.waitForSelector("html[data-ready=true]")])
    const checkedData = (form: HTMLElement) => new FormData(form as HTMLFormElement).get("delivery")
    const reactForm = page.locator(`[data-fixture="${fixture}"] form`)
    const nativeForm = native.locator(`[data-fixture="${fixture}"] form`)
    const required = await nativeForm.locator("ui5-radio-button").first().evaluate(el => (el as HTMLElement & { formValidityMessage: string }).formValidityMessage)
    await expect(reactForm.getByRole("radiogroup")).toHaveAttribute("aria-required", "true")
    await expect(reactForm.locator("input").first()).toHaveJSProperty("validationMessage", required)
    for (const form of [reactForm, nativeForm]) {
      const initial = form.getByRole("radio", { name: "Radio", exact: true })
      const courier = form.getByRole("radio", { name: "Courier" })
      await initial.focus()
      await expect(initial).toBeFocused()
      await initial.press(dir === "rtl" ? "ArrowLeft" : "ArrowRight")
      await expect(courier).toBeFocused()
      await expect(courier).toHaveAttribute("aria-checked", "true")
      expect(await form.evaluate(checkedData)).toBe("c")
    }
    await expect(reactForm.locator("input").first()).toHaveJSProperty("validationMessage", "")

    const state = query.replace(fixture, "radio-group-information")
    await Promise.all([page.goto(`/index.html${state}`), native.goto(`/ui5.html${state}`)])
    await Promise.all([page.waitForSelector("html[data-ready=true]"), native.waitForSelector("html[data-ready=true]")])
    const message = await native.locator("ui5-radio-button .ui5-hidden-text").textContent()
    expect(message).toBeTruthy()
    await expect(page.locator('[data-fixture="radio-group-information"]').getByRole("radio")).toHaveAccessibleDescription(message!)
  })
}
