import { mkdirSync, writeFileSync } from "node:fs"
import { expect, type Page, type TestInfo } from "@playwright/test"
import pixelmatch from "pixelmatch"
import { PNG } from "pngjs"

const themes = ["sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"]
const densities = ["cozy", "compact"]
const directions = ["ltr", "rtl"]
const canvas = { position: "fixed", top: "20px", left: "20px" } as const

const displays = {
  ObjectIdentifier: { component: "object-identifier", fixtureId: "object-status-identifier", nativeLanguage: "en" },
  ObjectNumber: { component: "object-number", fixtureId: "object-status-number", nativeLanguage: "en" },
  ObjectStatus: { component: "object-status", fixtureId: "object-status-localized-pixels", nativeLanguage: "zh-CN" },
} as const
type ObjectDisplay = keyof typeof displays
type NativeCase = { large?: boolean; keyboardFocus?: boolean; [key: string]: string | boolean | undefined }

export async function compareObjectDisplay(
  page: Page, port: number, control: ObjectDisplay, cases: NativeCase[], info: TestInfo,
) {
  const native = await page.context().newPage()
  const origin = `http://localhost:${port}`
  const { component, fixtureId, nativeLanguage } = displays[control]
  const fixture = page.locator(`[data-fixture="${fixtureId}"] > div`)
  const failures: string[] = []
  const report: Record<string, { ours: string; native: string; ratio?: number }> = {}
  mkdirSync(info.outputPath(), { recursive: true })

  try {
    // Give the React page the identical font files from the installed OpenUI5 Horizon theme.
    await page.route("https://cdn.jsdelivr.net/**/fonts/*.woff2", async route => {
      const request = route.request()
      const theme = new URL(request.frame().url()).searchParams.get("theme") ?? themes[0]
      const filename = new URL(request.url()).pathname.split("/").at(-1)
      const font = await route.fetch({ url: `${origin}/resources/sap/ui/core/themes/${theme}/fonts/${filename}` })
      expect(font.ok(), `Installed ${theme} font ${filename}`).toBe(true)
      await route.fulfill({ response: font, headers: { ...font.headers(), "access-control-allow-origin": "*" } })
    })

    for (const theme of themes) {
      for (const density of densities) {
        for (const dir of directions) {
          const query = `theme=${theme}&density=${density}`
          const options = { waitUntil: "domcontentloaded" } as const
          await Promise.all([
            page.goto(`/index.html?fixtures&only=${fixtureId}&${query}&dir=${dir}`, options),
            native.goto(`${origin}/index.html?only=object-display-pixels&${query}&sap-ui-rtl=${dir === "rtl"}&sap-ui-language=${nativeLanguage}`, options),
          ])
          await Promise.all([page, native].map(tab => tab.waitForSelector("html[data-ready=true]", { timeout: 60_000 })))
          expect(await native.evaluate(() => (window as any).sap.ui.version), "Pinned OpenUI5 reference").toBe("1.154.0")

          // Keep the fixture RTL while normalizing the scroll origin and subpixel crop on both pages.
          await fixture.evaluate((element, { canvas, dir }) => {
            document.documentElement.style.direction = "ltr"
            element.setAttribute("dir", dir)
            Object.assign(element.style, canvas)
          }, { canvas, dir })
          await native.evaluate(async ({ control, cases, canvas, dir }) => {
            const root = document.createElement("div")
            root.id = "native-object-display"
            root.dir = dir
            document.documentElement.style.direction = "ltr"
            Object.assign(root.style, canvas, {
              display: "flex", width: "14rem", flexDirection: "column", alignItems: "flex-start",
              gap: control === "ObjectIdentifier" ? "0.75rem" : "0.5rem",
            })
            document.querySelector("#root")!.append(root)
            const sap = (window as any).sap
            await new Promise<void>((resolve, reject) => sap.ui.require(
              [`sap/m/${control}`, "sap/ui/core/Rendering"],
              (Control: any, Rendering: any) => {
                for (const [index, { large, keyboardFocus, ...settings }] of cases.entries()) {
                  const control = new Control(`native-object-display-${index}`, settings)
                  // ObjectNumber.js documents this as the equivalent to the large display variant.
                  if (large) control.addStyleClass("sapMObjectNumberLarge")
                  control.placeAt(root)
                }
                Rendering.renderPendingUIUpdates("object-display-pixels")
                resolve()
              }, reject,
            ))
          }, { control, cases, canvas, dir })

          await Promise.all([page, native].map(async tab => {
            await tab.evaluate(() => document.fonts.ready)
            await tab.mouse.move(0, 0)
          }))
          const controls = fixture.locator(`[data-slot="${component}"]`)
          await expect(controls).toHaveCount(cases.length)
          await expect(controls.first()).toHaveCSS("direction", dir)
          await expect(native.locator("#native-object-display > :first-child")).toHaveCSS("direction", dir)
          for (const [index, { keyboardFocus }] of cases.entries()) {
            const name = `${theme}-${density}-${dir}-${index}`
            const screenshot = { animations: "disabled", caret: "hide" } as const
            const pair = [controls.nth(index), native.locator(`#native-object-display-${index}`)]
            if (keyboardFocus) await Promise.all(pair.map(async target => {
              await target.focus()
              await expect(target).toBeFocused()
            }))
            const [actualBuffer, expectedBuffer] = await Promise.all(pair.map(target => target.screenshot(screenshot)))
            const a = PNG.sync.read(actualBuffer)
            const b = PNG.sync.read(expectedBuffer)
            const row = { ours: `${a.width}x${a.height}`, native: `${b.width}x${b.height}`, ratio: undefined as number | undefined }
            report[name] = row
            if (a.width === b.width && a.height === b.height) {
              const diff = new PNG({ width: a.width, height: a.height })
              row.ratio = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 }) / (a.width * a.height)
              if (row.ratio <= 0.02) continue
              writeFileSync(info.outputPath(`${name}-diff.png`), PNG.sync.write(diff))
              failures.push(`${name}: ${(row.ratio * 100).toFixed(3)}% pixels differ`)
            } else failures.push(`${name}: ${row.ours} vs ${row.native}`)
            writeFileSync(info.outputPath(`${name}-petalo.png`), actualBuffer)
            writeFileSync(info.outputPath(`${name}-openui5.png`), expectedBuffer)
          }
        }
      }
    }
    expect(failures, failures.join("\n")).toEqual([])
  } finally {
    writeFileSync(info.outputPath("openui5-pixel-report.json"), `${JSON.stringify(report, null, 2)}\n`)
    await native.close()
  }
}
