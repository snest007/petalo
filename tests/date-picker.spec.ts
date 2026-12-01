import { writeFileSync } from "node:fs"
import AxeBuilder from "@axe-core/playwright"
import { devices, expect, test, type Page } from "@playwright/test"
import { treeBaselineDate } from "./a11y-tree-baseline"
import { captureAX, diffTree } from "./a11y-tree-normalize"

// The open picker popover (only one is open at a time).
const popover = (page: Page) => page.locator("[data-slot=picker-popover]")
const phoneContext = {
  viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true, userAgent: devices["Pixel 7"].userAgent,
}

for (const dir of ["ltr", "rtl"]) test(`DatePicker ${dir} input owns the native name and description channels`, async ({ page }) => {
  for (const mode of ["direct", "references"]) for (const native of [false, true]) {
    await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=date-picker-value&dir=${dir}&date-picker-aria=${mode}`)
    await page.waitForSelector("html[data-ready=true]")
    const input = page.locator('[data-fixture="date-picker-value"]').getByRole("textbox")
    await expect(input).toHaveAccessibleName("Departure date")
    await expect(input).toHaveAccessibleDescription("Use the local departure date")
    await expect(input).toHaveAttribute("aria-roledescription", "Date Input")
    await expect(input).toHaveAttribute("aria-haspopup", "grid")
    if (!native && mode === "references") {
      await expect(input).toHaveAttribute("aria-labelledby", "date-picker-aria-name")
      await expect(input).toHaveAttribute("aria-describedby", "date-picker-aria-description")
    }
  }
})

test("DatePicker phone cancel uses the native picker's Danish text", async ({ browser }) => {
  const page = await browser.newPage(phoneContext)
  try {
    await page.goto("/?locale=da-DK#/i18n")
    const field = page.locator("#i18n-date")
    await field.getByRole("button", { name: "Åbn vælgeren", exact: true }).click()
    await expect(field.locator('[data-slot="picker-field-icon"]')).toHaveAttribute("aria-label", "Luk vælger")
    const cancel = popover(page).getByRole("button", { name: "Afbryd", exact: true })
    await expect(cancel).toBeVisible()
    await cancel.click()
    await expect(popover(page)).toHaveCount(0)

    await page.goto("/ui5.html?fixtures-phone&only=date-picker-phone&locale=da-DK")
    await page.waitForSelector("html[data-ready=true]")
    const dialog = page.locator("ui5-dialog[open]")
    const nativeField = page.locator('[data-fixture="date-picker-phone"]')
    await expect(dialog).toBeVisible()
    // The native footer is slotted into ui5-dialog from the picker host.
    await expect(nativeField.getByRole("button", { name: "Luk vælger", exact: true })).toBeVisible()
    const nativeCancel = nativeField.getByRole("button", { name: "Afbryd", exact: true })
    await expect(nativeCancel).toBeVisible()
    await nativeCancel.click()
    await expect(dialog).toHaveCount(0)
    await expect(nativeField.getByRole("button", { name: "Åbn vælgeren", exact: true })).toBeVisible()
  } finally { await page.close() }
})

for (const [mode, phone, dir] of [["references", false, "rtl"], ["references", true, "ltr"], ["label", true, "rtl"]] as const) {
  test(`DatePicker ${phone ? "phone" : "desktop"} dialog follows its live ${mode} field name`, async ({ browser }) => {
    const page = await browser.newPage(phone ? phoneContext : undefined)
    try {
      for (const native of [false, true]) {
        const id = "date-picker-value"
        await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=${id}&date-picker-aria=${mode}&dir=${dir}`)
        await page.waitForSelector("html[data-ready=true]")
        const holder = page.locator(`[data-fixture="${id}"]`)
        const input = holder.getByRole("textbox")
        await expect(input).toHaveAccessibleName("Departure date")
        if (phone) await holder.getByRole("button", { name: "Open Picker", exact: true }).click()
        else await input.press("F4")

        const dialog = page.getByRole("dialog")
        await expect(dialog).toHaveAccessibleName("Enter date for Departure date")
        // The SAP grid and footer are distributed into slots in the modal.
        const content = native ? holder : dialog
        await expect(content.getByRole("grid").getByRole("gridcell", { selected: true })).toHaveAccessibleName("March 12, 2024")
        if (phone) await expect(content.getByRole("button", { name: "Cancel", exact: true })).toBeVisible()
        const header = native ? holder.locator('ui5-responsive-popover div[slot="header"]') : dialog.locator(".fiori-picker-phone__title")
        if (phone) await expect(header).toHaveText("Departure date")
        if (!native) {
          // The installed UI5 renders its initial popup name before this label
          // edit. Keep Petalo's open popup synchronized with its field instead.
          await holder.locator("#date-picker-aria-name").evaluate((label) => { label.textContent = "Arrival date" })
          await expect(dialog).toHaveAccessibleName("Enter date for Arrival date")
          if (phone) await expect(header).toHaveText("Arrival date")
        }
      }
    } finally { await page.close() }
  })
}

test("DatePicker uses explicit and component dialog text before the locale pack", async ({ page }) => {
  const id = "date-picker-value"
  for (const [mode, expected] of [["provider", "Pick a date for Departure date"], ["component", "Select Departure date"], ["explicit", "Delivery selection"]]) {
    await page.goto(`/index.html?fixtures&only=${id}&date-picker-aria=references&date-picker-dialog-name=${mode}`)
    await page.waitForSelector("html[data-ready=true]")
    await page.locator(`[data-fixture="${id}"]`).getByRole("textbox").press("F4")
    await expect(page.getByRole("dialog")).toHaveAccessibleName(expected)
  }
})

for (const dir of ["ltr", "rtl"]) for (const phone of [false, true]) {
  test(`DatePicker ${phone ? "phone" : "desktop"} ${dir} pairs the closed input and captures its opener`, async ({ browser }, testInfo) => {
    const [ours, reference] = await Promise.all([browser.newPage(phone ? phoneContext : undefined), browser.newPage(phone ? phoneContext : undefined)])
    try {
      await Promise.all([ours.clock.setFixedTime(treeBaselineDate), reference.clock.setFixedTime(treeBaselineDate)])
      for (const [id, value] of [["date-picker-empty", ""], ["date-picker-value", "Mar 12, 2024"]]) {
        const holder = `[data-fixture="${id}"]`
        const [react, sap] = await Promise.all([ours, reference].map(async (page, side) => {
          await page.goto(`/${side ? "ui5" : "index"}.html?fixtures&only=${id}&dir=${dir}&date-picker-aria=description-ref`)
          await page.waitForSelector("html[data-ready=true]")
          const fieldSelector = side ? `${holder} ui5-datetime-input input[part="input"]` : `${holder} input[data-slot="date-picker"]`
          const triggerSelector = side ? `${holder} ui5-date-picker ui5-icon[slot="icon"]` : `${holder} [data-slot="picker-field-icon"]`
          const field = page.locator(fieldSelector)
          const trigger = page.locator(triggerSelector)
          await expect(field).toHaveValue(value)
          await expect(field).toHaveJSProperty("placeholder", value ? "" : `e.g. Dec 31, ${treeBaselineDate.getFullYear()}`)
          await expect(trigger).toBeVisible()
          if (side && !phone) {
            await expect(trigger).toHaveJSProperty("mode", "Decorative")
            await expect(trigger.locator("svg")).toHaveAttribute("aria-hidden", "true")
          }
          await expect(page.getByRole("dialog")).toHaveCount(0)
          // captureAX binds a shared browser target per page. Bind the next
          // node only after the earlier one has been read by CDP.
          const input = await captureAX(page, fieldSelector)
          // Chromium omits the hidden Petalo icon as an accessibility root.
          // Check the icon's semantic snapshot and capture the containing field.
          const opener = phone || side ? await captureAX(page, triggerSelector) : null
          const closedFixture = opener ? null : await captureAX(page, holder)
          if (!opener) expect(await trigger.ariaSnapshot()).toBe("")
          await trigger.click()
          await expect(page.getByRole("dialog")).toHaveAccessibleName("Enter date for Departure date")
          return { input, opener, closedFixture }
        }))
        const inputDifferences = diffTree(react.input, sap.input)
        writeFileSync(testInfo.outputPath(`${id}-closed-tree.json`), JSON.stringify({ react, sap, inputDifferences }, null, 2) + "\n")
        expect(inputDifferences).toEqual([])
        expect(react.input.ax).toMatchObject([{
          role: "textbox", name: "Departure date", description: "Use the local departure date",
          properties: { hasPopup: "grid", describedby: [{ text: "Use the local departure date", valid: true }] },
        }])
        const openButton = [{ role: "button", name: "Open Picker" }]
        if (phone) expect(react.opener?.snapshot).toMatchObject(openButton)
        // DatePicker.js:_iconMode makes the SAP desktop icon decorative.
        expect(sap.opener?.snapshot).toMatchObject(phone ? openButton : [])
      }
    } finally { await Promise.all([ours.close(), reference.close()]) }
  })
}

for (const dir of ["ltr", "rtl"]) test(`DatePicker desktop ${dir} keeps the icon clickable and the input as the keyboard opener`, async ({ page }) => {
  for (const native of [true, false]) for (const action of ["F4", "Alt+ArrowDown", "pointer"]) {
    await test.step(`${native ? "UI5" : "Petalo"} opens from a closed field with ${action}`, async () => {
      await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=date-picker-value&dir=${dir}`)
      await page.waitForSelector("html[data-ready=true]")
      const fixture = page.locator('[data-fixture="date-picker-value"]')
      const input = fixture.getByRole("textbox")
      const icon = fixture.locator(native ? 'ui5-date-picker ui5-icon[slot="icon"]' : '[data-slot="picker-field-icon"]')
      const dialog = page.getByRole("dialog")
      await fixture.evaluate(node => {
        const after = document.createElement("button")
        after.textContent = "After DatePicker"
        node.after(after)
      })
      await expect(input).toHaveAttribute("aria-haspopup", "grid")
      await expect(fixture.getByRole("button", { name: "Open Picker", exact: true })).toHaveCount(0)
      if (!native) await expect(icon).toHaveAttribute("title", "Open Picker")
      await input.focus()
      await expect(input).toBeFocused()
      await page.keyboard.press("Tab")
      await expect(page.getByRole("button", { name: "After DatePicker", exact: true })).toBeFocused()
      await page.keyboard.press("Shift+Tab")
      await expect(input).toBeFocused()
      if (action === "pointer") await icon.click()
      else await input.press(action)
      await expect(dialog).toHaveAccessibleName("Enter date for Date")
      if (!native) await expect(icon).toHaveAttribute("title", "Close Picker")
      await expect((native ? fixture : dialog).getByRole("gridcell", { selected: true })).toBeFocused()
      await page.keyboard.press("Escape")
      await expect(dialog).toHaveCount(0)
      await expect(input).toBeFocused()
      await expect(input).toHaveValue("Mar 12, 2024")
    })
  }
})

test("DatePicker touch tablets expose the calendar icon as a named button", async ({ browser }) => {
  const page = await browser.newPage({ ...devices["iPad Mini"], deviceScaleFactor: 1 })
  try {
    for (const native of [true, false]) {
      await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=date-picker-value`)
      await page.waitForSelector("html[data-ready=true]")
      const fixture = page.locator('[data-fixture="date-picker-value"]')
      await fixture.getByRole("button", { name: "Open Picker", exact: true }).click()
      await expect(page.getByRole("dialog")).toHaveAccessibleName("Enter date for Date")
    }
  } finally { await page.close() }
})

for (const dir of ["ltr", "rtl"]) test(`DatePicker ${dir} pairs the closed disabled and read-only inputs`, async ({ page }, testInfo) => {
  for (const disabled of [true, false]) {
    const id = disabled ? "date-picker-disabled" : "date-picker-readonly"
    const holder = `[data-fixture="${id}"]`
    const query = `?fixtures&only=${id}&dir=${dir}${disabled ? "&date-picker-aria=description-ref" : ""}`
    const name = disabled ? "Departure date" : "Date"
    const captures = []
    for (const native of [false, true]) {
      await page.goto(`/${native ? "ui5" : "index"}.html${query}`)
      await page.waitForSelector("html[data-ready=true]")
      const fixture = page.locator(holder)
      const input = fixture.getByRole("textbox", { name, exact: true })
      await expect(input).toHaveValue("Mar 12, 2024")
      await expect(fixture.getByRole("button", { name: "Open Picker" })).toHaveCount(0)
      const selector = native ? `${holder} ui5-datetime-input input[part="input"]` : `${holder} input[data-slot="date-picker"]`
      captures.push(await captureAX(page, selector))
      await input.focus()
      if (disabled) {
        await expect(input).toBeDisabled()
        await expect(input).not.toBeFocused()
      } else {
        await expect(input).toBeFocused()
        await expect(input).toHaveJSProperty("readOnly", true)
        await input.press("0")
        await expect(input).toHaveValue("Mar 12, 2024")
      }
    }
    const [petalo, sap] = captures
    const differences = diffTree(petalo, sap)
    writeFileSync(testInfo.outputPath(`${id}-closed-tree.json`), JSON.stringify({ petalo, sap, differences }, null, 2) + "\n")
    expect(differences).toEqual([])
    expect(petalo.ax).toMatchObject([{ role: "textbox", name, properties: disabled ? { disabled: true } : { readonly: true, focusable: true } }])
  }
})

for (const dir of ["ltr", "rtl"]) test(`DatePicker ${dir} disabled opener skips Tab and blocks pointer activation`, async ({ page }) => {
  const id = "date-picker-disabled"
  for (const native of [false, true]) {
    await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=${id}&dir=${dir}`)
    await page.waitForSelector("html[data-ready=true]")
    const fixture = page.locator(`[data-fixture="${id}"]`)
    const input = fixture.getByRole("textbox")
    const icon = fixture.locator(native ? 'ui5-icon[slot="icon"]' : '[data-slot="picker-field-icon"]')
    const wrapper = fixture.locator(native ? ".ui5-input-icon-root" : ".fiori-picker-field__icon-root")
    const dialog = page.getByRole("dialog")
    await expect(input).toBeDisabled()
    await fixture.evaluate((node) => {
      const before = document.createElement("button")
      before.id = "date-picker-disabled-before"
      before.textContent = "Before picker"
      node.before(before)
      const after = document.createElement("button")
      after.id = "date-picker-disabled-after"
      after.textContent = "After picker"
      node.after(after)
    })
    const before = page.locator("#date-picker-disabled-before")
    const after = page.locator("#date-picker-disabled-after")
    await before.focus()
    await page.keyboard.press("Tab")
    await expect(after).toBeFocused()
    await page.keyboard.press("Shift+Tab")
    await expect(before).toBeFocused()
    await expect(icon).toHaveCSS("pointer-events", "none")
    await icon.scrollIntoViewIfNeeded()
    const bounds = await icon.boundingBox()
    expect(bounds).not.toBeNull()
    await page.mouse.click(bounds!.x + bounds!.width / 2, bounds!.y + bounds!.height / 2)
    await expect(dialog).toHaveCount(0)

    for (const shell of [wrapper, icon]) {
      await before.focus()
      // UI5Element.focus() can delegate to the inner SVG. Use the browser's
      // focus method to check the actual tabindex=-1 shell from the AX tree.
      await shell.evaluate((element) => HTMLElement.prototype.focus.call(element))
      if (!native) {
        await expect(before).toBeFocused()
        await page.keyboard.press("F4")
        await expect(dialog).toHaveCount(0)
        continue
      }
      await expect(shell).toHaveAttribute("tabindex", "-1")
      await expect(shell).toBeFocused()
      const picker = fixture.locator("ui5-date-picker")
      await page.keyboard.press("Enter")
      await page.keyboard.press("Space")
      await expect(picker).toHaveJSProperty("open", false)
      // DatePicker.js:_onkeydown accepts F4 bubbled from a programmatically
      // focused disabled shell. Keep the SAP behavior visible in this check.
      await page.keyboard.press("F4")
      await expect(picker).toHaveJSProperty("open", true)
      await expect(dialog).toBeVisible()
      await picker.evaluate((element) => { (element as HTMLElement & { open: boolean }).open = false })
      await expect(dialog).toHaveCount(0)
    }
    await expect(input).toHaveValue("Mar 12, 2024")
  }
})

test("DatePicker exposes the native example only while the input is empty", async ({ page }) => {
  for (const native of [false, true]) {
    await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=date-picker-empty`)
    await page.waitForSelector("html[data-ready=true]")
    const fixture = page.locator('[data-fixture="date-picker-empty"]')
    const input = fixture.getByRole("textbox")
    const nativePicker = fixture.locator("ui5-date-picker")
    const example = /^e\.g\. Dec 31, \d{4}$/
    await expect(input).toHaveAttribute("placeholder", example)
    await input.fill("Mar 12, 2024")
    await expect(input).toHaveValue("Mar 12, 2024")
    // DatePicker.js:_onInputChange commits after focus leaves the inner input.
    await input.press("Tab")
    await expect(input).not.toBeFocused()
    if (native) await expect(nativePicker).toHaveJSProperty("value", "Mar 12, 2024")
    await expect(input).toHaveJSProperty("placeholder", "")
    await input.focus()
    await expect(input).toBeFocused()
    // Input.js:_onfocusin queues a render. Select after that render and send
    // the key to the existing focus target so selecting and editing stay separate.
    if (native) await expect(nativePicker.locator("ui5-datetime-input")).toHaveAttribute("focused", "")
    await input.selectText()
    await expect.poll(() => input.evaluate((element: HTMLInputElement) => [element.selectionStart, element.selectionEnd])).toEqual([0, "Mar 12, 2024".length])
    await page.keyboard.press("Backspace")
    await expect(input).toHaveValue("")
    await input.press("Tab")
    await expect(input).not.toBeFocused()
    if (native) await expect(nativePicker).toHaveJSProperty("value", "")
    await expect(input).toHaveValue("")
    await expect(input).toHaveAttribute("placeholder", example)
  }
})

const addOutsidePickerButton = (page: Page) => page.evaluate(() => {
  const outside = document.createElement("button")
  outside.id = "date-picker-outside"
  outside.textContent = "Outside picker"
  outside.style.cssText = "position: absolute; inset-block-start: 0; inset-inline-end: 0"
  outside.dataset.activations = "0"
  outside.onclick = () => { outside.dataset.activations = String(Number(outside.dataset.activations) + 1) }
  document.body.append(outside)
})

for (const dir of ["ltr", "rtl"]) test(`DatePicker desktop ${dir} contains Tab focus and activates an outside click`, async ({ page }) => {
  const id = "date-picker-value"
  const holder = `[data-fixture="${id}"]`
  for (const native of [false, true]) {
    await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=${id}&dir=${dir}`)
    await page.waitForSelector("html[data-ready=true]")
    await addOutsidePickerButton(page)
    const fixture = page.locator(holder)
    const input = fixture.getByRole("textbox")
    const outside = page.getByRole("button", { name: "Outside picker", exact: true })
    await input.press("F4")
    const dialog = page.getByRole("dialog")
    await expect(dialog).toHaveAccessibleName("Enter date for Date")
    // SAP's calendar is distributed into the popup via a slot.
    const calendar = native ? fixture : dialog
    const selected = calendar.getByRole("gridcell", { selected: true })
    await expect(selected).toBeFocused()
    // Popup.js:_ariaModal depends on the role, while Popover.js:isModal
    // follows its modal property. Both desktop pickers allow outside actions.
    const selector = native ? `${holder} ui5-responsive-popover section[role="dialog"]:visible` : '[data-slot="picker-popover"][role="dialog"]:visible'
    const capture = await captureAX(page, selector)
    expect(capture.ax[0]).toMatchObject({ role: "dialog", properties: { modal: native } })
    if (native) await expect(fixture.locator("ui5-responsive-popover")).toHaveJSProperty("modal", false)
    for (const name of ["Previous Month", "Month March", "Year 2024", "Next Month"]) {
      await page.keyboard.press("Tab")
      await expect(calendar.getByRole("button", { name, exact: true })).toBeFocused()
    }
    await page.keyboard.press("Tab")
    await expect(selected).toBeFocused()
    await page.keyboard.press("Shift+Tab")
    await expect(calendar.getByRole("button", { name: "Next Month", exact: true })).toBeFocused()
    await expect(outside).toBeVisible()
    await outside.click()
    await expect(outside).toHaveAttribute("data-activations", "1")
    await expect(outside).toBeFocused()
    await expect(dialog).toBeHidden()
  }
})

for (const dir of ["ltr", "rtl"]) test(`DatePicker desktop ${dir} accepts focus moved to an outside control`, async ({ page }) => {
  const id = "date-picker-value"
  for (const native of [false, true]) {
    await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=${id}&dir=${dir}`)
    await page.waitForSelector("html[data-ready=true]")
    await addOutsidePickerButton(page)
    const fixture = page.locator(`[data-fixture="${id}"]`)
    const dialog = page.getByRole("dialog")
    const selected = (native ? fixture : dialog).getByRole("gridcell", { selected: true })
    const outside = page.getByRole("button", { name: "Outside picker", exact: true })
    await fixture.getByRole("textbox").press("F4")
    await expect(selected).toBeFocused()
    await outside.focus()
    await expect(outside).toBeFocused()
    // Radix dismisses on external focus. The UI5 non-modal popover stays open.
    if (native) {
      await expect(fixture.locator("ui5-date-picker")).toHaveJSProperty("open", true)
      await expect(dialog).toBeVisible()
    } else await expect(dialog).toBeHidden()
  }
})

for (const [direction, action] of [["ltr", "Enter"], ["rtl", "pointer"]] as const) test(`DatePicker desktop ${direction} announces selection after closing with ${action}`, async ({ page }) => {
  const holder = '[data-fixture="date-picker-value"]'
  for (const native of [true, false]) {
    await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=date-picker-value&dir=${direction}`)
    await page.waitForSelector("html[data-ready=true]")
    const field = page.locator(holder)
    const input = field.getByRole("textbox")
    await input.press("F4")
    const dialog = page.getByRole("dialog", { name: "Enter date for Date", exact: true })
    await expect(dialog).toBeVisible()
    const outlet = page.locator(native ? ".ui5-invisiblemessage-assertive" : 'body > [data-slot="calendar-announcement"]')
    await expect(outlet).toHaveAttribute("aria-live", "assertive")
    await expect(outlet).toBeEmpty()
    const day = (native ? field : dialog).getByRole("gridcell", { name: "March 13, 2024", exact: true })
    if (action === "pointer") await day.click()
    else await day.press(action)
    await expect(dialog).toHaveCount(0)
    await expect(input).toHaveValue("Mar 13, 2024")
    await expect(input).toBeFocused()
    await expect(outlet).toHaveText("Selected")
  }
})

test("DatePicker phone publishes selection before removing the modal live region", async ({ browser }) => {
  const page = await browser.newPage(phoneContext)
  try {
    await page.clock.setFixedTime(treeBaselineDate)
    for (const native of [true, false]) {
      await page.goto(`/${native ? "ui5" : "index"}.html?fixtures-phone&only=date-picker-phone&interactive`)
      await page.waitForSelector("html[data-ready=true]")
      const field = page.locator("#date-picker-phone-demo")
      await field.getByRole("button", { name: "Open Picker", exact: true }).click()
      const dialog = page.getByRole("dialog")
      const region = native ? page.locator("ui5-dialog[open] .ui5-invisiblemessage-assertive") : dialog.locator('[data-slot="calendar-announcement"]')
      await expect(region).toHaveAttribute("aria-live", "assertive")
      await expect(region).toBeEmpty()
      await region.evaluate(node => {
        const messages: string[] = []
        Object.assign(window, { datePickerSelectionMessages: messages })
        new MutationObserver(() => {
          if (node.isConnected && node.textContent) messages.push(node.textContent)
        }).observe(node, { childList: true, subtree: true, characterData: true })
      })
      await (native ? field : dialog).getByRole("gridcell", { name: /November 16, 2026/ }).click()
      await expect(field.getByRole("textbox")).toHaveValue("Nov 16, 2026")
      await expect(dialog).toHaveCount(0)
      expect(await page.evaluate(() => (window as Window & { datePickerSelectionMessages?: string[] }).datePickerSelectionMessages), native ? "SAP modal live region" : "Petalo modal live region").toEqual(["Selected"])
    }
  } finally { await page.close() }
})

for (const [state, nativeType, defaultText] of [
  ["negative", "Error", "Invalid entry"],
  ["critical", "Warning", "Warning issued"],
  ["information", "Information", "Informative entry"],
] as const) for (const dir of ["ltr", "rtl"]) test(`DatePicker desktop ${dir} ${state} exposes default and custom messages in its header`, async ({ page }) => {
  for (const mode of ["default", "custom"]) for (const native of [false, true]) {
    const id = `date-picker-${state}`
    await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=${id}&dir=${dir}&date-picker-live-message=${mode}`)
    await page.waitForSelector("html[data-ready=true]")
    const fixture = page.locator(`[data-fixture="${id}"]`)
    const input = fixture.getByRole("textbox")
    const message = mode === "default" ? defaultText : "Review the departure date"
    await expect(input).toHaveAccessibleDescription(`Value State ${nativeType} ${message}`)
    await input.focus()
    await expect(input).toBeFocused()
    await expect(input).toHaveAccessibleDescription(`Value State ${nativeType} ${message}`)
    if (mode === "default") {
      const opener = fixture.locator(native ? 'ui5-date-picker ui5-icon[slot="icon"]' : '[data-slot="picker-field-icon"]')
      await opener.click()
    } else await input.press("F4")
    const dialog = page.getByRole("dialog")
    await expect(dialog).toBeVisible()
    const header = native ? dialog.getByRole("banner") : dialog.locator('header[role="group"]')
    await expect(header).toBeVisible()
    await expect(header).toMatchAriaSnapshot(`- ${native ? "banner" : "group"}: ${message}`)
    await expect(input).toHaveAccessibleDescription(`Value State ${nativeType}`)
  }
})

test("DatePicker desktop header preserves links and keeps a single application banner", async ({ page }) => {
  for (const native of [true, false]) {
    await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=date-picker-negative&date-picker-live-message=link`)
    await page.waitForSelector("html[data-ready=true]")
    await page.evaluate(() => {
      const banner = document.createElement("header")
      banner.textContent = "Application"
      document.body.prepend(banner)
    })
    const fixture = page.locator('[data-fixture="date-picker-negative"]')
    const input = fixture.getByRole("textbox")
    const value = await input.inputValue()
    await input.press("F4")
    const dialog = page.getByRole("dialog")
    const header = native ? dialog.getByRole("banner") : dialog.locator('header[role="group"]')
    await expect(header).toMatchAriaSnapshot(`- ${native ? "banner" : "group"}:
  - link "Review date format"`)
    // The composed UI5 snapshot contains the link, whose light DOM host
    // remains under the fixture rather than under the popover's shadow header.
    const link = (native ? fixture : header).getByRole("link", { name: "Review date format", exact: true })
    await expect(link).toHaveAttribute("href", "#date-format-help")
    await expect((native ? fixture : dialog).getByRole("gridcell", { selected: true })).toBeFocused()
    const result = await new AxeBuilder({ page })
      .withRules(["landmark-banner-is-top-level", "landmark-no-duplicate-banner", "landmark-unique"])
      .analyze()
    expect(result.violations.map(violation => violation.id)).toEqual(native ? ["landmark-no-duplicate-banner", "landmark-unique"] : [])
    await expect(page.getByRole("banner")).toHaveCount(native ? 2 : 1)
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await expect(input).toBeFocused()
    await expect(input).toHaveValue(value)
  }
})

test("DatePicker phone RTL describes the state before opening and keeps the visible dialog message", async ({ browser }) => {
  const page = await browser.newPage(phoneContext)
  try {
    for (const mode of ["default", "custom"]) for (const native of [true, false]) {
      const id = "date-picker-negative"
      await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=${id}&dir=rtl&date-picker-live-message=${mode}`)
      await page.waitForSelector("html[data-ready=true]")
      const fixture = page.locator(`[data-fixture="${id}"]`)
      const input = fixture.getByRole("textbox")
      const message = mode === "default" ? "Invalid entry" : "Review the departure date"
      await expect(input).toHaveAccessibleDescription(mode === "default" ? "Value State Error" : `Value State Error ${message}`)
      await input.focus()
      await expect(input).toBeFocused()
      await expect(fixture.getByText(message, { exact: true }).filter({ visible: true })).toHaveCount(0)
      await fixture.getByRole("button", { name: "Open Picker", exact: true }).click()
      const dialog = page.getByRole("dialog")
      await expect(dialog).toBeVisible()
      const header = native ? fixture.locator(".ui5-valuestatemessage-header").filter({ visible: true }) : dialog.locator(".fiori-picker-popover__header")
      await expect(header).toBeVisible()
      if (native) await expect(header).toMatchAriaSnapshot(`- text: ${message}`)
      else await expect(header).toHaveText(message)
    }
  } finally { await page.close() }
})

for (const [locale, dir, names, cancelName, message] of [
  ["en-US", "ltr", ["Header", "Content", "Footer"], "Cancel", "Invalid entry"],
  ["de-DE", "ltr", ["Kopfzeile", "Inhalt", "Fußzeile"], "Abbrechen", "Ungültige Eingabe"],
  ["zh-CN", "ltr", ["页眉", "内容", "页脚"], "取消", "无效输入"],
  ["ar-EG", "rtl", ["المقدمة", "المحتوى", "التذييل"], "إلغاء", "إدخال غير صالح"],
] as const) test(`DatePicker phone names its actual dialog regions in ${locale}`, async ({ browser }, testInfo) => {
  const page = await browser.newPage(phoneContext)
  const id = "date-picker-negative"
  const holder = `[data-fixture="${id}"]`
  try {
    for (const native of [false, true]) {
      await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=${id}&dir=${dir}&locale=${locale}`)
      await page.waitForSelector("html[data-ready=true]")
      const field = page.locator(holder)
      const input = field.getByRole("textbox")
      const value = await input.inputValue()
      await field.locator(native ? 'ui5-icon[slot="icon"]' : '[data-slot="picker-field-icon"]').click()
      const dialog = page.getByRole("dialog")
      await expect(dialog).toBeVisible()
      const content = native ? field : dialog
      const grid = content.getByRole("grid")
      const day = grid.locator('[tabindex="0"][role="gridcell"]')
      await expect(day).toBeVisible()
      await expect(content.locator(native ? "[data-ui5-cal-header-btn-prev]" : '[data-slot="calendar-previous"]')).toBeFocused()
      const capture = await captureAX(page, native ? `${holder} ui5-dialog[open] [role="dialog"]:visible` : '[data-slot="picker-popover"][role="dialog"]:visible')
      const initialFocus = await page.evaluate(() => {
        let node = document.activeElement
        while (node?.shadowRoot?.activeElement) node = node.shadowRoot.activeElement
        return { tag: node?.localName, part: node?.getAttribute("part"), text: node?.getAttribute("aria-label") ?? node?.textContent }
      })
      writeFileSync(testInfo.outputPath(`${native ? "ui5" : "petalo"}-phone-regions.json`), JSON.stringify({ initialFocus, capture }, null, 2) + "\n")
      const regions = capture.snapshot[0].children.filter(node => node.role === "region")
      expect(regions.map(node => node.name)).toEqual(names)
      expect(regions[0]).toMatchObject({ text: "Date" })
      expect(regions[1].children).toEqual(expect.arrayContaining([
        expect.objectContaining({ role: "text", text: message }), expect.objectContaining({ role: "grid" }),
      ]))
      expect(regions[2].children).toMatchObject([{ role: "button", name: cancelName }])
      await day.focus()
      await expect(day).toBeFocused()
      await content.getByRole("button", { name: cancelName, exact: true }).click()
      await expect(dialog).toHaveCount(0)
      await expect(input).toHaveValue(value)
    }
  } finally { await page.close() }
})

for (const dir of ["ltr", "rtl"]) test(`DatePicker phone ${dir} keyboard opens on the first available calendar control`, async ({ browser }) => {
  const page = await browser.newPage(phoneContext)
  try {
    for (const native of [true, false]) for (const atMinimum of [false, true]) {
      const id = "date-picker-value"
      const path = native ? "ui5" : "index"
      await page.goto(`/${path}.html?fixtures&only=${id}&dir=${dir}${atMinimum ? "&date-picker-focus-min" : ""}`)
      await page.waitForSelector("html[data-ready=true]")
      const field = page.locator(`[data-fixture="${id}"]`)
      const input = field.getByRole("textbox")
      await input.focus()
      await expect(input).toBeFocused()
      await page.keyboard.press(atMinimum ? "Alt+ArrowDown" : "F4")
      const dialog = page.getByRole("dialog")
      await expect(dialog).toBeVisible()
      const content = native ? field : dialog
      const previous = content.locator(native ? "[data-ui5-cal-header-btn-prev]" : '[data-slot="calendar-previous"]')
      await expect(previous).toHaveAttribute("tabindex", atMinimum ? "-1" : "0")
      const first = atMinimum ? content.getByRole("button", { name: "Month March", exact: true }) : previous
      await expect(first).toBeFocused()
      const cancel = content.getByRole("button", { name: "Cancel", exact: true })
      await page.keyboard.press("Shift+Tab")
      await expect(cancel).toBeFocused()
      await page.keyboard.press("Tab")
      await expect(first).toBeFocused()
      await page.keyboard.press("Shift+Tab")
      await expect(cancel).toBeFocused()
      await page.keyboard.press("Enter")
      await expect(dialog).toHaveCount(0)
      await expect(input).not.toBeFocused()
      await expect(input).toHaveValue("Mar 12, 2024")
    }
  } finally { await page.close() }
})

test("DatePicker phone gives a custom validation link the first focus", async ({ browser }) => {
  const page = await browser.newPage(phoneContext)
  try {
    for (const native of [true, false]) {
      const id = "date-picker-negative"
      await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=${id}&date-picker-live-message=link`)
      await page.waitForSelector("html[data-ready=true]")
      const field = page.locator(`[data-fixture="${id}"]`)
      await field.locator(native ? 'ui5-icon[slot="icon"]' : '[data-slot="picker-field-icon"]').click()
      const dialog = page.getByRole("dialog")
      await expect(dialog).toBeVisible()
      await expect((native ? field : dialog).getByRole("link", { name: "Review date format" })).toBeFocused()
    }
  } finally { await page.close() }
})

test("DatePicker phone uses the supplied region labels and keeps the dialog and title names", async ({ browser }) => {
  const page = await browser.newPage(phoneContext)
  try {
    await page.goto("/index.html?fixtures&only=date-picker-negative&date-picker-aria=description-ref")
    await page.waitForSelector("html[data-ready=true]")
    await page.locator('[data-fixture="date-picker-negative"]').getByRole("button", { name: "Open Picker", exact: true }).click()
    const dialog = page.getByRole("dialog", { name: "Enter date for Departure date", exact: true })
    await expect(dialog.getByRole("region", { name: "Dialog title" })).toHaveText("Departure date")
    await expect(dialog.getByRole("region", { name: "Available dates" }).getByRole("grid")).toBeVisible()
    await expect(dialog.getByRole("region", { name: "Dialog actions" }).getByRole("button", { name: "Cancel" })).toBeVisible()
  } finally { await page.close() }
})

for (const [locale, descriptions] of [
  ["de-DE", ["Wertzustand Fehler Ungültige Eingabe", "Wertzustand Warnung Warnung ausgegeben", "Wertzustand Information Informationseintrag"]],
  ["zh-CN", ["值状态错误 无效输入", "值状态警告 已发出警告", "值状态信息 信息输入"]],
  ["ar-EG", ["حالة القيمة ’خطأ‘ إدخال غير صالح", "حالة القيمة ’تحذير‘ تم إصدار تحذير", "حالة القيمة ’معلومات‘ إدخال معلوماتي"]],
] as const) test(`DatePicker localizes the state-type descriptions in ${locale}`, async ({ page }) => {
  for (const [index, state] of ["negative", "critical", "information"].entries()) for (const native of [true, false]) {
    const id = `date-picker-${state}`
    await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=${id}&date-picker-live-message=default&locale=${locale}&dir=${locale === "ar-EG" ? "rtl" : "ltr"}`)
    await page.waitForSelector("html[data-ready=true]")
    const selector = native ? `[data-fixture="${id}"] ui5-datetime-input input[part="input"]` : `[data-fixture="${id}"] input[data-slot="date-picker"]`
    const field = page.locator(selector)
    await expect(field).toHaveAccessibleDescription(descriptions[index])
    const capture = await captureAX(page, selector)
    expect(capture.ax[0]).toMatchObject({ properties: { describedby: [{ text: descriptions[index], valid: true }] } })
  }
})

test("DatePicker preserves consumer references with a rich state-message override", async ({ page }) => {
  const route = "?fixtures&only=date-picker-negative&date-picker-live-message=rich&date-picker-aria=description-ref"
  await page.goto(`/index.html${route}`)
  await page.waitForSelector("html[data-ready=true]")
  const fixture = page.locator('[data-fixture="date-picker-negative"]')
  const input = fixture.getByRole("textbox")
  await expect(input).toHaveAccessibleDescription("Invalid booking Review the departure date Use the local departure date")
  await expect(input).toHaveAttribute("aria-describedby", /date-picker-aria-description/)
  await input.focus()
  const status = fixture.getByRole("status")
  await expect(status).toHaveText("Review the departure date")
  await status.locator("strong").evaluate((element) => { element.textContent = "pickup date" })
  await expect(input).toHaveAccessibleDescription("Invalid booking Review the pickup date Use the local departure date")
  await page.goto(`/index.html${route.replace("description-ref", "direct")}`)
  await page.waitForSelector("html[data-ready=true]")
  await expect(input).toHaveAccessibleDescription("Invalid booking Review the departure date Use the local departure date")
  await expect(input).toHaveAttribute("aria-description", "Use the local departure date")
})

for (const phone of [false, true]) test(`DatePicker ${phone ? "phone RTL" : "desktop"} describes success without a visible message`, async ({ browser }) => {
  const page = await browser.newPage(phone ? phoneContext : undefined)
  try {
    const id = "date-picker-positive"
    const customMessage = "Review the departure date"
    const defaultMessage = "Entry successfully validated"
    // Run the native reference first so its visible and accessible behavior is proven independently.
    for (const native of [true, false]) for (const mode of ["default", "custom"]) {
      await page.goto(`/${native ? "ui5" : "index"}.html?fixtures&only=${id}&date-picker-live-message=${mode}&dir=${phone ? "rtl" : "ltr"}`)
      await page.waitForSelector("html[data-ready=true]")
      const fixture = page.locator(`[data-fixture="${id}"]`)
      const input = fixture.getByRole("textbox")
      const message = mode === "custom" ? customMessage : defaultMessage
      const description = mode === "custom" ? `Value State Success ${customMessage}` : "Value State Success"
      if (!phone) {
        await input.focus()
        await expect(input).toBeFocused()
      }
      await expect(input).toHaveAccessibleDescription(description)
      await expect(page.getByText(message, { exact: true }).filter({ visible: true })).toHaveCount(0)
      if (phone) await fixture.getByRole("button", { name: "Open Picker", exact: true }).click()
      else await input.press("F4")
      await expect(page.getByRole("dialog")).toBeVisible()
      await expect(page.getByRole("dialog").getByRole("banner")).toHaveCount(0)
      await expect(page.getByRole("dialog").locator('header[role="group"]')).toHaveCount(0)
      await expect(page.getByText(message, { exact: true }).filter({ visible: true })).toHaveCount(0)
    }
  } finally { await page.close() }
})

test("DatePicker localizes the success description and retains consumer references", async ({ page }) => {
  const route = "?fixtures&only=date-picker-positive&date-picker-live-message=default"
  const field = page.locator('[data-fixture="date-picker-positive"]').getByRole("textbox")
  for (const [locale, text] of [["de-DE", "Wertzustand Erfolg"], ["zh-CN", "值状态成功"], ["ar-EG", "حالة القيمة ناجح"]]) {
    for (const native of [true, false]) {
      await page.goto(`/${native ? "ui5" : "index"}.html${route}&locale=${locale}&dir=${locale === "ar-EG" ? "rtl" : "ltr"}`)
      await page.waitForSelector("html[data-ready=true]")
      await expect(field).toHaveAccessibleDescription(text)
    }
  }
  await page.goto(`/index.html${route}&date-picker-aria=references`)
  await page.waitForSelector("html[data-ready=true]")
  await expect(field).toHaveAccessibleDescription("Booking confirmed Use the local departure date")
  await expect(field).toHaveAttribute("aria-describedby", /date-picker-aria-description/)
  await page.goto("/index.html?fixtures&only=date-picker-positive&date-picker-live-message=none")
  await page.waitForSelector("html[data-ready=true]")
  await expect(field).toHaveAccessibleDescription("")
})

test.describe("DatePicker (Fiori model)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/index.html#/date-picker")
    await page.waitForSelector("html[data-ready=true]")
  })

  test("ARIA and F4 / Alt+Down open the calendar with the value's day focused; Escape closes", async ({ page }) => {
    const input = page.locator("#date-picker-main")
    await expect(input).toHaveAttribute("aria-roledescription", "Date Input")
    await expect(input).toHaveAttribute("aria-haspopup", "grid")
    await input.focus()
    await page.keyboard.press("F4")
    await expect(popover(page)).toBeVisible()
    const focused = popover(page).locator('[role=gridcell][tabindex="0"]')
    await expect(focused).toBeFocused()
    await expect(focused).toHaveAttribute("data-date", "20240312")
    await expect(focused).toHaveAttribute("aria-selected", "true")
    await page.keyboard.press("Escape")
    await expect(popover(page)).toHaveCount(0)
    await expect(input).toBeFocused()
    await page.keyboard.press("Alt+ArrowDown")
    await expect(popover(page)).toBeVisible()
    await page.keyboard.press("Alt+ArrowUp")
    await expect(popover(page)).toHaveCount(0)
  })

  test("picking a day commits it and closes", async ({ page }) => {
    const input = page.locator("#date-picker-main")
    await input.focus()
    await page.keyboard.press("F4")
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("Enter")
    await expect(popover(page)).toHaveCount(0)
    await expect(input).toHaveValue("Mar 13, 2024")
    await expect(page.getByTestId("date-picker-value")).toHaveText("Mar 13, 2024")
    await expect(input).toBeFocused()
    await page.locator("#date-picker-main ~ * [data-slot=picker-field-icon]").click()
    await expect(popover(page)).toBeVisible()
    await popover(page).locator('[data-date="20240320"]').click()
    await expect(input).toHaveValue("Mar 20, 2024")
  })

  test("PageUp/PageDown change the day, Shift the month, Ctrl+Shift the year", async ({ page }) => {
    const input = page.locator("#date-picker-main")
    await input.focus()
    await page.keyboard.press("PageUp")
    await expect(input).toHaveValue("Mar 13, 2024")
    await page.keyboard.press("PageDown")
    await page.keyboard.press("PageDown")
    await expect(input).toHaveValue("Mar 11, 2024")
    await page.keyboard.press("Shift+PageUp")
    await expect(input).toHaveValue("Apr 11, 2024")
    await page.keyboard.press("Control+Shift+PageDown")
    await expect(input).toHaveValue("Apr 11, 2023")
    await expect(page.getByTestId("date-picker-value")).toHaveText("Apr 11, 2023")
  })

  test("typed text is parsed leniently and normalized; invalid text is negative", async ({ page }) => {
    const input = page.locator("#date-picker-main")
    const field = page.locator("#date-picker-demo [data-slot=picker-field]").first()
    await input.fill("3/5/24")
    await page.keyboard.press("Enter")
    await expect(input).toHaveValue("Mar 5, 2024")
    await expect(page.getByTestId("date-picker-date")).toHaveText(new Date(2024, 2, 5).toDateString())
    await input.fill("2024-12-24")
    await page.keyboard.press("Enter")
    await expect(input).toHaveValue("Dec 24, 2024")
    await input.fill("Feb 30, 2024")
    await page.keyboard.press("Enter")
    await expect(field).toHaveAttribute("data-value-state", "negative")
    await expect(input).toHaveAttribute("aria-invalid", "true")
    await expect(page.getByTestId("date-picker-date")).toHaveText("—")
    await input.fill("Feb 3, 2024")
    await page.keyboard.press("Tab")
    await expect(field).not.toHaveAttribute("data-value-state")
    await expect(input).toHaveValue("Feb 3, 2024")
  })

  test("min/max: out-of-range days are disabled and out-of-range text is negative", async ({ page }) => {
    const input = page.locator("#date-picker-min-max")
    await input.focus()
    await page.keyboard.press("F4")
    await expect(popover(page).locator('[data-date="20240229"]')).toHaveAttribute("aria-disabled", "true")
    await expect(popover(page).locator("[data-slot=calendar-previous]")).toHaveAttribute("aria-disabled", "true")
    await page.keyboard.press("Escape")
    await input.fill("Apr 2, 2024")
    await page.keyboard.press("Enter")
    await expect(page.locator("#date-picker-demo [data-slot=picker-field]").nth(2)).toHaveAttribute("data-value-state", "negative")
  })

  test("locale and pattern: German dd.MM.yyyy, Monday first", async ({ page }) => {
    const input = page.locator("#date-picker-de")
    await input.focus()
    await page.keyboard.press("F4")
    await expect(popover(page).getByRole("columnheader").nth(1)).toHaveAttribute("aria-label", "Montag")
    await expect(popover(page).locator("[data-slot=calendar-month-button]")).toHaveText("März")
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("Enter")
    await expect(input).toHaveValue("13.03.2024")
  })

  test("a month pattern picks months", async ({ page }) => {
    const input = page.locator("#date-picker-month")
    await input.focus()
    await page.keyboard.press("F4")
    await expect(popover(page).locator('[data-picker="month"]')).toBeVisible()
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("Enter")
    await expect(input).toHaveValue("April 2024")
  })
})

test.describe("DateRangePicker", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/index.html#/date-range-picker")
    await page.waitForSelector("html[data-ready=true]")
  })

  test("two days make a range; typed ranges are ordered", async ({ page }) => {
    const input = page.locator("#date-range-picker-main")
    await input.fill("Mar 14, 2024 - Mar 5, 2024")
    await page.keyboard.press("Enter")
    await expect(input).toHaveValue("Mar 5, 2024 - Mar 14, 2024")
    await page.keyboard.press("F4")
    await expect(popover(page).locator(".fiori-dp-item--selected-between")).toHaveCount(8)
    await popover(page).locator('[data-date="20240318"]').click()
    await expect(popover(page)).toBeVisible()
    await popover(page).locator('[data-date="20240320"]').click()
    await expect(popover(page)).toHaveCount(0)
    await expect(input).toHaveValue("Mar 18, 2024 - Mar 20, 2024")
    await expect(page.getByTestId("date-range-picker-value")).toHaveText("Mar 18, 2024 - Mar 20, 2024")
  })

  test("PageUp changes the date the caret is in", async ({ page }) => {
    const input = page.locator("#date-range-picker-main")
    await input.fill("Mar 5, 2024 - Mar 14, 2024")
    await page.keyboard.press("Enter")
    // Enter commits and re-formats the value; wait for that render before placing the caret, or it resets.
    await expect(page.getByTestId("date-range-picker-value")).toHaveText("Mar 5, 2024 - Mar 14, 2024")
    // Caret in the start date (macOS's Home key doesn't move the caret, so set it directly).
    await input.evaluate((el: HTMLInputElement) => el.setSelectionRange(0, 0))
    await page.keyboard.press("PageUp")
    await expect(input).toHaveValue("Mar 6, 2024 - Mar 14, 2024")
    await input.evaluate((el: HTMLInputElement) => el.setSelectionRange(el.value.length, el.value.length))
    await page.keyboard.press("PageDown")
    await expect(input).toHaveValue("Mar 6, 2024 - Mar 13, 2024")
  })
})
