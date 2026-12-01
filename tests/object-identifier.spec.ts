import { expect, test } from "@playwright/test"
import { compareObjectDisplay } from "./object-display-native"

const sapui5Port = Number(process.env.SAPUI5_PORT ?? 4174)
const cases = [
  ["en-US", "en", "ltr", "Object Identifier"],
  ["de-DE", "de", "ltr", "Objekt-ID"],
  ["zh-CN", "zh-CN", "ltr", "对象标识符"],
  ["ar-EG", "ar", "rtl", "معرف الكائن"],
] as const

test("ObjectIdentifier passive and active displays match pinned OpenUI5 pixels", async ({ page }, info) => {
  test.setTimeout(360_000)
  await compareObjectDisplay(page, sapui5Port, "ObjectIdentifier", [
    { title: "Robot Arm Series 9", text: "PO-48865" },
    { title: "10223882001820", text: "Jologa", titleActive: true },
  ], info)
})

for (const [locale, language, dir, identifier] of cases) {
  test(`ObjectIdentifier title names and activates like OpenUI5 (${locale})`, async ({ page, context }) => {
    const native = await context.newPage()
    try {
      await Promise.all([
        page.goto(`/index.html?fixtures&only=object-identifier-active-name&locale=${locale}&dir=${dir}`),
        native.goto(`http://localhost:${sapui5Port}/index.html?only=object-identifier-native&sap-ui-language=${language}&sap-ui-rtl=${dir === "rtl"}`),
      ])
      await native.waitForSelector("html[data-ready=true]")
      await native.evaluate(async () => {
        const sap = (window as any).sap
        const mount = document.createElement("div")
        mount.id = "p3-object-identifier"
        document.querySelector("#root")!.append(mount)
        await new Promise<void>((resolve, reject) => sap.ui.require(
          ["sap/m/ObjectIdentifier", "sap/m/Text", "sap/ui/core/Rendering"],
          (ObjectIdentifier: any, Text: any, Rendering: any) => {
            new Text("object-identifier-external", { text: "Assembly" }).placeAt(mount)
            new ObjectIdentifier("p3-identifier", {
              title: "Robot Arm",
              text: "PO-48865",
              titleActive: true,
              ariaLabelledBy: ["object-identifier-external"],
              titlePress: () => { mount.dataset.presses = String(Number(mount.dataset.presses ?? 0) + 1) },
            }).placeAt(mount)
            Rendering.renderPendingUIUpdates("p3-object-identifier")
            resolve()
          },
          reject,
        ))
      })
      const root = page.locator('[data-fixture="object-identifier-active-name"]')
      const reactLink = root.getByRole("link")
      const nativeMount = native.locator("#p3-object-identifier")
      const nativeLink = nativeMount.getByRole("link")
      await expect(nativeLink).toHaveAccessibleName(`Assembly ${identifier} Robot Arm PO-48865`)
      expect(await reactLink.ariaSnapshot()).toBe(await nativeLink.ariaSnapshot())
      for (const link of [reactLink, nativeLink]) {
        const sources = await link.evaluate(node => (node.getAttribute("aria-labelledby") ?? "").split(/\s+/).map(id => document.getElementById(id)?.textContent?.trim()))
        expect(sources).toEqual(["Assembly", identifier, "Robot Arm", "PO-48865"])
        await link.focus()
        await expect(link).toBeFocused()
        await link.press("Enter")
      }
      await expect(root.getByTestId("object-identifier-presses")).toHaveText("1")
      await expect(nativeMount).toHaveAttribute("data-presses", "1")
      await reactLink.press("Space")
      await nativeLink.press("Space")
      await expect(root.getByTestId("object-identifier-presses")).toHaveText("2")
      await expect(nativeMount).toHaveAttribute("data-presses", "2")
    } finally {
      await native.close()
    }
  })
}

test("ObjectIdentifier uses the override on the title link before the provider text", async ({ page }) => {
  await page.goto("/index.html?fixtures&only=object-identifier-active-override&locale=de-DE")
  const root = page.locator('[data-fixture="object-identifier-active-override"]')
  const link = root.getByRole("link", { name: "Assembly Order Robot Arm PO-48865" })
  await link.focus()
  await expect(link).toBeFocused()
  await link.press("Enter")
  await expect(root.getByTestId("object-identifier-presses")).toHaveText("1")
})
