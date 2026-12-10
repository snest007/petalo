import { AxeBuilder } from "@axe-core/playwright"
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test"
import { writeFileSync } from "node:fs"
import pixelmatch from "pixelmatch"
import { PNG } from "pngjs"
import { buttonCases } from "../docs/src/fixtures/message-view-button.cases"
import { captureAX } from "./a11y-tree-normalize"

const demo = (page: Page) => page.locator("#message-view-button-demo")
const order = (page: Page) => demo(page).getByRole("form", { name: "Order validation" })
const trigger = (page: Page) => order(page).getByRole("button", { name: "2 Error Type" })
const popup = (page: Page) => page.getByRole("dialog", { name: "Order messages" })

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
      await expect(popup(page).getByRole("option", { name: "All" })).toBeFocused()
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
    if (await popup(page).getAttribute("data-side") === "top") expect(surface!.y + surface!.height).toBeLessThanOrEqual(bounds!.y + 1)
    else expect(surface!.y).toBeGreaterThanOrEqual(bounds!.y + bounds!.height - 1)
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
        await expect(popup(page).getByRole("option", { name: "All" })).toBeFocused()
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

for (const density of ["cozy", "compact"]) for (const dir of ["ltr", "rtl"]) {
  test(`composed footer validates and drills into the same messages (${density}/${dir})`, async ({ page }, info) => {
    await page.goto(`/?density=${density}&dir=${dir}#/message-view-button`)
    await expect(page.locator("html")).toHaveAttribute("data-density", density)
    await expect(page.locator("html")).toHaveAttribute("dir", dir)
    await expect(order(page).getByRole("heading", { name: "Order validation", level: 3 })).toBeVisible()
    const opener = order(page).locator('[data-slot="message-view-button"]')
    const reference = order(page).getByRole("textbox", { name: "Order reference" })
    const address = order(page).getByRole("textbox", { name: "Delivery address" })
    const email = order(page).getByRole("textbox", { name: "Receiving email" })
    await expect(opener).toHaveAccessibleName("2 Error Type")
    await reference.fill("PO-7425")
    await expect(reference).not.toHaveAttribute("aria-invalid")
    await expect(opener).toHaveAccessibleName("1 Error Type")
    await address.fill("12 Harbour Road, Portland")
    await expect(opener).toHaveAccessibleName("1 Warning Type")
    await email.fill("invalid-address")
    await expect(email).toHaveAttribute("aria-invalid", "true")
    await expect(opener).toHaveAccessibleName("1 Error Type")
    await email.fill("receiving@example.com")
    await expect(opener).toHaveAccessibleName("3 Success Type")
    await order(page).getByRole("button", { name: "Check order" }).click()
    await expect(popup(page).getByRole("option", { name: "3 Success" })).toBeVisible()
    await expect(popup(page).locator('[data-message-id="reference"]')).toContainText("Order reference recorded")
    await page.keyboard.press("Escape")
    await expect(popup(page)).toHaveCount(0)
    await expect(opener).toBeFocused()
    await reference.clear()
    await address.clear()
    await email.clear()
    const instructions = "Call the loading dock on arrival."
    await order(page).getByRole("textbox", { name: "Delivery instructions" }).fill(instructions)
    await expect(opener).toHaveAccessibleName("2 Error Type")
    await expect(opener).toHaveAttribute("aria-expanded", "false")
    await expect(opener).not.toHaveAttribute("aria-controls")
    await order(page).screenshot({ path: info.outputPath("order-footer.png"), animations: "disabled" })
    await opener.focus()
    await expect(opener).toBeFocused()
    await page.keyboard.press("Enter")

    const dialog = popup(page)
    const all = dialog.getByRole("option", { name: "All" })
    await expect(dialog.getByRole("heading", { name: "Order messages", level: 4 })).toBeVisible()
    await expect(all).toBeFocused()
    await expect(opener).toHaveAttribute("aria-expanded", "true")
    const popupId = await dialog.getAttribute("id")
    expect(popupId).toBeTruthy()
    await expect(opener).toHaveAttribute("aria-controls", popupId!)
    const dialogSelector = `[id="${popupId}"]`
    const openedAX = await captureAX(page, dialogSelector)

    const rows = dialog.locator("[data-message-id]")
    const ids = () => rows.evaluateAll(elements => elements.map(row => row.getAttribute("data-message-id")))
    await expect.poll(ids).toEqual(["reference", "address", "email", "instructions"])
    for (const groupName of ["Order", "Delivery"]) await expect(dialog.getByRole("list", { name: groupName })).toHaveCount(1)
    await expect(dialog.getByRole("option", { name: "1 Warning" })).toBeVisible()
    const errors = dialog.getByRole("option", { name: "2 Error" })
    await page.keyboard.press(dir === "rtl" ? "ArrowLeft" : "ArrowRight")
    await expect(errors).toBeFocused()
    await page.keyboard.press("Space")
    await expect(errors).toHaveAttribute("aria-selected", "true")
    await expect.poll(ids).toEqual(["reference", "address"])
    const origin = dialog.locator('[data-message-id="address"]')
    await dialog.screenshot({ path: info.outputPath("filtered.png"), animations: "disabled" })
    await page.keyboard.press("Tab")
    await expect(dialog.getByRole("listitem", { name: "Order", exact: true })).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await expect(dialog.locator('[data-message-id="reference"]')).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await expect(dialog.getByRole("listitem", { name: "Delivery", exact: true })).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await expect(origin).toBeFocused()
    await page.keyboard.press("Enter")

    const back = dialog.getByRole("button", { name: "Navigate Back" })
    await expect(back).toBeFocused()
    const heading = dialog.getByRole("heading", { name: "Enter a delivery address", level: 5 })
    await expect(heading).toHaveAttribute("data-size", "H5")
    await expect(dialog.getByText("Include the street address and city so the carrier can route the order.")).toBeVisible()
    await expect(dialog.locator('[data-slot="message-view-announcement"][role="alert"][aria-live="polite"]')).toHaveText("Message Details")
    const detailAX = await captureAX(page, dialogSelector)
    expect(detailAX.ax).toEqual([expect.objectContaining({
      role: "dialog", name: "Order messages", children: expect.arrayContaining([expect.objectContaining({
        role: "alert", properties: expect.objectContaining({ live: "polite" }),
        children: expect.arrayContaining([expect.objectContaining({ role: "StaticText", name: "Message Details" })]),
      })]),
    })])
    await expect(dialog.locator('[data-slot="message-view-details-panel"]')).toHaveCSS("opacity", "1")
    await dialog.screenshot({ path: info.outputPath("detail.png"), animations: "disabled" })

    await page.keyboard.press("Enter")
    await expect(origin).toBeFocused()
    await expect(errors).toHaveAttribute("aria-selected", "true")
    await expect.poll(ids).toEqual(["reference", "address"])
    const returnedAX = await captureAX(page, dialogSelector)
    await page.keyboard.press("Escape")
    await expect(dialog).toHaveCount(0)
    await expect(opener).toBeFocused()
    await expect(opener).toHaveAttribute("aria-expanded", "false")
    await expect(opener).not.toHaveAttribute("aria-controls")
    const closedAX = await captureAX(page, '#message-view-button-demo [data-message-view-button-footer] [data-slot="message-view-button"]')
    writeFileSync(info.outputPath("automated-ax.json"), JSON.stringify({ openedAX, detailAX, returnedAX, closedAX }, null, 2))

    await page.keyboard.press("Space")
    await expect(all).toBeFocused()
    await dialog.getByRole("option", { name: "1 Information" }).click()
    await expect.poll(ids).toEqual(["instructions"])
    await dialog.locator('[data-message-id="instructions"]').click()
    await expect(back).toBeFocused()
    await expect(dialog.getByText(instructions)).toBeVisible()
    await expect(dialog.locator('[data-slot="message-view-details-panel"]')).toHaveCSS("opacity", "1")
    const axe = await new AxeBuilder({ page }).include('[data-slot="popover-content"]').analyze()
    expect(axe.violations).toEqual([])
    await dialog.getByRole("button", { name: "Close", exact: true }).click()
    await expect(dialog).toHaveCount(0)
    await expect(opener).toBeFocused()
    await expect(opener).not.toHaveAttribute("aria-controls")
  })
}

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
