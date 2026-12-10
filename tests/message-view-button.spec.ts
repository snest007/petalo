import { AxeBuilder } from "@axe-core/playwright"
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test"
import { writeFileSync } from "node:fs"
import pixelmatch from "pixelmatch"
import { PNG } from "pngjs"
import { buttonCases } from "../docs/src/fixtures/message-view-button.cases"

const demo = (page: Page) => page.locator("#message-view-button-demo")
const trigger = (page: Page) => demo(page).getByRole("button", { name: "2 Error Type" })
const popup = (page: Page) => page.getByRole("dialog", { name: "Validation messages" })

async function comparePaint(cells: Locator[], name: string, info: TestInfo) {
  const [a, b] = (await Promise.all(cells.map((cell, index) => cell.screenshot({
    path: info.outputPath(`${name}-${index ? "wcr" : "petalo"}.png`), animations: "disabled",
  })))).map(buffer => PNG.sync.read(buffer))
  expect([a.width, a.height], name).toEqual([b.width, b.height])
  const diff = new PNG({ width: a.width, height: a.height })
  const ratio = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 }) / (a.width * a.height)
  writeFileSync(info.outputPath(`${name}-diff.png`), PNG.sync.write(diff))
  expect.soft(ratio, name).toBeLessThanOrEqual(0.02)
  return { width: a.width, height: a.height, ratio }
}

// visual-wcr.spec.ts covers eight LTR passes and one Morning/cozy RTL pass.
for (const theme of ["sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"]) for (const density of ["cozy", "compact"]) {
  if (theme === "sap_horizon" && density === "cozy") continue
  test(`${theme} ${density} RTL pairs every standalone trigger`, async ({ page, context }, info) => {
    const reference = await context.newPage()
    const query = `theme=${theme}&density=${density}&dir=rtl`
    await Promise.all([page.goto(`/index.html?fixtures&ref=wcr&${query}`), reference.goto(`/wcr.html?${query}`)])
    const tabs = [page, reference]
    for (const tab of tabs) {
      await expect(tab.locator("html")).toHaveAttribute("data-ready", "true")
      await tab.mouse.move(0, 0)
    }
    const report: Record<string, Awaited<ReturnType<typeof comparePaint>>> = {}
    for (const { id } of buttonCases.cases) {
      const cells = tabs.map(tab => tab.locator(`[data-fixture="${id}"]`))
      for (const cell of cells) await expect(cell).toHaveCSS("direction", "rtl")
      report[id] = await comparePaint(cells, id, info)
    }
    const axe = await new AxeBuilder({ page }).include('[data-fixture^="message-view-button-"]').analyze()
    expect(axe.violations).toEqual([])
    writeFileSync(info.outputPath("report.json"), JSON.stringify(report, null, 2))
    await reference.close()
  })
}

for (const dir of ["ltr", "rtl"]) {
  test(`${dir} controlled popup uses single activation, names the dialog and restores focus`, async ({ page }) => {
    await page.goto(`/?dir=${dir}#/message-view-button`)
    const button = trigger(page)
    await expect(button).toHaveAttribute("aria-haspopup", "dialog")
    await expect(button).toHaveAttribute("aria-expanded", "false")
    await expect(button).not.toHaveAttribute("aria-controls")
    await expect(button).toHaveAttribute("title", "Error")
    await expect(button).toHaveAccessibleDescription("Error")
    await button.evaluate(node => {
      node.dataset.activations = "0"
      node.dataset.submissions = "0"
      node.addEventListener("click", () => { node.dataset.activations = String(Number(node.dataset.activations) + 1) })
      node.closest("form")!.addEventListener("submit", () => { node.dataset.submissions = String(Number(node.dataset.submissions) + 1) })
    })
    for (const [index, key] of ["Enter", "Space"].entries()) {
      await button.focus()
      await expect(button).toBeFocused()
      await page.keyboard.press(key)
      await expect(popup(page)).toBeVisible()
      await expect(popup(page).getByRole("button", { name: "Close" })).toBeFocused()
      await expect(button).toHaveAttribute("aria-expanded", "true")
      await expect(button).toHaveAttribute("aria-controls", (await popup(page).getAttribute("id"))!)
      await expect(button).toHaveAttribute("data-activations", String(index + 1))
      await expect(button).toHaveAttribute("data-submissions", "0")
      await page.keyboard.press("Escape")
      await expect(popup(page)).toHaveCount(0)
      await expect(button).toHaveAttribute("aria-expanded", "false")
      await expect(button).toBeFocused()
    }

    await button.click()
    await expect(popup(page)).toBeVisible()
    await expect(button).toHaveAttribute("data-activations", "3")
    const bounds = await button.boundingBox()
    const surface = await popup(page).boundingBox()
    expect(bounds).not.toBeNull()
    expect(surface).not.toBeNull()
    expect(surface!.y).toBeGreaterThanOrEqual(bounds!.y + bounds!.height)
    expect(dir === "ltr" ? surface!.x : surface!.x + surface!.width)
      .toBeCloseTo(dir === "ltr" ? bounds!.x : bounds!.x + bounds!.width, 0)
    const axe = await new AxeBuilder({ page }).include('[data-slot="popover-content"]').analyze()
    expect(axe.violations).toEqual([])
    await demo(page).getByRole("heading", { name: "Customise" }).click()
    await expect(popup(page)).toHaveCount(0)
    await expect(button).toHaveAttribute("aria-expanded", "false")
    await button.click()
    await expect(popup(page)).toBeVisible()
    await popup(page).getByRole("button", { name: "Close" }).click()
    await expect(popup(page)).toHaveCount(0)
    await expect(button).toBeFocused()
  })
}

test("MessageViewButton owns a single keyboard click with canceled key events", async ({ page }) => {
  for (const asPopoverTrigger of [false, true]) {
    const fixture = "message-view-button-negative"
    await page.goto(asPopoverTrigger ? "/?dir=rtl&density=compact#/message-view-button" : `/index.html?fixtures&ref=wcr&only=${fixture}`)
    const button = asPopoverTrigger ? trigger(page) : page.locator(`[data-fixture="${fixture}"]`).getByRole("button")
    await button.evaluate(node => {
      if (!(node instanceof HTMLButtonElement)) throw new Error("Expected the native trigger button")
      node.dataset.activations = "0"
      node.addEventListener("click", () => { node.dataset.activations = String(Number(node.dataset.activations) + 1) })
      const cancel = (event: KeyboardEvent) => { if (event.key === "Enter" || event.key === " ") event.preventDefault() }
      node.addEventListener("keydown", cancel)
      node.addEventListener("keyup", cancel)
    })
    for (const [index, key] of ["Enter", "Space"].entries()) {
      await button.focus()
      await expect(button).toBeFocused()
      await page.keyboard.down(key)
      if (key === "Space") await expect(button).toHaveAttribute("data-activations", String(index))
      if (key === "Enter" && !asPopoverTrigger) {
        await expect(button).toHaveAttribute("data-activations", "1")
        await page.keyboard.down(key)
      }
      await page.keyboard.up(key)
      await expect(button).toHaveAttribute("data-activations", String(index + 1))
      if (asPopoverTrigger) {
        await expect(popup(page)).toBeVisible()
        await expect(popup(page).getByRole("button", { name: "Close" })).toBeFocused()
        await page.keyboard.press("Escape")
        await expect(popup(page)).toHaveCount(0)
        await expect(button).toBeFocused()
      }
    }
    for (const cancel of ["Escape", "Shift", "blur"]) {
      await button.focus()
      await expect(button).toBeFocused()
      await page.keyboard.down("Space")
      if (cancel === "blur") {
        await button.evaluate(node => node.blur())
        await expect(button).not.toBeFocused()
        await button.focus()
        await expect(button).toBeFocused()
      } else await page.keyboard.press(cancel)
      await page.keyboard.up("Space")
      await expect(button).toHaveAttribute("data-activations", "2")
    }
  }
})

test("absent, zero and disabled counters keep their native names, tooltips and focusability", async ({ page }) => {
  await page.goto("/index.html?fixtures&ref=wcr")
  const fixture = (variant: string) => page.locator(`[data-fixture="message-view-button-${variant}"]`)
  for (const [variant, name, tooltip, icon] of [
    ["default", "Error Type", "Error", "error"],
    ["zero", "Warning Type", "Warning", "alert"],
    ["none", "12 Information Type", "Information", "information"],
    ["disabled", "2 Error Type", "Error", "error"],
  ]) {
    const button = fixture(variant).getByRole("button", { name })
    await expect(button).toHaveAttribute("title", tooltip)
    await expect(button.locator("svg")).toHaveAttribute("data-icon", icon)
    await expect(button.locator("svg")).toHaveAttribute("aria-hidden", "true")
    if (variant === "default" || variant === "zero") await expect(button).toHaveText("")
    if (variant === "disabled") {
      await expect(button).toBeDisabled()
      await button.focus()
      await expect(button).not.toBeFocused()
    }
  }
})

for (const locale of ["de-DE", "zh-CN", "ar-EG"]) {
  test(`${locale} WCR severity and tooltip text with localized counter and explicit overrides`, async ({ page, context }) => {
    const reference = await context.newPage()
    const dir = locale === "ar-EG" ? "rtl" : "ltr"
    const query = `locale=${locale}&dir=${dir}&only=message-view-button-positive`
    await Promise.all([page.goto(`/index.html?fixtures&ref=wcr&${query}`), reference.goto(`/wcr.html?${query}`)])
    for (const tab of [page, reference]) await expect(tab.locator("html")).toHaveAttribute("data-ready", "true")
    const native = reference.locator('ui5-button button[part="button"]')
    const button = page.locator('[data-fixture="message-view-button-positive"]').getByRole("button")
    const count = new Intl.NumberFormat(locale, { useGrouping: false }).format(12)
    const nativeLabel = (await native.getAttribute("aria-label"))!
    expect(nativeLabel).toMatch(/^12 /)
    expect(nativeLabel).not.toBe("12 Success Type")
    await expect(button).toHaveAccessibleName(`${count} ${nativeLabel.slice(3)}`)
    await expect(button).toHaveAttribute("title", (await native.getAttribute("title"))!)
    await expect(button.getByText(count, { exact: true })).toBeVisible()
    await expect(button).toHaveCSS("direction", dir)
    const axe = await new AxeBuilder({ page }).include('[data-fixture="message-view-button-positive"]').analyze()
    expect(axe.violations).toEqual([])

    await page.goto(`/index.html?fixtures&ref=wcr&locale=${locale}&dir=${dir}&only=message-view-button-customise`)
    const custom = page.locator('[data-fixture="message-view-button-customise"]').getByRole("button")
    const overrideCount = new Intl.NumberFormat(locale).format(4)
    await expect(custom).toHaveAccessibleName(`${overrideCount} Review confirmations`)
    await expect(custom).toHaveAttribute("title", "Confirmation messages")
    await expect(custom).toHaveAccessibleDescription("From the latest save")
    await reference.close()
  })
}

for (const dir of ["ltr", "rtl"]) {
  test(`${dir} hover, active and keyboard focus match the WCR trigger`, async ({ page, context }, info) => {
    const id = "message-view-button-negative"
    const reference = await context.newPage()
    const query = `only=${id}&dir=${dir}`
    await Promise.all([page.goto(`/index.html?fixtures&ref=wcr&${query}`), reference.goto(`/wcr.html?${query}`)])
    const tabs = [page, reference]
    for (const tab of tabs) await expect(tab.locator("html")).toHaveAttribute("data-ready", "true")
    const cells = tabs.map(tab => tab.locator(`[data-fixture="${id}"]`))
    const buttons = cells.map(cell => cell.getByRole("button", { name: "2 Error Type" }))
    const ratios: Record<string, Awaited<ReturnType<typeof comparePaint>>> = {}
    for (const state of ["hover", "focus", "active"]) {
      if (state === "hover") for (const button of buttons) await button.hover()
      if (state === "focus") {
        for (const tab of tabs) {
          await tab.mouse.move(0, 0)
          await tab.keyboard.press("Tab")
        }
        for (const button of buttons) await expect(button).toBeFocused()
        expect(await buttons[0].evaluate(node => node.matches(":focus-visible"))).toBe(true)
      }
      if (state === "active") {
        for (const tab of tabs) await tab.keyboard.down("Space")
        await expect(reference.locator("ui5-button")).toHaveAttribute("active", "")
      }
      ratios[state] = await comparePaint(cells, state, info)
    }
    for (const tab of tabs) await tab.keyboard.up("Space")
    for (const button of buttons) await button.evaluate(node => (node as HTMLElement).blur())
    for (const button of buttons) await expect(button).not.toBeFocused()
    // Compare the WCR pointer palette without its desktop focus-within ring (Button.css.js).
    // The real mousedown still sets active in Button.js before the browser's focus default is canceled.
    await reference.locator("ui5-button").evaluate(node => node.addEventListener("mousedown", event => event.preventDefault(), { once: true }))
    for (const button of buttons) await button.hover()
    for (const tab of tabs) await tab.mouse.down()
    await expect(reference.locator("ui5-button")).toHaveAttribute("active", "")
    await expect(buttons[0]).toBeFocused()
    expect(await buttons[0].evaluate(node => node.matches(":focus-visible"))).toBe(false)
    ratios.pointer = await comparePaint(cells, "pointer", info)
    for (const tab of tabs) await tab.mouse.up()
    writeFileSync(info.outputPath("ratios.json"), JSON.stringify(ratios, null, 2))
    await reference.close()
  })
}
