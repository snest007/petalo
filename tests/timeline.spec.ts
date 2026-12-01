import { expect, test } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test.beforeEach(async ({ page }) => {
  await page.goto(`/index.html#/timeline`)
  await page.waitForSelector("html[data-ready=true]")
})

const bubbles = (root: import("@playwright/test").Locator) => root.locator(".fiori-tli__bubble:visible")

test("timeline is a labelled region with a tree when it has groups, a list otherwise", async ({ page }) => {
  const v = page.locator("#timeline-vertical")
  await expect(v.getByRole("region", { name: "Timeline Order history" })).toBeVisible()
  await expect(v.getByRole("tree")).toBeVisible()
  const h = page.locator("#timeline-horizontal")
  await expect(h.getByRole("list")).toBeVisible()
  await expect(h.getByRole("listitem")).toHaveCount(3)
})

test("items form one Tab stop; arrows move, without wrapping", async ({ page }) => {
  const h = page.locator("#timeline-horizontal")
  const items = bubbles(h)
  await expect(h.locator('[data-timeline-nav][tabindex="0"]')).toHaveCount(1)
  await items.nth(0).focus()
  await page.keyboard.press("ArrowLeft")
  await expect(items.nth(0)).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(items.nth(1)).toBeFocused()
  await expect(items.nth(1)).toHaveAttribute("tabindex", "0")
  await expect(items.nth(0)).toHaveAttribute("tabindex", "-1")
  await page.keyboard.press("End")
  await expect(items.nth(2)).toBeFocused()
  await page.keyboard.press("Home")
  await expect(items.nth(0)).toBeFocused()
  await page.keyboard.press("PageDown")
  await expect(items.nth(2)).toBeFocused()
  await page.keyboard.press("PageUp")
  await expect(items.nth(0)).toBeFocused()
})

test("vertical navigation passes through the group toggle and skips collapsed items", async ({ page }) => {
  const v = page.locator("#timeline-vertical")
  const toggle = v.getByRole("button", { name: "Last week, expanded" })
  await bubbles(v).nth(0).focus()
  await page.keyboard.press("ArrowDown")
  await expect(toggle).toBeFocused()
  await page.keyboard.press("Space")
  const collapsed = v.getByRole("button", { name: "Last week, collapsed" })
  await expect(collapsed).toHaveAttribute("aria-pressed", "true")
  await expect(v.locator("[data-slot=timeline-group-item] [data-slot=timeline-item]").first()).toBeHidden()
  await page.keyboard.press("ArrowDown")
  await expect(v.locator(".fiori-tli__bubble", { hasText: "Order created" })).toBeFocused()
})

test("from the last item the arrow reaches Load More, which loads and returns with ArrowUp", async ({ page }) => {
  const v = page.locator("#timeline-vertical")
  const more = v.getByRole("button", { name: "Load More" })
  await bubbles(v).nth(0).focus()
  await page.keyboard.press("End")
  await page.keyboard.press("ArrowDown")
  await expect(more).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(v.getByText("Older entry 1")).toBeVisible()
  await page.keyboard.press("ArrowUp")
  await expect(v.locator(".fiori-tli__bubble", { hasText: "Older entry 1" })).toBeFocused()
})

test("F2 moves into the item's link and back; the clickable name fires", async ({ page }) => {
  const v = page.locator("#timeline-vertical")
  const bubble = v.locator(".fiori-tli__bubble", { hasText: "sent a message" })
  await bubble.focus()
  await page.keyboard.press("F2")
  const link = bubble.locator("[data-slot=link]")
  await expect(link).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(link).toContainText("Clicked 1×")
  await page.keyboard.press("F2")
  await expect(bubble).toBeFocused()
})

test("list keeps the native name and grouped items include their visible text", async ({ page }) => {
  const listItem = page.locator("#timeline-horizontal .fiori-tli__bubble", { hasText: "Kick-off" })
  await expect(listItem).toHaveAttribute("aria-label", "Kick-off, Jan 12")
  const treeItem = page.locator("#timeline-vertical").getByRole("treeitem", { name: /Called supplier/ }).last()
  await expect(treeItem).toHaveAttribute("aria-description", "Positive State")
  await expect(treeItem).toHaveAccessibleName(/Called supplier.*Delivery confirmed\./)
  await expect(treeItem).not.toHaveAttribute("aria-label")
})

test("horizontal layout: focus scrolls the item into view and the wheel scrolls sideways", async ({ page }) => {
  const h = page.locator("#timeline-horizontal")
  await h.evaluate((el) => ((el as HTMLElement).style.width = "14rem"))
  const scroller = h.locator(".fiori-timeline__scroll-container")
  await bubbles(h).nth(0).focus()
  await page.keyboard.press("End")
  await expect.poll(() => scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
  await scroller.evaluate((el) => (el.scrollLeft = 0))
  await scroller.hover()
  await page.mouse.wheel(0, 60)
  await expect.poll(() => scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
})


test("timeline: RTL mirrors horizontal keyboard navigation", async ({ page }) => {
  await page.goto("/index.html?dir=rtl#/timeline")
  await page.waitForSelector("html[data-ready=true]")
  const root = page.locator("#timeline-horizontal")
  const items = root.locator(".fiori-tli__bubble:visible")
  await items.first().focus()
  await expect(items.first()).toBeFocused()
  await page.keyboard.press("ArrowLeft")
  await expect(items.nth(1)).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(items.first()).toBeFocused()
})

for (const [locale, id] of [["de-DE", "timeline-tooltip"], ["zh-CN", "timeline-tooltip"], ["ar-EG", "timeline-tooltip-rtl"]]) {
  test(`Timeline locale keeps the region, item names and decorative tooltip (${locale})`, async ({ page, context }) => {
    const native = await context.newPage()
    try {
      const query = `only=${id}&locale=${locale}`
      await Promise.all([
        page.goto(`/index.html?fixtures&${query}`),
        native.goto(`/ui5.html?${query}`),
      ])
      await native.waitForSelector("html[data-ready=true]")
      const selector = `[data-fixture="${id}"]`
      const ours = page.locator(selector)
      const reference = native.locator(selector)
      const region = await reference.getByRole("region").getAttribute("aria-label")
      expect(region).toContain("Orders")
      for (const role of ["region", "list"] as const) await expect(ours.getByRole(role)).toHaveAccessibleName(region!)
      const nativeItem = reference.getByRole("listitem")
      const name = await nativeItem.getAttribute("aria-label")
      const description = await nativeItem.getAttribute("aria-description")
      await expect(ours.getByRole("listitem")).toHaveAccessibleName(name!)
      await expect(ours.getByRole("listitem")).toHaveAccessibleDescription(description!)
      await expect(ours.locator(".fiori-tli__icon-outer")).toHaveAttribute("title", "Meeting")
      await expect(ours.getByRole("img")).toHaveCount(0)
      await expect(reference.getByRole("img")).toHaveCount(0)
      const axe = await new AxeBuilder({ page }).include(selector).analyze()
      expect(axe.violations).toEqual([])
    } finally {
      await native.close()
    }
  })
}

test("Timeline keeps explicit text precedence and uses the Load More name on its button", async ({ page }) => {
  const grow = page.locator("#timeline-vertical").getByRole("button", { name: "Load More" })
  await expect(grow).toBeVisible()
  await expect(grow).toHaveAccessibleDescription("Load More")
  await page.goto("/index.html?fixtures&only=timeline-tooltip&locale=de-DE&timeline-overrides")
  const timeline = page.locator('[data-fixture="timeline-tooltip"]')
  await expect(timeline.getByRole("region")).toHaveAccessibleName("Activity Orders")
  await expect(timeline.getByRole("listitem")).toHaveAccessibleName("Supplier sync, Stage complete, Meeting")
})

test("Timeline groups keep the visible name and body while retaining the link and state", async ({ page, context }) => {
  const native = await context.newPage()
  try {
    const id = "timeline-vertical-group"
    const query = `only=${id}`
    const selector = `[data-fixture="${id}"]`
    await Promise.all([
      page.goto(`/index.html?fixtures&${query}`),
      native.goto(`/ui5.html?${query}`),
    ])
    await native.waitForSelector("html[data-ready=true]")
    const ours = page.locator(selector)
    const reference = native.locator(selector)
    const rows = ours.locator('.fiori-tli__bubble[role="treeitem"]')
    await expect(rows).toHaveCount(4)
    for (const row of await rows.all()) await expect(row).toHaveAccessibleName((await row.innerText()).replace(/\s+/g, " ").trim())
    await expect(ours.getByRole("link", { name: "Ann Lee" })).toBeVisible()
    await expect(reference.getByRole("link", { name: "Ann Lee" })).toBeVisible()

    const nativeBody = reference.getByRole("treeitem", { name: /^Called supplier/ })
    // The content is a light-DOM text node assigned to the native shadow slot.
    await expect(nativeBody.locator(".ui5-tli-desc")).toBeVisible()
    await expect(reference.locator('ui5-timeline-item[title-text="Called supplier"]')).toContainText("Delivery confirmed.")
    await expect(nativeBody).toHaveAccessibleName("Called supplier, Dec 20, 2026, 16:30")
    const axe = await new AxeBuilder({ page }).include(selector).withRules(["label-content-name-mismatch"]).analyze()
    expect(axe.violations).toEqual([])
  } finally {
    await native.close()
  }
})
