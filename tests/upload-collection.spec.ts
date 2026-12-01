import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  await page.goto(`/index.html#/upload-collection`)
  await page.waitForSelector("html[data-ready=true]")
})

const items = (page: import("@playwright/test").Page) => page.locator("#upload-collection-demo [data-slot=upload-collection-item]")

test("upload-collection: region with a list; states, progress and buttons per state", async ({ page }) => {
  const uc = page.locator("#upload-collection-demo")
  await expect(uc).toHaveAttribute("role", "region")
  await expect(uc).toHaveAttribute("aria-roledescription", "Upload Collection")
  await expect(uc.getByRole("list", { name: "Attachments" })).toBeVisible()
  await expect(items(page)).toHaveCount(4)
  // Complete: no progress, file name is a link.
  await expect(items(page).nth(0).locator("[role=progressbar]")).toHaveCount(0)
  await expect(items(page).nth(0).getByRole("link", { name: "Report.pdf" })).toBeVisible()
  await expect(items(page).nth(0)).toHaveAccessibleName(/Report\.pdf.*Is Active/)
  // Uploading: progress (information state) and a Terminate button.
  await expect(items(page).nth(1).locator("[role=progressbar]")).toHaveAttribute("aria-valuenow", "40")
  await expect(items(page).nth(1)).toContainText("Uploading:")
  await expect(items(page).nth(1).getByRole("button", { name: "Terminate" })).toBeVisible()
  // Error: Retry, "Terminated".
  await expect(items(page).nth(2).getByRole("button", { name: "Retry" })).toBeVisible()
  await expect(items(page).nth(2)).toContainText("Terminated:")
  // Ready: "Pending".
  await expect(items(page).nth(3)).toContainText("Pending:")
  for (let i = 0; i < 4; i++) await expect(items(page).nth(i).getByRole("button", { name: "Delete" })).toBeVisible()
  const { violations } = await new AxeBuilder({ page }).include("#upload-collection-demo").analyze()
  expect(violations.map(violation => violation.id)).toEqual([])
})

test("upload-collection: one tab stop; arrows / Home / End navigate; Delete requests deletion", async ({ page }) => {
  await items(page).nth(0).focus()
  await page.keyboard.press("ArrowDown")
  await expect(items(page).nth(1)).toBeFocused()
  await page.keyboard.press("End")
  await expect(items(page).nth(3)).toBeFocused()
  await page.keyboard.press("Home")
  await expect(items(page).nth(0)).toBeFocused()
  await expect(items(page).nth(0)).toHaveAttribute("tabindex", "0")
  await expect(items(page).nth(1)).toHaveAttribute("tabindex", "-1")
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("Delete")
  await expect(page.locator("#upload-collection-demo-log")).toHaveText("Deleted Photo.jpg")
  await expect(items(page)).toHaveCount(3)
})

test("upload-collection: retry, terminate and delete buttons call back", async ({ page }) => {
  await items(page).nth(1).getByRole("button", { name: "Terminate" }).click()
  await expect(items(page).nth(1)).toHaveAttribute("data-upload-state", "error")
  await items(page).nth(1).getByRole("button", { name: "Retry" }).click()
  await expect(items(page).nth(1)).toHaveAttribute("data-upload-state", "uploading")
  await items(page).nth(0).getByRole("button", { name: "Delete" }).click()
  await expect(page.locator("#upload-collection-demo-log")).toHaveText("Deleted Report.pdf")
})

test("upload-collection: drag overlay over the page, drop overlay over the collection", async ({ page }) => {
  const dt = await page.evaluateHandle(() => {
    const d = new DataTransfer()
    d.items.add(new File(["x"], "new.txt", { type: "text/plain" }))
    return d
  })
  await page.locator("body").dispatchEvent("dragenter", { dataTransfer: dt })
  const overlay = page.locator("#upload-collection-demo [data-slot=upload-collection-overlay]")
  await expect(overlay).toHaveAttribute("data-mode", "drag")
  await expect(overlay).toHaveText("Drag files here")
  await overlay.dispatchEvent("dragenter", { dataTransfer: dt })
  await expect(overlay).toHaveAttribute("data-mode", "drop")
  await expect(overlay).toHaveText("Drop files to upload them")
  await overlay.dispatchEvent("drop", { dataTransfer: dt })
  await expect(overlay).toHaveCount(0)
  await expect(items(page).last()).toContainText("new.txt")
})

for (const [locale, dir, names] of [
  ["de-DE", "ltr", { delete: "Löschen", edit: "Bearbeiten", cancel: "Abbrechen" }],
  ["zh-CN", "ltr", { delete: "删除", edit: "编辑", cancel: "取消" }],
  ["ar-EG", "rtl", { delete: "حذف", edit: "تحرير", cancel: "إلغاء" }],
] as const) test(`upload-collection: Delete and native rename Cancel are distinct in ${locale}`, async ({ page, browser }) => {
  const reference = await browser.newPage()
  const fixture = "upload-collection-complete"
  const query = `?fixtures&only=${fixture}&locale=${locale}&dir=${dir}`
  try {
    await Promise.all([page.goto(`/index.html${query}`), reference.goto(`/ui5.html${query}`)])
    await Promise.all([page, reference].map(current => current.waitForSelector("html[data-ready=true]")))
    const [ours, native] = [page, reference].map(current => current.locator(`[data-fixture="${fixture}"]`))
    await expect(native.getByRole("button", { name: names.delete, exact: true })).toBeVisible()
    await expect(ours.getByRole("button", { name: names.delete, exact: true })).toBeVisible()
    const nativeActive = await native.getByRole("listitem").evaluate(item => {
      const ids = item.getAttribute("aria-labelledby")!.split(" ")
      return (item.getRootNode() as ShadowRoot).getElementById(ids.at(-1)!)?.textContent
    })
    expect(nativeActive).toBeTruthy()
    const rowName = `LaptopHT-1000.jpg Uploaded by John Doe ${nativeActive}`
    // The browser snapshot checks the file and translated Active hint.
    // The tree matrix separately compares Chromium's action-inclusive AX name.
    await expect(native.getByRole("listitem")).toHaveAccessibleName(rowName)
    await expect(ours.getByRole("listitem")).toHaveAccessibleName(rowName)
    await expect(ours.getByRole("region")).toHaveAttribute("aria-roledescription", (await native.getByRole("region").getAttribute("aria-roledescription"))!)
    // Show the optional Edit action on the reference and enter the native rename mode.
    const nativeItem = native.locator("ui5-upload-collection-item")
    await nativeItem.evaluate(item => item.setAttribute("type", "Detail"))
    const edit = native.getByRole("button", { name: names.edit, exact: true })
    await edit.click()
    const cancel = native.getByRole("button", { name: names.cancel, exact: true })
    await expect(cancel).toBeVisible()
    await expect(native.getByRole("button", { name: names.delete, exact: true })).toHaveCount(0)
    await cancel.click()
    await expect(native.getByRole("button", { name: names.delete, exact: true })).toBeVisible()
    await expect(ours.getByRole("button", { name: names.cancel, exact: true })).toHaveCount(0)
  } finally { await reference.close() }
})


test("upload-collection: the empty file list retains the native focus target", async ({ page, browser }) => {
  const reference = await browser.newPage()
  const query = "?fixtures&only=upload-collection-empty"
  try {
    for (const current of [page, reference]) {
      await current.goto(`/${current === page ? "index" : "ui5"}.html${query}`)
      await current.waitForSelector("html[data-ready=true]")
      const cell = current.locator('[data-fixture="upload-collection-empty"]')
      const row = cell.getByRole("listitem")
      await expect(row).toHaveAttribute("tabindex", "0")
      await row.focus()
      await expect(row).toBeFocused()
      await expect(cell.getByRole("heading", { name: "No files found" })).toBeVisible()
    }
  } finally { await reference.close() }
})

for (const direction of ["ltr", "rtl"]) test(`upload-collection: F2 toggles focus between the row and its linked file in ${direction}`, async ({ page, browser }) => {
  const reference = await browser.newPage()
  const query = `?fixtures&only=upload-collection-link&dir=${direction}`
  try {
    for (const current of [page, reference]) {
      await current.goto(`/${current === page ? "index" : "ui5"}.html${query}`)
      await current.waitForSelector("html[data-ready=true]")
      const cell = current.locator('[data-fixture="upload-collection-link"]')
      const row = cell.getByRole("listitem")
      const link = cell.getByRole("link", { name: "LaptopHT-1000.jpg" })
      await row.focus()
      await expect(row).toBeFocused()
      await row.press("F2")
      await expect(link).toBeFocused()
      await link.press("F2")
      await expect(row).toBeFocused()
    }
  } finally { await reference.close() }
})

for (const [locale, direction] of [["en-US", "ltr"], ["de-DE", "ltr"], ["zh-CN", "ltr"], ["ar-EG", "rtl"]] as const) test(`upload-collection: drag and drop overlays keep their native messages in ${locale}`, async ({ page, browser }) => {
  const reference = await browser.newPage()
  const id = "upload-collection-complete"
  const query = `?fixtures&only=${id}&locale=${locale}&dir=${direction}`
  try {
    const messages = []
    for (const [current, native] of [[reference, true], [page, false]] as const) {
      await current.goto(`/${native ? "ui5" : "index"}.html${query}`)
      await current.waitForSelector("html[data-ready=true]")
      const dt = await current.evaluateHandle(() => {
        const data = new DataTransfer()
        data.items.add(new File(["x"], "new.txt", { type: "text/plain" }))
        return data
      })
      const fixture = current.locator(`[data-fixture="${id}"]`)
      const overlay = fixture.locator(native ? ".uc-dnd-overlay" : '[data-slot="upload-collection-overlay"]')
      const text = overlay.locator(native ? ".dnd-overlay-text" : ".fiori-upload-collection__overlay-text")
      await current.locator("body").dispatchEvent("dragenter", { dataTransfer: dt })
      await expect(text).toHaveText(/\S/)
      const drag = await text.textContent()
      await overlay.dispatchEvent("dragenter", { dataTransfer: dt })
      await expect(text).not.toHaveText(drag!)
      const drop = await text.textContent()
      expect(drop).toBeTruthy()
      messages.push([drag, drop])
    }
    expect(messages[1]).toEqual(messages[0])
  } finally { await reference.close() }
})

test("upload-collection: inherited item role and popup attributes reach the native file row", async ({ page, browser }) => {
  const reference = await browser.newPage()
  const id = "upload-collection-complete"
  const query = `?fixtures&only=${id}&upload-item-attributes`
  try {
    for (const current of [page, reference]) {
      await current.goto(`/${current === page ? "index" : "ui5"}.html${query}`)
      await current.waitForSelector("html[data-ready=true]")
      const fixture = current.locator(`[data-fixture="${id}"]`)
      await expect(fixture.getByRole("list", { name: "Attachments" })).toBeVisible()
      const row = fixture.getByRole("listitem")
      await expect(row).toHaveAttribute("role", "listitem")
      await expect(row).toHaveAttribute("aria-haspopup", "dialog")
      await expect(row).toHaveAttribute("aria-posinset", "2")
      await expect(row).toHaveAttribute("aria-setsize", "7")
    }
  } finally { await reference.close() }
})
