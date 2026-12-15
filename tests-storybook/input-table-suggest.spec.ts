import { devices, expect, test } from "@playwright/test"

for (const device of ["Pixel 5", "iPhone 13"] as const) {
  for (const direction of ["ltr", "rtl"] as const) {
    for (const controlled of [false, true]) test(`Input Table Suggest delivers both phone Enter observers once (${device}, ${direction}, controlled=${controlled})`, async ({ browser, baseURL }) => {
      const page = await browser.newPage({ ...devices[device], deviceScaleFactor: 1 })
      try {
        const args = controlled ? "&args=open:!true" : ""
        await page.goto(`${baseURL}/iframe.html?viewMode=story&id=forms-input-table-suggest--keyboard-observers&globals=dir:${direction}${args}`)
        const field = page.getByRole("textbox", { name: "Supplier", exact: true })
        if (!controlled) await field.tap()
        const dialog = page.getByRole("dialog", { name: "Available Values" })
        const editor = dialog.getByRole("textbox")
        await expect(editor).toBeFocused()
        await expect(dialog).toHaveCSS("direction", direction)
        await editor.fill("Shanghai")
        await expect(dialog.getByRole("gridcell", { name: "SUP-052" })).toBeVisible()
        await editor.press("ArrowDown")
        await expect(dialog.getByRole("row", { selected: true })).toContainText("SUP-052")
        await editor.press("Enter")
        if (!controlled) await expect(dialog).toHaveCount(0)
        const focusedField = controlled ? editor : field
        await expect(focusedField).toBeFocused()
        await expect(focusedField).toHaveValue("Northwind")
        await expect.poll(() => page.getByTestId("keyboard-events").textContent()).toBe(
          ["capture ArrowDown", "bubble ArrowDown", "select SUP-052 keyboard", "capture Enter", "bubble Enter"].join("\n"))
      } finally {
        await page.close()
      }
    })
  }
}
