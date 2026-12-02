import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { runInNewContext } from "node:vm"
import { expect, test, type Page } from "@playwright/test"
import ts from "typescript"
import { staleCaseCoverage, treeBaselineDate } from "./a11y-tree-baseline"
import { writeMatrixCoverage } from "./a11y-tree-coverage"
import { allowedDifferences, captureAX, compareCase, recordComparison, writeComparisonReport } from "./a11y-tree-normalize"

// Read the checked-in self-contained cases expressions without importing React
// renderers. Runtime coverage also checks both pages so no new case can disappear.
function phoneCaseIds() {
  const ids: string[] = []
  for (const file of readdirSync("docs/src/fixtures-phone").filter((name) => name.endsWith(".tsx"))) {
    const source = ts.createSourceFile(file, readFileSync(`docs/src/fixtures-phone/${file}`, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node) && node.expression.getText(source) === "defineFixtures" && ts.isObjectLiteralExpression(node.arguments[0])) {
        const property = node.arguments[0].properties.find((member) => ts.isPropertyAssignment(member) && member.name.getText(source) === "cases") as ts.PropertyAssignment | undefined
        if (!property) throw new Error(`${file}: missing checked-in cases`)
        const javascript = ts.transpileModule(`var cases = (${property.initializer.getText(source)})`, { compilerOptions: { target: ts.ScriptTarget.ESNext } }).outputText
        const context: { cases?: { id: string }[] } = {}
        runInNewContext(javascript, context, { timeout: 1000 })
        if (!Array.isArray(context.cases) || context.cases.some((entry) => typeof entry.id !== "string")) throw new Error(`${file}: invalid cases`)
        ids.push(...context.cases.map((entry) => entry.id))
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
  if (!ids.length || new Set(ids).size !== ids.length) throw new Error("Phone case IDs must be nonempty and unique")
  return ids.sort()
}

const ids = phoneCaseIds()
const allowed = allowedDifferences("docs/src/fixtures-phone")
const query = "fixtures-phone&theme=sap_horizon&density=cozy"
const options = { viewport: { width: 375, height: 667 }, hasTouch: true }
const secondary = ["time-picker-inputs", "search-scopes", "shellbar-search-scopes"]
if (existsSync("tests/a11y-tree-baseline.json")) test("phone baseline has no removed cases", () => expect(staleCaseCoverage("phone/ltr", [...ids, ...secondary])).toEqual([]))

function diagnostics(page: Page) {
  const events: { channel: string; message: string }[] = []
  const append = (channel: string, message: string) => { if (events.length < 100) events.push({ channel, message }) }
  page.on("console", (message) => append(`console:${message.type()}`, message.text()))
  page.on("pageerror", (error) => append("runtime-error", error.message))
  page.on("requestfailed", (request) => append("request-failed", `${request.url()}: ${request.failure()?.errorText}`))
  page.on("response", (response) => { if (response.status() >= 400) append("http-error", `${response.status()} ${response.url()}`) })
  return async () => ({
    url: page.url(), events,
    runtime: await Promise.race([page.evaluate(() => {
      const elements: Element[] = []
      const collect = (root: ParentNode) => { for (const element of root.querySelectorAll("*")) { elements.push(element); if (element.shadowRoot) collect(element.shadowRoot) } }
      collect(document)
      return {
        ready: document.documentElement.dataset.ready ?? null,
        fixtures: [...document.querySelectorAll<HTMLElement>("[data-fixture]")].map((element) => element.dataset.fixture),
        activeElement: document.activeElement?.tagName,
        surfaces: elements.filter((element) => element.localName === "ui5-dialog" || element.getAttribute("role") === "dialog").map((element) => ({
          tag: element.localName, id: element.id, open: element.hasAttribute("open"), hidden: element.hasAttribute("hidden"),
          opacity: getComputedStyle(element).opacity, width: element.getBoundingClientRect().width, height: element.getBoundingClientRect().height,
        })),
      }
    }).catch((error) => ({ unavailable: String(error) })),
    // A real renderer stall must not consume this test's remaining deadline and
    // erase the original side/URL/error record. This bounds diagnostics only.
    new Promise((resolve) => setTimeout(() => resolve({ unavailable: "Runtime probe did not respond within 2000ms" }), 2000))]),
  })
}

type PhoneAXNode = { role: string; children: PhoneAXNode[] }

function outsideDialog(nodes: PhoneAXNode[]): PhoneAXNode[] {
  return nodes.flatMap(node => {
    if (node.role === "dialog") return []
    if (node.role === "generic" || node.role === "group") return outsideDialog(node.children)
    return [node]
  })
}

async function verifyDateFieldPhonePage(ours: Page, reference: Page, id: string, outputPath: string) {
  const [reactBody, nativeBody] = await Promise.all([captureAX(ours, "body"), captureAX(reference, "body")])
  writeFileSync(outputPath, JSON.stringify({ ours: reactBody, ui5: nativeBody }, null, 2) + "\n")
  const range = id.startsWith("date-range-picker-")
  const dateTime = id.startsWith("date-time-picker-")
  const component = dateTime ? "date-time-picker" : range ? "date-range-picker" : "date-picker"
  const value = dateTime ? "Nov 13, 2026, 10:15:30 AM" : range ? "Nov 13, 2026 - Nov 17, 2026" : "Nov 13, 2026"
  const description = dateTime ? "Date Time Input" : range ? "Date Range Input" : "Date Input"
  const name = id === "date-picker-phone-default-title" ? "" : "Appointment"
  const dialogPrefix = dateTime ? "Choose Date and Time for" : range ? "Choose Date Range for" : "Enter date for"
  const dialogName = name ? `${dialogPrefix} ${name}` : dialogPrefix
  const negative = id.endsWith("-negative")
  for (const [index, page] of [ours, reference].entries()) {
    const dialog = page.getByRole("dialog", { name: dialogName, exact: true })
    await expect(dialog).toHaveAttribute("aria-modal", "true")
    const focusedControl = dateTime
      ? (index ? page.locator("#date-time-picker-phone-demo") : dialog).getByRole("option", { name: id.endsWith("-time") ? "Time" : "Date", exact: true })
      : page.getByRole("button", { name: "Previous Month", exact: true })
    await expect(focusedControl).toBeFocused()
    if (index) await expect(dialog).not.toHaveAttribute("tabindex")
    else await expect(dialog).toHaveAttribute("tabindex", "-1")
  }

  // The modal hides the background in Petalo. UI5 leaves the date
  // field and opener in the body tree behind PopupTemplate's block layer.
  expect(reactBody.snapshot.map(node => node.role)).toEqual(["dialog"])
  expect(outsideDialog(reactBody.ax as PhoneAXNode[])).toEqual([])
  const input = ours.locator(`#${component}-phone-demo input[data-slot="${component}"]`)
  const opener = ours.locator(`#${component}-phone-demo [data-slot="picker-field-icon"]`)
  await expect(input).toHaveValue(value)
  await expect(input).toHaveAttribute("aria-haspopup", "grid")
  await expect(input).toHaveAttribute("aria-roledescription", description)
  if (name) await expect(input).toHaveAttribute("aria-label", name)
  else await expect(input).not.toHaveAttribute("aria-label")
  if (negative) {
    await expect(input).toHaveAttribute("aria-invalid", "true")
    await expect(input).toHaveAttribute("aria-describedby", `${component}-phone-field-state-description`)
    await expect(ours.locator(`#${component}-phone-field-state-description`)).toHaveText("Value State Error")
  } else {
    await expect(input).not.toHaveAttribute("aria-invalid")
    await expect(input).not.toHaveAttribute("aria-describedby")
  }
  await expect(opener).toHaveAttribute("role", "button")
  await expect(opener).toHaveAttribute("aria-label", "Close Picker")

  const emptyAlert = { role: "alert", states: [], children: [] }
  expect(nativeBody.snapshot.at(-1)).toMatchObject({ role: "dialog", name: dialogName })
  expect(nativeBody.snapshot.slice(0, -1)).toEqual([
    emptyAlert,
    emptyAlert,
    { role: "textbox", ...(name ? { name } : {}), states: negative ? ["[invalid]"] : [], text: value, children: [] },
    { role: "button", name: "Close Picker", states: [], children: [] },
    ...(negative ? [{ role: "text", states: [], text: "Value State Error", children: [] }] : []),
  ])
  expect(outsideDialog(nativeBody.ax as PhoneAXNode[])).toMatchObject([
    ...["polite", "assertive"].map(live => ({
      role: "alert", name: "", properties: { atomic: true, live, relevant: "additions text" }, children: [],
    })),
    {
      role: "textbox", name, value,
      properties: {
        editable: "plaintext", focusable: true, hasPopup: "grid", invalid: negative ? "true" : "false",
        multiline: false, readonly: false, required: false, roledescription: description, settable: true,
        ...(negative ? { describedby: [{ text: "Value State Error", valid: true }] } : {}),
      },
      ...(negative ? { description: "Value State Error" } : {}),
    },
    { role: "button", name: "Close Picker", description: "Close Picker", properties: { focusable: true }, children: [] },
    ...(negative ? [{ role: "StaticText", name: "Value State Error", properties: {}, children: [] }] : []),
  ])
}

test.afterEach(() => writeComparisonReport())

async function openSelectForCapture(page: Page, id: string, native: boolean) {
  const fixture = page.locator(`[data-fixture="${id}"]`)
  const trigger = fixture.getByRole("combobox")
  const optionsCount = id.startsWith("select-a11y-phone-") ? 3 : 4
  const name = optionsCount === 4 ? "Country" : id === "select-a11y-phone-unnamed" ? "All Items" : "Shipping country"
  const dialog = page.getByRole("dialog", { name: `Select: ${name}`, exact: true })

  // The checked-in fixture opens via a private toggle by default, which does
  // not focus SAP's Select. Select.js/itemSelectionAnnounce requires focus.
  // Pause the clock before a real click so both snapshots see the same
  // unexpired live region. Virtual time advances the reference's render queue.
  await page.clock.install({ time: treeBaselineDate })
  await page.clock.pauseAt(new Date(treeBaselineDate.getTime() + 1000))
  await trigger.click()
  await page.clock.runFor(600)
  // UI5's List and Option elements are assigned slots outside the inner
  // section's DOM subtree, although they belong to the dialog in AX.
  const optionOwner = native ? fixture : dialog
  await expect(optionOwner.getByRole("option", { name: "Germany", exact: true })).toBeFocused()
  await expect(optionOwner.getByRole("listbox", { name, exact: true })).toBeVisible()
  const message = dialog.locator(native ? ".ui5-invisiblemessage-polite" : '[data-slot="select-announcement"]')
  await expect(message).toHaveText(`Germany List item 3 of ${optionsCount}`)
  if (native) {
    // The native block layer leaves its combobox and boot alerts in the body
    // tree. The React modal hides the background, as verified below.
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(trigger).toHaveAttribute("tabindex", "-1")
    expect((await page.locator("body").ariaSnapshot()).split("\n").slice(0, 2)).toEqual(["- alert", "- alert"])
    if (optionsCount === 3) await expect(fixture.locator("ui5-option[disabled]")).toHaveJSProperty("disabled", true)
  } else {
    await expect(trigger).toHaveCount(0)
    const hiddenTrigger = fixture.locator('[data-slot="select-trigger"]')
    await expect(hiddenTrigger).toHaveAttribute("aria-expanded", "true")
    await expect(hiddenTrigger).toHaveAttribute("tabindex", "-1")
    await expect(hiddenTrigger).toHaveAttribute("aria-controls", (await dialog.getByRole("listbox").getAttribute("id"))!)
  }
  return message
}

test("phone fixture definitions agree with both runtime pages", async ({ browser }) => {
  const ours = await browser.newPage(options), reference = await browser.newPage(options)
  try {
    for (const [index, page] of [ours, reference].entries()) {
      await page.clock.setFixedTime(treeBaselineDate)
      await page.goto(`/${index ? "ui5" : "index"}.html?${query}`)
      await page.waitForSelector("html[data-ready=true]")
      const runtimeIds: string[] = await page.evaluate(() => (window as any).__fixtures.map((entry: any) => entry.id))
      expect(runtimeIds.sort(), index ? "native UI5 coverage" : "React coverage").toEqual(ids)
    }
    writeMatrixCoverage("phone/ltr", [...ids, ...secondary])
  } finally { await ours.close(); await reference.close() }
})

for (const id of [...ids, ...secondary].filter((id) => !process.env.E4_A11Y_CASE || id === process.env.E4_A11Y_CASE)) test(`phone accessibility tree ${id}`, async ({ browser }, testInfo) => {
  test.setTimeout(90_000)
  const ours = await browser.newPage(options), reference = await browser.newPage(options)
  const readers = [diagnostics(ours), diagnostics(reference)]
  let stage = "React readiness"
  const select = /^select-(?:phone(?:-negative)?|a11y-phone-)/.test(id)
  const selectMessages = []
  try {
    for (const [index, page] of [ours, reference].entries()) {
      await page.clock.setFixedTime(treeBaselineDate)
      stage = index ? "native UI5 readiness" : "React readiness"
      const isSecondary = secondary.includes(id)
      const isTimeView = id === "date-time-picker-phone-time"
      const kind = id === "time-picker-inputs" ? "time-picker" : id === "search-scopes" ? "search" : "shellbar-search"
      const fixture = isSecondary ? `${kind}-phone${kind === "time-picker" ? "" : "-scopes"}` : id
      await page.goto(`/${index ? "ui5" : "index"}.html?${query}&only=${fixture}${isSecondary || isTimeView || select ? "&interactive" : ""}`)
      await page.waitForSelector("html[data-ready=true]", { timeout: 30_000 })
      await expect(page.locator(`[data-fixture="${fixture}"]`)).toHaveCount(1)
      if (select) selectMessages.push(await openSelectForCapture(page, id, !!index))
      if (isTimeView) {
        // d1b-popups.tsx's document-wide timeView MutationObserver clicks on
        // every child mutation. SegmentedButton's correctly repeated announcement
        // creates another mutation, so that preparer enters a renderer loop.
        // Apply the fixture's same public opening/toggle actions once, then wait
        // for the owned time state; retain the real popup and its full AX tree.
        const holder = page.locator("#date-time-picker-phone-demo")
        if (index) await holder.locator("ui5-datetime-picker").evaluate((field: any) => { field.open = true })
        else await holder.locator('[data-slot="picker-field-icon"]').click()
        await expect((index ? page.locator("ui5-dialog[open]") : page.locator('[role="dialog"]')).last()).toBeVisible()
        const surface = index ? holder : page.locator('[role="dialog"]').last()
        const time = surface.getByRole("option", { name: "Time", exact: true })
        await time.click()
        await expect(time).toHaveAttribute("aria-selected", "true")
        await expect(surface.getByRole("spinbutton", { name: "Hours", exact: true })).toBeVisible()
        if (index) await holder.evaluate(async (node: any) => node.phoneRenderFinished())
        await page.evaluate(() => document.fonts.ready)
      }
      if (!isSecondary) {
        const dialog = (index ? page.locator("ui5-dialog[open]") : page.locator('[role="dialog"]')).last()
        await expect(dialog).toBeVisible()
        if (index) await expect(dialog).toHaveCSS("opacity", "1")
      } else {
        const holder = page.locator(`#${kind}-phone-demo`)
        if (kind === "time-picker") {
          await holder.locator("input").first().click()
          await expect(index ? holder.locator("ui5-time-selection-inputs") : page.locator('[data-slot="time-selection-inputs"]')).toBeVisible()
          if (index) await expect(holder.locator("ui5-popover[open]")).toHaveCSS("opacity", "1")
        } else {
          if (kind === "shellbar-search") {
            await holder.getByRole("button", { name: "Open Search", exact: true }).click()
            await expect(index ? page.locator("ui5-dialog[open]") : page.locator('[role="dialog"]')).toBeVisible()
            if (index) await expect(page.locator("ui5-dialog[open]")).toHaveCSS("opacity", "1")
          }
          await (index ? holder : kind === "search" ? holder : page.locator('[role="dialog"]')).getByRole("button", { name: "Select Scope", exact: true }).click()
          const active = index ? holder.locator('ui5-responsive-popover[id$="-scope-popover"] ui5-dialog[open]') : page.locator('[role="dialog"].fiori-search-phone-scope')
          await expect(active).toHaveCSS("width", "375px")
          await expect(active).toHaveCSS("height", "667px")
          if (index) await expect(active).toHaveCSS("opacity", "1")
        }
        if (index) await holder.evaluate(async (node: any) => node.phoneRenderFinished())
        await page.evaluate(() => document.fonts.ready)
      }
    }
    stage = "tree comparison"
    const dateField = /^(?:date-picker-phone(?:-default-title|-negative)?|date-range-picker-phone(?:-negative)?|date-time-picker-phone(?:-negative|-time)?)$/.test(id)
    if (dateField) {
      await verifyDateFieldPhonePage(ours, reference, id, testInfo.outputPath("date-picker-body-tree.json"))
    }
    // Compare the active dialog on both sides. In the date-picker body captures,
    // SAP's page alert and Petalo's dialog occupy the first semantic positions.
    const selector = dateField || select ? '[role="dialog"]:visible' : id.startsWith("input-suggestions-phone") ? '[role="dialog"]' : "body"
    const selectAllowance = { ignore: [], selectPhoneParity: true as const, reason: "Select PopupTemplate and ListTemplate add empty focus sentinels and the idle assertive alert. The disabled Option keeps its disabled property and skips focus, but ListItemBaseTemplate lacks aria-disabled on its native option." }
    const differences = await compareCase(ours, reference, id, `phone/ltr/${id}`, select ? selectAllowance : allowed[id], selector)
    if (select) {
      await Promise.all([ours, reference].map(page => page.clock.runFor(3000)))
      for (const message of selectMessages) await expect(message).toHaveText("")
    }
    expect(differences.length, `${differences.length} difference lines; full capture: test-results/a11y-tree-report.json\n${differences.slice(0, 20).join("\n")}`).toBe(0)
  } catch (error) {
    if (stage !== "tree comparison") recordComparison(`phone/ltr/${id}`, {
      captured: false, readinessSide: stage, readinessError: String(error), differences: [String(error)],
      ours: await readers[0](), ui5: await readers[1](), diagnosticFilter: process.env.E4_A11Y_CASE,
    })
    throw error
  } finally { await ours.close(); await reference.close() }
})
