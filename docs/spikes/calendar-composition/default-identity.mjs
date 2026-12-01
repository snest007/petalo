#!/usr/bin/env node
// Compare two freshly built local docs outputs using the original fixture inventory.
import assert from "node:assert/strict"
import { existsSync, mkdirSync, writeFileSync } from "node:fs"
import { resolve, join } from "node:path"
import { chromium, expect } from "@playwright/test"
import { createConsumerHarness } from "../../../scripts/smoke-install.mjs"
import { reservePort } from "../../../scripts/free-port.mjs"

const baseline = process.argv[2]
if (!baseline) throw new Error("Pass the pre-H6 worktree with its freshly built dist directory")
const roots = [resolve(baseline), process.cwd()]
assert(roots.every(root => existsSync(join(root, "dist/index.html"))), "Build both docs outputs first")
const harness = createConsumerHarness()
const ports = []
let browser
const failures = []
const out = ".integration/H6/default-identity"
mkdirSync(out, { recursive: true })
let checked = 0

async function capture(page, target, phone) {
  const options = { animations: "disabled", caret: "hide" }
  if (!phone) return target.screenshot(options)

  // Match Playwright's screenshot assertion readiness: two consecutive
  // identical frames from the same render. The full-viewport phone popup
  // can still be rasterizing its icons on the first screenshot.
  let previous = await page.screenshot(options)
  for (let frame = 0; frame < 6; frame++) {
    const current = await page.screenshot(options)
    if (previous.equals(current)) return current
    previous = current
  }
  throw new Error(`Phone screenshot did not settle: ${page.url()}`)
}

try {
  for (const [index, root] of roots.entries()) {
    const port = await reservePort(`H6_IDENTITY_${index}`, undefined, 4400 + index)
    ports.push(port)
    await harness.serve(`pnpm exec vite preview --port ${port.port} --strictPort`, root, port.port)
  }
  browser = await chromium.launch({ headless: true, args: ["--disable-lcd-text", "--font-render-hinting=none"] })
  const datetime = new Date(2026, 10, 18, 12)
  const owner = /^(?:calendar|date-picker|date-range-picker|date-time-picker)-/
  const themes = ["sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"]

  async function run(theme, density, dir) {
    for (const phone of [false, true]) {
      const pages = await Promise.all(ports.map(() => browser.newPage({
        viewport: phone ? { width: 375, height: 667 } : { width: 1280, height: 900 }, hasTouch: phone, deviceScaleFactor: 1,
      })))
      const go = (page, index, query) => page.goto(
        `http://localhost:${ports[index].port}/index.html?${query}`, { waitUntil: "domcontentloaded" },
      )
      try {
        await Promise.all(pages.map(page => page.clock.setFixedTime(datetime)))
        const matrix = `${phone ? "fixtures-phone" : "fixtures"}&theme=${theme}&density=${density}&dir=${dir}`
        // The docs publish the inventory before rendering the grid. Only wait
        // for layout on the isolated cases being captured.
        await go(pages[0], 0, matrix)
        const inventory = await pages[0].waitForFunction(() => window.__fixtures?.map(({ id }) => id))
        const ids = await inventory.jsonValue()
        for (const locale of phone ? [undefined] : [undefined, "de-DE", "zh-CN", "ar-EG"]) {
          const query = `${matrix}${locale ? `&locale=${locale}` : ""}`
          for (const id of ids.filter(id => owner.test(id) && (!locale || id.includes("-l10n-")))) {
            const tag = [theme, density, dir, locale, id].filter(Boolean).join("-")
            const [before, after] = await Promise.all(pages.map(async (page, index) => {
              await go(page, index, `${query}&only=${id}`)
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
              const pixels = await capture(page, target, phone)
              return { pixels, tree: await target.ariaSnapshot() }
            }))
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
        await Promise.all(pages.map(page => page.close()))
      }
    }
  }
  // Two pairs at a time so asset and font loads do not saturate Chromium.
  const scenarios = themes.flatMap(theme => ["cozy", "compact"].flatMap(density => ["ltr", "rtl"].map(dir => [theme, density, dir])))
  for (let index = 0; index < scenarios.length; index += 2) {
    const results = await Promise.allSettled(scenarios.slice(index, index + 2).map(scenario => run(...scenario)))
    const error = results.find(result => result.status === "rejected")
    if (error) throw error.reason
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
