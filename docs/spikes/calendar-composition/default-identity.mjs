#!/usr/bin/env node
// Compare two freshly built local docs outputs using the original fixture inventory.
import assert from "node:assert/strict"
import { existsSync, mkdirSync, writeFileSync } from "node:fs"
import { resolve, join } from "node:path"
import { chromium, expect } from "@playwright/test"
import { createConsumerHarness } from "../../../scripts/smoke-install.mjs"
import { reservePort } from "../../../scripts/free-port.mjs"

const baseline = process.argv[2]
if (!baseline) throw new Error("Pass the baseline worktree with its freshly built dist directory")
const roots = [resolve(baseline), process.cwd()]
assert(roots.every(root => existsSync(join(root, "dist/index.html"))), "Build both docs outputs first")
const harness = createConsumerHarness()
const ports = []
let browser
const failures = []
const out = ".integration/calendar-default-identity"
mkdirSync(out, { recursive: true })
let checked = 0

try {
  for (const [index, root] of roots.entries()) {
    const port = await reservePort(`H6_IDENTITY_${index}`, undefined, 4400 + index)
    ports.push(port)
    await harness.serve(`pnpm exec vite preview --port ${port.port} --strictPort`, root, port.port)
  }
  browser = await chromium.launch({
    headless: true,
    // Paint complete frames so fractional phone edges share one raster path
    // when unrelated suites are exercising Chromium on the same host.
    args: [
      "--disable-lcd-text", "--font-render-hinting=none", "--disable-gpu",
      "--disable-partial-raster", "--run-all-compositor-stages-before-draw",
    ],
  })
  const datetime = new Date(2026, 10, 18, 12)
  const owner = /^(?:calendar|date-picker|date-range-picker|date-time-picker)-/
  const themes = ["sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"]

  async function run(theme, density, dir) {
    for (const phone of [false, true]) {
      const page = await browser.newPage({
        viewport: phone ? { width: 375, height: 667 } : { width: 1280, height: 900 }, hasTouch: phone, deviceScaleFactor: 1,
      })
      const go = (index, query) => page.goto(
        `http://localhost:${ports[index].port}/index.html?${query}`, { waitUntil: "domcontentloaded" },
      )
      try {
        await page.clock.setFixedTime(datetime)
        const matrix = `${phone ? "fixtures-phone" : "fixtures"}&theme=${theme}&density=${density}&dir=${dir}`
        // The docs publish the inventory before rendering the grid. Only wait
        // for layout on the isolated cases being captured.
        await go(0, matrix)
        const inventory = await page.waitForFunction(() => window.__fixtures?.map(({ id }) => id))
        const ids = await inventory.jsonValue()
        for (const locale of phone ? [undefined] : [undefined, "de-DE", "zh-CN", "ar-EG"]) {
          const query = `${matrix}${locale ? `&locale=${locale}` : ""}`
          for (const id of ids.filter(id => owner.test(id) && (!locale || id.includes("-l10n-")))) {
            const tag = [theme, density, dir, locale, id].filter(Boolean).join("-")
            const capture = async index => {
              await go(index, `${query}&only=${id}`)
              await page.waitForSelector("html[data-ready=true]")
              const cell = page.locator(`[data-fixture="${id}"]`)
              await expect(cell).toHaveCount(1)
              if (phone) {
                const dialog = page.getByRole("dialog").last()
                await expect(dialog).toHaveCSS("width", "375px")
                await expect(dialog).toHaveCSS("height", "667px")
                await page.mouse.move(0, 666)
              }
              const target = phone ? page.locator("body") : cell
              const options = { animations: "disabled", caret: "hide" }
              const pixels = phone ? await page.screenshot(options) : await target.screenshot(options)
              return { pixels, tree: await target.ariaSnapshot() }
            }
            const before = await capture(0)
            const after = await capture(1)
            const tree = before.tree === after.tree
            const pixels = before.pixels.equals(after.pixels)
            checked++
            if (tree && pixels) continue
            failures.push({ tag, tree, pixels })
            if (!tree) {
              writeFileSync(join(out, `${tag}-before.yml`), before.tree)
              writeFileSync(join(out, `${tag}-after.yml`), after.tree)
            }
            if (!pixels) {
              writeFileSync(join(out, `${tag}-before.png`), before.pixels)
              writeFileSync(join(out, `${tag}-after.png`), after.pixels)
            }
          }
        }
      } finally {
        await page.close()
      }
    }
  }
  // Reuse one page for both sides. Two compositors can produce different
  // antialiasing at the same rounded edges under load. Capture each build
  // in turn with the same viewport and keep byte-for-byte comparison.
  for (const theme of themes) {
    for (const density of ["cozy", "compact"]) {
      for (const dir of ["ltr", "rtl"]) await run(theme, density, dir)
    }
  }
  assert(checked > 0)
  console.log(`Default identity: ${checked - failures.length}/${checked} matched in exact pixels and accessible tree.`)
  for (const failure of failures.slice(0, 35)) console.log(JSON.stringify(failure))
  process.exitCode = failures.length ? 1 : 0
} finally {
  await browser?.close()
  harness.stopServers()
  ports.forEach(port => port.release())
}
