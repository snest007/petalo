import { readFileSync } from "node:fs"
import { expect, test, type Page } from "@playwright/test"

const floorplan = "flexible-column-layout-floorplan"

test("the Docs build serves the installed cmdk license verbatim", async ({ request }) => {
  const response = await request.get("/licenses/cmdk.txt")
  expect(response.status()).toBe(200)
  expect(await response.text()).toBe(readFileSync("node_modules/cmdk/LICENSE.md", "utf8"))
})

test("search keeps one focus ring and distinguishes a category from its first component", async ({ page }) => {
  await page.goto("/#/button")
  const trigger = page.getByRole("button", { name: "Search documentation" })
  await trigger.click()
  const dialog = page.getByRole("dialog", { name: "Search documentation" })
  const input = dialog.getByRole("combobox")
  await expect(input).toBeFocused()
  await expect(input).toHaveCSS("outline-style", "none")
  await expect(dialog.locator(".docs-search-field")).toHaveCSS("outline-style", "solid")
  const options = dialog.getByRole("option")
  await expect(options).toHaveCount(12)
  await expect(input).toHaveAttribute("aria-activedescendant", (await options.first().getAttribute("id"))!)

  // Both rows lead to #/button. Using the route as the value would select both.
  await input.fill("button")
  const selected = dialog.getByRole("option", { selected: true })
  await expect(selected).toHaveText("ActionsComponent category")
  await input.press("ArrowDown")
  await expect(selected).toHaveText("ButtonActions")
  await expect(input).toHaveAttribute("aria-activedescendant", (await options.nth(1).getAttribute("id"))!)
  await input.press("Escape")
  await expect(trigger).toBeFocused()
  await page.keyboard.press("Meta+k")
  await expect(input).toBeFocused()
  await expect(input).toHaveValue("")
  await input.press("Tab")
  const close = dialog.getByRole("button", { name: /Close search/ })
  await expect(close).toBeFocused()
  await expect(dialog.locator(".docs-search-field")).toHaveCSS("outline-style", "none")
  await close.press("Enter")
  await expect(trigger).toBeFocused()
  await expect(page).toHaveURL(/#\/button$/)
})

test.describe("search from the mobile navigation drawer", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  async function openDrawerSearch(page: Page) {
    const trigger = page.getByRole("button", { name: "Search documentation" })
    await page.getByRole("button", { name: "Toggle component navigation" }).tap()
    await trigger.tap()
    const dialog = page.getByRole("dialog", { name: "Search documentation" })
    const input = dialog.getByRole("combobox")
    await expect(input).toBeFocused()
    return { trigger, dialog, input }
  }

  for (const [shortcut, x, y] of [["Meta+k", 384, 830], ["Control+k", 10, 10]] as const) {
    test(`the first backdrop tap closes search after reopening with ${shortcut}`, async ({ page }) => {
      await page.goto("/#/button")
      const { trigger, dialog, input } = await openDrawerSearch(page)
      const close = dialog.getByRole("button", { name: /Close search/ })
      await input.fill("book")
      await expect(input).toHaveValue("book")
      for (const key of ["Tab", "Shift+Tab"]) {
        await page.keyboard.press(key)
        await expect(close).toBeFocused()
        await page.keyboard.press(key)
        await expect(input).toBeFocused()
      }
      await page.keyboard.press("Escape")
      await expect(trigger).toBeFocused()
      // Tap after autofocus but before Radix usePointerDownOutside's deferred document listener.
      const now = Date.now()
      await page.clock.install({ time: now })
      await page.clock.pauseAt(now + 1000)
      await page.keyboard.press(shortcut)
      await expect(input).toBeFocused()
      await expect(input).toHaveValue("")
      await expect(dialog.getByRole("option")).toHaveCount(12)
      await page.touchscreen.tap(x, y)
      await page.clock.resume()
      await expect(dialog).toBeHidden()
      await expect(trigger).toBeFocused()
      await expect(page.locator(".docs-drawer")).toBeVisible()
    })
  }

  const hostChanges = ["landscape", "portrait again", "history back", "history forward"] as const

  async function openBeforeHostChange(page: Page, change: typeof hostChanges[number]) {
    const route = (name: string) => page.locator(`#docs-content[data-docs-route="${name}"]`)
    await page.goto("/#/button")
    await expect(route("button")).toBeVisible()
    if (change === "history back" || change === "history forward") {
      await page.goto("/#/input")
      await expect(route("input")).toBeVisible()
      if (change === "history forward") {
        await page.goBack()
        await expect(route("button")).toBeVisible()
      }
    }
    const search = await openDrawerSearch(page)
    const inDrawer = page.locator(".docs-drawer > .docs-search-dialog")
    const inRoot = page.locator(".docs-root > .docs-search-dialog")
    await expect(inDrawer).toBeVisible()
    if (change === "portrait again") {
      await page.setViewportSize({ width: 844, height: 390 })
      await expect(inRoot).toBeVisible()
      await expect(search.input).toBeFocused()
    }
    return {
      ...search,
      async changeHost() {
        if (change === "history back") {
          await page.goBack()
          await expect(route("button")).toBeVisible()
        } else if (change === "history forward") {
          await page.goForward()
          await expect(route("input")).toBeVisible()
        } else {
          await page.setViewportSize(change === "landscape" ? { width: 844, height: 390 } : { width: 390, height: 844 })
        }
        await expect(change === "portrait again" ? inDrawer : inRoot).toBeVisible()
      },
    }
  }

  for (const change of hostChanges) {
    for (const { edit, query, keys, range } of [
      { edit: "end caret", query: "Object Pag", keys: [], range: [10, 10] },
      { edit: "middle caret", query: "Objct Page", keys: Array<string>(7).fill("ArrowLeft"), range: [3, 3] },
      { edit: "backward selection", query: "Object Pagx", keys: ["Shift+ArrowLeft"], range: [10, 11] },
    ]) {
      test(`drawer search preserves the ${edit} across ${change}`, async ({ page }) => {
        const { dialog, input, changeHost } = await openBeforeHostChange(page, change)
        const selection = () => input.evaluate((field: HTMLInputElement) => [field.selectionStart, field.selectionEnd, field.selectionDirection])
        await page.keyboard.type(query)
        await expect(input).toHaveValue(query)
        for (const key of keys) await page.keyboard.press(key)
        const before = await selection()
        expect(before.slice(0, 2)).toEqual(range)
        if (range[0] !== range[1]) expect(before[2]).toBe("backward")

        await changeHost()
        await expect(input).toBeFocused()
        await expect(input).toHaveValue(query)
        // Chromium reports a collapsed selection's direction according to the platform.
        expect.soft(await selection()).toEqual(before)
        await page.keyboard.press("e")
        await expect(input).toHaveValue("Object Page")
        await expect(dialog.getByRole("option")).toHaveText(["Object PageFloorplans", "Object PageLayout"])
      })
    }

    test(`drawer search preserves the close button focus across ${change}`, async ({ page }) => {
      const { dialog, input, changeHost } = await openBeforeHostChange(page, change)
      const close = dialog.getByRole("button", { name: /Close search/ })
      await page.keyboard.type("Object Pagx")
      await expect(input).toHaveValue("Object Pagx")
      await page.keyboard.press("Shift+ArrowLeft")
      await page.keyboard.press("Tab")
      await expect(close).toBeFocused()

      await changeHost()
      await expect(close).toBeFocused()
      await page.keyboard.press("Shift+Tab")
      await expect(input).toBeFocused()
      // Radix's ordinary tab loop selects the whole input. The old backward selection must not reappear.
      expect(await input.evaluate((field: HTMLInputElement) => [field.selectionStart, field.selectionEnd])).toEqual([0, 11])
      await page.keyboard.press("Escape")
      await expect(dialog).toBeHidden()
    })
  }

  test("drawer search preserves command focus after tapping empty results", async ({ page }) => {
    const { dialog, input, changeHost } = await openBeforeHostChange(page, "landscape")
    const command = dialog.locator('[data-slot="command"]')
    await page.keyboard.type("Object Pagx")
    await expect(input).toHaveValue("Object Pagx")
    await page.keyboard.press("Shift+ArrowLeft")
    await dialog.getByRole("status").filter({ hasText: "No matches found." }).tap()
    await expect(command).toBeFocused()

    await changeHost()
    await expect(command).toBeFocused()
    await page.keyboard.press("Tab")
    await expect(input).toBeFocused()
    await expect(input).toHaveValue("Object Pagx")
    const selection = await input.evaluate((field: HTMLInputElement) => {
      // Radix FocusScope calls select() on Tab wrap. Read the native direction
      // for that operation, which is "none" on macOS and "forward" on Linux.
      const native = document.createElement("input")
      native.value = field.value
      native.select()
      return {
        actual: [field.selectionStart, field.selectionEnd, field.selectionDirection],
        nativeDirection: native.selectionDirection,
      }
    })
    expect(selection.actual).toEqual([0, 11, selection.nativeDirection])
  })

  for (const change of ["landscape", "portrait again", "history back"]) {
    test(`drawer search keeps its query, focus and interaction across ${change}`, async ({ page }) => {
      await page.goto("/#/button")
      await expect(page.locator('#docs-content[data-docs-route="button"]')).toBeVisible()
      if (change === "history back") {
        await page.goto("/#/input")
        await expect(page.locator('#docs-content[data-docs-route="input"]')).toBeVisible()
      }
      const { trigger, dialog, input } = await openDrawerSearch(page)
      await input.fill("Object Page")
      await expect(dialog.getByRole("option")).toHaveCount(2)
      if (change === "history back") {
        await page.goBack()
        await expect(page.locator('#docs-content[data-docs-route="button"]')).toBeVisible()
        await expect(page.locator(".docs-drawer")).toBeHidden()
      } else {
        await page.setViewportSize({ width: 844, height: 390 })
        await expect(page.locator(".docs-sidebar")).toBeVisible()
        await expect(input).toBeFocused()
        await expect(input).toHaveValue("Object Page")
        if (change === "portrait again") {
          await page.setViewportSize({ width: 390, height: 844 })
          await expect(page.locator(".docs-drawer")).toBeVisible()
        }
      }
      await expect(input).toBeFocused()
      await expect(input).toHaveValue("Object Page")
      await input.press("ArrowDown")
      await expect(dialog.getByRole("option", { selected: true })).toHaveText("Object PageLayout")
      await dialog.getByRole("button", { name: /Close search/ }).tap()
      await expect(dialog).toBeHidden()
      const entry = change === "history back" ? page.locator("#docs-menu") : trigger
      await expect(entry).toBeFocused()
      await expect(page.locator("body")).toHaveCSS("pointer-events", "auto")
      await entry.tap()
      if (change === "history back") await expect(trigger).toBeVisible()
      else await expect(input).toBeFocused()
    })
  }

  test("empty results clear selection and tapping the icon opens its filtered page", async ({ page }) => {
    await page.goto("/#/button")
    const { dialog, input } = await openDrawerSearch(page)
    await input.fill("@petalo/")
    await expect(dialog.getByRole("option")).toHaveCount(30)
    await input.press("ArrowUp")
    await expect(dialog.getByRole("option").last()).toHaveAttribute("aria-selected", "true")
    await expect(dialog.getByRole("option").last()).toBeInViewport({ ratio: 1 })
    await input.fill("@petalo/no-such-item")
    await expect(dialog.getByRole("status")).toHaveText("No matches found.")
    await expect(input).not.toHaveAttribute("aria-activedescendant", /.+/)
    await input.press("Enter")
    await expect(input).toBeFocused()
    await input.fill("search")
    await expect(dialog.getByRole("option")).toHaveText(["SearchNavigation", "searchIcons"])
    await dialog.getByRole("option", { name: "search Icons", exact: true }).tap()
    await expect(page).toHaveURL(/#\/icons\?icon=search$/)
    await expect(page.getByLabel("Filter icons")).toHaveValue("search")
  })
})

test("component search recognizes UI5 terminology and opens the existing Tab Bar route", async ({ page }) => {
  await page.goto("/#/filter-bar")
  await expect(page.getByRole("heading", { name: "Filter Bar", level: 1 })).toBeVisible()
  await expect(page.locator(".docs-trail")).toContainText("Filter Bar")
  await expect(page.locator('#docs-navigation a[href="#/navigation-menu"]')).toHaveText("Navigation Menu")
  await page.keyboard.press("Control+k")
  const search = page.getByRole("combobox", { name: "Search documentation" })
  await expect(search).toBeFocused()
  await search.fill("IconTabBar")
  await expect(page.getByRole("option", { name: "Tab Bar Navigation" })).toBeVisible()
  await search.press("Enter")
  await expect(page).toHaveURL(/#\/tabs$/)
  await expect(page.getByRole("heading", { name: "Tab Bar", level: 1 })).toBeVisible()
  await expect(page.getByText(/known as Icon Tab Bar in SAPUI5/)).toBeVisible()
})

test("legacy floorplan URL and install search resolve to one canonical floorplan", async ({ page }) => {
  await page.goto("/#/master-detail")
  await expect(page.getByRole("heading", { name: "Flexible Column Layout", level: 1 })).toBeVisible()
  await expect(page.locator(".docs-trail").getByRole("link", { name: "Floorplans" })).toBeVisible()
  await expect(page.locator("#docs-navigation a[href='#/master-detail']")).toHaveCount(0)
  await expect(page.locator(`#docs-navigation a[href='#/${floorplan}']`)).toHaveCount(1)
  await page.keyboard.press("Control+k")
  const search = page.getByRole("combobox", { name: "Search documentation" })
  await search.fill("@petalo/master-detail")
  await expect(page.getByRole("option")).toHaveCount(1)
  await expect(page.getByRole("option")).toHaveText("Flexible Column LayoutFloorplans")
  await search.press("Enter")
  await expect(page).toHaveURL(new RegExp(`#/${floorplan}$`))

  await page.goto("/block.html?name=master-detail")
  await expect(page).toHaveTitle("Flexible Column Layout · Petalo")
  await expect(page.getByRole("region", { name: "Products", exact: true })).toBeVisible()
})

async function openHomeSearch(page: Page) {
  await page.goto("/#/")
  await expect(page.locator("html[data-ready=true]")).toBeAttached()
  await page.keyboard.press("Control+k")
  const search = page.getByRole("combobox", { name: "Search documentation" })
  await expect(search).toBeFocused()
  return search
}

for (const width of [1440, 390]) {
  test.describe(`catalog search and floorplan titles at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 }, isMobile: width === 390, hasTouch: width === 390 })

    for (const [query, result, route] of [
      ["Tabs (IconTabBar)", "Tab Bar Navigation", "tabs"],
      ["Master-Detail (Flexible Column Layout)", "Flexible Column Layout Floorplans", floorplan],
      ["ObjectPage", "Object Page Layout", "object-page"],
      ["@petalo/flexible-column-layout", "Flexible Column Layout Layout", "flexible-column-layout"],
      [`@petalo/${floorplan}`, "Flexible Column Layout Floorplans", floorplan],
      ["@petalo/master-detail", "Flexible Column Layout Floorplans", floorplan],
      ["@petalo/object-page", "Object Page Layout", "object-page"],
      ["@petalo/object-page-floorplan", "Object Page Floorplans", "object-page-floorplan"],
      ["@petalo/table", "Table Data", "table"],
      ["@petalo/icons", "SAP Horizon icons Pages", "icons"],
    ] as const) {
      test(`${query} selects and opens the expected item`, async ({ page }) => {
        const search = await openHomeSearch(page)
        await search.fill(query)
        await expect(page.getByRole("option")).toHaveCount(1)
        const option = page.getByRole("option", { name: result, exact: true, selected: true })
        await expect(option).toBeVisible()
        await expect(search).toHaveAttribute("aria-activedescendant", (await option.getAttribute("id"))!)
        await search.press("Enter")
        await expect(page).toHaveURL(new RegExp(`#/${route}$`))
      })
    }

    test("namespaced search offers prefixes as the install name is typed", async ({ page }) => {
      const search = await openHomeSearch(page)
      await search.pressSequentially("@petalo")
      await expect(page.getByRole("option").first()).toBeVisible()
      await search.pressSequentially("/flexible-column-lay")
      await expect(page.getByRole("option")).toHaveCount(2)
      await search.pressSequentially("out")
      await expect(page.getByRole("option")).toHaveCount(1)
      await expect(page.getByRole("option", { name: "Flexible Column Layout Layout", selected: true })).toBeVisible()
      await search.pressSequentially("-f")
      await expect(page.getByRole("option")).toHaveCount(1)
      await expect(page.getByRole("option", { name: "Flexible Column Layout Floorplans", selected: true })).toBeVisible()
      await search.pressSequentially("loorplan")
      await search.press("Enter")
      await expect(page).toHaveURL(new RegExp(`#/${floorplan}$`))
    })

    test("Object Page offers the component and floorplan by category", async ({ page }) => {
      const search = await openHomeSearch(page)
      await search.fill("Object Page")
      const block = page.getByRole("option", { name: "Object Page Floorplans", exact: true })
      const component = page.getByRole("option", { name: "Object Page Layout", exact: true })
      await expect(block).toBeVisible()
      await expect(component).toBeVisible()
      await expect(block).toHaveAttribute("aria-selected", "true")
      await search.press("ArrowDown")
      await expect(component).toHaveAttribute("aria-selected", "true")
      await search.press("Enter")
      await expect(page).toHaveURL(/#\/object-page$/)
    })

    for (const [name, title] of [["wizard-page", "Wizard Floorplan"], ["empty-states", "Empty States"]]) {
      test(`${title} is consistent on home, the directory and detail`, async ({ page }) => {
        await page.goto("/#/")
        const tab = page.getByRole("tab", { name: title, exact: true })
        await expect(tab).toBeVisible()
        await tab.click()
        await expect(page.getByRole("tabpanel").getByText(title, { exact: true })).toBeVisible()
        await page.goto("/#/floorplans")
        const card = page.locator(".docs-floorplan-card").filter({ has: page.getByRole("heading", { name: title, exact: true }) })
        await expect(card).toHaveCount(1)
        const link = card.getByRole("link", { name: `View ${title} docs` })
        await expect(link).toHaveAttribute("href", `#/${name}`)
        await link.click()
        await expect(page.locator(`main[data-docs-route="${name}"] h1`)).toHaveText(title)
        await expect(page.locator(".docs-trail")).toContainText(title)
      })
    }
  })
}
