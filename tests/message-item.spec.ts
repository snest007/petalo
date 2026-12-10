import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"
import { mkdirSync, writeFileSync } from "node:fs"
import pixelmatch from "pixelmatch"
import { PNG } from "pngjs"
import { messageCases, messageDetails, messageTitle } from "../docs/src/fixtures/message-item.cases"
import { allowedDifferences, compareCase, pageAX, writeComparisonReport } from "./a11y-tree-normalize"

const oursPath = "/index.html?fixtures&ref=wcr"
const referencePath = "/wcr.html?fixtures"

async function fixture(page: Page, key: string, native = false, query = "") {
  const id = `message-item-${key}`
  await page.goto(`${native ? referencePath : oursPath}&only=${id}&${query}`)
  await expect(page.locator("html")).toHaveAttribute("data-ready", "true", { timeout: 60_000 })
  return page.locator(`[data-fixture="${id}"]`)
}

for (const dir of ["ltr", "rtl"]) {
  test(`MessageItem matches WCR row navigation and resize activation (${dir})`, async ({ page, context }) => {
    const nativePage = await context.newPage()
    const [ours, native] = await Promise.all([
      fixture(page, "interactive", false, `dir=${dir}`),
      fixture(nativePage, "interactive", true, `dir=${dir}`),
    ])
    const output = ours.locator("[data-message-selection]")
    const ourRows = ours.getByRole("listitem")
    const nativeRows = native.locator("ui5-li-custom li")
    for (const rows of [ourRows, nativeRows]) {
      await rows.first().focus()
      await expect(rows.first()).toBeFocused()
      await rows.first().press("ArrowDown")
      await expect(rows.nth(1)).toBeFocused()
      await rows.nth(1).press("End")
      await expect(rows.last()).toBeFocused()
      for (const arrow of ["ArrowLeft", "ArrowRight"]) {
        await rows.last().press(arrow)
        await expect(rows.last()).toBeFocused()
      }
      await rows.last().press("Home")
      await expect(rows.first()).toBeFocused()
      await rows.first().press("Enter")
    }
    await expect(output).toHaveCount(0)
    await expect(native.getByRole("heading", { name: messageTitle })).toHaveCount(0)

    for (const cell of [ours, native]) {
      await cell.locator("[data-message-fixture-host]").evaluate(node => { node.style.width = "185px" })
    }
    await expect(ourRows.first()).toHaveAttribute("data-message-actionable", "")
    await expect(native.locator("ui5-li-custom").first()).toHaveAttribute("type", "Active")
    await ourRows.first().press("Enter")
    await nativeRows.first().press("Enter")
    await expect(output).toHaveText(messageTitle)
    await expect(output).toHaveAttribute("data-id", "purchase-order-a")
    await expect(output).toHaveAttribute("data-source", "keyboard")
    await expect(output).toHaveAttribute("data-count", "1")
    await expect(native.getByRole("heading", { name: messageTitle })).toBeVisible()
    await native.getByRole("button", { name: "Navigate Back" }).click()
    await expect(nativeRows.first()).toBeVisible()
    await ourRows.first().press("Space")
    await nativeRows.first().press("Space")
    await expect(output).toHaveAttribute("data-count", "2")
    await expect(native.getByRole("heading", { name: messageTitle })).toBeVisible()
    await native.getByRole("button", { name: "Navigate Back" }).click()
    await expect(nativeRows.first()).toBeVisible()
    await ourRows.first().click()
    await nativeRows.first().click()
    await expect(output).toHaveAttribute("data-count", "3")
    await expect(output).toHaveAttribute("data-source", "pointer")
    await expect(native.getByRole("heading", { name: messageTitle })).toBeVisible()
    await native.getByRole("button", { name: "Navigate Back" }).click()
    await expect(nativeRows.first()).toBeVisible()
    for (const cell of [ours, native]) {
      await cell.locator("[data-message-fixture-host]").evaluate(node => { node.style.width = "500px" })
    }
    await expect(ourRows.first()).not.toHaveAttribute("data-message-actionable")
    await expect(native.locator("ui5-li-custom").first()).toHaveAttribute("type", "Inactive")
    for (const rows of [ourRows, nativeRows]) {
      await rows.first().click()
      await rows.nth(1).press("Space")
    }
    await expect(output).toHaveAttribute("data-count", "3")
    await expect(native.getByRole("heading", { name: messageTitle })).toHaveCount(0)
  })
}

for (const action of ["click", "Enter", "Space"] as const) {
  test(`MessageItem matches WCR title link ${action}`, async ({ page, context }) => {
    const nativePage = await context.newPage()
    const [ours, native] = await Promise.all([
      fixture(page, "interactive", false, "message-link-local"),
      fixture(nativePage, "interactive", true, "message-link-local"),
    ])
    const pairs = [
      { row: ours.getByRole("listitem").last(), link: ours.locator("a"), page },
      { row: native.locator("ui5-li-custom li").last(), link: native.locator("ui5-link a"), page: nativePage },
    ]
    for (const pair of pairs) {
      await pair.row.focus()
      await expect(pair.row).toBeFocused()
      await pair.row.press("F7")
      await expect(pair.link).toBeFocused()
      await pair.link.press("F2")
      await expect(pair.row).toBeFocused()
      await pair.row.press("F2")
      await expect(pair.link).toBeFocused()
      if (action === "click") await pair.link.click()
      else await pair.link.press(action)
      if (action !== "Enter") await expect(pair.page).toHaveURL(/#purchase-order$/)
      else expect(new URL(pair.page.url()).hash).toBe("")
    }
    const output = ours.locator("[data-message-selection]")
    await expect(output).toHaveText(`Review order. ${messageDetails}`)
    await expect(output).toHaveAttribute("data-id", "purchase-order-c")
    await expect(output).toHaveAttribute("data-count", "1")
    await expect(native.getByRole("heading", { name: "Review order" })).toBeVisible()
  })
}

test("MessageItem exposes the row name, severity, detail hint, and count", async ({ page, context }) => {
  const nativePage = await context.newPage()
  const [ours, native] = await Promise.all([fixture(page, "negative"), fixture(nativePage, "negative", true)])
  await expect(ours.getByRole("listitem")).toHaveAccessibleName("Is Active")
  await expect(native.getByRole("listitem")).toHaveAccessibleName("Is Active")
  await expect(native.locator("[aria-label='. Counter 0']")).toBeVisible()
  await expect(ours.locator("[data-slot=message-item-counter]")).toHaveAttribute("aria-label", ". Counter 0")
  await expect(ours.locator("[data-slot=message-item-details-hint]")).toHaveText(". Has Details")
  await expect(ours.locator("[data-slot=message-item-severity-hint]")).toHaveText(". Error")
  await expect(ours.locator("[data-slot=message-item-icon]")).toHaveAttribute("aria-hidden", "true")
  const row = ours.getByRole("listitem")
  await row.focus()
  await expect(row).toBeFocused()
  await expect(row).toHaveAccessibleName(/Delivery date is invalid.*Purchase order 4201.*0.*Has Details.*Error.*Is Active/)

  const [ourName, nativeName] = await Promise.all([fixture(page, "named"), fixture(nativePage, "named", true)])
  const name = "Payment review requested Is Active"
  await expect(ourName.getByRole("listitem")).toHaveAccessibleName(name)
  await expect(nativeName.getByRole("listitem")).toHaveAccessibleName(name)
  for (const cell of [ourName, nativeName]) await expect(cell.getByRole("listitem")).toHaveAttribute("title", "Review the payment details")
})

for (const [locale, dir] of [["de-DE", "ltr"], ["zh-CN", "ltr"], ["ar-EG", "rtl"]]) {
  test(`MessageItem localizes WCR hints and preserves native count digits (${locale})`, async ({ page, context }) => {
    const nativePage = await context.newPage()
    const query = `locale=${locale}&dir=${dir}`
    const [ours, native] = await Promise.all([fixture(page, "critical", false, query), fixture(nativePage, "critical", true, query)])
    const actual = ours.locator("[data-slot=message-item-counter]")
    const expected = native.locator("ui5-li-custom span[aria-label]").filter({ hasText: "1234" })
    await expect(expected).toHaveText("1234")
    const label = await expected.getAttribute("aria-label")
    expect(label).not.toBe(". Counter 1234")
    await expect(actual).toHaveAttribute("aria-label", label!)
    expect(await ours.getByRole("list").ariaSnapshot()).toBe(await native.getByRole("list").ariaSnapshot())

    const overridden = await fixture(page, "critical", false, `${query}&message-text-override`)
    await expect(overridden.locator("[data-slot=message-item-counter]")).toHaveAttribute("aria-label", ". Affected entries 1234")
    await expect(overridden.locator("[data-slot=message-item-details-hint]")).toHaveText(". Review details")
  })
}

for (const dir of ["ltr", "rtl"]) {
  test(`MessageItem paired pixels, axe and trees (${dir})`, async ({ page, context }, info) => {
    test.setTimeout(180_000)
    const native = await context.newPage()
    const themes = ["sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"]
    const densities = ["cozy", "compact"]
    const allowed = allowedDifferences("docs/src/fixtures")
    try {
      for (const theme of themes) for (const density of densities) {
        const query = `theme=${theme}&density=${density}&dir=${dir}`
        await Promise.all([page.goto(`${oursPath}&${query}`), native.goto(`${referencePath}&${query}`)])
        await Promise.all([page, native].map(async current => {
          await expect(current.locator("html")).toHaveAttribute("data-ready", "true", { timeout: 60_000 })
          await current.mouse.move(0, 0)
        }))
        const problems: string[] = []
        const dest = info.outputPath(theme, density)
        mkdirSync(dest, { recursive: true })
        const captureTree = theme === "sap_horizon" && density === "cozy"
        const [oursAX, referenceAX] = captureTree ? await Promise.all([pageAX(page), pageAX(native)]) : [undefined, undefined]
        for (const { id } of messageCases) {
          const selector = `[data-fixture="${id}"]`
          const shots = await Promise.all([page, native].map(current => current.locator(selector).screenshot({ animations: "disabled" })))
          const [ours, wcr] = shots.map(shot => PNG.sync.read(shot))
          writeFileSync(`${dest}/${id}-ours.png`, shots[0])
          writeFileSync(`${dest}/${id}-wcr.png`, shots[1])
          expect.soft([ours.width, ours.height], `${theme}/${density}/${id}`).toEqual([wcr.width, wcr.height])
          if (ours.width === wcr.width && ours.height === wcr.height) {
            const diff = new PNG({ width: ours.width, height: ours.height })
            const ratio = pixelmatch(ours.data, wcr.data, diff.data, ours.width, ours.height, { threshold: 0.1 }) / (ours.width * ours.height)
            writeFileSync(`${dest}/${id}-diff.png`, PNG.sync.write(diff))
            expect.soft(ratio, `${theme}/${density}/${id}`).toBeLessThanOrEqual(0.02)
          }
          if (oursAX && referenceAX) problems.push(...await compareCase(page, native, id, `wcr/${dir}/${id}`, allowed[id], selector, { ours: oursAX, reference: referenceAX }))
        }
        if (density === "cozy") {
          const axe = await new AxeBuilder({ page }).include('[data-fixture^="message-item-"]').analyze()
          expect.soft(axe.violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)]), `${theme}/${dir}`).toEqual([])
        }
        expect.soft(problems, problems.slice(0, 20).join("\n")).toEqual([])
      }
    } finally { writeComparisonReport() }
  })
}
