import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"
import { mkdirSync, writeFileSync } from "node:fs"
import pixelmatch from "pixelmatch"
import { PNG } from "pngjs"
import { groupOrder, messages, messageViewFixtures, mixedIds } from "../docs/src/fixtures/message-view.cases"
import { allowedDifferences, captureAX, compareCase, pageAX, writeComparisonReport } from "./a11y-tree-normalize"

const reactPath = "/index.html?fixtures&ref=wcr"
const wcrPath = "/wcr.html?fixtures"

async function ready(page: Page) {
  await expect(page.locator("html")).toHaveAttribute("data-ready", "true", { timeout: 60_000 })
}

async function fixture(page: Page, name: string, reference = false, query = "") {
  const id = `message-view-${name}`
  await page.goto(`${reference ? wcrPath : reactPath}&only=${id}&${query}`)
  await ready(page)
  return page.locator(`[data-fixture="${id}"]`)
}

const primary = "#message-view-demo [data-message-view-primary]"
const row = (page: Page, id: string) => page.locator(`${primary} [data-message-id="${id}"]`)
const idsOf = (page: Page) => page.locator(`${primary} [data-message-id]`).evaluateAll(rows => rows.map(row => row.getAttribute("data-message-id")))

for (const dir of ["ltr", "rtl"]) {
  test(`MessageView matches WCR filter keys and distinct selection/focus (${dir})`, async ({ page, context }) => {
    const native = await context.newPage()
    const cases = await Promise.all([fixture(page, "mixed", false, `dir=${dir}`), fixture(native, "mixed", true, `dir=${dir}`)])
    for (const cell of cases) {
      const filters = cell.getByRole("listbox", { name: "Message Types" })
      // WCR slots options into the listbox from the host's light DOM.
      const all = cell.getByRole("option", { name: "All" })
      const error = cell.getByRole("option", { name: "2 Error" })
      const info = cell.getByRole("option", { name: "2 Information" })
      await expect(filters).toHaveAttribute("aria-orientation", "horizontal")
      await expect(all).toHaveAttribute("title", "All")
      await expect(info).toHaveAttribute("aria-posinset", "5")
      await expect(info).toHaveAttribute("aria-setsize", "5")
      await all.focus()
      await expect(all).toBeFocused()
      await all.press(dir === "rtl" ? "ArrowLeft" : "ArrowRight")
      await expect(error).toBeFocused()
      await expect(all).toHaveAttribute("aria-selected", "true")
      await error.press("End")
      await expect(info).toBeFocused()
      await info.press("Space")
      await expect(info).toHaveAttribute("aria-selected", "true")
      await expect(cell.getByRole("listitem")).toHaveCount(2)
      await expect(cell.getByText(messages.note.title)).toBeVisible()
      await expect(cell.getByText(messages.date.title)).toBeVisible()
      await info.press("Home")
      await expect(all).toBeFocused()
      await all.press("Enter")
      await expect(all).toHaveAttribute("aria-selected", "true")
      await expect(cell.getByRole("listitem")).toHaveCount(mixedIds.length)
    }
  })
}

test("MessageView retains filter and grouping and restores a duplicate title by ID", async ({ page }) => {
  await page.goto("/#/message-view")
  const demo = page.locator(primary)
  await expect.poll(() => idsOf(page)).toEqual(groupOrder)
  const negative = demo.getByRole("option", { name: "2 Error" })
  const back = demo.getByRole("button", { name: "Navigate Back" })
  await negative.click()
  await expect(negative).toHaveAttribute("aria-selected", "true")
  await expect.poll(() => idsOf(page)).toEqual(["address", "destination"])
  await row(page, "destination").press("Enter")
  await expect(back).toBeFocused()
  await expect(demo.getByRole("heading", { name: "Check address", level: 3 })).toBeVisible()
  await expect(demo.getByText(messages.destination.details)).toBeVisible()
  await expect(page.locator('[data-slot="message-view-announcement"]', { hasText: "Message Details" })).toHaveAttribute("aria-live", "polite")
  await back.press("Enter")
  await expect(row(page, "destination")).toBeFocused()
  await expect(negative).toHaveAttribute("aria-selected", "true")
  await row(page, "destination").press("Space")
  await expect(back).toBeFocused()
  await demo.getByRole("button", { name: "Remove shipping message" }).evaluate(button => (button as HTMLElement).click())
  await expect(demo.getByText(messages.destination.details)).toHaveCount(0)
  await expect(row(page, "address")).toBeVisible()
  await expect(demo.getByRole("option", { name: "1 Error" })).toBeFocused()
})

test("MessageView keeps a usable focus target when a filtered severity disappears", async ({ page }) => {
  await page.goto("/#/message-view")
  const demo = page.locator(primary)
  const warning = demo.getByRole("option", { name: "1 Warning" })
  const all = demo.getByRole("option", { name: "All" })
  await warning.focus()
  await expect(warning).toBeFocused()
  await warning.press("Space")
  await expect(warning).toHaveAttribute("aria-selected", "true")
  await demo.getByRole("button", { name: "Remove capacity message" }).evaluate(button => (button as HTMLElement).click())
  await expect(warning).toHaveCount(0)
  await expect(all).toHaveAttribute("aria-selected", "true")
  await expect(all).toBeFocused()
  await expect.poll(() => idsOf(page)).toEqual(["note", "address", "saved", "date", "destination"])
  await demo.getByRole("button", { name: "Restore messages" }).click()
  await expect(warning).toHaveAttribute("aria-selected", "true")
  await expect.poll(() => idsOf(page)).toEqual(["capacity"])
  await warning.focus()
  await expect(warning).toBeFocused()
  await demo.getByRole("button", { name: "Show only billing message" }).evaluate(button => (button as HTMLElement).click())
  await expect(demo.getByRole("listbox")).toHaveCount(0)
  await expect(row(page, "address")).toBeVisible()
  await expect(row(page, "address")).toBeFocused()
  await demo.getByRole("button", { name: "Restore messages" }).click()
  await expect(warning).toHaveAttribute("aria-selected", "true")
})

test("MessageView WCR and Petalo open a single actionable item from the list", async ({ page, context }) => {
  const native = await context.newPage()
  for (const [source, reference] of [[page, false], [native, true]] as const) {
    const cell = await fixture(source, "single", reference)
    const item = cell.locator(reference ? 'ui5-li-custom li' : '[data-message-id="address"]')
    await expect(cell.getByRole("listbox")).toHaveCount(0)
    await expect(cell.getByRole("heading")).toHaveCount(0)
    await item.press("Enter")
    const back = cell.getByRole("button", { name: "Navigate Back" })
    await expect(back).toBeFocused()
    const live = source.locator('[role="alert"][aria-live="polite"]').filter({ hasText: "Message Details" })
    await expect(live).toHaveCount(1)
    await expect(cell.getByRole("heading", { name: messages.address.title, level: 5 })).toBeVisible()
    await back.press("Space")
    await expect(item).toBeFocused()
  }
})

test("MessageView supports no-header consumer Back and reduced or disabled motion", async ({ page }) => {
  for (const reduced of [true, false]) {
    await page.emulateMedia({ reducedMotion: reduced ? "reduce" : "no-preference" })
    const cell = await fixture(page, "mixed", false, reduced ? "" : "message-view-no-animation")
    const item = cell.locator('[data-message-id="address"]')
    await item.press("Enter")
    const back = cell.getByRole("button", { name: "Navigate Back" })
    await expect(back).toBeFocused()
    await expect(cell.locator('[data-slot="message-view-details-panel"]')).toHaveCSS("transition-duration", "0s")
    await expect(page.locator('[data-slot="message-view-announcement"]')).toHaveText("Message Details")
    await back.press("Enter")
    await expect(item).toBeFocused()
  }

  await page.goto("/#/message-view")
  const custom = page.locator("#message-view-demo [data-message-view-external]")
  const customItem = custom.locator('[data-message-id="address"]')
  await customItem.press("Enter")
  await expect(custom.getByRole("button", { name: "Navigate Back" })).toHaveCount(0)
  await expect(custom.getByText(messages.address.details)).toBeVisible()
  await custom.getByRole("button", { name: "Return from consumer" }).press("Enter")
  await expect(customItem).toBeFocused()
})

for (const host of ["native", "dialog", "alertdialog"] as const) {
  test(`MessageView announces details inside the ${host} modal accessibility tree`, async ({ page }, info) => {
    const native = host === "native"
    await page.emulateMedia({ reducedMotion: native ? "reduce" : "no-preference" })
    const cell = await fixture(page, "mixed", false,
      `message-view-modal=${host}&dir=${native ? "ltr" : "rtl"}&message-view-text-override${native ? "" : "&message-view-no-animation"}`)
    const modal = cell.locator("[data-message-view-modal-host]")
    if (native) {
      await expect(modal).not.toHaveAttribute("role")
      await modal.evaluate(element => (element as HTMLDialogElement).showModal())
      await expect(modal).toHaveJSProperty("open", true)
      expect(await modal.evaluate(element => element.matches(":modal"))).toBe(true)
    }
    const all = modal.getByRole("option", { name: "All validation messages" })
    const negative = modal.getByRole("option", { name: "2 Blocking issues" })
    await all.focus()
    await expect(all).toBeFocused()
    await all.press(native ? "ArrowRight" : "ArrowLeft")
    await expect(negative).toBeFocused()
    await negative.press("Space")
    await expect(negative).toHaveAttribute("aria-selected", "true")
    const row = modal.locator('[data-message-id="destination"]')
    await expect(row).toBeVisible()
    await row.press("Enter")
    const back = modal.getByRole("button", { name: "Return to validation" })
    await expect(back).toBeFocused()
    await expect(modal.locator('[data-slot="message-view-details-panel"]')).toHaveCSS("transition-duration", "0s")
    const message = "Validation detail opened"
    const live = modal.locator('[data-slot="message-view-announcement"][role="alert"][aria-live="polite"]')
    await expect(live).toHaveText(message)
    const { ax } = await captureAX(page, '[data-fixture="message-view-mixed"] [data-message-view-modal-host]')
    await info.attach(`${host}-modal-ax.json`, { body: JSON.stringify(ax, null, 2), contentType: "application/json" })
    expect(ax).toEqual([expect.objectContaining({
      role: native ? "dialog" : host,
      name: "Order validation",
      children: expect.arrayContaining([expect.objectContaining({
        role: "alert",
        properties: expect.objectContaining({ live: "polite" }),
        children: expect.arrayContaining([expect.objectContaining({ role: "StaticText", name: message })]),
      })]),
    })])
    await back.press("Enter")
    await expect(row).toBeFocused()
    await expect(negative).toHaveAttribute("aria-selected", "true")
  })
}

test("MessageView details follow the live Docs heading hierarchy", async ({ page }, info) => {
  for (const [part, level, message] of [["primary", 3, "destination"], ["external", 4, "address"]] as const) {
    await page.goto("/#/message-view")
    const example = page.locator("#sec-example")
    await expect(example.getByRole("heading", { name: "Example", level: 2 })).toBeVisible()
    if (part === "external") await expect(example.getByRole("heading", { name: "Customise", level: 3 })).toBeVisible()
    const selector = `#sec-example #message-view-demo [data-message-view-${part}]`
    const demo = page.locator(selector)
    await demo.locator(`[data-message-id="${message}"]`).press("Enter")
    const title = demo.locator('[data-message-view-part="title"]')
    await expect(title).toHaveAttribute("data-size", "H5")
    const { ax } = await captureAX(page, `${selector} [data-message-view-part="title"]`)
    await example.screenshot({ path: info.outputPath(`docs-${part}-detail.png`), animations: "disabled" })
    writeFileSync(info.outputPath(`docs-${part}-detail-ax.json`), JSON.stringify(ax, null, 2))
    await expect(title).toHaveJSProperty("tagName", `H${level}`)
    expect(ax).toEqual([expect.objectContaining({ role: "heading", name: "Check address", properties: { level } })])
  }
})

test("MessageView preserves a linked title in the details heading", async ({ page, context }) => {
  const native = await context.newPage()
  const cases = await Promise.all([fixture(page, "detail-link"), fixture(native, "detail-link", true)])
  for (const cell of cases) {
    await expect(cell.getByRole("heading", { name: messages.review.title, level: 5 })).toBeVisible()
    await expect(cell.getByRole("link", { name: messages.review.title })).toHaveAttribute("href", messages.review.titleHref)
  }
})

const localeCases = [
  ["de-DE", "ltr", "Meldungstypen", "2 Fehler", "Keine Daten", "Zurück navigieren", "Meldungsdetails"],
  ["zh-CN", "ltr", "消息类型", "2 错误", "无数据", "向后导航", "消息详细信息"],
  ["ar-EG", "rtl", "أنواع الرسالة", "2 خطأ", "لا توجد بيانات", "التنقل للخلف", "تفاصيل الرسالة"],
]
for (const [locale, dir, name, error, empty, back, details] of localeCases) {
  test(`MessageView localizes filter labels, no data, Back and details announcement (${locale})`, async ({ page, context }) => {
    const native = await context.newPage()
    const query = `locale=${locale}&dir=${dir}`
    const [ours, wcr] = await Promise.all([fixture(page, "mixed", false, query), fixture(native, "mixed", true, query)])
    for (const cell of [ours, wcr]) {
      await expect(cell.getByRole("listbox", { name })).toBeVisible()
      await expect(cell.getByRole("option", { name: error })).toBeVisible()
      await cell.getByText("Billing address").click()
      await expect(cell.getByRole("button", { name: back })).toBeFocused()
    }
    await expect(page.locator('[data-slot="message-view-announcement"]')).toHaveText(details)
    await expect(native.locator('.ui5-invisiblemessage-polite')).toHaveText(details)
    for (const cell of await Promise.all([fixture(page, "empty", false, query), fixture(native, "empty", true, query)])) {
      await expect(cell.getByRole("listitem")).toHaveText(empty)
    }
    const overrides = await fixture(page, "mixed", false, `${query}&message-view-text-override`)
    await expect(overrides.getByRole("listbox", { name: "Validation filters" })).toBeVisible()
    await expect(overrides.getByRole("option", { name: "All validation messages" })).toBeVisible()
    await expect(overrides.getByRole("option", { name: "2 Blocking issues" })).toBeVisible()
    await overrides.locator('[data-message-id="address"]').press("Enter")
    await expect(overrides.getByRole("button", { name: "Return to validation" })).toBeFocused()
    await expect(page.locator('[data-slot="message-view-announcement"]')).toHaveText("Validation detail opened")
  })
}

for (const dir of ["ltr", "rtl"]) {
  test(`MessageView paired pixels, axe and trees (${dir})`, async ({ page, context }, info) => {
    test.setTimeout(180_000)
    const wcr = await context.newPage()
    const detailPage = await context.newPage()
    const allowed = allowedDifferences("docs/src/fixtures")
    try {
      for (const theme of ["sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"]) for (const density of ["cozy", "compact"]) {
        const query = `theme=${theme}&density=${density}&dir=${dir}`
        await Promise.all([page.goto(`${reactPath}&${query}`), wcr.goto(`${wcrPath}&${query}`)])
        await Promise.all([page, wcr].map(async side => { await ready(side); await side.mouse.move(0, 0) }))
        const dest = info.outputPath(theme, density)
        mkdirSync(dest, { recursive: true })
        const trees = theme === "sap_horizon" && density === "cozy" ? await Promise.all([pageAX(page), pageAX(wcr)]) : undefined
        const problems: string[] = []
        const ratios: Record<string, number> = {}
        for (const { id } of messageViewFixtures.cases) {
          const selector = `[data-fixture="${id}"]`
          const shots = await Promise.all([page, wcr].map(side => side.locator(selector).screenshot({ animations: "disabled", caret: "hide" })))
          const [actual, reference] = shots.map(shot => PNG.sync.read(shot))
          writeFileSync(`${dest}/${id}-ours.png`, shots[0])
          writeFileSync(`${dest}/${id}-wcr.png`, shots[1])
          expect.soft([actual.width, actual.height], `${theme}/${density}/${id}`).toEqual([reference.width, reference.height])
          if (actual.width === reference.width && actual.height === reference.height) {
            const diff = new PNG({ width: actual.width, height: actual.height })
            const ratio = pixelmatch(actual.data, reference.data, diff.data, actual.width, actual.height, { threshold: 0.1 }) / (actual.width * actual.height)
            ratios[id] = ratio
            writeFileSync(`${dest}/${id}-diff.png`, PNG.sync.write(diff))
            expect.soft(ratio, `${theme}/${density}/${id}`).toBeLessThanOrEqual(0.02)
          }
          if (trees) problems.push(...await compareCase(page, wcr, id, `wcr/${dir}/${id}`, allowed[id], selector, { ours: trees[0], reference: trees[1] }))
        }
        writeFileSync(`${dest}/ratios.json`, JSON.stringify(ratios, null, 2))
        if (density === "cozy") {
          const lists = '[data-fixture^="message-view-"]:not([data-fixture^="message-view-detail"])'
          const listAudit = await new AxeBuilder({ page }).include(lists).analyze()
          expect.soft(listAudit.violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)]), `${theme}/${dir}/list`).toEqual([])
          // Detail headings belong to their own example document. The shared
          // capture grid includes unrelated headings before the native H5.
          for (const name of ["detail", "detail-no-header", "detail-link"]) {
            await fixture(detailPage, name, false, query)
            const detailAudit = await new AxeBuilder({ page: detailPage }).include(`[data-fixture="message-view-${name}"]`).analyze()
            expect.soft(detailAudit.violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)]), `${theme}/${dir}/${name}`).toEqual([])
          }
        }
        expect.soft(problems, problems.slice(0, 20).join("\n")).toEqual([])
      }
    } finally { writeComparisonReport() }
  })
}
