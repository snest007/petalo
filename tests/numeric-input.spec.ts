import { expect, test, type Locator, type Page } from "@playwright/test"
import pixelmatch from "pixelmatch"
import { PNG } from "pngjs"
import { captureAX } from "./a11y-tree-normalize"
import { assertPopupsInCells } from "./visual-popup-cell"

test("step keys, bounds, rollback and precision/range validation", async ({ page }) => {
  await page.goto("/index.html#/numeric-input")
  const demo = page.locator('main[data-docs-route="numeric-input"]')
  const field = demo.getByRole("textbox", { name: "Order quantity" })
  await field.focus()
  await expect(field).toHaveValue("5")
  await page.keyboard.press("ArrowUp")
  await expect(field).toHaveValue("6")
  await page.keyboard.press("Escape")
  await expect(field).toHaveValue("5")
  await page.keyboard.press("Shift+PageUp")
  await expect(field).toHaveValue("10")
  await page.keyboard.press("ArrowUp")
  await expect(field).toHaveValue("10")
  await page.keyboard.press("Enter")
  await page.keyboard.press("Control+Shift+ArrowDown")
  await expect(field).toHaveValue("0")
  await page.keyboard.press("Escape")
  await expect(field).toHaveValue("10")
  await field.fill("11")
  await page.keyboard.press("Enter")
  await expect(field).toHaveValue("11")
  await expect(field).toHaveAttribute("aria-invalid", "true")
  await expect(field).toHaveAccessibleDescription("Value State Error Invalid entry")
  const popup = demo.getByRole("region", { name: "Invalid entry" })
  await expect(popup).toBeVisible()
  await expect(popup).toHaveAttribute("aria-live", "polite")
  await expect(popup).toHaveAttribute("aria-atomic", "true")
  await field.fill("7")
  await demo.getByRole("textbox", { name: "Unit price" }).focus()
  await expect(field).not.toHaveAttribute("aria-invalid")
  await expect(field).toHaveValue("7")
  await expect(popup).toBeHidden()
})

test("German provider formats, parses and validates fractional digits", async ({ page }) => {
  await page.goto("/index.html#/numeric-input")
  const field = page.locator('main[data-docs-route="numeric-input"]').getByRole("textbox", { name: "Unit price" })
  await expect(field).toHaveValue("1.234,50")
  await field.fill("2.345,6")
  await page.keyboard.press("Enter")
  await expect(field).toHaveAttribute("aria-invalid", "true")
  await expect(field).toHaveValue("2.345,6")
  await field.fill("2.345,60")
  await page.keyboard.press("Enter")
  await expect(field).not.toHaveAttribute("aria-invalid")
  await page.keyboard.press("ArrowDown")
  await expect(field).toHaveValue("2.345,35")
})

test("slot styles preserve the native textbox and validation ownership", async ({ page }) => {
  await page.goto("/index.html?fixtures&only=numeric-input-customise")
  const cell = page.locator('[data-fixture="numeric-input-customise"]')
  const field = cell.getByRole("textbox", { name: "Order quantity" })
  await expect(field).toHaveClass(/\bquantity-input\b/)
  await expect(field).not.toHaveAttribute("aria-invalid")
  await expect(field).not.toHaveAttribute("tabindex")
  await expect(cell.locator('[data-slot="numeric-input-field"]')).toHaveClass(/\bquantity-field\b/)
})

for (const locale of ["de-DE", "zh-CN", "ar-EG"]) {
  test(`NumericInput displays the same localized decimals as UI5 (${locale})`, async ({ browser, baseURL }) => {
    const direction = locale === "ar-EG" ? "rtl" : "ltr"
    const contexts = await Promise.all([browser.newContext({ locale }), browser.newContext({ locale })])
    try {
      const [react, ui5] = await Promise.all(contexts.map(context => context.newPage()))
      const suffix = `only=numeric-input-decimal&locale=${locale}&dir=${direction}`
      await Promise.all([react.goto(`${baseURL}/index.html?fixtures&${suffix}`), ui5.goto(`${baseURL}/ui5.html?${suffix}`)])
      await Promise.all([react, ui5].map(page => page.waitForSelector("html[data-ready=true]")))
      const field = ui5.getByRole("textbox", { name: "Order quantity" })
      await expect(react.getByRole("textbox", { name: "Order quantity" })).toHaveValue(await field.inputValue())
    } finally { await Promise.all(contexts.map(context => context.close())) }
  })
}

const focusedStates = [
  { state: "negative", message: "Invalid entry", description: "Value State Error Invalid entry" },
  { state: "critical", message: "Warning issued", description: "Value State Warning Warning issued" },
  { state: "information", message: "Estimated quantity", description: "Value State Information Estimated quantity" },
] as const

async function openFocusedPopup(page: Page, state: string, query: string, native: boolean) {
  const id = `numeric-input-${state}`
  await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&numericInputPopup&only=${id}&${query}`)
  await page.waitForSelector("html[data-ready=true]")
  const cell = page.locator(`[data-fixture="${id}"]`)
  const field = cell.getByRole("textbox", { name: "Order quantity" })
  const popup = cell.getByRole("region")
  await expect(popup).toBeHidden()
  await page.keyboard.press("Tab")
  await expect(field).toBeFocused()
  await expect(popup).toBeVisible()
  return { cell, field, popup }
}

// The native section's header is distributed through shadow slots.
function popupText(popup: Locator) {
  return popup.evaluate(element => {
    function text(node: Node): string {
      if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? ""
      const children = node instanceof HTMLSlotElement ? node.assignedNodes({ flatten: true }) : node.childNodes
      return Array.from(children, text).join("")
    }
    return text(element).trim()
  })
}

for (const theme of ["sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"]) {
  for (const density of ["cozy", "compact"]) {
    for (const dir of ["ltr", "rtl"]) {
      test(`focused NumericInput matches UI5 in ${theme} ${density} ${dir}`, async ({ browser }, testInfo) => {
        test.setTimeout(60_000)
        const react = await browser.newPage(), ui5 = await browser.newPage()
        const query = `theme=${theme}&density=${density}&dir=${dir}`
        try {
          for (const { state, message, description } of focusedStates) {
            await test.step(state, async () => {
              const ours = await openFocusedPopup(react, state, query, false)
              const native = await openFocusedPopup(ui5, state, query, true)
              for (const [{ field, popup, cell }, anchor] of [
                [ours, ".fiori-step-input__field"], [native, "ui5-input"],
              ] as const) {
                await expect(field).toBeFocused()
                await expect(field).toHaveValue("18")
                await expect(popup).toHaveAccessibleName(message)
                await expect.poll(() => popupText(popup)).toBe(message)
                const anchorBox = (await cell.locator(anchor).boundingBox())!, popupBox = (await popup.boundingBox())!
                expect(popupBox.y).toBe(Math.round(anchorBox.y + anchorBox.height))
              }
              const oursBox = (await ours.popup.boundingBox())!, nativeBox = (await native.popup.boundingBox())!
              expect([oursBox.width, oursBox.height, oursBox.y]).toEqual([nativeBox.width, nativeBox.height, nativeBox.y])
              // Popover.js rounds the physical x coordinate after applying RTL alignment.
              expect(Math.round(oursBox.x)).toBe(nativeBox.x)
              // ValueStateMessage.css.js keeps the icon in the left padding
              // of the message, even when the popup anchors from the right.
              const oursIcon = (await ours.popup.locator('[data-slot="numeric-input-message-icon"]').boundingBox())!
              const nativeIcon = (await native.cell.locator('ui5-popover .ui5-input-value-state-message-icon').boundingBox())!
              expect(oursIcon.x - oursBox.x).toBe(nativeIcon.x - nativeBox.x)
              await expect(ours.field).toHaveAccessibleDescription(description)
              // NumericInputTemplate forwards a nested slot. Input.js reads its
              // empty textContent for the description, while the popup paints its
              // assigned text. Keep the supplied message in Petalo's description.
              const nativeDescription = state === "information" ? "Value State Information" : description
              await expect(native.field).toHaveAccessibleDescription(nativeDescription)
              if (theme === "sap_horizon" && density === "cozy") {
                const selector = `[data-fixture="numeric-input-${state}"]`
                for (const [page, expected] of [[react, description], [ui5, nativeDescription]] as const) {
                  const { ax } = await captureAX(page, selector)
                  expect(ax).toEqual([expect.objectContaining({ children: expect.any(Array) })])
                  const json = JSON.stringify(ax)
                  expect(json).toContain(JSON.stringify({ text: expected, valid: true }))
                }
              }
              const nativeTree = (await native.cell.ariaSnapshot()).replace(
                `- text: ${nativeDescription}\n`, `- text: ${description}\n`,
              )
              expect(await ours.cell.ariaSnapshot()).toBe(nativeTree)
              const liveNativeBounds = await native.popup.boundingBox()
              await native.cell.evaluate(cell => cell.firstElementChild!.dispatchEvent(new Event("pin-numeric-input-popup")))
              expect(await native.popup.boundingBox()).toEqual(liveNativeBounds)
              await expect(native.field).toBeFocused()
              await assertPopupsInCells(react)
              await assertPopupsInCells(ui5)
              const [a, b] = await Promise.all([ours.cell, native.cell].map(async cell =>
                PNG.sync.read(await cell.screenshot({ animations: "disabled", caret: "hide" }))))
              expect([a.width, a.height]).toEqual([b.width, b.height])
              const diff = new PNG({ width: a.width, height: a.height })
              const ratio = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 }) / (a.width * a.height)
              if (ratio > 0.02) {
                await testInfo.attach(`${state}-react`, { body: PNG.sync.write(a), contentType: "image/png" })
                await testInfo.attach(`${state}-ui5`, { body: PNG.sync.write(b), contentType: "image/png" })
                await testInfo.attach(`${state}-diff`, { body: PNG.sync.write(diff), contentType: "image/png" })
              }
              expect(ratio, `${state} focused popup differing pixels`).toBeLessThanOrEqual(0.02)
            })
          }
        } finally {
          await Promise.all([react.context().close(), ui5.context().close()])
        }
      })
    }
  }
}

for (const locale of ["de-DE", "zh-CN", "ar-EG"]) {
  test(`the focused value-state popup opens and dismisses with localized text (${locale})`, async ({ browser }) => {
    const react = await browser.newPage({ locale }), ui5 = await browser.newPage({ locale })
    const query = `locale=${locale}&dir=${locale === "ar-EG" ? "rtl" : "ltr"}`
    try {
      for (const state of ["negative", "information"]) {
        const ours = await openFocusedPopup(react, state, query, false)
        const native = await openFocusedPopup(ui5, state, query, true)
        await expect(native.popup).toHaveAccessibleName(/\S/)
        const message = await popupText(native.popup)
        expect(message).toBeTruthy()
        if (state === "negative") expect(message).not.toBe("Invalid entry")
        else expect(message).toBe("Estimated quantity")
        await expect(ours.popup).toHaveAccessibleName(message)
        await expect(ours.popup).toHaveText(message)
        for (const [page, { field, popup }] of [[react, ours], [ui5, native]] as const) {
          const relation = await field.getAttribute("aria-describedby")
          expect(relation).toBeTruthy()
          const description = await field.evaluate(input =>
            (input.getRootNode() as Document | ShadowRoot).getElementById(input.getAttribute("aria-describedby")!)!.textContent!.trim())
          await expect(field).toHaveAccessibleDescription(description)
          await expect(field).toBeFocused()
          // Keep a normal next tab stop outside the component. The native
          // popup is left in the browser top layer for this interaction test.
          await page.evaluate(() => {
            const next = document.createElement("button")
            next.textContent = "Next field"
            document.body.append(next)
          })
          await page.keyboard.press("Tab")
          await expect(page.getByRole("button", { name: "Next field" })).toBeFocused()
          await expect(popup).toBeHidden()
          await expect(field).toHaveAttribute("aria-describedby", relation!)
          await expect(field).toHaveAccessibleDescription(description)
        }
      }
    } finally {
      await Promise.all([react.context().close(), ui5.context().close()])
    }
  })
}
