import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium, devices, expect } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
import { reservePort } from "../../../scripts/free-port.mjs"
import { createConsumerHarness, SHADCN } from "../../../scripts/smoke-install.mjs"

const root = fileURLToPath(new URL("../../..", import.meta.url))
const directory = mkdtempSync(join(tmpdir(), "petalo-select-extension-"))
const harness = createConsumerHarness(root)
const reservations = []
let browser
try {
  for (const name of ["SELECT_REGISTRY_PORT", "SELECT_DEV_PORT", "SELECT_PREVIEW_PORT"]) {
    reservations.push(await reservePort(name, process.env[name], 4370))
  }
  const [registryPort, devPort, previewPort] = reservations.map(({ port }) => port)
  const registry = `http://localhost:${registryPort}/r`
  harness.run("pnpm registry:build", root, { REGISTRY_URL: registry })
  await harness.serve(`pnpm exec vite --port ${registryPort} --strictPort`, root, registryPort)
  harness.setupConsumer(directory)
  harness.initRegistry(directory, registry)
  harness.run(`pnpm dlx ${SHADCN} add @petalo/select --yes`, directory)
  writeFileSync(join(directory, "index.html"), '<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Shipment destinations</title></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>')
  writeFileSync(join(directory, "src/main.tsx"), `
import { useState } from "react"
import { createRoot } from "react-dom/client"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue, type SelectClassNames } from "@/components/ui/select"
import "./index.css"

const query = new URLSearchParams(location.search)
document.documentElement.dataset.theme = query.get("theme") ?? "sap_horizon"
document.documentElement.dir = query.get("dir") ?? "ltr"
const map: SelectClassNames = {
  root: "w-24 shipment-field", trigger: "font-normal", valueContainer: "shipment-value",
  content: "shipment-options", phoneDialog: "shipment-dialog", phoneList: "shipment-phone-list",
  group: "shipment-group", label: "shipment-label", item: "shipment-option",
}
const hostile = { ...map, role: "menu", id: "injected", tabIndex: "99", "aria-controls": "injected", icon: { hidden: true } }

function ShipmentDestination() {
  const [value, setValue] = useState("de")
  const [open, setOpen] = useState(false)
  return <form>
    <label id="destination-label" htmlFor="destination">Shipment destination</label>
    <p id="destination-description">Available destinations for this shipment.</p>
    <Select required name="country" value={value} onValueChange={setValue} open={open} onOpenChange={setOpen}
      className="w-32" classNames={query.has("hostile") ? hostile as unknown as SelectClassNames : map}
      texts={{ itemPosition: (position, count) => "Destination " + position + " of " + count, valueMissing: "Choose a destination." }}>
      <SelectTrigger id="destination" aria-labelledby="destination-label" aria-describedby="destination-description"
        wrapperClassName="w-40" className="font-bold" ref={node => { if (node) node.dataset.ref = "received" }}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent dialogTitle="Shipment destinations">
        <SelectGroup><SelectLabel>Europe</SelectLabel>
          <SelectItem value="de">Germany</SelectItem>
          <SelectItem value="fr">France</SelectItem>
          <SelectItem value="it" disabled>Italy</SelectItem>
        </SelectGroup>
        <SelectGroup><SelectLabel>Asia</SelectLabel><SelectItem value="cn">China</SelectItem></SelectGroup>
      </SelectContent>
    </Select>
    <button type="button" disabled={open} onClick={() => setValue("")}>Reset destination</button>
  </form>
}
createRoot(document.getElementById("root")!).render(<ShipmentDestination />)
`)
  harness.run("pnpm build", directory)
  await harness.serve(`pnpm exec vite --port ${devPort} --strictPort`, directory, devPort)
  await harness.serve(`pnpm exec vite preview --port ${previewPort} --strictPort`, directory, previewPort)
  browser = await chromium.launch()
  const themes = ["sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"]
  const combinations = themes.flatMap(theme => ["ltr", "rtl"].map(dir => ({ theme, dir, port: previewPort, phone: dir === "rtl", hostile: false })))
  combinations.push({ theme: themes[0], dir: "ltr", port: devPort, phone: false, hostile: true })
  for (const { theme, dir, port, phone, hostile } of combinations) {
    const context = await browser.newContext(phone ? devices["Pixel 7"] : {})
    const page = await context.newPage()
    try {
      const warnings = []
      const errors = []
      page.on("pageerror", error => errors.push(error.message))
      page.on("console", message => { if (message.type() === "warning") warnings.push(message.text()) })
      await page.goto(`http://localhost:${port}/?theme=${theme}&dir=${dir}${hostile ? "&hostile" : ""}`)
      const trigger = page.getByRole("combobox", { name: "Shipment destination" })
      const wrapper = page.locator('[data-slot="select-trigger-wrapper"]')
      await expect(wrapper).toHaveClass(/\bshipment-field\b/)
      await expect(wrapper).toHaveClass(/\bw-40\b/)
      await expect(wrapper).not.toHaveClass(/\bw-(24|32)\b/)
      await expect(trigger).toHaveClass(/\bfont-bold\b/)
      await expect(trigger).not.toHaveClass(/\bfont-normal\b/)
      await expect(trigger).toHaveAttribute("id", "destination")
      await expect(trigger).toHaveAttribute("data-ref", "received")
      await expect(trigger).toHaveAttribute("aria-required", "true")
      await expect(trigger).toHaveAccessibleDescription(/Available destinations for this shipment/)
      await expect(trigger).toHaveCSS("direction", dir)
      await expect(trigger).toHaveText("Germany")
      await expect(trigger.locator('[data-slot="select-value-container"]')).toHaveClass(/\bshipment-value\b/)
      await trigger.press("F4")
      const dialog = page.getByRole("dialog", { name: "Select: Shipment destination" })
      const list = dialog.getByRole("listbox")
      await expect(dialog).toHaveAttribute("aria-modal", "true")
      await expect(phone ? dialog : list).toHaveClass(phone ? /\bshipment-dialog\b/ : /\bshipment-options\b/)
      const germany = list.getByRole("option", { name: "Germany" })
      const france = list.getByRole("option", { name: "France" })
      await expect(germany).toBeFocused()
      await expect(germany).toHaveAttribute("aria-selected", "true")
      await expect(germany).toHaveClass(/\bshipment-option\b/)
      await expect(list.getByRole("group", { name: "Europe" })).toHaveClass(/\bshipment-group\b/)
      await expect(list.getByRole("option", { name: "Italy" })).toHaveAttribute("aria-disabled", "true")
      expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations).toEqual([])
      await page.keyboard.press("ArrowDown")
      await expect(france).toBeFocused()
      await expect(dialog.getByRole("alert")).toContainText("France Destination 2 of 4")
      await page.keyboard.press("Enter")
      await expect(dialog).toHaveCount(0)
      await expect(trigger).toBeFocused()
      await expect(trigger).toHaveText("France")
      const nativeSelect = page.locator('select[name="country"]')
      await expect(nativeSelect).toHaveValue("fr")
      await page.getByRole("button", { name: "Reset destination" }).click()
      await expect(nativeSelect).toHaveJSProperty("validationMessage", "Choose a destination.")
      expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations).toEqual([])
      if (hostile) for (const key of ["role", "id", "tabIndex", "aria-controls", "icon"]) {
        expect(warnings).toContain(`Select: ignored unsupported classNames.${key}`)
      }
      await expect(page.locator("#injected")).toHaveCount(0)
      expect(errors).toEqual([])
      console.log(`${theme} ${dir} ${phone ? "phone" : "desktop"}${hostile ? " hostile" : ""}: passed`)
    } finally {
      await context.close()
    }
  }
} finally {
  await browser?.close()
  harness.stopServers()
  for (const { release } of reservations) release()
  harness.restoreRegistry()
  rmSync(directory, { recursive: true, force: true })
}
