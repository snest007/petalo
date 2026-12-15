import AxeBuilder from "@axe-core/playwright"
import { devices, expect, test, type Locator, type Page } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  await page.goto(`/index.html#/value-help-dialog`)
  await page.waitForSelector("html[data-ready=true]")
})

const openMulti = async (page: Page) => {
  await page.locator("#value-help-dialog-demo").getByRole("button", { name: "Open value help", exact: true }).click()
  const dialog = page.getByRole("dialog", { name: "Product", exact: true })
  await expect(dialog).toBeVisible()
  return dialog
}

test("value-help-dialog: guideline structure (tabs, search, Go, Show Filters, Items (n), tokens, OK/Cancel)", async ({ page }) => {
  const dialog = await openMulti(page)
  await expect(dialog.getByRole("tab")).toHaveText(["Search and Select (0)", "Define Conditions (0)"])
  await expect(dialog.getByRole("searchbox", { name: "Search" })).toBeVisible()
  await expect(dialog.getByRole("button", { name: "Go" })).toBeVisible()
  await expect(dialog.getByRole("button", { name: "Show Filters" })).toBeVisible()
  await expect(dialog.getByRole("grid", { name: "Items (7)" })).toBeVisible()
  await expect(dialog.getByRole("columnheader")).toHaveText(["", "Product ID", "Product Name", "Category", "Color"])
  await expect(dialog.getByText("Selected Items and Conditions (0)")).toBeVisible()
  await expect(dialog.locator("[data-slot=dialog-footer]").getByRole("button")).toHaveText(["OK", "Cancel"])
})

test("value-help-dialog: rows toggle with Space / click; tokens; Delete removes a token; OK returns the selection", async ({ page }) => {
  const dialog = await openMulti(page)
  const rows = dialog.locator("tbody tr[data-row]")
  await expect(rows.first()).toHaveAttribute("tabindex", "0")
  await rows.first().focus()
  await page.keyboard.press("Space")
  await expect(rows.first()).toHaveAttribute("aria-selected", "true")
  await page.keyboard.press("ArrowDown")
  await expect(rows.nth(1)).toBeFocused()
  await page.keyboard.press("End")
  await expect(rows.last()).toBeFocused()
  await page.keyboard.press("Space")
  await rows.nth(3).click()
  const tokens = dialog.locator("[data-slot=value-help-token]")
  await expect(tokens).toHaveText(["Notebook Basic 15 (HT 1000)", "Speakers (PD-106)", "Keyboard (PD-101)"])
  await expect(dialog.getByRole("tab", { name: "Search and Select (3)" })).toBeVisible()
  await tokens.nth(1).getByRole("button").focus()
  await page.keyboard.press("Delete")
  await expect(tokens).toHaveText(["Notebook Basic 15 (HT 1000)", "Keyboard (PD-101)"])
  await expect(tokens.nth(1).getByRole("button")).toBeFocused()
  await dialog.getByRole("button", { name: "OK", exact: true }).click()
  await expect(dialog).toHaveCount(0)
  const demo = page.locator("#value-help-dialog-demo")
  await expect(demo.locator("#value-help-dialog-demo-multi")).toHaveValue("")
  await expect(demo.locator("[data-slot=token]")).toHaveText(["Notebook Basic 15 (HT 1000)", "Keyboard (PD-101)"])
})

test("value-help-dialog: search and filters narrow the table on Go / Enter", async ({ page }) => {
  const dialog = await openMulti(page)
  await dialog.getByRole("searchbox").fill("note")
  await expect(dialog.locator("tbody tr[data-row]")).toHaveCount(7) // only on Go
  await dialog.getByRole("button", { name: "Go" }).click()
  await expect(dialog.locator("tbody tr[data-row]")).toHaveCount(3)
  await dialog.getByRole("searchbox").fill("")
  await dialog.getByRole("button", { name: "Show Filters" }).click()
  await expect(dialog.getByRole("button", { name: "Hide Filters" })).toBeVisible()
  const color = dialog.locator("[data-slot=value-help-filters]").getByLabel("Color")
  await color.fill("black")
  await expect(color).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(dialog.getByRole("grid", { name: "Items (3)" })).toBeVisible()
  // Select all selects the visible rows.
  await dialog.getByRole("checkbox", { name: "Select All" }).click()
  await expect(dialog.getByText("Selected Items and Conditions (3)")).toBeVisible()
})

test("value-help-dialog: Define Conditions — operator select, value rows, add / remove; tokens", async ({ page }) => {
  const dialog = await openMulti(page)
  await dialog.getByRole("tab", { name: /Define Conditions/ }).click()
  const rows = dialog.locator("[data-slot=value-help-condition]")
  await expect(rows).toHaveCount(1)
  await rows.first().getByRole("combobox", { name: "Operator" }).click()
  await page.getByRole("option", { name: "starts with" }).click()
  await rows.first().getByRole("textbox", { name: "Value" }).fill("H")
  await dialog.getByRole("button", { name: "Add" }).click()
  await expect(rows).toHaveCount(2)
  await rows.nth(1).getByRole("combobox", { name: "Operator" }).focus()
  await expect(rows.nth(1).getByRole("combobox", { name: "Operator" })).toBeFocused()
  await page.keyboard.press("ArrowDown") // Select: arrows change the value while closed → "between"
  await rows.nth(1).getByRole("textbox", { name: "From" }).fill("1")
  await rows.nth(1).getByRole("textbox", { name: "To" }).fill("5")
  const tokens = dialog.locator("[data-slot=value-help-token]")
  await expect(tokens).toHaveText(["H*", "1...5"])
  await expect(dialog.getByRole("tab", { name: "Define Conditions (2)" })).toBeVisible()
  await rows.first().getByRole("button", { name: "Remove Condition" }).click()
  await expect(tokens).toHaveText(["1...5"])
  await dialog.getByRole("button", { name: "Remove All" }).click()
  await expect(tokens).toHaveCount(0)
})

test("value-help-dialog: Escape cancels and returns focus; focus is trapped", async ({ page }) => {
  const dialog = await openMulti(page)
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("Tab")
    expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true)
  }
  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)
  await expect(page.locator("#value-help-dialog-demo-multi")).toBeFocused()
})

test("value-help-dialog: single selection — no tabs/tokens/OK; Enter on a row confirms", async ({ page }) => {
  await page.locator("#value-help-dialog-demo-open-single").click()
  const dialog = page.getByRole("dialog", { name: "Select: Product" })
  await expect(dialog.getByRole("tab")).toHaveCount(0)
  await expect(dialog.getByRole("checkbox")).toHaveCount(0)
  await expect(dialog.locator("[data-slot=dialog-footer]").getByRole("button")).toHaveText(["Cancel"])
  const rows = dialog.locator("tbody tr[data-row]")
  await rows.first().focus()
  await page.keyboard.press("ArrowDown")
  await expect(rows.nth(1)).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(dialog).toHaveCount(0)
  await expect(page.locator("#value-help-dialog-demo-single")).toHaveValue("HT 1001")
  await expect(page.locator("#value-help-dialog-demo-open-single")).toBeFocused()
})

test("value-help-dialog: stable desktop bounds through filter, empty result, tabs and selections", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const dialog = await openMulti(page)
  const initial = await dialog.boundingBox()
  expect(initial?.width).toBe(1080)
  await dialog.getByRole("button", { name: "Show Filters" }).click()
  await expect(dialog.locator("[data-slot=value-help-filters]")).toBeVisible()
  expect(await dialog.boundingBox()).toEqual(initial)
  const search = dialog.getByRole("searchbox")
  await search.fill("no-results-xyz")
  await expect(search).toBeFocused()
  await search.press("Enter")
  await expect(dialog.getByRole("gridcell", { name: "No data" })).toBeVisible()
  await expect(dialog.locator("[aria-live=polite]")).toHaveText("Items (0): No data")
  await expect(dialog.getByRole("checkbox", { name: "Select All" })).toBeDisabled()
  expect(await dialog.boundingBox()).toEqual(initial)
  await dialog.getByRole("button", { name: "Hide Filters" }).click()
  await expect(dialog.locator("[data-slot=value-help-filters]")).toHaveCount(0)
  await search.fill("")
  await search.press("Enter")
  await expect(dialog.locator("tbody tr[data-row]")).toHaveCount(7)
  await dialog.locator("tbody tr[data-row]").first().click()
  await expect(dialog.getByRole("tab", { name: "Search and Select (1)" })).toBeVisible()
  expect(await dialog.boundingBox()).toEqual(initial)
  await dialog.getByRole("tab", { name: /Define Conditions/ }).click()
  await dialog.getByRole("textbox", { name: "Value", exact: true }).evaluate(el => {
    const clipboardData = new DataTransfer()
    clipboardData.setData("text/plain", Array.from({ length: 20 }, (_, i) => `PD-${i + 1}`).join("\r\n"))
    el.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }))
  })
  const conditions = dialog.locator("[data-slot=value-help-conditions]")
  await expect(conditions.locator("[data-slot=value-help-condition]")).toHaveCount(20)
  await expect(dialog.getByRole("tab", { name: "Define Conditions (20)" })).toBeVisible()
  await expect(dialog.locator("[data-slot=value-help-token]").last()).toHaveText("=PD-20")
  await expect.poll(() => conditions.evaluate(el => el.scrollHeight - el.clientHeight)).toBeGreaterThan(0)
  await expect(dialog.getByRole("button", { name: "Cancel", exact: true })).toBeInViewport()
  expect(await dialog.boundingBox()).toEqual(initial)
})

test("value-help-dialog: tablet landscape and portrait use device widths within the available viewport", async ({ browser }) => {
  for (const [preset, width, height, expected] of [
    ["iPad (gen 7) landscape", 1024, 768, 920],
    ["iPad (gen 7)", 768, 1024, 600],
    ["iPad (gen 7) landscape", 900, 670, 810],
  ] as const) {
    const page = await browser.newPage({ ...devices[preset], viewport: { width, height }, deviceScaleFactor: 1 })
    try {
      await page.goto("/index.html?density=compact#/value-help-dialog")
      const dialog = await openMulti(page)
      await expect(dialog).toHaveAttribute("data-vhd-device", "tablet")
      await expect(dialog).toHaveCSS("width", `${expected}px`)
      const initial = await dialog.boundingBox()
      await dialog.getByRole("tab", { name: /Define Conditions/ }).click()
      expect(await dialog.boundingBox()).toEqual(initial)
    } finally {
      await page.close()
    }
  }
})

test("value-help-dialog: deleting field tokens updates the next draft and Cancel discards edits", async ({ page }) => {
  const demo = page.locator("#value-help-dialog-demo")
  const input = demo.locator("#value-help-dialog-demo-multi")
  await input.focus()
  await input.press("F4")
  let dialog = page.getByRole("dialog", { name: "Product", exact: true })
  await expect(dialog.getByRole("tab", { name: /Search and Select/ })).toBeFocused()
  await dialog.locator("tbody tr[data-row]").first().click()
  await dialog.locator("tbody tr[data-row]").nth(3).click()
  await dialog.getByRole("tab", { name: /Define Conditions/ }).click()
  await dialog.getByRole("textbox", { name: "Value", exact: true }).fill("PD")
  await dialog.getByRole("button", { name: "OK", exact: true }).click()
  await expect(input).toBeFocused()
  await expect(input).toHaveValue("")
  const tokens = demo.locator("[data-slot=token]")
  await expect(tokens).toHaveText(["Notebook Basic 15 (HT 1000)", "Keyboard (PD-101)", "=PD"])
  await tokens.last().locator(".fiori-token__icon").click()
  await expect(tokens).toHaveText(["Notebook Basic 15 (HT 1000)", "Keyboard (PD-101)"])
  await input.focus()
  await input.press("Backspace")
  await expect(tokens.last()).toBeFocused()
  await tokens.last().press("Delete")
  await expect(tokens).toHaveText(["Notebook Basic 15 (HT 1000)"])
  dialog = await openMulti(page)
  await expect(dialog.locator("[data-slot=value-help-token]")).toHaveText(["Notebook Basic 15 (HT 1000)"])
  await expect(dialog.getByRole("tab", { name: "Define Conditions (0)" })).toBeVisible()
  await dialog.locator("tbody tr[data-row]").first().click()
  await dialog.locator("tbody tr[data-row]").nth(1).click()
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click()
  await expect(tokens).toHaveText(["Notebook Basic 15 (HT 1000)"])
  dialog = await openMulti(page)
  await expect(dialog.locator("tbody tr[data-row]").first()).toHaveAttribute("aria-selected", "true")
  await expect(dialog.locator("tbody tr[data-row]").nth(1)).toHaveAttribute("aria-selected", "false")
})

test("value-help-dialog: field draft prefills F4 and icon search and is replaced only by a matching new token", async ({ page }) => {
  const demo = page.locator("#value-help-dialog-demo")
  const input = demo.locator("#value-help-dialog-demo-multi")
  const tokens = demo.locator("[data-slot=token]")
  const dialog = await openMulti(page)
  const rows = dialog.locator("tr[data-row]")
  const search = dialog.getByRole("searchbox")
  const ok = dialog.getByRole("button", { name: "OK", exact: true })
  const cancel = dialog.getByRole("button", { name: "Cancel", exact: true })
  const notebook = "Notebook Basic 15 (HT 1000)"
  const mouse = "Mouse (PD-102)"
  await rows.first().click()
  await ok.click()
  await expect(input).toBeFocused()
  await expect(tokens).toHaveText([notebook])
  await input.fill("PD-101")

  async function reachedDraftResults() {
    await expect(search).toHaveValue("PD-101")
    await expect(rows).toHaveCount(1)
    await expect(rows.first()).toContainText("Keyboard")
  }
  async function checkField(value: string, expectedTokens: string[]) {
    await expect(dialog).toHaveCount(0)
    await expect(input).toBeFocused()
    await expect(input).toHaveValue(value)
    await expect(tokens).toHaveText(expectedTokens)
  }

  await input.press("F4")
  await reachedDraftResults()
  await ok.click()
  await checkField("PD-101", [notebook])

  await openMulti(page)
  await reachedDraftResults()
  await search.fill("Mouse")
  await search.press("Enter")
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText("Mouse")
  await rows.first().click()
  await cancel.click()
  await checkField("PD-101", [notebook])

  await input.press("F4")
  await reachedDraftResults()
  await expect(dialog.getByRole("tab", { name: /Search and Select/ })).toBeFocused()
  await page.keyboard.press("Escape")
  await checkField("PD-101", [notebook])

  await openMulti(page)
  await reachedDraftResults()
  await search.fill("Mouse")
  await search.press("Enter")
  await expect(rows.first()).toContainText("Mouse")
  await rows.first().click()
  await ok.click()
  await checkField("PD-101", [notebook, mouse])

  await input.press("F4")
  await reachedDraftResults()
  await rows.first().focus()
  await expect(rows.first()).toBeFocused()
  await rows.first().press("Space")
  await expect(rows.first()).toHaveAttribute("aria-selected", "true")
  await ok.click()
  await checkField("", [notebook, mouse, "Keyboard (PD-101)"])

  await openMulti(page)
  await expect(search).toHaveValue("")
  await expect(rows).toHaveCount(7)
  await expect(rows.filter({ hasText: "PD-101" })).toHaveAttribute("aria-selected", "true")
})

async function expectRepeatedSearchAnnouncements(dialog: Locator) {
  const search = dialog.getByRole("searchbox")
  const live = dialog.locator("[aria-live=polite]")
  await expect(live).toBeAttached()
  await live.evaluate(region => {
    let updates = 0
    new MutationObserver(() => region.setAttribute("data-query-updates", String(++updates)))
      .observe(region, { childList: true, characterData: true, subtree: true })
  })
  for (const [query, cell] of [
    ["unmatched-A", "No data"], ["unmatched-B", "No data"], ["Keyboard", "Keyboard"], ["Mouse", "Mouse"],
  ]) {
    const before = Number(await live.getAttribute("data-query-updates"))
    await search.fill(query)
    await expect(search).toBeFocused()
    await search.press("Enter")
    await expect(dialog.getByRole("gridcell", { name: cell, exact: true })).toBeVisible()
    await expect.poll(async () => Number(await live.getAttribute("data-query-updates"))).toBeGreaterThan(before)
    await expect(live).toHaveText(cell === "No data" ? /Items.*No data/ : "Items (1)")
    await expect(search).toBeFocused()
    const selectAll = dialog.getByRole("checkbox", { name: "Select All" })
    if (cell === "No data") await expect(selectAll).toBeDisabled()
    else await expect(selectAll).toBeEnabled()
  }
}

test("value-help-dialog: every completed search updates the polite region with the same count", async ({ page }) => {
  await expectRepeatedSearchAnnouncements(await openMulti(page))
})

test("value-help-dialog: phone draft prefill and repeated live updates keep search focus", async ({ browser }) => {
  const page = await browser.newPage({ ...devices["iPhone 13"], viewport: { width: 390, height: 664 } })
  try {
    await page.goto("/index.html?density=compact#/value-help-dialog")
    const draft = page.locator("#value-help-dialog-demo-multi")
    await draft.fill("PD-101")
    await openMulti(page)
    const dialog = page.locator("[data-slot=value-help-dialog]")
    await dialog.getByRole("button", { name: "Search and Select", exact: true }).click()
    await expect(dialog).toHaveAccessibleName("Search and Select")
    await expect(dialog.getByRole("searchbox")).toHaveValue("PD-101")
    await expect(dialog.locator("tr[data-row]")).toHaveCount(1)
    await expectRepeatedSearchAnnouncements(dialog)
    await dialog.getByRole("button", { name: "OK", exact: true }).click()
    await expect(draft).toHaveValue("PD-101")
    await expect(draft).toBeFocused()
  } finally {
    await page.close()
  }
})

test("value-help-dialog: RTL tab and token keys follow reading direction and the open dialog is axe clean", async ({ page }) => {
  await page.goto("/index.html?theme=sap_horizon_hcb&density=cozy&dir=rtl#/value-help-dialog")
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
  const dialog = await openMulti(page)
  const searchTab = dialog.getByRole("tab", { name: /Search and Select/ })
  const conditionsTab = dialog.getByRole("tab", { name: /Define Conditions/ })
  await expect(searchTab).toBeFocused()
  await searchTab.press("ArrowLeft")
  await expect(conditionsTab).toBeFocused()
  await conditionsTab.press("ArrowRight")
  await expect(searchTab).toBeFocused()
  await searchTab.press("Enter")
  const rows = dialog.locator("tbody tr[data-row]")
  await rows.first().click()
  await rows.nth(1).click()
  const tokens = dialog.locator("[data-slot=value-help-token]").getByRole("button")
  await tokens.first().focus()
  await expect(tokens.first()).toBeFocused()
  await tokens.first().press("ArrowLeft")
  await expect(tokens.last()).toBeFocused()
  const scan = await new AxeBuilder({ page }).include("[data-slot=value-help-dialog]").analyze()
  expect(scan.violations.map(v => v.id)).toEqual([])
})
