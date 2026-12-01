#!/usr/bin/env node
// Installs the shipped Calendar item and uses the same fiscal example as the docs.
import assert from "node:assert/strict"
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, cpSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium, expect } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
import { createConsumerHarness } from "../../../scripts/smoke-install.mjs"
import { reservePort } from "../../../scripts/free-port.mjs"

const root = fileURLToPath(new URL("../../..", import.meta.url))
const spike = fileURLToPath(new URL(".", import.meta.url))
const dir = mkdtempSync(join(tmpdir(), "petalo-H6-consumer-"))
const harness = createConsumerHarness(root)
const registry = await reservePort("H6_REGISTRY_PORT", undefined, 4370)
const app = await reservePort("H6_CONSUMER_PORT", undefined, 4371)
const registryUrl = `http://localhost:${registry.port}/r`
let browser
try {
  harness.run("pnpm registry:build", root, { REGISTRY_URL: registryUrl })
  await harness.serve(`pnpm exec vite --port ${registry.port} --strictPort`, root, registry.port)
  browser = await chromium.launch({ headless: true })
  const context = await browser.newContext()
  const page = await context.newPage()
  const warnings = new Set()
  page.on("console", message => { if (message.type() === "warning") warnings.add(message.text()) })
  await page.goto(`http://localhost:${registry.port}/index.html?fixtures&only=calendar-extension-neutral&calendar-h6=custom`)
  const day = page.locator('#calendar-extension-probe [data-date="20240312"]')
  await expect(day).toHaveAttribute("role", "gridcell")
  await expect(day).toHaveAttribute("aria-selected", "true")
  await expect(day).toHaveAttribute("tabindex", "0")
  for (const prop of ["role", "aria-selected", "tabIndex", "id", "ref"]) {
    assert(warnings.has(`Calendar DayCell: ignored owned prop ${prop}`), `Missing development warning for ${prop}`)
  }
  console.log("Development Calendar fixture rejects five hostile props and emits each warning.")

  harness.setupConsumer(dir)
  harness.initRegistry(dir, registryUrl)
  harness.addItems(dir, ["calendar"])
  mkdirSync(join(dir, "src/fiscal-calendar"), { recursive: true })
  for (const name of ["fiscal-adapter.ts", "fiscal-variants.ts"]) cpSync(join(spike, "../fiscal-calendar", name), join(dir, "src/fiscal-calendar", name))
  const consumer = readFileSync(join(spike, "production.tsx"), "utf8").replaceAll('from "../fiscal-calendar/', 'from "./fiscal-calendar/')
  writeFileSync(join(dir, "src/fiscal-example.tsx"), consumer)
  writeFileSync(join(dir, "src/main.tsx"), `import { createRoot } from "react-dom/client"
import { FiscalCalendarExample } from "./fiscal-example"
import "./index.css"
const options = new URLSearchParams(location.search)
document.title = "Calendar customisation examples"
document.documentElement.dataset.theme = options.get("theme") ?? "sap_horizon"
document.documentElement.dir = options.get("dir") ?? "ltr"
createRoot(document.getElementById("root")!).render(<main><h1>Fiscal date controls</h1><FiscalCalendarExample
  mode={options.get("mode") === "day" ? "day" : "period"}
  locale={options.get("dir") === "rtl" ? "ar-EG" : "en-US"}
/></main>)
`)
  harness.run("pnpm build", dir)
  await harness.serve(`pnpm exec vite preview --port ${app.port} --strictPort`, dir, app.port)
  const errors = []
  page.on("pageerror", error => errors.push(error.message))
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()) })
  for (const theme of ["sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"]) for (const mode of ["day", "period"]) {
    for (const dir of ["ltr", "rtl"]) {
      await page.goto(`http://localhost:${app.port}/?mode=${mode}&theme=${theme}&dir=${dir}`)
      const calendar = page.locator("#fiscal-calendar")
      await expect(calendar.getByRole("gridcell")).toHaveCount(mode === "period" ? 16 : 42)
      const focus = calendar.locator('[role="gridcell"][tabindex="0"]')
      await expect(focus).toHaveCount(1)
      if (mode === "period") {
        const cell = key => calendar.locator(`[data-key="2025-${key}"]`)
        await cell(13).click()
        await expect(cell(13)).toHaveAttribute("aria-selected", "true")
        await expect(cell(16)).toHaveAttribute("aria-selected", "false")
        await cell(13).press(dir === "rtl" ? "ArrowLeft" : "ArrowRight")
        await expect(cell(14)).toBeFocused()
        await cell(14).press("Enter")
        await expect(cell(14)).toHaveAttribute("aria-selected", "true")
        await expect(calendar.getByRole("alert")).toContainText(dir === "rtl" ? "P١٤" : "P14")
      } else {
        const cell = date => calendar.locator(`[data-date="${date}"]`)
        const row = calendar.getByRole("row").filter({ has: page.locator('[data-date="20260310"]') })
        const label = dir === "rtl" ? "١١" : "11"
        const header = row.getByRole("rowheader", { name: `Fiscal week ${label}` })
        await expect(header).toHaveText(label)
        await expect(header.locator("[data-fiscal-week]")).toHaveAttribute("data-fiscal-week", "11")
        await cell("20260330").click()
        await expect(cell("20260330")).toHaveAttribute("aria-selected", "true")
        await expect(cell("20260329")).toHaveAttribute("aria-selected", "false")
        // Activate a day before the current range using the public keyboard/select model.
        let focusedDate = "20260330"
        for (const previousWeek of ["20260323", "20260316", "20260309"]) {
          await cell(focusedDate).press("ArrowUp")
          await expect(cell(previousWeek)).toBeFocused()
          focusedDate = previousWeek
        }
        await cell(focusedDate).press("Enter")
        await expect(cell("20260329")).toHaveAttribute("aria-selected", "true")
        await expect(cell("20260330")).toHaveAttribute("aria-selected", "false")
      }
      const axe = await new AxeBuilder({ page }).analyze()
      assert.deepEqual(axe.violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)]), [], `${theme} ${mode} ${dir}`)
    }
  }
  assert.deepEqual(errors, [])
  console.log("Installed Calendar entry builds strictly and runs 16 fiscal examples with axe, keyed selection, activated-date ranges, fiscal week headers and RTL.")
} finally {
  await browser?.close()
  harness.stopServers()
  registry.release()
  app.release()
  harness.restoreRegistry()
  rmSync(dir, { recursive: true, force: true })
}
