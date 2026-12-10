import { expect, test } from "@playwright/test"

test("form footer opens the named MessageView with headings for the Storybook host", async ({ page }) => {
  await page.goto("/iframe.html?id=overlays-message-view-button--form-footer&viewMode=story")
  const form = page.getByRole("form", { name: "Order validation" })
  await expect(form.getByRole("heading", { name: "Order validation", level: 2 })).toBeVisible()
  await form.getByRole("textbox", { name: "Order reference" }).fill("PO-7425")
  const trigger = form.getByRole("button", { name: "1 Error Type" })
  await trigger.press("Enter")
  const dialog = page.getByRole("dialog", { name: "Order messages" })
  await expect(dialog.getByRole("heading", { name: "Order messages", level: 3 })).toBeVisible()
  await dialog.getByRole("option", { name: "1 Error" }).click()
  await dialog.locator('[data-message-id="address"]').press("Enter")
  await expect(dialog.getByRole("button", { name: "Navigate Back" })).toBeFocused()
  await expect(dialog.getByRole("heading", { name: "Enter a delivery address", level: 4 })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
})
