import { expect, test } from "@playwright/test"
import { buildForTest } from "./vite-build"
import { aliases } from "../vite.aliases"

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

test("radio group: late first option validates on external and enclosing native form submission", async ({ page, context }) => {
  const result = await buildForTest({
    configFile: false, publicDir: false, logLevel: "silent", resolve: { alias: aliases },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    build: { write: false, lib: {
      entry: "tests/radio-group-form.tsx", formats: ["iife"], name: "RadioGroupFormFixture",
    } },
  })
  const output = Array.isArray(result) ? result[0] : result
  if (!("output" in output)) throw new Error("Expected a RadioGroup form fixture bundle")
  const chunk = output.output.find(file => file.type === "chunk")
  if (!chunk || chunk.type !== "chunk") throw new Error("Missing RadioGroup form fixture script")

  const native = await context.newPage()
  await native.goto("/ui5.html?only=radio-group-required-form&locale=de-DE")
  await native.waitForSelector("html[data-ready=true]")
  const localizedMessage = await native.locator("ui5-radio-button").first().evaluate(
    element => (element as HTMLElement & { formValidityMessage: string }).formValidityMessage,
  )
  expect(localizedMessage).toBeTruthy()
  await page.route("**/radio-group-form.html*", route => route.fulfill({
    contentType: "text/html; charset=utf-8",
    body: `<!doctype html><div id="app"></div><script>${chunk.code.replaceAll("</script", "<\\/script")}</script>`,
  }))
  for (const external of [false, true]) {
    await page.goto(`/radio-group-form.html${external ? "?external" : ""}`)
    const form = page.locator("#delivery-form")
    const group = page.getByRole("radiogroup", { name: "Delivery" })
    const input = group.locator('input[type="radio"][value="standard"]')
    const radio = group.getByRole("radio", { name: "Standard" })
    const submit = form.getByRole("button", { name: "Submit" })
    const message = external ? "Choose a delivery option." : localizedMessage
    const formValue = () => form.evaluate(node => new FormData(node as HTMLFormElement).get("delivery"))
    await form.evaluate(node => {
      node.ownerDocument.addEventListener("invalid", event => {
        const input = event.target
        if (!(input instanceof HTMLInputElement) || input.form !== node) return
        node.setAttribute("data-invalid", JSON.stringify([input.validity.valueMissing, input.validationMessage]))
      }, true)
      node.addEventListener("submit", event => {
        event.preventDefault()
        node.setAttribute("data-submitted", String(new FormData(node as HTMLFormElement).get("delivery")))
      })
    })
    await expect(radio).toHaveCount(0)
    await group.getByRole("button", { name: "Load choices" }).click()
    await expect(radio).toBeVisible()
    await submit.click()
    await expect(form).toHaveAttribute("data-invalid", JSON.stringify([true, message]))
    await expect(form).not.toHaveAttribute("data-submitted")
    expect(await formValue()).toBeNull()
    await expect(input).toBeFocused()

    await radio.focus()
    await expect(radio).toBeFocused()
    await radio.press("Space")
    await expect(radio).toHaveAttribute("aria-checked", "true")
    await expect(input).toHaveJSProperty("validationMessage", "")
    expect(await formValue()).toBe("standard")
    await submit.click()
    await expect(form).toHaveAttribute("data-submitted", "standard")

    await form.getByRole("button", { name: "Reset" }).click()
    await expect(radio).toHaveAttribute("aria-checked", "false")
    await expect(input).toHaveJSProperty("validationMessage", message)
    expect(await formValue()).toBeNull()

    await group.getByRole("button", { name: "Add express" }).click()
    const express = group.getByRole("radio", { name: "Express" })
    await express.focus()
    await expect(express).toBeFocused()
    await express.press("Enter")
    await expect(express).toHaveAttribute("aria-checked", "true")
    await expect(input).toHaveJSProperty("validationMessage", "")
    expect(await formValue()).toBe("express")

    await group.getByRole("button", { name: "Remove express" }).click()
    await expect(express).toHaveCount(0)
    await form.evaluate(node => {
      node.removeAttribute("data-invalid")
      node.removeAttribute("data-submitted")
    })
    await submit.click()
    await expect(form).toHaveAttribute("data-invalid", JSON.stringify([true, message]))
    await expect(form).not.toHaveAttribute("data-submitted")
    await expect(input).toBeFocused()
    expect(await formValue()).toBeNull()
  }
})

test("radio-group: Shift+Enter matches UI5 without toggling", async ({ page, context }) => {
  const native = await context.newPage()
  const fixture = "radio-group-required-form"
  const query = `?fixtures&only=${fixture}`
  await Promise.all([page.goto(`/index.html${query}`), native.goto(`/ui5.html${query}`)])
  for (const tab of [native, page]) {
    await tab.waitForSelector("html[data-ready=true]")
    const control = tab.locator(`[data-fixture="${fixture}"]`).getByRole("radio").first()
    await control.focus()
    await expect(control).toBeFocused()
    await expect(control).toHaveAttribute("aria-checked", "false")
    await tab.keyboard.press("Shift+Enter")
    await expect(control).toHaveAttribute("aria-checked", "false", { timeout: 800 })
    await expect(control).toBeFocused()
    await tab.keyboard.press("Space")
    await expect(control).toHaveAttribute("aria-checked", "true")
  }
})
