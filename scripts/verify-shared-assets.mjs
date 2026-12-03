#!/usr/bin/env node
import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { createHash } from "node:crypto"
import { cpSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { extname, join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { promisify } from "node:util"
import { chromium } from "@playwright/test"
import { createConsumerHarness } from "./smoke-install.mjs"

const [kitHtmlArg, kitVendorArg, evidenceArg, cardResultArg] = process.argv.slice(2)
assert(kitHtmlArg && kitVendorArg && evidenceArg,
  "Usage: node scripts/verify-shared-assets.mjs KIT_HTML KIT_VENDOR EVIDENCE_DIR [KIT_TOOL_RESULT_JSON]")
const kitHtml = resolve(kitHtmlArg)
const toolResult = cardResultArg && JSON.parse(readFileSync(resolve(cardResultArg), "utf8"))
const vendor = resolve(kitVendorArg)
const evidence = resolve(evidenceArg)
const ui = process.cwd()
const consumer = mkdtempSync(join(tmpdir(), "petalo-shared-ui-"))
const themes = ["sap_horizon", "sap_horizon_dark", "sap_horizon_hcb", "sap_horizon_hcw"]
const densities = ["cozy", "compact"]
const combinations = themes.flatMap(theme => densities.map(density => [theme, density]))
const servers = []
let browser

function serve(dir) {
  const mime = { ".json": "application/json", ".js": "text/javascript", ".css": "text/css", ".html": "text/html" }
  const server = createServer((req, res) => {
    const path = new URL(req.url, "http://localhost").pathname
    try {
      const file = resolve(dir, path === "/" ? "index.html" : `.${path}`)
      assert(file.startsWith(dir + "/"))
      const body = readFileSync(file)
      res.writeHead(200, { "content-type": mime[extname(file)] ?? "application/octet-stream" }).end(body)
    } catch { res.writeHead(404).end() }
  })
  servers.push(server)
  return new Promise((done, reject) => {
    server.once("error", reject)
    server.listen(0, "127.0.0.1", () => done(`http://127.0.0.1:${server.address().port}`))
  })
}

const execute = promisify(execFile)
async function run(command, args) {
  try {
    const { stdout } = await execute(command, args, { cwd: consumer, encoding: "utf8", env: { ...process.env, CI: "1" } })
    return stdout
  } catch (error) {
    console.error(error.stdout, error.stderr)
    throw error
  }
}

function renderSource(iconModule) {
  return `import { createRoot } from "react-dom/client"
import { Button } from "@/components/ui/button"
import { ObjectStatus } from "@/components/ui/object-status"
import { alert } from "${iconModule}"
import "./index.css"

createRoot(document.getElementById("root")!).render(
  <main>
    <ObjectStatus text="Pending approval" state="critical" icon={alert} />
    <Button>Review order</Button>
    <Button className="w-[137px]">Override width</Button>
  </main>,
)
`
}

// Current Kit builds receive their order from an MCP Apps host. Older builds included a standalone fixture.
async function openKitOrder(page, html) {
  if (!toolResult) {
    await page.goto(pathToFileURL(kitHtml).href)
    return page.mainFrame()
  }
  await page.evaluate(({ html, result }) => {
    const iframe = document.createElement("iframe")
    iframe.style.cssText = "display:block;width:100%;height:100vh;border:0"
    document.body.style.margin = "0"
    window.addEventListener("message", ({ source, data }) => {
      if (source !== iframe.contentWindow) return
      if (data.method === "ui/initialize") {
        source.postMessage({ jsonrpc: "2.0", id: data.id, result: {
          protocolVersion: data.params.protocolVersion,
          hostInfo: { name: "shared-assets-replay", version: "1" },
          hostCapabilities: { serverTools: {} }, hostContext: {},
        } }, "*")
      } else if (data.method === "ui/notifications/initialized") {
        source.postMessage({ jsonrpc: "2.0", method: "ui/notifications/tool-result", params: result }, "*")
      }
    })
    iframe.srcdoc = html
    document.body.append(iframe)
  }, { html, result: toolResult })
  const frame = await (await page.locator("iframe").elementHandle()).contentFrame()
  assert(frame)
  return frame
}

async function measure(page, frame, kind, theme, density, widthRule) {
  const kit = kind === "kit"
  const status = kit ? '.petalo-object-status[data-state="critical"]' : '[data-slot="object-status"]'
  const control = kit ? ".petalo-card .petalo-footer-link" : '[data-slot="button"]'
  const widthTarget = kit ? ".petalo-card" : '[data-slot="button"]:last-child'
  await frame.locator(status).first().waitFor()
  await frame.evaluate(({ theme, density, kit }) => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.density = density
    if (kit) {
      document.querySelector(".petalo-mcp-shell").dataset.density = density
      document.querySelector(".petalo-card").dataset.density = density
    }
  }, { theme, density, kit })
  const target = frame.locator(control).first()
  for (let step = 0; step < 20; step++) {
    await page.keyboard.press("Tab")
    if (await target.evaluate(button => document.activeElement === button)) break
  }
  const widthProbe = frame.locator(widthTarget)
  const originalWidth = await widthProbe.evaluate(element => element.getBoundingClientRect().width)
  if (kit) {
    await frame.addStyleTag({ content: widthRule })
    await widthProbe.evaluate(element => element.classList.add("w-[137px]"))
  }
  const result = await frame.evaluate(({ status, control, kit, widthTarget }) => {
    const element = document.querySelector(status)
    const button = document.querySelector(control)
    const outline = getComputedStyle(button)
    const ring = getComputedStyle(button, "::after")
    const statusText = element.querySelector(kit ? ".petalo-object-status__text" : ".fiori-object-status__text")
    const surface = getComputedStyle(kit ? document.querySelector(".petalo-mcp-shell") : document.documentElement)
    const tokenNames = ["--sapBrandColor", "--sapBackgroundColor", "--sapCriticalTextColor",
      "--sapContent_FocusColor", "--fiori-button-base-height"]
    const tokens = Object.fromEntries(tokenNames.map(name => [name, surface.getPropertyValue(name).trim()]))
    return {
      tokens,
      scheme: surface.colorScheme,
      state: getComputedStyle(statusText).color,
      path: element.querySelector("svg path")?.getAttribute("d"),
      focused: document.activeElement === button && button.matches(":focus-visible"),
      outline: outline.outline,
      focusRing: ring.borderTop,
      paintedFocus: (outline.outlineStyle !== "none" && parseFloat(outline.outlineWidth) > 0)
        || (ring.borderTopStyle !== "none" && parseFloat(ring.borderTopWidth) > 0),
      height: button.getBoundingClientRect().height,
      width: document.querySelector(widthTarget).getBoundingClientRect().width,
      ...(kit && { padding: getComputedStyle(document.querySelector(".petalo-card__body")).paddingBottom }),
    }
  }, { status, control, kit, widthTarget })
  for (const [name, value] of Object.entries(result.tokens)) assert(value, `${kind} ${theme} ${density}: missing ${name}`)
  assert(result.path?.length > 20, `${kind}: missing status SVG`)
  assert(result.focused, `${kind}: Tab did not focus the expected control`)
  assert(result.paintedFocus, `${kind}: missing painted keyboard focus`)
  assert.equal(result.scheme, ["sap_horizon_dark", "sap_horizon_hcb"].includes(theme) ? "dark" : theme === "sap_horizon" && !kit ? "normal" : "light")
  assert.equal(result.width, 137, `${kind}: Tailwind width override`)
  if (kit) {
    assert(originalWidth > result.width, "Kit: utility must override the default card width")
    await widthProbe.evaluate(element => element.classList.remove("w-[137px]"))
  }
  await page.screenshot({ path: join(evidence, `${kind}-${theme}-${density}.png`) })
  return { theme, density, ...result, ...(kit && { originalWidth }) }
}

try {
  mkdirSync(evidence, { recursive: true })
  mkdirSync(join(consumer, "vendor"))
  const names = ["petalo-fiori-css-0.1.0.tgz", "petalo-fiori-icons-0.1.0.tgz"]
  const sha256 = bytes => createHash("sha256").update(bytes).digest("hex")
  const hashes = {}
  for (const name of names) {
    const packed = join(ui, ".integration/shared", name)
    assert.deepEqual(readFileSync(packed), readFileSync(join(vendor, name)))
    cpSync(packed, join(consumer, "vendor", name))
    hashes[name] = sha256(readFileSync(packed))
  }

  const registry = await serve(join(ui, "public"))
  createConsumerHarness(ui).setupConsumer(consumer)
  writeFileSync(join(consumer, "components.json"), JSON.stringify({
    $schema: "https://ui.shadcn.com/schema.json",
    style: "new-york", rsc: false, tsx: true, iconLibrary: "lucide",
    tailwind: { config: "", css: "src/index.css", baseColor: "neutral", cssVariables: true, prefix: "" },
    aliases: { components: "@/components", ui: "@/components/ui", utils: "@/lib/utils", lib: "@/lib", hooks: "@/hooks" },
    registries: { "@petalo": `${registry}/r/{name}.json` },
  }))
  console.log("Install registry items into", consumer)
  console.log(await run("node", [join(ui, "node_modules/shadcn/dist/index.js"), "add",
    "@petalo/button", "@petalo/object-status", "--yes"]))
  const cssFile = join(consumer, "src/index.css")
  const registryCss = readFileSync(cssFile, "utf8")
  for (const name of ["fiori.css", "fiori-components.css", "fiori-tailwind.css"]) {
    assert.deepEqual(readFileSync(join(consumer, "src/styles/fiori", name)),
      readFileSync(join(ui, "packages/fiori-css/dist", name)))
  }

  writeFileSync(join(consumer, "src/main.tsx"), renderSource("@/lib/fiori-icons"))
  console.log(await run("pnpm", ["build"]))
  renameSync(join(consumer, "dist"), join(consumer, "dist-copy"))

  console.log(await run("pnpm", ["add", ...names.map(name => `./vendor/${name}`)]))
  const iconModule = await import(pathToFileURL(join(consumer, "node_modules/@petalo/fiori-icons/dist/index.js")).href)
  assert.equal(Object.keys(iconModule).length, 704)
  for (const name of ["fiori-css", "fiori-icons"]) {
    const dir = join(consumer, "node_modules/@petalo", name)
    assert.deepEqual(readFileSync(join(dir, "LICENSE")), readFileSync(join(ui, "LICENSE")))
    assert.match(readFileSync(join(dir, "NOTICE"), "utf8"), /SAP SE/)
  }
  const css = registryCss.replace(/^@import "\.\/styles\/fiori\/[^"]+";\s*$/gm, "")
    .replace('@import "tailwindcss";', `@import "tailwindcss";
@import "@petalo/fiori-css/full.css";
@import "@petalo/fiori-css/tailwind.css";`)
  writeFileSync(cssFile, css)
  writeFileSync(join(consumer, "src/main.tsx"), renderSource("@petalo/fiori-icons"))
  console.log(await run("pnpm", ["build"]))
  const urls = { copy: await serve(join(consumer, "dist-copy")), package: await serve(join(consumer, "dist")) }
  const cardHtml = readFileSync(kitHtml, "utf8")
  assert(Buffer.byteLength(cardHtml) < 1_572_864)
  assert(!cardHtml.includes("--fiori-shellbar-"))
  assert(!cardHtml.includes(".fiori-shell-bar"))
  const bundledIcons = Object.values(iconModule).filter(icon => cardHtml.includes(icon.path))
  assert(bundledIcons.length < 100 && bundledIcons.length > 0)
  browser = await chromium.launch()
  for (const colorScheme of ["light", "dark"]) {
    const page = await browser.newPage({ offline: true, colorScheme })
    try {
      await page.goto(pathToFileURL(kitHtml).href)
      await page.locator(".petalo-card").waitFor()
      const system = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        scheme: getComputedStyle(document.documentElement).colorScheme,
        background: getComputedStyle(document.documentElement).getPropertyValue("--sapBackgroundColor").trim(),
        externalAssets: document.querySelectorAll("link[rel=stylesheet], script[src]").length,
        fontFaces: [...document.styleSheets].flatMap(sheet => [...sheet.cssRules]).filter(rule => rule.type === CSSRule.FONT_FACE_RULE).length,
      }))
      assert.equal(system.theme, undefined)
      assert.equal(system.scheme, colorScheme)
      assert.equal(system.background, colorScheme === "light" ? "#f5f6f7" : "#12171c")
      assert.equal(system.externalAssets, 0)
      assert.equal(system.fontFaces, 0)
    } finally { await page.close() }
  }
  const utilityPage = await browser.newPage()
  await utilityPage.goto(urls.package)
  const widthRule = await utilityPage.evaluate(() => {
    for (const sheet of document.styleSheets) {
      for (const rule of sheet.cssRules) {
        if (rule instanceof CSSLayerBlockRule && rule.name === "utilities") {
          const match = [...rule.cssRules].find(item => item.selectorText === String.raw`.w-\[137px\]`)
          if (match) return `@layer utilities { ${match.cssText} }`
        }
      }
    }
  })
  await utilityPage.close()
  assert(widthRule, "Expected a compiled Tailwind width utility")
  const matrix = { copy: [], package: [], kit: [] }
  for (const [theme, density] of combinations) {
    for (const kind of Object.keys(matrix)) {
      const page = await browser.newPage({ offline: kind === "kit", viewport: { width: 680, height: 850 } })
      const errors = [], external = []
      page.on("pageerror", error => errors.push(error.message))
      page.on("request", request => {
        if (/^https?:/.test(request.url()) && !Object.values(urls).some(url => request.url().startsWith(url))) external.push(request.url())
      })
      try {
        let frame = page.mainFrame()
        if (kind === "kit") {
          frame = await openKitOrder(page, cardHtml)
          await frame.getByRole("heading", { name: /^Purchase Order PO-/ }).waitFor()
        } else {
          await page.goto(urls[kind])
        }
        matrix[kind].push(await measure(page, frame, kind, theme, density, widthRule))
        assert.deepEqual(errors, [])
        assert.deepEqual(external, [])
      } finally { await page.close() }
    }
  }
  for (const [index, copy] of matrix.copy.entries()) {
    const packed = matrix.package[index]
    const kit = matrix.kit[index]
    for (const field of ["tokens", "state", "path", "focused", "outline", "focusRing", "height", "width"]) {
      assert.deepEqual(copy[field], packed[field], `UI Registry vs pack: ${copy.theme} ${copy.density} ${field}`)
    }
    for (const field of ["tokens", "state", "path"]) {
      assert.deepEqual(kit[field], packed[field], `Kit vs UI pack: ${copy.theme} ${copy.density} ${field}`)
    }
  }
  for (let index = 0; index < combinations.length; index += 2) {
    assert(matrix.package[index].height > matrix.package[index + 1].height)
    const [cozy, compact] = matrix.kit.slice(index, index + 2)
    assert(parseFloat(cozy.padding) > parseFloat(compact.padding),
      `${cozy.theme}: expected Cozy card padding > Compact (${cozy.padding} vs ${compact.padding})`)
  }
  writeFileSync(join(evidence, "matrix.json"), JSON.stringify({
    hashes, mcpBytes: Buffer.byteLength(cardHtml), mcpSha256: sha256(cardHtml),
    availableSvgExports: Object.keys(iconModule).length, svgPathsFoundInMcp: bundledIcons.length, matrix,
  }, null, 2) + "\n")
  console.log("24 browser checks passed. Evidence:", evidence)
} finally {
  await browser?.close()
  await Promise.all(servers.map(server => new Promise(done => server.close(done))))
  rmSync(consumer, { recursive: true, force: true })
}
