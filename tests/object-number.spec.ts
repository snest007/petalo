import { expect, test, type Locator } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
import { compareObjectDisplay } from "./object-display-native"

const sapui5Port = Number(process.env.SAPUI5_PORT ?? 4174)
const cases = [
  ["en-US", "en", "ltr"],
  ["de-DE", "de", "ltr"],
  ["zh-CN", "zh-CN", "ltr"],
  ["ar-EG", "ar", "rtl"],
] as const

test("ObjectNumber emphasized, state, inverted and large displays match pinned OpenUI5 pixels", async ({ page }, info) => {
  test.setTimeout(360_000)
  await compareObjectDisplay(page, sapui5Port, "ObjectNumber", [
    { number: "379.99", unit: "USD" },
    { number: "12,897.00", unit: "EUR", emphasized: false },
    { number: "-25.00", unit: "EUR", state: "Error" },
    { number: "1,200", unit: "PC", state: "Success", inverted: true },
    { number: "379.99", unit: "USD", large: true },
  ], info)
})

async function references(target: Locator, attribute: "aria-labelledby" | "aria-describedby") {
  return target.evaluate((element, name) => {
    return (element.getAttribute(name) ?? "").split(/\s+/).filter(Boolean).map(id => document.getElementById(id)?.textContent?.trim())
  }, attribute)
}

for (const [locale, language, dir] of cases) {
  test(`ObjectNumber exposes the OpenUI5 number, emphasis and state (${locale})`, async ({ page, context }) => {
    const native = await context.newPage()
    try {
      await Promise.all([
        page.goto(`/index.html?fixtures&only=object-number-labels&locale=${locale}&dir=${dir}`),
        native.goto(`http://localhost:${sapui5Port}/index.html?only=p3-object-number&sap-ui-language=${language}&sap-ui-rtl=${dir === "rtl"}`),
      ])
      await native.waitForSelector("html[data-ready=true]")
      await native.evaluate(async () => {
        const sap = (window as any).sap
        const host = document.createElement("div")
        host.id = "p3-object-number"
        document.querySelector("#root")!.append(host)
        await new Promise<void>((resolve, reject) => sap.ui.require(
          ["sap/m/ObjectNumber", "sap/m/Text", "sap/ui/core/Rendering"],
          (ObjectNumber: any, Text: any, Rendering: any) => {
            new Text("object-number-external", { text: "Amount" }).placeAt(host)
            const number = { number: "200", unit: "EUR", state: "Error", ariaLabelledBy: ["object-number-external"] }
            new ObjectNumber("object-number-active", {
              ...number,
              active: true,
              press: () => { host.dataset.presses = String(Number(host.dataset.presses ?? 0) + 1) },
            }).placeAt(host)
            new ObjectNumber("object-number-inactive", number).placeAt(host)
            new ObjectNumber("object-number-not-emphasized", { number: "200", unit: "EUR", emphasized: false }).placeAt(host)
            Rendering.renderPendingUIUpdates("p3-object-number")
            resolve()
          },
          reject,
        ))
      })
      const root = page.locator('[data-fixture="object-number-labels"]')
      const nativeRoot = native.locator("#p3-object-number")
      const oursActive = root.locator("#object-number-active")
      const nativeActive = nativeRoot.getByRole("button")
      await expect(nativeActive).toHaveAttribute("id", "object-number-active")
      await expect(oursActive).toHaveAttribute("role", "button")
      const sourceTexts = await references(nativeActive, "aria-labelledby")
      expect(sourceTexts).toHaveLength(5)
      expect(sourceTexts.slice(0, 3)).toEqual(["Amount", "200", "EUR"])
      expect(sourceTexts.slice(3).every(Boolean)).toBe(true)
      expect(await references(oursActive, "aria-labelledby")).toEqual(sourceTexts)
      for (const active of [oursActive, nativeActive]) {
        await expect(active).toHaveAccessibleName(sourceTexts.join(" "))
        await active.focus()
        await expect(active).toBeFocused()
        await active.press("Enter")
      }
      await expect(root.getByTestId("object-number-presses")).toHaveText("1")
      await expect(nativeRoot).toHaveAttribute("data-presses", "1")
      await oursActive.press("Space")
      await nativeActive.press("Space")
      await expect(root.getByTestId("object-number-presses")).toHaveText("2")
      await expect(nativeRoot).toHaveAttribute("data-presses", "2")

      const oursInactive = root.locator("#object-number-inactive")
      const nativeInactive = nativeRoot.locator("#object-number-inactive")
      await expect(oursInactive).not.toHaveAttribute("aria-labelledby")
      expect(await references(oursInactive, "aria-describedby")).toEqual(await references(nativeInactive, "aria-describedby"))
      await expect(root.locator("#object-number-not-emphasized")).not.toContainText(sourceTexts[3]!)
      await expect(nativeRoot.locator("#object-number-not-emphasized")).not.toContainText(sourceTexts[3]!)
    } finally {
      await native.close()
    }
  })
}

test("ObjectNumber explicit texts reach the active name before the locale pack", async ({ page }) => {
  await page.goto("/index.html?fixtures&only=object-number-text-override&locale=de-DE")
  await expect(page.locator('[data-fixture="object-number-text-override"]').getByRole("button"))
    .toHaveAccessibleName("Amount 200 EUR Priority amount Budget exceeded")
})

test("ObjectNumber inverted semantic badge passes contrast on the Horizon canvas", async ({ page }) => {
  await page.goto("/index.html?fixtures&only=object-status-number&theme=sap_horizon")
  await page.waitForSelector("html[data-ready=true]")
  const badge = page.locator('[data-fixture="object-status-number"] [data-slot="object-number"][data-inverted]')
  await expect(badge).toHaveCount(1)
  const text = badge.locator(".fiori-object-number__text")
  const shadow = await text.evaluate(node => {
    const css = getComputedStyle(node)
    return { actual: css.textShadow, contrast: css.getPropertyValue("--sapContent_ContrastTextShadow").trim() }
  })
  expect(shadow.actual).not.toBe("none")
  expect(shadow.contrast).toBeTruthy()
  const report = await new AxeBuilder({ page }).include('[data-fixture="object-status-number"] [data-inverted]').withRules(["color-contrast"]).analyze()
  expect(report.violations).toEqual([])
})
