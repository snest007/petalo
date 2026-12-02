import { expect, test } from "@playwright/test"
import { readFileSync } from "node:fs"
import pixelmatch from "pixelmatch"
import { PNG } from "pngjs"
import { formatNumber } from "../registry/lib/fiori-numbers"

test("StepInput resolves the direct label and an external name reference on the actual field", async ({ page, context }) => {
  const native = await context.newPage()
  await Promise.all([
    page.goto("/index.html?fixtures&only=step-input"),
    native.goto("/ui5.html?only=step-input"),
  ])
  const field = page.locator('[data-fixture="step-input"] input')
  const host = native.locator('[data-fixture="step-input"] ui5-step-input')
  const nativeField = host.locator("input")
  await expect(field).toHaveAccessibleName("Quantity")
  await expect(nativeField).toHaveAccessibleName("Quantity")
  await host.evaluate(node => {
    const name = document.createElement("span")
    name.id = "step-input-name-ref"
    name.textContent = "Quantity (0–10)"
    node.before(name)
    node.removeAttribute("accessible-name")
    node.setAttribute("accessible-name-ref", name.id)
  })
  await expect(nativeField).toHaveAccessibleName("Quantity (0–10)")
  await page.goto("/index.html#/step-input")
  const referenced = page.locator("#si-qty")
  await expect(referenced).toHaveAttribute("aria-labelledby", "si-qty-name")
  await expect(referenced).toHaveAccessibleName("Quantity (0–10)")
  await page.locator("#si-qty-name").evaluate(node => { node.textContent = "Revised quantity" })
  await expect(referenced).toHaveAccessibleName("Revised quantity")
})

for (const [locale, packName] of [["de-DE", "de"], ["zh-CN", "zh-CN"], ["ar-EG", "ar"]] as const) {
  const pack: Record<string, string> = JSON.parse(readFileSync(`registry/i18n/${packName}.json`, "utf8"))
  test(`StepInput matches native localized step buttons, validation and focus messages (${locale})`, async ({ page, context }) => {
    const native = await context.newPage()
    const id = `step-input-l10n-${locale}`
    const query = `only=${id}&locale=${locale}&dir=${locale === "ar-EG" ? "rtl" : "ltr"}`
    await Promise.all([
      page.goto(`/index.html?fixtures&${query}`), native.goto(`/ui5.html?${query}`),
    ])
    const fixture = page.locator(`[data-fixture="${id}"]`)
    const host = native.locator(`[data-fixture="${id}"] ui5-step-input`)
    const field = fixture.getByRole("spinbutton", { name: "Quantity" })
    const nativeField = host.getByRole("textbox", { name: "Quantity" })
    for (const [index, label] of [pack.NUMBERINPUT_DEC_ICON_TITLE, pack.NUMBERINPUT_INC_ICON_TITLE].entries()) {
      await expect(fixture.getByRole("button", { name: label })).toHaveAttribute("tabindex", "-1")
      await expect(host.locator(".ui5-step-icon").nth(index)).toHaveAttribute("title", label)
    }
    const initial = await nativeField.inputValue()
    const separator = initial.replace(/\d/g, "")
    await expect(field).toHaveValue(initial)
    for (const input of [field, nativeField]) {
      await input.press("ArrowUp")
      await expect(input).toHaveValue(`1${separator}6`)
      await input.fill("3")
      await input.press("End")
      await input.press(separator)
      await input.press("7")
      await expect(input).toHaveValue(`3${separator}7`)
      await input.press("Enter")
      await expect(input).not.toHaveAttribute("aria-invalid", "true")
    }
    const description = `${pack.VALUE_STATE_TYPE_ERROR} ${pack.VALUE_STATE_ERROR}`
    for (const [raw, integer] of [["3", null], [`-1${separator}0`, -1], [`11${separator}0`, 11]] as const) {
      const displayed = integer === null ? raw : formatNumber(integer, locale, { minFractionDigits: 1, maxFractionDigits: 1 })
      for (const input of [field, nativeField]) {
        await input.fill(raw)
        await input.press("Enter")
        await expect(input).toHaveValue(displayed)
        await expect(input).toHaveAttribute("aria-invalid", "true")
        await expect(input).toHaveAccessibleDescription(description)
      }
      await expect(fixture.getByRole("region", { name: pack.VALUE_STATE_ERROR })).toBeVisible()
      await expect(host.getByRole("region", { name: pack.VALUE_STATE_ERROR })).toBeVisible()
      const validation = await host.evaluate(node => (node as HTMLElement & { formValidityMessage: string }).formValidityMessage)
      expect(validation).not.toBe("")
      expect(await field.evaluate(node => (node as HTMLInputElement).validationMessage)).toBe(validation)
    }
    await field.blur()
    await nativeField.blur()
    await expect(fixture.getByRole("region", { name: pack.VALUE_STATE_ERROR })).toHaveCount(0)
    await expect(host.getByRole("region", { name: pack.VALUE_STATE_ERROR })).toHaveCount(0)
    await expect(field).toHaveAccessibleDescription(description)
    await expect(nativeField).toHaveAccessibleDescription(description)
  })
}

for (const dir of ["ltr", "rtl"]) {
  test(`StepInput anchors the focused warning to the native field (${dir})`, async ({ page, browser }, testInfo) => {
    const native = await browser.newPage()
    try {
      const query = `only=step-input-critical&density=compact&dir=${dir}`
      await Promise.all([page.goto(`/index.html?fixtures&${query}`), native.goto(`/ui5.html?${query}`)])
      const evidence = []
      for (const [side, role] of [[page, "spinbutton"], [native, "textbox"]] as const) {
        await side.locator("html[data-ready=true]").waitFor()
        const cell = side.locator('[data-fixture="step-input-critical"]')
        const field = cell.getByRole(role, { name: "Quantity" })
        await side.keyboard.press("Tab")
        await expect(field).toBeFocused()
        const popup = cell.getByRole("region", { name: "Warning issued" })
        await expect(popup).toBeVisible()
        if (side === page) {
          await expect(popup).toHaveAttribute("aria-live", "polite")
          await expect(popup).toHaveAttribute("aria-atomic", "true")
        }
        await expect(field).toHaveAccessibleDescription("Value State Warning Warning issued")
        const bounds = (await popup.boundingBox())!
        const shot = PNG.sync.read(await popup.screenshot({ animations: "disabled", caret: "hide" }))
        evidence.push({ bounds, shot })
      }
      const [{ bounds: reactBounds, shot: reactShot }, { bounds: nativeBounds, shot: nativeShot }] = evidence
      expect([Math.round(reactBounds.x), reactBounds.y]).toEqual([nativeBounds.x, nativeBounds.y])
      expect([reactShot.width, reactShot.height]).toEqual([nativeShot.width, nativeShot.height])
      const diff = new PNG({ width: reactShot.width, height: reactShot.height })
      const ratio = pixelmatch(reactShot.data, nativeShot.data, diff.data, diff.width, diff.height, { threshold: 0.1 }) / (diff.width * diff.height)
      if (ratio > 0.02) {
        for (const [name, shot] of [["react", reactShot], ["ui5", nativeShot], ["diff", diff]] as const) {
          await testInfo.attach(`${dir}-warning-${name}`, { body: PNG.sync.write(shot), contentType: "image/png" })
        }
      }
      expect(ratio, "focused warning pixel difference").toBeLessThanOrEqual(0.02)
    } finally { await native.context().close() }
  })
}

test.describe("StepInput (Fiori model)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/index.html#/step-input`)
    await page.waitForSelector("html[data-ready=true]")
    await page.locator("#si-qty").focus()
  })

  test("role spinbutton with value and range", async ({ page }) => {
    const input = page.locator("#si-qty")
    await expect(input).toHaveAttribute("role", "spinbutton")
    await expect(input).toHaveAttribute("aria-valuenow", "3")
    await expect(input).toHaveAttribute("aria-valuemin", "0")
    await expect(input).toHaveAttribute("aria-valuemax", "10")
  })

  test("arrow keys step and clamp; buttons disable at the bounds", async ({ page }) => {
    const input = page.locator("#si-qty")
    const dec = page.getByRole("button", { name: "Decrease" }).first()
    const inc = page.getByRole("button", { name: "Increase" }).first()
    await page.keyboard.press("ArrowUp")
    await expect(input).toHaveValue("4")
    await expect(page.getByTestId("si-qty-value")).toHaveText("4")
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowDown")
    await expect(input).toHaveValue("0")
    await page.keyboard.press("ArrowDown")
    await expect(input).toHaveValue("0")
    await expect(dec).toHaveAttribute("aria-disabled", "true")
    await expect(inc).not.toHaveAttribute("aria-disabled")
  })

  test("Shift+PageUp / Shift+PageDown and Ctrl+Shift+arrows jump to the bounds", async ({ page }) => {
    const input = page.locator("#si-qty")
    await page.keyboard.press("Shift+PageUp")
    await expect(input).toHaveValue("10")
    await expect(page.getByRole("button", { name: "Increase" }).first()).toHaveAttribute("aria-disabled", "true")
    await page.keyboard.press("Shift+PageDown")
    await expect(input).toHaveValue("0")
    await page.keyboard.press("Control+Shift+ArrowUp")
    await expect(input).toHaveValue("10")
    await page.keyboard.press("Control+Shift+ArrowDown")
    await expect(input).toHaveValue("0")
    // Plain PageUp does nothing (UI5 has no unmodified PageUp step).
    await page.keyboard.press("PageUp")
    await expect(input).toHaveValue("0")
  })

  test("Escape restores the value from focus", async ({ page }) => {
    const input = page.locator("#si-qty")
    await page.keyboard.press("ArrowUp")
    await page.keyboard.press("ArrowUp")
    await expect(input).toHaveValue("5")
    await page.keyboard.press("Escape")
    await expect(input).toHaveValue("3")
  })

  test("buttons step the value and keep focus in the field", async ({ page }) => {
    const input = page.locator("#si-qty")
    await page.getByRole("button", { name: "Increase" }).first().click()
    await expect(input).toHaveValue("4")
    await expect(input).toBeFocused()
    await page.getByRole("button", { name: "Decrease" }).first().click()
    await expect(input).toHaveValue("3")
  })

  test("typed values commit on Enter; out of range turns negative", async ({ page }) => {
    const input = page.locator("#si-qty")
    await input.fill("7")
    await page.keyboard.press("Enter")
    await expect(page.getByTestId("si-qty-value")).toHaveText("7")
    await expect(input).not.toHaveAttribute("aria-invalid")
    await input.fill("12")
    await page.keyboard.press("Enter")
    await expect(input).toHaveAttribute("aria-invalid", "true")
    await page.keyboard.press("ArrowDown") // stepping clamps back into range and clears the error
    await expect(input).toHaveValue("10")
    await expect(input).not.toHaveAttribute("aria-invalid")
  })

  test("letters are rejected while typing", async ({ page }) => {
    const input = page.locator("#si-qty")
    await page.keyboard.press("End")
    await page.keyboard.type("a")
    await expect(input).toHaveValue("3")
  })

  test("value precision formats steps", async ({ page }) => {
    const price = page.locator("#si-price")
    await expect(price).toHaveValue("9.99")
    await price.focus()
    await page.keyboard.press("ArrowUp")
    await expect(price).toHaveValue("10.49")
    await price.fill("1.5")
    await page.keyboard.press("Enter")
    await expect(price).toHaveAttribute("aria-invalid", "true") // wrong number of decimals
  })

  test("read-only has no buttons and ignores keys", async ({ page }) => {
    const ro = page.locator("#si-ro")
    await ro.focus()
    await page.keyboard.press("ArrowUp")
    await expect(ro).toHaveValue("42")
    await expect(page.locator("[data-slot=step-input]:has(#si-ro) button")).toHaveCount(0)
  })
})


test("step-input: sap_horizon pointer origin and canceled pointer preserve keyboard reentry", async ({ page }) => {
  await page.goto("/index.html?fixtures&only=step-input&theme=sap_horizon")
  await page.waitForSelector("html[data-ready=true]")
  const cell = page.locator('[data-fixture="step-input"]')
  const target = cell.locator('input').first()
  const owner = cell.locator('[data-slot="step-input"] .fiori-step-input__field').first()
  const painted = () => owner.evaluate((node) => {
    const css = getComputedStyle(node, "::after")
    return !["none", "normal"].includes(css.content) && css.display !== "none" && css.borderTopStyle !== "none" && Number.parseFloat(css.borderTopWidth) > 0
  })
  await target.click()
  await expect(target).toBeFocused()
  expect(await painted()).toBe(false)
  await cell.evaluate((node) => {
    const before = document.createElement("button"); before.id = "step-input-e4-before"; before.textContent = "Before field"
    node.before(before); before.focus()
  })
  const before = page.locator("#step-input-e4-before")
  await expect(before).toBeFocused()
  // A canceled pointer action changes modality without moving focus. The next
  // real Tab must independently restore keyboard origin before field reentry.
  await before.hover()
  await page.mouse.down(); await page.mouse.up()
  await page.keyboard.press("Tab")
  await expect(target).toBeFocused()
  expect(await painted()).toBe(true)
})

test("step-input: sap_horizon_hcb pointer origin and canceled pointer preserve keyboard reentry", async ({ page }) => {
  await page.goto("/index.html?fixtures&only=step-input&theme=sap_horizon_hcb")
  await page.waitForSelector("html[data-ready=true]")
  const cell = page.locator('[data-fixture="step-input"]')
  const target = cell.locator('input').first()
  const owner = cell.locator('[data-slot="step-input"] .fiori-step-input__field').first()
  const painted = () => owner.evaluate((node) => {
    const css = getComputedStyle(node, "::after")
    return !["none", "normal"].includes(css.content) && css.display !== "none" && css.borderTopStyle !== "none" && Number.parseFloat(css.borderTopWidth) > 0
  })
  await target.click()
  await expect(target).toBeFocused()
  expect(await painted()).toBe(false)
  await cell.evaluate((node) => {
    const before = document.createElement("button"); before.id = "step-input-e4-before"; before.textContent = "Before field"
    node.before(before); before.focus()
  })
  const before = page.locator("#step-input-e4-before")
  await expect(before).toBeFocused()
  // A canceled pointer action changes modality without moving focus. The next
  // real Tab must independently restore keyboard origin before field reentry.
  await before.hover()
  await page.mouse.down(); await page.mouse.up()
  await page.keyboard.press("Tab")
  await expect(target).toBeFocused()
  expect(await painted()).toBe(true)
})
