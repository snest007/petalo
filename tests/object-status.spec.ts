import { expect, test } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
import { compareObjectDisplay } from "./object-display-native"

const sapui5Port = Number(process.env.SAPUI5_PORT ?? 4174)
const cases = [
  ["en-US", "en", "ltr"],
  ["de-DE", "de", "ltr"],
  ["zh-CN", "zh-CN", "ltr"],
  ["ar-EG", "ar", "rtl"],
] as const
const otherStates = [
  ["negative", "Error"], ["positive", "Success"], ["information", "Information"],
  ...[1, 2, 3, 4, 6, 7, 8, 9, 10].map(color => [`indication${color}`, `Indication${String(color).padStart(2, "0")}`]),
]

test("ObjectStatus localized active, inactive, icon and keyboard focus pixels match pinned OpenUI5", async ({ page }, info) => {
  test.setTimeout(360_000)
  await compareObjectDisplay(page, sapui5Port, "ObjectStatus", [
    { title: "Status", text: "Hold", state: "Warning" },
    { title: "Status", text: "Delivery", state: "Success", active: true },
    { icon: "sap-icon://information" },
    { title: "Status", text: "Delivery", state: "Success", active: true, keyboardFocus: true },
  ], info)
})

for (const [locale, language, dir] of cases) {
  test(`ObjectStatus owns OpenUI5 status language and keyboard semantics (${locale})`, async ({ page, context }) => {
    const native = await context.newPage()
    try {
      await Promise.all([
        page.goto(`/index.html?fixtures&only=object-status-semantics&locale=${locale}&dir=${dir}`),
        native.goto(`http://localhost:${sapui5Port}/index.html?only=p3-object-status&sap-ui-language=${language}&sap-ui-rtl=${dir === "rtl"}`),
      ])
      await native.waitForSelector("html[data-ready=true]")
      expect(await native.evaluate(() => (window as any).sap.ui.version)).toBe("1.154.0")
      await native.evaluate(async ({ otherStates }) => {
        const sap = (window as any).sap
        const host = document.createElement("div")
        host.id = "p3-object-status"
        document.querySelector("#root")!.append(host)
        await new Promise<void>((resolve, reject) => sap.ui.require(
          ["sap/m/ObjectStatus", "sap/m/Text", "sap/ui/core/Rendering"],
          (ObjectStatus: any, Text: any, Rendering: any) => {
            new Text("object-status-external", { text: "Order" }).placeAt(host)
            new ObjectStatus("object-status-active", {
              title: "Status", text: "Delivery", state: "Indication05", active: true,
              ariaLabelledBy: ["object-status-external"],
              press: () => { host.dataset.presses = String(Number(host.dataset.presses ?? 0) + 1) },
            }).placeAt(host)
            new ObjectStatus("object-status-inactive", { title: "Status", text: "Hold", state: "Warning" }).placeAt(host)
            // ObjectStatus._getAriaIconTitle uses OBJECT_STATUS_ICON for image content without an IconPool name.
            new ObjectStatus("object-status-icon", { icon: "data:image/gif;base64,R0lGODlhAQABAIAAAAUEBAAAACwAAAAAAQABAAACAkQBADs=" }).placeAt(host)
            new ObjectStatus("object-status-empty", { active: true }).placeAt(host)
            for (const [id, state] of otherStates) new ObjectStatus(`object-status-${id}`, { state, text: "Delivery" }).placeAt(host)
            Rendering.renderPendingUIUpdates("p3-object-status")
            resolve()
          },
          reject,
        ))
      }, { otherStates })
      const root = page.locator('[data-fixture="object-status-semantics"]')
      const nativeRoot = native.locator("#p3-object-status")
      const active = root.getByRole("button")
      const reference = nativeRoot.getByRole("button")
      await expect(reference).toHaveAttribute("id", "object-status-active")
      await expect(active).toHaveAttribute("id", "object-status-active")
      const roleDescription = await reference.getAttribute("aria-roledescription")
      expect(roleDescription).toBeTruthy()
      await expect(active).toHaveAttribute("aria-roledescription", roleDescription!)
      const nativeTitle = reference.locator(".sapMObjStatusTitle")
      const colon = await nativeTitle.getAttribute("data-colon")
      const state = await reference.locator('[id$="-state-text"]').textContent()
      await expect(active.locator(".fiori-object-status__colon")).toHaveText(colon!)
      await expect(active.locator('[id$="-state"]')).toHaveText(state!)
      const name = `Order Status${colon} Delivery ${state}`
      for (const button of [active, reference]) {
        await expect(button).toHaveAccessibleName(name)
        await button.focus()
        await expect(button).toBeFocused()
        await button.press("Enter")
      }
      await expect(root.getByTestId("object-status-presses")).toHaveText("1")
      await expect(nativeRoot).toHaveAttribute("data-presses", "1")
      await active.press("Space")
      await reference.press("Space")
      await expect(root.getByTestId("object-status-presses")).toHaveText("2")
      await expect(nativeRoot).toHaveAttribute("data-presses", "2")
      for (const [targetPage, button] of [[page, active], [native, reference]] as const) {
        await expect(button).toBeFocused()
        await targetPage.keyboard.down("Space")
        await targetPage.keyboard.press("Escape")
        await targetPage.keyboard.up("Space")
      }
      await expect(root.getByTestId("object-status-presses")).toHaveText("2")
      await expect(nativeRoot).toHaveAttribute("data-presses", "2")
      await active.locator(".fiori-object-status__title").click()
      await nativeTitle.click()
      await expect(root.getByTestId("object-status-presses")).toHaveText("2")
      await expect(nativeRoot).toHaveAttribute("data-presses", "2")
      await active.locator(".fiori-object-status__text").click()
      await reference.locator(".sapMObjStatusText").click()
      await expect(root.getByTestId("object-status-presses")).toHaveText("3")
      await expect(nativeRoot).toHaveAttribute("data-presses", "3")

      const inactive = root.locator("#object-status-inactive")
      const referenceInactive = nativeRoot.locator("#object-status-inactive")
      const passiveRole = await referenceInactive.locator('[id$="-role"]').textContent()
      const passiveState = await referenceInactive.locator('[id$="-state-text"]').textContent()
      await expect(inactive.locator(".sr-only")).toHaveText([passiveRole!, passiveState!])
      await expect(inactive).not.toHaveAttribute("role")
      await expect(referenceInactive).not.toHaveAttribute("role")
      for (const [id] of otherStates) {
        const nativeState = await nativeRoot.locator(`#object-status-${id} [id$="-state-text"]`).textContent()
        expect(nativeState).toBeTruthy()
        await expect(root.locator(`#object-status-${id} [id$="-state"]`)).toHaveText(nativeState!)
      }
      const nativeIconName = await nativeRoot.locator("#object-status-icon img").getAttribute("title")
      expect(nativeIconName).toBeTruthy()
      await expect(root.locator("#object-status-icon").getByRole("img")).toHaveAccessibleName(nativeIconName!)
      await expect(root.locator("#object-status-empty")).not.toHaveAttribute("role")
      await expect(nativeRoot.locator("#object-status-empty")).not.toHaveAttribute("role")
    } finally {
      await native.close()
    }
  })
}

test("ObjectStatus explicit text props take precedence on the active button", async ({ page }) => {
  await page.goto("/index.html?fixtures&only=object-status-text-override&locale=de-DE")
  const root = page.locator('[data-fixture="object-status-text-override"]')
  const active = root.getByRole("button")
  await expect(active).toHaveAttribute("aria-roledescription", "Delivery status action")
  await expect(active).toHaveAccessibleName("Order Status: Delivery Ready for carrier")
  await expect(root.locator("#object-status-inactive .fiori-object-status__colon")).toHaveText("·")
  await expect(root.locator("#object-status-inactive .sr-only")).toHaveText(["Shipment status", "Packed warning"])
  await expect(root.locator("#object-status-icon").getByRole("img")).toHaveAccessibleName("Shipment artwork")
})

test("ObjectStatus retains legacy provider keys when there is no source-specific entry", async ({ page }) => {
  await page.goto("/index.html?fixtures&only=object-status-legacy-provider&locale=de-DE")
  const inactive = page.locator('[data-fixture="object-status-legacy-provider"] #object-status-inactive')
  await expect(inactive.locator(".fiori-object-status__colon")).toHaveText("!")
  await expect(inactive.locator('[id$="-state"]')).toHaveText("Legacy warning")
})

test("ObjectStatus active and icon names preserve accessible semantics", async ({ page }) => {
  await page.goto("/index.html?fixtures&only=object-status-semantics&theme=sap_horizon")
  await page.waitForSelector("html[data-ready=true]")
  const root = '[data-fixture="object-status-semantics"]'
  const report = await new AxeBuilder({ page })
    .include(`${root} #object-status-active`)
    .include(`${root} #object-status-icon`)
    .withRules(["aria-allowed-attr", "aria-command-name", "aria-valid-attr-value", "svg-img-alt"])
    .analyze()
  expect(report.violations).toEqual([])
})
