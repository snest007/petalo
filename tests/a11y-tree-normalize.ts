import { reconcileInputTableSuggestFixture } from "./input-table-suggest-a11y"
import { reconcileNavigationMenuFixture } from "./navigation-menu-a11y"
import { reconcileSelectDialogFixture, type SelectDialogFixtureShape } from "./select-dialog-a11y"
import { reconcileDynamicDateRangeEditor } from "./dynamic-date-range-a11y"
import { pairVariantManagementChoices } from "./variant-management-choices-a11y"
import { reconcileUserSettingsDialog } from "./user-settings-dialog-a11y"
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { expect, type Page } from "@playwright/test"
import ts from "typescript"
import { join } from "node:path"
import { treeReportDirectory, treeReportFile } from "./a11y-tree-coverage"
import { pairedWrapperDifferences, ratchetCase, readTreeBaseline } from "./a11y-tree-baseline"

type SnapshotNode = { role: string; name?: string; states: string[]; text?: string; children: SnapshotNode[] }
/** Parse Playwright's actual snapshot while normalizing whitespace in accessible names only.
 * Unknown syntax throws instead of dropping a role, state or description.
 */
export function normalizeSnapshot(snapshot: string): SnapshotNode[] {
  const roots: SnapshotNode[] = []
  const stack: { indent: number; node: SnapshotNode }[] = []
  for (const line of snapshot.split("\n")) {
    if (!line.trim()) continue
    const match = /^(\s*)- (.+)$/.exec(line)
    if (!match) throw new Error(`Unsupported ariaSnapshot line: ${line}`)
    const indent = match[1].length
    let body = match[2]
    // Playwright quotes YAML scalar lines whose accessible name contains a colon.
    if (body.startsWith("'")) {
      const closing = body.lastIndexOf("'")
      if (closing <= 0) throw new Error(`Invalid YAML scalar: ${line}`)
      body = body.slice(1, closing).replace(/''/g, "'") + body.slice(closing + 1)
    }
    const role = /^[\w/-]+/.exec(body)?.[0]
    if (!role) throw new Error(`Missing snapshot role: ${line}`)
    body = body.slice(role.length).trimStart()
    let name: string | undefined
    if (body.startsWith('"')) {
      const quoted = /^"(?:[^"\\]|\\.)*"/.exec(body)?.[0]
      if (!quoted) throw new Error(`Invalid snapshot name: ${line}`)
      name = (JSON.parse(quoted) as string).replace(/\s+/g, " ").trim()
      body = body.slice(quoted.length).trimStart()
    }
    const states: string[] = []
    while (body.startsWith("[")) {
      const state = /^\[[^\]]+\]/.exec(body)?.[0]
      if (!state) throw new Error(`Invalid snapshot state: ${line}`)
      states.push(state); body = body.slice(state.length).trimStart()
    }
    if (body && !body.startsWith(":")) throw new Error(`Unknown snapshot channel: ${line}`)
    const content = body.slice(1).trimStart()
    const node: SnapshotNode = { role, ...(name === undefined ? {} : { name }), states,
      ...(content ? { text: content } : {}), children: [] }
    while (stack.length && stack.at(-1)!.indent >= indent) stack.pop()
    ;(stack.at(-1)?.node.children ?? roots).push(node)
    stack.push({ indent, node })
  }
  return roots
}

export type AXNode = {
  nodeId: string; ignored?: boolean; role?: { value?: unknown }; name?: { value?: unknown }
  description?: { value?: unknown }; value?: { value?: unknown }
  properties?: { name: string; value: { value?: unknown } }[]; childIds?: string[]; backendDOMNodeId?: number
}
const text = (value: unknown) => typeof value === "string" ? value.replace(/\s+/g, " ").trim() : value

/** ariaSnapshot omits descriptions, invalid and numeric bounds. CDP supplies these actual AX channels.
 * Chromium-ignored nodes alone are removed. Unignored roles and nesting are retained, including generic.
 * InlineTextBox is Chromium's layout fragment of its parent StaticText, not a separate screen-reader node.
 */
export function normalizeAX(nodes: AXNode[], rootId: string): unknown[] {
  const byId = new Map(nodes.map((node) => [node.nodeId, node]))
  const byBackendId = new Map(nodes.filter((node) => node.backendDOMNodeId !== undefined).map((node) => [node.backendDOMNodeId, node]))
  const referenceText = (node: AXNode | undefined): string => {
    if (!node) return ""
    const name = text(node.name?.value ?? "")
    if (name) return String(name)
    // CDP's describedby idrefList does not supply relatedNodes.text. A React
    // generic span exposes StaticText children, whereas UI5's ignored hidden
    // span exposes the same text as its own name. Read either representation.
    return (node.childIds ?? []).map((id) => referenceText(byId.get(id))).filter(Boolean).join(" ")
  }
  const walk = (id: string): unknown[] => {
    const node = byId.get(id)
    if (!node) throw new Error(`Missing AX node ${id}`)
    if (node.role?.value === "InlineTextBox") return []
    const children = (node.childIds ?? []).flatMap(walk)
    if (node.ignored) return children
    const properties = Object.fromEntries((node.properties ?? []).map((p) => {
      const related = (p.value as any).relatedNodes as { backendDOMNodeId: number; text?: string }[] | undefined
      const value = related ? related.map((target) => {
        const resolved = byBackendId.get(target.backendDOMNodeId)
        // E4's hidden-description normalization: labelledby/describedby targets
        // contribute CDP's resolved text, whether a React span or UI5's ignored
        // ui5-hidden-text span. Their presentational role/ignored flag is DOM
        // representation, not an extra screen-reader channel. Retain target text,
        // validity and order; other relations retain their semantic target roles.
        if (p.name === "labelledby" || p.name === "describedby") return { text: text(target.text ?? referenceText(resolved)), valid: !!resolved }
        return { role: resolved?.role?.value, name: text(resolved?.name?.value ?? target.text ?? ""), ignored: resolved?.ignored, valid: !!resolved }
      }) : text(p.value.value)
      return [p.name, value]
    }).sort(([a], [b]) => String(a).localeCompare(String(b))))
    return [{ role: node.role?.value, name: text(node.name?.value ?? ""),
      ...(node.description ? { description: text(node.description.value) } : {}),
      ...(node.value ? { value: text(node.value.value) } : {}), properties, children }]
  }
  return walk(rootId)
}

/** Explicit DOM-only allowances unwrap one inert generic node, preserving all children.
 * This is applied only to paths listed by a fixture's a11yDiff; it is not a global normalization.
 */
export function applyAllowedWrappers(ours: unknown, ui5: unknown, paths: string[], ui5FormHosts: string[] = [], ui5FocusScaffolding: string[] = [], selectFormHost = false, choiceLabels: string[] = []) {
  const values: Record<string, any> = { ours: structuredClone(ours), ui5: structuredClone(ui5) }
  const forms = new Set(ui5FormHosts)
  const focus = new Set(ui5FocusScaffolding)
  if ([...focus].some(path => !path.startsWith("/ui5/ax/"))) throw new Error("Focus scaffolding allowances must name exact UI5 AX paths")
  if ([...forms].some(path => !path.startsWith("/ui5/ax/"))) throw new Error("Form host allowances must name an exact UI5 AX path")
  const labels = new Set(choiceLabels)
  const wrappers = [...paths.filter(path => /^\/(ours|ui5)\/ax\//.test(path)), ...forms, ...focus, ...labels].map(path => path.slice(1).split("/"))
  wrappers.sort((a, b) => b.length - a.length || b.join("/").localeCompare(a.join("/"), "en", { numeric: true }))
  for (const parts of wrappers) {
    let parent: any = values
    for (const part of parts.slice(0, -1)) {
      parent = parent?.[part]
      if (parent === undefined) throw new Error(`Stale a11yDiff wrapper path: /${parts.join("/")}`)
    }
    const index = Number(parts.at(-1)), node = parent?.[index]
    const props = node?.properties ?? {}
    const path = "/" + parts.join("/")
    // LabelTemplate.js wraps the slotted text in an internal HTML label.
    // Preserve the complete text node and the control's labelledby relation.
    if (labels.has(path)) {
      if (!path.startsWith("/ui5/ax/") || !Array.isArray(parent) || node?.role !== "LabelText" || node.name !== ""
        || Object.keys(props).length || node.description !== undefined || node.value !== undefined
        || node.children?.length !== 1 || node.children[0].role !== "StaticText") throw new Error(`Unexpected UI5 choice label: ${path}`)
      parent.splice(index, 1, ...node.children)
      continue
    }
    const form = forms.has(path)
    if (focus.has(path)) {
      const focusOnly = JSON.stringify(props) === '{"focusable":true}'
      const emptySentinel = node?.role === "generic" && node.children?.length === 0
      const popupHost = node?.role === "group" && node.children?.length === 1
        && ["dialog", "alertdialog"].includes(node.children[0].role)
      if (!Array.isArray(parent) || !focusOnly || node?.name !== "" || node.description !== undefined || node.value !== undefined
        || !(emptySentinel || popupHost)) throw new Error(`Unexpected UI5 focus scaffolding: ${path}`)
      parent.splice(index, 1, ...node.children)
      continue
    }
    const disabled = props.disabled === true
    const selectHost = selectFormHost && path === "/ui5/ax/0"
    const controlRoles = selectHost ? ["combobox"] : ["button", "textbox", "spinbutton", "checkbox", "radio"]
    const ownedControl = Array.isArray(node?.children) ? node.children.filter((child: { role: string }) => controlRoles.includes(child.role)) : []
    // A form-associated host repeats its native control's disabled state and
    // carries implicit invalid=false. ListItemTemplate.js also sets tabindex=-1
    // on the selection host, which duplicates its inner control's focusability.
    const selectionHost = ownedControl.length === 1 && ["checkbox", "radio"].includes(ownedControl[0].role)
    const repeatedFocus = selectionHost && props.focusable === true && ownedControl[0].properties.focusable === true
    const formState = form
      && props.invalid === "false" && Object.keys(props).length === 1 + Number(disabled) + Number(repeatedFocus)
      && (!selectionHost || (node.children.length === 1 && repeatedFocus))
      && ownedControl.length === 1 && (ownedControl[0].properties.disabled === true) === disabled
    if (!Array.isArray(parent) || !node || node.role !== "generic" || node.name !== "" || node.description !== undefined
      || node.value !== undefined || !(form ? formState : Object.keys(props).length === 0) || !Array.isArray(node.children)) {
      throw new Error(`a11yDiff may unwrap only an unnamed state-free generic wrapper: /${parts.join("/")}`)
    }
    parent.splice(index, 1, ...node.children)
  }
  const relocations = paths.filter((path) => /^\/(ours|ui5)\/snapshot\//.test(path)).map((path) => path.slice(1).split("/"))
  relocations.sort((a, b) => b.length - a.length || b.join("/").localeCompare(a.join("/"), "en", { numeric: true }))
  for (const parts of relocations) {
    if (parts.at(-1) !== "children") throw new Error(`Owned snapshot relocation must name exact children: /${parts.join("/")}`)
    const capture = values[parts[0]]
    let target = values as any
    for (const part of parts.slice(0, -1)) target = target?.[part]
    if (parts[0] === "ui5" && target?.role === "treeitem") {
      relocateTreeItemSnapshot(capture, target, "/" + parts.join("/"))
      continue
    }
    if (!target || target.role !== "list" || !target.name || target.children.length) throw new Error(`Owned snapshot relocation requires an empty named list: /${parts.join("/")}`)
    const findAX = (nodes: any[]): any[] => nodes.flatMap((node) => [...(node.role === target.role && node.name === target.name ? [node] : []), ...findAX(node.children)])
    const candidates = findAX(capture.ax)
    if (candidates.length !== 1 || !candidates[0].properties.owns?.length || !candidates[0].children.length
      || candidates[0].properties.owns.some((target: any) => target.valid !== true)) throw new Error(`Owned snapshot relocation requires a unique nonempty actual AX owner with valid targets: /${parts.join("/")}`)
    const expected = candidates[0].children
    const findHeader = (nodes: any[]): { siblings: any[]; index: number }[] => nodes.flatMap((node, index) => [
      ...(node.role === "listitem" && node.children.includes(target) ? [{ siblings: nodes, index }] : []), ...findHeader(node.children),
    ])
    const headers = findHeader(capture.snapshot)
    if (headers.length !== 1) throw new Error(`Owned snapshot relocation requires one containing group header: /${parts.join("/")}`)
    const { siblings, index } = headers[0]
    const moved = siblings.slice(index + 1, index + 1 + expected.length)
    if (moved.length !== expected.length || moved.some((node, i) => node.role !== "listitem" || node.role !== expected[i].role || node.name !== expected[i].name)) {
      throw new Error(`Owned snapshot relocation must preserve the actual AX child roles, names and order: /${parts.join("/")}`)
    }
    // ListItemGroupTemplate.js's aria-owns crosses UI5's shadow roots. Chromium
    // reparents these items correctly, while ariaSnapshot leaves them as siblings.
    // Move the complete existing snapshot nodes; discard no names/states/content.
    // Actual AX ownership, nesting and every descendant still undergo diffTree.
    target.children.push(...siblings.splice(index + 1, moved.length))
  }
  return { ours: values.ours, ui5: values.ui5, leaves: paths.filter((path) => !/^\/(ours|ui5)\/(ax|snapshot)\//.test(path)) }
}

function relocateTreeItemSnapshot(capture: any, target: any, path: string) {
  const owners = (nodes: any[]): any[] => nodes.flatMap(node => [
    ...(node.role === "treeitem" && node.name === target.name ? [node] : []), ...owners(node.children),
  ])
  const candidates = owners(capture.ax)
  const owner = candidates[0]
  const groups = owner?.children.filter((node: any) => node.role === "group") ?? []
  if (!target.name || candidates.length !== 1 || groups.length !== 1 || owner.properties.owns?.length !== 1
    || owner.properties.owns[0].role !== "group" || owner.properties.owns[0].valid !== true) {
    throw new Error(`Tree snapshot relocation requires one live AX owner and a valid group relationship: ${path}`)
  }
  const snapshotParents = (nodes: any[]): { siblings: any[]; index: number }[] => nodes.flatMap((node, index) => [
    ...(node === target ? [{ siblings: nodes, index }] : []), ...snapshotParents(node.children),
  ])
  const [location] = snapshotParents(capture.snapshot)
  const group = location?.siblings[location.index + 1]
  const expected = groups[0].children
  if (group?.role !== "group" || target.children.some((node: any) => node.role === "group")
    || group.children.length !== expected.length || group.children.some((node: any, index: number) =>
      node.role !== "treeitem" || node.role !== expected[index].role || node.name !== expected[index].name)) {
    throw new Error(`Tree snapshot relocation must preserve the owned child roles, names and order: ${path}`)
  }
  // TreeItemBaseTemplate.js renders the owned group beside its shadow treeitem.
  // Chromium AX resolves aria-owns, while ariaSnapshot leaves it as a sibling.
  if (!target.children.length) {
    const ownText = owner.children.filter((node: any) => node.role === "StaticText").map((node: any) => node.name).join(" ")
    const text = target.text ?? (ownText === target.name ? ownText : undefined)
    // A leaf snapshot uses its inline text field or omits a duplicate name.
    // Restore only existing snapshot text or that exact native AX duplicate.
    if (text) {
      target.children.push({ role: "text", states: [], text, children: [] })
      delete target.text
    }
  }
  target.children.push(...location.siblings.splice(location.index + 1, 1))
}

export function diffTree(ours: unknown, reference: unknown, ignore: string[] = [], path = ""): string[] {
  if (ignore.includes(path)) {
    if (path.endsWith("/properties/invalid") && !((ours === "false" && reference === undefined) || (reference === "false" && ours === undefined))) {
      throw new Error(`Implicit-default allowance requires invalid=false versus absence: ${path}`)
    }
    // Never discard a wrapper subtree or compound channel. Approved paths are
    // individual scalar channels, so all semantic descendants remain compared.
    if ((ours !== null && typeof ours === "object") || (reference !== null && typeof reference === "object")) {
      throw new Error(`a11yDiff cannot suppress a subtree: ${path}`)
    }
    return []
  }
  if (Object.is(ours, reference)) return []
  if (ours === null || reference === null || typeof ours !== "object" || typeof reference !== "object") {
    return [`${path || "/"}: ours ${JSON.stringify(ours)}; UI5 ${JSON.stringify(reference)}`]
  }
  if (Array.isArray(ours) !== Array.isArray(reference)) return [`${path || "/"}: structure differs`]
  const a = ours as Record<string, unknown>, b = reference as Record<string, unknown>
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((key) => diffTree(a[key], b[key], ignore, `${path}/${key}`))
}

export type TableLoadingOverlayRelocation = {
  gridName: string
  progressbarName: string
  /** Exact paths after the case's strictly inert wrapper removals. */
  ax: string
  snapshot: string
}

/** S0's one documented TableTemplate.js bug: its complete loading overlay is
 * inside role=grid. Move only this case-declared native overlay immediately after
 * its owning grid, preserving every existing node and channel. Raw captures stay
 * unchanged. All other Table differences still go through diffTree.
 */
export function relocateTableLoadingOverlay(capture: any, declaration: TableLoadingOverlayRelocation) {
  const adjusted = structuredClone(capture)
  for (const channel of ["ax", "snapshot"] as const) {
    const path = declaration[channel]
    const match = new RegExp(`^/${channel}/(?:\\d+/children/)*\\d+/children/\\d+$`).exec(path)
    if (!match) throw new Error(`Table loading relocation requires an exact overlay child path: ${path}`)
    const parts = path.slice(1).split("/")
    let siblings: any = adjusted
    for (const part of parts.slice(0, -3)) siblings = siblings?.[part]
    const gridIndex = Number(parts.at(-3)), grid = siblings?.[gridIndex]
    const overlayIndex = Number(parts.at(-1))
    if (!Array.isArray(siblings) || grid?.role !== "grid" || grid.name !== declaration.gridName
      || !Array.isArray(grid.children) || overlayIndex < 1
      || grid.children.slice(0, overlayIndex).some((node: any) => node.role !== "row")) {
      throw new Error(`Table loading relocation requires its exact named grid and preceding rows: ${path}`)
    }
    const find = (nodes: any[], role: string): any[] => nodes.flatMap((node) => [
      ...(node.role === role ? [node] : []), ...find(node.children ?? [], role),
    ])
    const grids = find(adjusted[channel], "grid")
    const bars = find(adjusted[channel], "progressbar")
    const overlay = grid.children.slice(overlayIndex)
    if (grids.length !== 1 || grids[0] !== grid || bars.length !== 1
      || overlay[0] !== bars[0] || overlay[0].name !== declaration.progressbarName
      || overlay.length !== (channel === "ax" ? 2 : 1)) {
      throw new Error(`Table loading relocation requires one final, uniquely named progressbar overlay: ${path}`)
    }
    if (channel === "ax") {
      // BusyIndicatorTemplate.js puts an after-busy-indicator focus sentinel in
      // the overlay host. It is focusable, so retain it; it is never an inert wrapper.
      const sentinel = overlay[1]
      if (sentinel.role !== "generic" || sentinel.name !== "" || sentinel.description !== undefined
        || sentinel.value !== undefined || JSON.stringify(sentinel.properties) !== '{"focusable":true}'
        || !Array.isArray(sentinel.children) || sentinel.children.length !== 0) {
        throw new Error(`Table loading relocation requires the unchanged overlay focus sentinel: ${path}`)
      }
    }
    siblings.splice(gridIndex + 1, 0, ...grid.children.splice(overlayIndex, overlay.length))
  }
  return adjusted
}

/** TableTemplate.js leaves its grid's loading state implicit and delegates
 * tabbing across the overlay to BusyIndicator. The paired behavior test
 * verifies identical entrance and exit focus. Reconcile only these exact
 * channels after the native overlay is moved outside its grid. */
function reconcileTableLoadingChannels(ours: any, ui5: any) {
  const { ax: actual } = ours, { ax: native } = ui5
  expect(actual).toHaveLength(4)
  expect(native).toHaveLength(5)
  for (const grid of [actual[1], native[1]]) expect(grid).toMatchObject({ role: "grid", name: "Products" })
  expect(actual[1].properties.busy).toBe(1)
  expect(native[1].properties.busy).toBeUndefined()
  native[1].properties.busy = 1
  for (const bar of [actual[2], native[2]]) expect(bar).toMatchObject({ role: "progressbar", name: "Please wait" })
  expect(actual[2].description).toBe("Please wait")
  expect(native[2].description).toBeUndefined()
  native[2].description = native[2].name
  const sentinel = { role: "generic", name: "", properties: { focusable: true }, children: [] }
  for (const node of [actual[3], native[3], native[4]]) expect(node).toEqual(sentinel)
  native.splice(3, 1)
}

export type CalendarHeaderBug = { shortcutAX: string; yearRange?: { ax: string; snapshot: string; from: number; to: number } }
/** Only the two source-pinned CalendarHeaderTemplate.js defects. Correct the
 * reference's invalid shortcut and S0's missing visible range name, while
 * retaining all other properties, descriptions, states and descendants. */
export function correctCalendarHeaderBugs(ours: any, reference: any, declaration: CalendarHeaderBug) {
  const native = structuredClone(reference)
  const at = (capture: any, path: string, channel: "ax" | "snapshot") => {
    if (!new RegExp(`^/${channel}/(?:\\d+/children/)*\\d+$`).test(path)) throw new Error(`Calendar bug requires an exact ${channel} node path: ${path}`)
    return path.slice(1).split("/").reduce((node: any, key) => node?.[key], capture)
  }
  const a = at(ours, declaration.shortcutAX, "ax"), b = at(native, declaration.shortcutAX, "ax")
  if (a?.role !== "button" || b?.role !== "button" || a.properties?.keyshortcuts !== "Shift+F4" || b.properties?.keyshortcuts !== "Shift + F4"
    || !(/^Year \d{4}$/.test(b.name) || declaration.yearRange && declaration.yearRange.ax === declaration.shortcutAX)) {
    throw new Error("Calendar shortcut allowance requires the exact native year/year-range Shift + F4 bug")
  }
  b.properties.keyshortcuts = "Shift+F4"
  if (declaration.yearRange) {
    const range = declaration.yearRange
    if (!Number.isInteger(range.from) || range.to !== range.from + 19) throw new Error("Calendar range allowance requires its exact 20-year range")
    const visible = `${range.from} - ${range.to}`, purpose = `Year range from ${range.from} to ${range.to}`, name = `${visible} ${purpose}`
    const actual = at(ours, range.ax, "ax"), expected = at(native, range.ax, "ax")
    const staticText = (text: string) => ({ role: "StaticText", name: text, properties: {}, children: [] })
    const labelledby = [{ text: visible, valid: true }, { text: purpose, valid: true }]
    if (actual?.role !== "button" || expected?.role !== "button" || actual.name !== name || expected.name !== purpose
      || actual.description !== purpose || expected.description !== purpose
      || JSON.stringify(actual.properties?.labelledby) !== JSON.stringify(labelledby) || expected.properties?.labelledby !== undefined
      || JSON.stringify(actual.children) !== JSON.stringify([staticText(visible), staticText(purpose)])
      || JSON.stringify(expected.children) !== JSON.stringify([staticText(visible)])) throw new Error("Calendar range allowance requires unchanged visible text, purpose, description and valid owned name references")
    expected.name = name
    expected.properties.labelledby = labelledby
    expected.children.push(staticText(purpose))
    const actualSnapshot = at(ours, range.snapshot, "snapshot"), expectedSnapshot = at(native, range.snapshot, "snapshot")
    if (actualSnapshot?.role !== "button" || expectedSnapshot?.role !== "button" || actualSnapshot.name !== name || expectedSnapshot.name !== purpose
      || actualSnapshot.text !== undefined || expectedSnapshot.text !== visible || actualSnapshot.children.length || expectedSnapshot.children.length) throw new Error("Calendar range snapshot allowance requires the exact visible range and purpose")
    expectedSnapshot.name = name
    delete expectedSnapshot.text
  }
  return native
}

type SplitButtonMenu = { item: string; opener: string; dialog: string; activeHint: string }
type DateTimePickerList = { ax: string; snapshot: string; name: string }
type ChoiceAllowance = { labels?: string[]; nameRef?: string; invalid?: { ax: string; snapshot?: string }; disabledRadio?: string; switchReadOnly?: true }
type Allowed = { inputTableSuggest?: true; choice?: ChoiceAllowance; variantManagementChoices?: true; dateTimePickerLists?: DateTimePickerList[]; navigationMenu?: true; dynamicDateRangeEditor?: true; analyticalTableDetailRows?: number[]; analyticalTableDisabledSelection?: true; analyticalTableHeaderText?: number; analyticalTableBusyRow?: true; selectDialogShape?: SelectDialogFixtureShape; pinnedPopupShell?: { kind: "dialog" | "popover" | "settings-dialog"; name: string }; numericInputMessage?: { state: string; message: string }; stepInputParity?: true; ui5FormHosts?: string[]; ui5FocusScaffolding?: string[]; disabledDatePickerIcon?: true; selectFieldParity?: true; selectPhoneParity?: true; messageBoxNameRef?: true; listNameRef?: { role: "list" | "tree"; name: string }; segmentedButtonRef?: true; labelControlRef?: true; formParity?: "edit" | "name-refs"; listAvatarInitials?: true; uploadProgressName?: true; inputPhoneAlerts?: true; datePickerPhonePoliteAlert?: true; inputSuggestionBanner?: { ax: string; snapshot: string }; splitButtonMenu?: SplitButtonMenu; ignore: string[]; reason: string; tableSelectionHosts?: true; tableSingleHeaderText?: true; tableLoadingOverlay?: TableLoadingOverlayRelocation; calendarHeaderBug?: CalendarHeaderBug }
/** As with the in-place SplitButton/Menu fixture, the closed reference is
 * painted inside its cell without opening a modal surface. Verify PopupTemplate's
 * owning host, closed block layer and both exact focus guards, then compare all
 * descendants of its inner dialog. React implements the actual trap in Radix;
 * the body, live regions, dialog name and modal state still undergo diffTree.
 */
export function reconcilePinnedPopupShell(ours: any, ui5: any, { kind, name }: NonNullable<Allowed["pinnedPopupShell"]>) {
  const node = (role: string, properties: object = {}) => ({ role, name: "", properties, children: [] })
  expect(ours.ax).toHaveLength(1)
  expect(ui5.ax).toHaveLength(1)
  const [react] = ours.ax
  let [host] = ui5.ax
  if (kind === "settings-dialog") {
    // UserSettingsDialogTemplate.js renders an inner Dialog in its own shadow root.
    const [inner] = host.children
    expect(host).toEqual({ ...node("generic"), children: [inner] })
    host = inner
  }
  const expectedHost = node(kind === "dialog" ? "group" : "generic", { focusable: true })
  const { children: nativeHostChildren, ...nativeHostProperties } = host
  const { children: _children, ...expectedHostProperties } = expectedHost
  expect(nativeHostProperties).toEqual(expectedHostProperties)
  expect(nativeHostChildren).toHaveLength(kind === "popover" ? 1 : 2)
  if (kind !== "popover") expect(nativeHostChildren[0]).toEqual(node("generic"))
  const native = nativeHostChildren.at(-1)
  for (const dialog of [react, native]) {
    expect(dialog.role).toBe("dialog")
    expect(dialog.name).toBe(name)
    expect(dialog.properties.modal).toBe(true)
  }
  expect(react.properties.focusable).toBe(true)
  expect(native.properties.focusable).toBeUndefined()
  const guards = [native.children[0], native.children.at(-1)]
  expect(guards).toEqual([node("generic", { focusable: true }), node("generic", { focusable: true })])
  native.children = native.children.slice(1, -1)
  delete react.properties.focusable
  ui5.ax[0] = native
}

/** The H8 fixture composes the existing desktop Menu in place. The UI5
 * ResponsivePopover advertises aria-modal and exposes focus guards even though
 * the fixture paints a closed surface. Pin both surfaces exactly, then compare
 * the common menu and item semantics together with the whole SplitButton. */
function reconcileSplitButtonMenu(ours: any, ui5: any, entry: SplitButtonMenu) {
  const { item, opener, dialog, activeHint } = entry
  const label = (text: string) => ({ text, valid: true })
  const ax = (role: string, name = "", properties = {}, children: unknown[] = []) => ({ role, name, properties, children })
  const guard = ax("generic", "", { focusable: true })
  const generic = (children: unknown[]) => ax("generic", "", {}, children)
  const text = generic([ax("StaticText", item)])
  const activeName = `${item} ${activeHint}`
  const nativeRow = ax("menuitem", activeName, {
    describedby: [label("")], focusable: true, labelledby: [label(item), label(activeHint)],
  }, [text, ax("StaticText", activeHint)])
  const nativeMenu = ax("menu", "", { orientation: "vertical" }, [nativeRow])
  const nativeSurface = ax("group", "", { focusable: true }, [
    ax("dialog", dialog, { modal: true }, [guard, generic([generic([generic([generic([guard, nativeMenu, guard])])])]), guard]),
  ])
  const row = ax("menuitem", item, { focusable: true }, [text])
  const menu = ax("menu", opener, { focusable: true, labelledby: [label(opener)], orientation: "vertical" }, [row])
  const snapshot = (role: string, name: string | undefined, children: unknown[]) => ({
    role, ...(name === undefined ? {} : { name }), states: [], children,
  })
  const snapshotMenu = snapshot("menu", undefined, [snapshot("menuitem", item, [])])
  const nativeSnapshot = snapshot("dialog", dialog, [snapshot("menu", undefined, [snapshot("menuitem", activeName, [])])])
  expect(ours.ax).toHaveLength(2)
  expect(ui5.ax).toHaveLength(2)
  expect(ours.snapshot).toHaveLength(2)
  expect(ui5.snapshot).toHaveLength(2)
  expect(ours.ax[1]).toEqual(menu)
  expect(ui5.ax[1]).toEqual(nativeSurface)
  expect(ours.snapshot[1]).toEqual(snapshotMenu)
  expect(ui5.snapshot[1]).toEqual(nativeSnapshot)

  const oursArrow = ours.ax[0].children[1]
  const nativeArrow = ui5.ax[0].children[1]
  expect(oursArrow.name).toBe(opener)
  expect(nativeArrow.name).toBe(opener)
  expect(oursArrow.properties.controls).toEqual([{ role: "menu", name: opener, ignored: false, valid: true }])
  // SplitButtonTemplate lacks an aria-controls link to the separately composed
  // popup. Compare the remaining arrow channels and preserve the verified link.
  expect(nativeArrow.properties.controls).toBeUndefined()
  nativeArrow.properties.controls = oursArrow.properties.controls
  ui5.ax[1] = menu
  ui5.snapshot[1] = snapshotMenu
}

/** NumericInputTemplate forwards a slot element, whose textContent is empty
 * in Input.ariaValueStateHiddenText. Verify the native omission and our complete
 * message on the textbox, target and snapshot before aligning the text. */
function reconcileNumericInputMessage(ours: any, ui5: any, { state, message }: NonNullable<Allowed["numericInputMessage"]>) {
  const complete = `${state} ${message}`
  for (const [capture, description] of [[ours, complete], [ui5, state]]) {
    expect(capture.ax[0].role).toBe("textbox")
    expect(capture.ax[0].description).toBe(description)
    expect(capture.ax[0].properties.describedby).toEqual([{ text: description, valid: true }])
    expect(capture.ax[1]).toEqual({ role: "StaticText", name: description, properties: {}, children: [] })
    expect(capture.snapshot[1]).toEqual({ role: "text", states: [], text: description, children: [] })
  }
  ui5.ax[0].description = complete
  ui5.ax[0].properties.describedby[0].text = complete
  ui5.ax[1].name = complete
  ui5.snapshot[1].text = complete
}

function reconcileSelectField(ours: any, ui5: any, id: string) {
  const [react] = ours.ax, [native] = ui5.ax
  expect(react.role).toBe("combobox")
  expect(native.role).toBe("combobox")
  expect(native.properties.invalid).toBeUndefined()
  const invalid = id === "select-negative"
  expect(react.properties.invalid).toBe(invalid ? "true" : "false")
  delete react.properties.invalid
  if (invalid) {
    expect(ours.snapshot[0]?.states).toEqual(["[invalid]"])
    expect(ui5.snapshot[0]?.states).toEqual([])
    expect(react.description).toBe("Value State Error Invalid entry")
    ours.snapshot[0].states = []
  }
  if (id === "select-disabled") {
    expect(react.properties.disabled).toBe(true)
    expect(native.properties.disabled).toBe(true)
    expect(react.properties.focusable).toBeUndefined()
    expect(native.properties.focusable).toBe(true)
    delete native.properties.focusable
  }
  if (/^select-a11y-name-ref(?:-rtl)?$/.test(id)) {
    expect(react.properties.labelledby).toEqual([{ text: "Country", valid: true }])
    expect(native.properties.labelledby).toBeUndefined()
    expect(react.name).toBe("Country")
    expect(native.name).toBe("Country")
    native.properties.labelledby = react.properties.labelledby
  }
  if (/^select-a11y-description-ref(?:-rtl)?$/.test(id)) {
    const description = "Choose an office location"
    expect(react.description).toBe(description)
    expect(native.description).toBe(description)
    // A truly hidden reference still contributes its computed accessible
    // description, but Chromium omits its text from relatedNodes' AX subtree.
    expect(react.properties.describedby).toEqual([{ text: "", valid: true }])
    expect(native.properties.describedby).toEqual([{ text: description, valid: true }])
    expect(ui5.ax[1]).toEqual({ role: "StaticText", name: description, properties: {}, children: [] })
    expect(ui5.snapshot[1]).toEqual({ role: "text", states: [], text: description, children: [] })
    react.properties.describedby = native.properties.describedby
    ui5.ax.splice(1, 1)
    ui5.snapshot.splice(1, 1)
  }
}

function reconcileSelectPhoneDialog(ours: any, ui5: any, id: string) {
  const [react] = ours.ax, [native] = ui5.ax
  for (const dialog of [react, native]) {
    expect(dialog.role).toBe("dialog")
    expect(dialog.properties.modal).toBe(true)
  }
  expect(react.properties.focusable).toBe(true)
  expect(native.properties.focusable).toBeUndefined()
  delete react.properties.focusable

  const guard = { role: "generic", name: "", properties: { focusable: true }, children: [] }
  const [initial, header, content, footer, final, polite, assertive] = native.children
  expect(native.children).toHaveLength(7)
  expect(initial).toEqual(guard)
  expect(final).toEqual(guard)
  expect(assertive).toEqual({ role: "alert", name: "", properties: { atomic: true, live: "assertive", relevant: "additions text" }, children: [] })
  const [reactHeader, reactContent, reactFooter, reactPolite] = react.children
  expect(react.children).toHaveLength(4)
  const unwrap = (nodes: any[]): any[] => nodes.flatMap(node =>
    node.role === "generic" && node.name === "" && node.description === undefined && node.value === undefined && Object.keys(node.properties).length === 0
      ? unwrap(node.children) : [node],
  )
  for (const region of [header, content, footer, reactHeader, reactContent, reactFooter]) {
    expect(region.role).toBe("region")
    region.children = unwrap(region.children)
  }
  // ListTemplate's empty sentinels are not the focusable options. Radix
  // implements the modal's focus trap without those SAP DOM sentinels.
  const [listStart, nativeList, listEnd] = content.children
  expect(content.children).toHaveLength(3)
  expect(listStart).toEqual(guard)
  expect(listEnd).toEqual(guard)
  expect(nativeList.role).toBe("listbox")
  content.children = [nativeList]
  expect(footer.children).toHaveLength(1)
  const [buttonHost] = footer.children
  const [cancel] = buttonHost.children
  expect(buttonHost).toEqual({ role: "generic", name: "", properties: { invalid: "false" }, children: [cancel] })
  expect(cancel).toMatchObject({ role: "button", name: "Cancel" })
  cancel.children = unwrap(cancel.children)
  footer.children = [cancel]
  expect(polite.properties).toEqual(reactPolite.properties)
  native.children = [header, content, footer, polite]

  const [reactSnapshot] = ours.snapshot, [nativeSnapshot] = ui5.snapshot
  expect(reactSnapshot.role).toBe("dialog")
  expect(nativeSnapshot.role).toBe("dialog")
  const idle = nativeSnapshot.children.at(-1)
  expect(idle).toEqual({ role: "alert", states: [], children: [] })
  nativeSnapshot.children.pop()
  if (id.startsWith("select-a11y-phone-")) {
    const disabledOption = (list: any) => list.children.find((node: any) => node.role === "option" && node.name === "Australia")
    const reactOption = disabledOption(reactContent.children[0]), sapOption = disabledOption(nativeList)
    // Option/ListItemBase keeps the actual disabled state on the native
    // custom element, without exposing aria-disabled on its option part.
    expect(reactOption.properties.disabled).toBe(true)
    expect(sapOption.properties.disabled).toBeUndefined()
    sapOption.properties.disabled = true
    const reactOptionSnapshot = disabledOption(reactSnapshot.children[1].children[0])
    const sapOptionSnapshot = disabledOption(nativeSnapshot.children[1].children[0])
    expect(reactOptionSnapshot.states).toEqual(["[disabled]"])
    expect(sapOptionSnapshot.states).toEqual([])
    sapOptionSnapshot.states = ["[disabled]"]
  }
}

type ComparedAXNode = { role: string; name: string; description?: string; value?: string | number; properties: Record<string, unknown>; children: ComparedAXNode[] }
type ComparedCapture = { ax: ComparedAXNode[]; snapshot: SnapshotNode[] }

/** StepInputTemplate delegates to NumericInputTemplate's two clickable Icons
 * and Input type=Text. Keep the stronger existing React roles and assert
 * their precise numeric and button semantics before comparing shared channels. */
function reconcileStepInput(ours: ComparedCapture, ui5: ComparedCapture, id: string) {
  const readOnly = id === "step-input-readonly"
  const disabled = id === "step-input-disabled"
  const formState = { invalid: "false", ...(disabled ? { disabled: true } : {}) }
  const unwrap = (node: ComparedAXNode, properties = {}) => {
    const { children, ...host } = node
    expect(host).toEqual({ role: "generic", name: "", properties })
    return children
  }
  const only = (nodes: ComparedAXNode[]) => {
    expect(nodes).toHaveLength(1)
    return nodes[0]
  }
  const reactParts = unwrap(only(unwrap(only(ours.ax))))
  const nativeHostParts = unwrap(only(unwrap(only(ui5.ax), formState)), formState)
  const inertPopupHost = !readOnly && !disabled
  expect(nativeHostParts).toHaveLength(inertPopupHost ? 2 : 1)
  if (inertPopupHost) expect(unwrap(nativeHostParts[1])).toEqual([])
  const nativeRoot = nativeHostParts[0]
  const nativeParts = unwrap(nativeRoot)
  const fieldIndex = readOnly ? 0 : 1
  expect(reactParts).toHaveLength(readOnly ? 1 : 3)
  expect(nativeParts).toHaveLength(readOnly ? 1 : 3)
  const [reactField, ...reactDescription] = unwrap(reactParts[fieldIndex])
  const nativeInputParts = unwrap(only(unwrap(nativeParts[fieldIndex], formState)))
  if (inertPopupHost) expect(unwrap(nativeInputParts.shift()!)).toEqual([])
  const [nativeField, ...nativeDescription] = nativeInputParts

  if (!readOnly) for (const [index, name, atLimit] of [
    [0, "Decrease", id === "step-input-min"],
    [2, "Increase", id === "step-input-max"],
  ] as const) {
    const [reactHost, nativeHost] = [reactParts[index], nativeParts[index]]
    for (const node of [reactHost, nativeHost]) {
      const { children, ...host } = node
      expect(children).toHaveLength(1)
      expect(host).toEqual({ role: "generic", name: "", description: name, properties: {} })
    }
    expect(only(nativeHost.children)).toEqual({
      role: "generic", name: "", children: [],
      properties: { focusable: true, ...(disabled ? { disabled: true } : {}) },
    })
    expect(only(reactHost.children)).toEqual({
      role: "button", name, children: [],
      properties: { invalid: "false", ...(disabled ? {} : { focusable: true }), ...(disabled || atLimit ? { disabled: true } : {}) },
    })
    expect(index === 0 ? ours.snapshot[0] : ours.snapshot.at(-1)).toEqual({
      role: "button", name, states: disabled || atLimit ? ["[disabled]"] : [], children: [],
    })
  }

  expect(reactField.role).toBe("spinbutton")
  expect(nativeField.role).toBe("textbox")
  expect(nativeField.properties.multiline).toBe(false)
  expect(nativeField.properties.readonly).toBe(readOnly)
  expect(reactField.properties.valuetext).toBe(nativeField.value)
  expect(reactField.value).toBe(Number(nativeField.value))
  expect(reactField.properties.valuemin).toBe(0)
  expect(reactField.properties.valuemax).toBe(/^step-input-(min|max)$/.test(id) ? 10 : 0)
  const { valuemin: _min, valuemax: _max, valuetext: _value, ...reactProperties } = reactField.properties
  const { multiline: _multiline, readonly: _readonly, ...nativeProperties } = nativeField.properties
  expect(reactProperties.readonly).toBeUndefined()
  reactField.properties = reactProperties
  nativeField.properties = nativeProperties
  reactField.role = "textbox"
  reactField.value = nativeField.value

  const reactText = reactDescription.flatMap(node => unwrap(node))
  ours.snapshot = readOnly ? ours.snapshot : ours.snapshot.slice(1, -1)
  expect(ours.snapshot[0].role).toBe("spinbutton")
  expect(ui5.snapshot[0].role).toBe("textbox")
  expect(ui5.snapshot.some(node => node.role === "button")).toBe(false)
  ours.snapshot[0].role = "textbox"
  if (id === "step-input-positive") {
    const type = "Value State Success", full = type + " Entry successfully validated"
    for (const [field, node, snapshot, expected] of [
      [reactField, only(reactText), ours.snapshot[1], full],
      [nativeField, only(nativeDescription), ui5.snapshot[1], type],
    ] as const) {
      expect(field.description).toBe(expected)
      expect(field.properties.describedby).toEqual([{ text: expected, valid: true }])
      expect(node).toEqual({ role: "StaticText", name: expected, properties: {}, children: [] })
      expect(snapshot).toEqual({ role: "text", states: [], text: expected, children: [] })
    }
    nativeField.description = full
    nativeField.properties.describedby = [{ text: full, valid: true }]
    nativeDescription[0].name = full
    ui5.snapshot[1].text = full
  }
  ours.ax = [reactField, ...reactText]
  ui5.ax = [nativeField, ...nativeDescription]
}

/** WCR MessageBox/index.js passes the title and text references to the UI5
 * host. Dialog.js resolves the two strings into aria-label on its inner
 * alertdialog. Compare the resolved name and both valid reference texts. */
export function reconcileMessageBoxNameRef(ours: any, ui5: any) {
  const actual = ours.ax[0], native = ui5.ax[0], refs = actual?.properties.labelledby
  const heading = native?.children[0]?.children[0]
  const bodyText = native?.children[1]?.children[0]
  if (actual?.role !== "alertdialog" || native?.role !== "alertdialog" || native.properties.labelledby !== undefined
    || heading?.role !== "heading" || bodyText?.role !== "StaticText"
    || JSON.stringify(refs) !== JSON.stringify([{ text: heading.name, valid: true }, { text: bodyText.name, valid: true }])
    || native.name !== `${heading.name} ${bodyText.name}` || actual.name !== native.name) {
    throw new Error("WCR MessageBox must resolve its exact title and message reference texts")
  }
  native.properties.labelledby = refs
}

/** TableHeaderRowTemplate labels the single-selector column without a text
 * node. Keep the exact repeated text that axe requires in React. */
function reconcileTableSingleHeaderText(ours: any, ui5: any) {
  const reactHeader = ours.ax[1]?.children[0]?.children[0], nativeHeader = ui5.ax[1]?.children[0]?.children[0]
  for (const header of [reactHeader, nativeHeader]) {
    expect(header).toMatchObject({ role: "columnheader", name: "Selection", properties: { selected: false } })
  }
  const text = { role: "StaticText", name: "Selection", properties: {}, children: [] }
  expect(reactHeader.children).toEqual([text])
  expect(nativeHeader.children).toEqual([])
  nativeHeader.children.push(text)
}

/** TableSelectionMulti puts the select-all tooltip on the native shadow host,
 * separated from its owning checkbox. Compare the complete text and validity
 * on the React checkbox that supplies both associated channels. */
function reconcileTableSelectionHosts(ours: any, ui5: any, all: boolean) {
  const actual = ours.ax[1], native = ui5.ax[1]
  for (const grid of [actual, native]) expect(grid).toMatchObject({ role: "grid", name: "Products" })
  const tooltip = all ? "Deselect All Rows" : "Select All Rows"
  const checked = String(all)
  const reactHeader = actual.children[0].children[0].children[0]
  const nativeHeaderChildren = native.children[0].children[0].children
  const nativeHost = nativeHeaderChildren[0]
  expect(nativeHost).toEqual({
    role: "generic", name: tooltip, properties: { focusable: true, invalid: "false" },
    children: [{ role: "checkbox", name: "Row Selector", properties: { checked, focusable: true }, children: [] }],
  })
  expect(reactHeader).toEqual({
    role: "checkbox", name: "Row Selector", description: tooltip, properties: { checked, focusable: true, invalid: "false" }, children: [],
  })
  nativeHeaderChildren[0] = { ...nativeHost.children[0], description: tooltip, properties: { ...nativeHost.children[0].properties, invalid: "false" } }
  for (const [index, nativeRow] of native.children.entries()) {
    if (index === 0) continue
    const browserCheckbox = actual.children[index].children[0].children[0]
    const ui5Checkbox = nativeRow.children[0].children[0]
    for (const checkbox of [browserCheckbox, ui5Checkbox]) expect(checkbox).toMatchObject({ role: "checkbox", name: "Row Selector" })
    expect(browserCheckbox.properties.invalid).toBe("false")
    expect(ui5Checkbox.properties.invalid).toBeUndefined()
    delete browserCheckbox.properties.invalid
  }
}

/** UploadCollectionItemTemplate.js hides per-bar text. Keep React's existing
 * axe-required name, verify the exact owning file text, and compare the value. */
function reconcileUploadProgressName(ours: any, ui5: any) {
  const row = (capture: any, tree: string) => capture[tree][0]?.children[0]?.children[0]
  const name = "LaptopHT-1000.jpg"
  for (const capture of [ours, ui5]) {
    expect(row(capture, "ax")).toMatchObject({ role: "listitem" })
    expect(row(capture, "snapshot")).toMatchObject({ role: "listitem" })
    expect(row(capture, "ax").children[0]).toMatchObject({ role: "StaticText", name })
    expect(row(capture, "snapshot").children[0]).toMatchObject({ role: "text", text: name })
    expect(row(capture, "ax").children[1]).toMatchObject({ role: "progressbar" })
    expect(row(capture, "snapshot").children[1]).toMatchObject({ role: "progressbar" })
  }
  const progress = (capture: any, tree: string) => row(capture, tree).children[1]
  expect(progress(ours, "ax").name).toBe(name)
  expect(progress(ours, "snapshot").name).toBe(name)
  expect(progress(ui5, "ax").name).toBe("")
  expect(progress(ui5, "snapshot").name).toBeUndefined()
  progress(ui5, "ax").name = name
  progress(ui5, "snapshot").name = name
}

/** AvatarTemplate.js repeats its painted initials as a text child of an
 * image whose accessible name already includes them. React hides that
 * presentational child. Preserve each image role and its complete name. */
function reconcileListAvatarInitials(ours: any, ui5: any) {
  const [actual, native] = [ours, ui5].map(capture => capture.ax[1])
  const [actualSnapshot, nativeSnapshot] = [ours, ui5].map(capture => capture.snapshot[0])
  for (const list of [actual, native, actualSnapshot, nativeSnapshot]) {
    expect(list).toMatchObject({ role: "list" })
    expect(list.children).toHaveLength(2)
  }
  for (const [index, initials] of ["JD", "AB"].entries()) {
    const name = `Avatar ${initials}`
    const image = actual.children[index].children[0], nativeImage = native.children[index].children[0]
    const snapshotImage = actualSnapshot.children[index].children[0], nativeSnapshotImage = nativeSnapshot.children[index].children[0]
    for (const node of [image, nativeImage]) expect(node).toMatchObject({ role: "image", name })
    for (const node of [snapshotImage, nativeSnapshotImage]) expect(node).toMatchObject({ role: "img", name })
    expect(nativeImage.children).toEqual([{ role: "StaticText", name: initials, properties: {}, children: [] }])
    expect(image.children).toEqual([])
    expect(nativeSnapshotImage.text).toBe(initials)
    expect(snapshotImage.text).toBeUndefined()
    nativeImage.children = []
    delete nativeSnapshotImage.text
  }
}

/** List.js:ariaLabelTxt reads the external target and emits an aria-label via
 * ListTemplate.js. Keep React's exact valid IDREF and compare the common name. */
export function reconcileListNameRef(ours: any, ui5: any, { role, name }: NonNullable<Allowed["listNameRef"]>) {
  const actual = ours.ax[1], native = ui5.ax[1]
  expect(actual).toMatchObject({ role, name, properties: { labelledby: [{ text: name, valid: true }] } })
  expect(native).toMatchObject({ role, name })
  expect(actual.properties.labelledby).toEqual([{ text: name, valid: true }])
  expect(native.properties.labelledby).toBeUndefined()
  for (const capture of [ours, ui5]) expect(capture.snapshot[0]).toMatchObject({ role, name })
  native.properties.labelledby = actual.properties.labelledby
}

/** SegmentedButton.js and SegmentedButtonItem.js flatten referenced text in
 * ariaLabelText/ariaDescriptionText before their shadow templates render it.
 * Keep the React IDREFs and verify that the native text matches their result. */
export function reconcileSegmentedButtonRef(ours: any, ui5: any, id: string) {
  const fixture = /^segmented-button-a11y-(root|item)-(name|description)-ref$/.exec(id)
  if (!fixture) throw new Error("Expected an owned SegmentedButton reference fixture")
  const item = fixture[1] === "item"
  const name = fixture[2] === "name"
  const role = item ? "option" : "listbox"
  const channel = name ? "labelledby" : "describedby"
  const text = name ? "Cartography" : `Choose a map layer${item ? " Press SPACE or ENTER to select an item" : ""}`
  const [actual, native] = [ours, ui5].map(capture => item ? capture.ax[0].children[0] : capture.ax[0])
  for (const node of [actual, native]) expect(node).toMatchObject({ role, [name ? "name" : "description"]: text })
  const refs = [{ text: name ? text : "", valid: true }]
  if (!name && item) refs.push({ text: "", valid: true })
  expect(actual.properties[channel]).toEqual(refs)
  expect(native.properties[channel]).toBeUndefined()
  native.properties[channel] = actual.properties[channel]
}

/** Input.js:_updateAssociatedLabelsTexts flattens the associated Label into
 * the shadow textbox's name. The React textbox keeps its native association. */
function reconcileLabelControlRef(ours: any, ui5: any) {
  const name = "Company name"
  const [actual, native] = [ours, ui5].map(capture => {
    const [label, field] = capture.ax
    expect(label).toMatchObject({ role: "LabelText", children: [{ role: "StaticText", name }] })
    expect(field).toMatchObject({ role: "textbox", name, properties: { required: true } })
    return field
  })
  expect(actual.properties.labelledby).toEqual([{ text: name, valid: true }])
  expect(native.properties.labelledby).toBeUndefined()
  native.properties.labelledby = actual.properties.labelledby
}

/** Form.js:effectiveAccessibleName and FormGroup.js:getEffectiveAccessibleName
 * turn external IDs into aria-label text in the native owning tree. Assert the
 * exact affected owners and retain the valid React references in the comparison. */
function reconcileFormNameRefs(ours: ComparedCapture, ui5: ComparedCapture) {
  const [actual] = ours.ax
  const [native] = ui5.ax
  for (const [a, b, role, name] of [
    [actual, native, "region", "Vendor record"],
    [actual.children[2], native.children[2], "DescriptionList", "Warehouse"],
  ] as const) {
    for (const node of [a, b]) expect(node).toMatchObject({ role, name })
    expect(a.properties.labelledby).toEqual([{ text: name, valid: true }])
    expect(b.properties.labelledby).toBeUndefined()
    b.properties.labelledby = a.properties.labelledby
  }
}

/** Form.js:setItemsState reaches direct items but leaves items inside
 * FormGroups in Display. FormItemTemplate consequently emits dt/dd even under
 * the Edit wrapper. Verify their exact label/field content and keep the normal
 * edit semantics. Input.js also resolves the custom label to aria-label. */
function reconcileGroupedFormEdit(ours: ComparedCapture, ui5: ComparedCapture) {
  const [actual] = ours.ax
  const [native] = ui5.ax
  const [actualSnapshot] = ours.snapshot
  const [nativeSnapshot] = ui5.snapshot
  const groups = [{ name: "Address", labels: ["Name", "Street", "City"] }, { name: "Contact", labels: ["Phone", "Email"] }]
  for (const [groupIndex, { name, labels }] of groups.entries()) {
    const [a, b, aSnapshot, bSnapshot] = [actual, native, actualSnapshot, nativeSnapshot]
      .map((root) => root.children[groupIndex + 1]) as [ComparedAXNode, ComparedAXNode, SnapshotNode, SnapshotNode]
    for (const group of [a, b, aSnapshot, bSnapshot]) {
      expect(group).toMatchObject({ role: "form", name })
      expect(group.children).toHaveLength(1 + labels.length * 2)
    }
    for (const [index, label] of labels.entries()) {
      const labelIndex = index * 2 + 1
      const term = b.children[labelIndex]
      const definition = b.children[labelIndex + 1]
      expect(term).toEqual({
        role: "term", name: label, properties: {},
        children: [{ role: "LabelText", name: "", properties: {}, children: [{ role: "StaticText", name: label, properties: {}, children: [] }] }],
      })
      expect(definition).toMatchObject({ role: "definition", name: "", properties: {} })
      expect(definition.description).toBeUndefined()
      expect(definition.value).toBeUndefined()
      const [nativeField] = definition.children[0].children
      const [actualField] = a.children[labelIndex + 1].children[0].children
      for (const field of [actualField, nativeField]) {
        expect(field).toMatchObject({ role: "textbox", name: label, properties: { focusable: true, required: label === "Name" } })
      }
      expect(actualField.properties.labelledby).toEqual([{ text: label, valid: true }])
      expect(nativeField.properties.labelledby).toBeUndefined()
      nativeField.properties.labelledby = actualField.properties.labelledby
      term.role = "generic"
      term.name = ""
      definition.role = "generic"

      const nativeTerm = bSnapshot.children[labelIndex]
      const nativeDefinition = bSnapshot.children[labelIndex + 1]
      expect(nativeTerm).toEqual({ role: "term", states: [], text: label, children: [] })
      expect(nativeDefinition).toEqual({
        role: "definition", states: [],
        children: [expect.objectContaining({ role: "textbox", name: label })],
      })
      nativeTerm.role = "text"
      bSnapshot.children[labelIndex + 1] = nativeDefinition.children[0]
    }
  }
}

/** Popup.js allocates two empty global announcement outlets on phone. Input uses
 * its own status and count in both implementations, and the phone Dialog has no
 * additional announcement content. Retain any nonempty alert as a failure. */
function removeEmptyInputPhoneAlerts(ui5: any) {
  const ax = ui5.ax[0], snapshot = ui5.snapshot[0]
  if (ax?.role !== "dialog" || snapshot?.role !== "dialog") throw new Error("Expected the owned Input phone Dialog")
  const alerts = ax.children.slice(-2)
  const live = ["polite", "assertive"]
  if (alerts.length !== 2 || !alerts.every((node: any, index: number) => node.role === "alert" && node.name === ""
    && node.children.length === 0 && node.properties.live === live[index] && node.properties.atomic === true)
    || !snapshot.children.slice(-2).every((node: any) => node.role === "alert" && !node.name && !node.text && node.children.length === 0)) {
    throw new Error("Input's native phone Dialog announcement outlets changed")
  }
  ax.children.splice(-2)
  snapshot.children.splice(-2)
}

/** PopoverTemplate.js exposes a banner inside the desktop suggestion dialog.
 * Compare the exact header as the React group while retaining its text, all
 * descendants and the field's separately compared description relationship. */
function reconcileInputSuggestionBanner(ours: any, ui5: any, paths: NonNullable<Allowed["inputSuggestionBanner"]>) {
  for (const channel of ["ax", "snapshot"] as const) {
    const path = paths[channel]
    if (!new RegExp(`^/${channel}/\\d+/children/0$`).test(path)) {
      throw new Error(`Input validation header requires an exact first-child path: ${path}`)
    }
    const [, , index] = path.split("/")
    const actualDialog = ours[channel][Number(index)]
    const nativeDialog = ui5[channel][Number(index)]
    const actual = actualDialog?.children[0], native = nativeDialog?.children[0]
    if (actualDialog?.role !== "dialog" || nativeDialog?.role !== "dialog" || actual?.role !== "group" || native?.role !== "banner") {
      throw new Error(`Input validation header must be the native dialog banner and its React group: ${path}`)
    }
    native.role = "group"
  }
}

/** AnalyticalTable/index.js renders the independent BusyIndicator before the grid.
 * H5 puts the loading text in a grid row and marks the grid busy while preserving
 * the overlay paint. Validate both exact shapes and compare the loaded rows.
 */
function reconcileAnalyticalTableBusyRow(ours: any, ui5: any) {
  const actual = ours.ax[0].children[0]
  const native = ui5.ax[0].children[1]
  const text = "Please wait"
  expect(actual.role).toBe("grid")
  expect(native.role).toBe("grid")
  expect(actual.properties.busy).toBe(1)
  expect(native.properties.busy).toBeUndefined()
  const node = (role: string, name: string, properties = {}, children: unknown[] = []) => ({ role, name, properties, children })
  const generic = (...children: unknown[]) => node("generic", "", {}, children)
  expect(ui5.ax[0].children[0]).toEqual(generic(generic(
    node("progressbar", text, { focusable: true, valuemax: 100, valuemin: 0, valuetext: "" },
      [generic(generic(), generic(), generic())]),
    node("generic", "", { focusable: true }),
  )))
  const actualSnapshot = ours.snapshot[0]
  const nativeSnapshot = ui5.snapshot[1]
  expect(actualSnapshot.role).toBe("grid")
  expect(nativeSnapshot.role).toBe("grid")
  expect(ui5.snapshot[0]).toEqual({ role: "progressbar", name: text, states: [], children: [] })
  const body = actual.children[1].children[0]
  const snapshotBody = actualSnapshot.children[1]
  expect(actual.children[1].role).toBe("rowgroup")
  expect(snapshotBody.role).toBe("rowgroup")
  expect(body.children.at(-1)).toEqual(node("row", text, {}, [
    node("gridcell", text, { readonly: false, required: false }, [node("StaticText", text)]),
  ]))
  expect(snapshotBody.children.at(-1)).toEqual({ role: "row", name: text, states: [], children: [
    { role: "gridcell", name: text, states: [], children: [] },
  ] })
  delete actual.properties.busy
  body.children.pop()
  snapshotBody.children.pop()
  ui5.ax[0].children.shift()
  ui5.snapshot.shift()
}

/** WCR RowSubComponent.js places a focusable div directly under the row.
 * Petalo supplies the required gridcell role. Check the two hosts and prepend
 * that role in the oracle snapshot, retaining the original button and AX children.
 */
function reconcileAnalyticalTableDetails(ours: any, ui5: any, rows: number[]) {
  for (const index of rows) {
    const actualRow = ours.ax[0]?.children[0]?.children[1]?.children[0]?.children[index]
    const nativeRow = ui5.ax[0]?.children[0]?.children[1]?.children[0]?.children[index]
    const actual = actualRow?.children[0], native = nativeRow?.children[0]
    const inspector = native?.children[0]?.children[0]
    const actualSnapshotRow = ours.snapshot[0]?.children[1]?.children[index]
    const nativeSnapshotRow = ui5.snapshot[0]?.children[1]?.children[index]
    const actualSnapshot = actualSnapshotRow?.children[0]
    const nativeSnapshot = nativeSnapshotRow?.children[0]
    const name = inspector?.name

    expect(actualRow.role).toBe("row")
    expect(nativeRow.role).toBe("row")
    expect(inspector.role).toBe("button")
    expect(name).toMatch(/^Inspect .+/)
    expect(actual).toMatchObject({ role: "gridcell", name })
    expect(actual.properties).toEqual({ focusable: true, readonly: false, required: false })
    expect(native).toMatchObject({ role: "generic", name: "" })
    expect(native.properties).toEqual({ focusable: true })
    expect(nativeSnapshot).toMatchObject({ role: "button", name })
    expect(actualSnapshot).toEqual({ role: "gridcell", name, states: [], children: [nativeSnapshot] })

    native.role = "gridcell"
    native.name = name
    native.properties = actual.properties
    nativeSnapshotRow.children[0] = { role: "gridcell", name, states: [], children: [nativeSnapshot] }
  }
}

/** useRowDisableSelection removes the select-all action but useA11y still
 * describes it on the header. Verify exactly that stale instruction in WCR. */
function reconcileAnalyticalTableDisabledHeader(ours: any, ui5: any) {
  const header = (capture: any) => capture.ax[0]?.children[0]?.children[0]?.children[0]?.children[0]
  const actual = header(ours), native = header(ui5)
  for (const node of [actual, native]) expect(node).toMatchObject({ role: "columnheader", name: "Selection Column" })
  expect(actual.description).toBeUndefined()
  expect(actual.properties.describedby).toBeUndefined()
  expect(native.description).toBe("To select all rows, press the spacebar.")
  expect(native.properties.describedby).toEqual([{ text: native.description, valid: true }])
  delete native.description
  delete native.properties.describedby
}

/** ColumnHeader/index.js names synthetic headers with an ARIA label alone.
 * Petalo also supplies real text matching that exact name, as required by axe.
 * Compare the original name and all other AX channels. */
function reconcileAnalyticalTableHeaderText(ours: any, ui5: any, index: number) {
  const header = (capture: any) => capture.ax[0]?.children[0]?.children[0]?.children[index]?.children[0]
  const actual = header(ours), native = header(ui5)
  expect(native.role).toBe("columnheader")
  expect(native.name).toMatch(/^(Selection|Highlight|Navigation) Column$/)
  expect(actual).toMatchObject({ role: native.role, name: native.name })
  const text = { role: "StaticText", name: native.name, properties: {}, children: [] }
  expect(native.children).toEqual([])
  expect(actual.children).toEqual([text])
  native.children.push(text)
}

/** Read only the literal a11yDiff object, without running fixture React modules or broadening main.tsx ownership. */
export function allowedDifferences(directory: string): Record<string, Allowed> {
  const result: Record<string, Allowed> = {}
  for (const file of readdirSync(directory).filter((name) => name.endsWith(".tsx"))) {
    const source = ts.createSourceFile(file, readFileSync(`${directory}/${file}`, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
    const visit = (node: ts.Node) => {
      if (ts.isPropertyAssignment(node) && node.name.getText(source) === "a11yDiffGroups") {
        const groups: { cases: string[]; diff: Allowed }[] = JSON.parse(node.initializer.getText(source))
        for (const { cases, diff } of groups) for (const id of cases) {
          if (result[id]) throw new Error(`Duplicate a11yDiff fixture: ${id}`)
          result[id] = diff
        }
      }
      if (ts.isPropertyAssignment(node) && node.name.getText(source) === "a11yDiff") {
        const json = node.initializer.getText(source)
        // JSON literal metadata gives stable paths and cannot execute arbitrary fixture code.
        Object.assign(result, JSON.parse(json))
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
  return result
}

export async function pageAX(page: Page): Promise<AXNode[]> {
  const session = await page.context().newCDPSession(page)
  try {
    await session.send("Accessibility.enable")
    return (await session.send("Accessibility.getFullAXTree")).nodes as AXNode[]
  } finally { await session.detach() }
}

export async function captureAX(page: Page, selector: string, matrixNodes?: AXNode[]) {
  const cell = page.locator(selector)
  await expect(cell).toHaveCount(1)
  const snapshot = normalizeSnapshot(await cell.ariaSnapshot())
  await cell.evaluate((element) => { (window as any).__a11yCell = element })
  const session = await page.context().newCDPSession(page)
  try {
    await session.send("Accessibility.enable")
    const { result } = await session.send("Runtime.evaluate", { expression: "window.__a11yCell" })
    const { node } = await session.send("DOM.describeNode", { objectId: result.objectId! })
    const nodes = matrixNodes ?? (await session.send("Accessibility.getFullAXTree")).nodes
    const root = nodes.find((entry) => entry.backendDOMNodeId === node.backendNodeId)
    if (!root) throw new Error(`Chromium AX tree omitted fixture root ${selector}`)
    return { snapshot, ax: normalizeAX(nodes as AXNode[], root.nodeId) }
  } finally { await session.detach() }
}

export function recordComparison(id: string, record: unknown) {
  const directory = join(treeReportDirectory, "a11y-tree")
  mkdirSync(directory, { recursive: true })
  writeFileSync(`${directory}/${encodeURIComponent(id)}.json`, JSON.stringify({ id, record }, null, 2))
}

export function writeComparisonReport() {
  const directory = join(treeReportDirectory, "a11y-tree")
  mkdirSync(directory, { recursive: true })
  // Each case already has its complete shard. Merge once per matrix under a lock,
  // instead of reparsing every prior capture for every new case.
  // Synchronous write/read/rename under a filesystem lock prevents default parallel
  // workers from publishing a report missing another worker's already-written cases.
  const lock = `${directory}/.report-lock`
  let locked = false
  const lockStart = Date.now()
  while (!locked) { try { mkdirSync(lock); locked = true } catch (error: any) { if (error.code !== "EEXIST") throw error; if (Date.now() - lockStart > 5_000) throw new Error("a11y report lock timed out") } }
  try {
    const report = Object.fromEntries(readdirSync(directory).filter((name) => name.endsWith(".json")).map((name) => {
      const entry = JSON.parse(readFileSync(`${directory}/${name}`, "utf8")); return [entry.id, entry.record]
    }))
    const temp = `${directory}/report-${process.pid}.tmp`
    writeFileSync(temp, JSON.stringify(report, null, 2))
    renameSync(temp, treeReportFile)
  } finally { rmSync(lock, { recursive: true }) }
}

export function diffCapturedTrees(
  ours: Parameters<typeof pairedWrapperDifferences>[0],
  ui5: Parameters<typeof pairedWrapperDifferences>[1],
  ignore: string[] = [],
  legacy = false,
) {
  const raw = diffTree(ours, ui5, ignore)
  if (legacy || !raw.length) return raw
  return pairedWrapperDifferences(ours, ui5) ?? raw
}

function reconcileChoiceControl(ours: any, native: any, id: string, choice: ChoiceAllowance) {
  const nodeAt = (tree: any, path: string) => path.slice(1).split("/").reduce((node, part) => node?.[part], tree)
  if (choice.nameRef) {
    expect(id).toMatch(/^(checkbox|radio-group|switch)-name-ref$/)
    const a = nodeAt(ours, choice.nameRef), b = nodeAt(native, choice.nameRef)
    // AccessibilityTextsHelper.js resolves the external reference before
    // setting the UI5 shadow host's aria-label.
    expect(a.name).toBe(b.name)
    expect(a.name).toBeTruthy()
    expect(a.properties.labelledby).toEqual([{ text: b.name, valid: true }])
    expect(b.properties.labelledby).toBeUndefined()
    delete a.properties.labelledby
  }
  if (choice.invalid) {
    expect(id).toMatch(/^(checkbox|radio-group)-negative(?:-checked)?$/)
    const a = nodeAt(ours, choice.invalid.ax), b = nodeAt(native, choice.invalid.ax)
    // The pinned templates expose the negative description but omit aria-invalid.
    expect(a.properties.invalid).toBe("true")
    expect(b.properties.invalid).toBeUndefined()
    expect(a.description).toBeTruthy()
    expect(a.description).toBe(b.description)
    delete a.properties.invalid
    if (choice.invalid.snapshot) {
      const snapshot = nodeAt(ours, choice.invalid.snapshot)
      expect(snapshot.states.at(-1)).toBe("[invalid]")
      snapshot.states.pop()
    }
  }
  if (choice.disabledRadio) {
    expect(id).toMatch(/^radio-group-(disabled(?:-checked)?|required-form)$/)
    const a = nodeAt(ours, choice.disabledRadio), b = nodeAt(native, choice.disabledRadio)
    // RadioButton.js/effectiveTabIndex gives the disabled div tabindex=-1.
    // Chromium reports it focusable; the actual disabled button cannot receive focus.
    expect(a).toMatchObject({ role: "radio", properties: { disabled: true } })
    expect(b).toMatchObject({ role: "radio", properties: { disabled: true, focusable: true } })
    expect(a.properties.focusable).toBeUndefined()
    delete b.properties.focusable
  }
  if (choice.switchReadOnly) {
    expect(id).toMatch(/^switch-(?:text-)?readonly(?:-checked)?$/)
    const [a] = ours.ax, [b] = native.ax
    expect(a.description).toBe("Read Only")
    expect(b.description).toBe("READ ONLY")
    // Switch.css.js uppercases its visually hidden description. Match the
    // localized source text while preserving the live describedby relationship.
    b.description = "Read Only"
  }
}

export async function compareCase(ours: Page, reference: Page, id: string, key: string, allowed?: Allowed, selector = `[data-fixture="${id}"]`, matrix?: { ours: AXNode[]; reference: AXNode[] }) {
  let a: Awaited<ReturnType<typeof captureAX>>, b: Awaited<ReturnType<typeof captureAX>>
  try {
    ;[a, b] = await Promise.all([captureAX(ours, selector, matrix?.ours), captureAX(reference, selector, matrix?.reference)])
  } catch (error) {
    const captureError = error instanceof Error ? error.message : String(error)
    recordComparison(key, { captured: false, differences: [captureError], captureError })
    return [`${id}: capture failed: ${captureError}`]
  }
  if (allowed) {
    expect(allowed.reason.trim().length).toBeGreaterThan(0)
    expect(allowed.ignore, "Ignoring an entire case is forbidden").not.toContain("")
    expect(allowed.ignore, "Ignoring an entire tree is forbidden").not.toContain("/ax")
    expect(allowed.ignore, "Ignoring the entire snapshot is forbidden").not.toContain("/snapshot")
    for (const path of allowed.ignore) expect(path, "Use an absolute exact channel, explicit inert wrapper, or verified snapshot ownership relocation").toMatch(/^\/(?:snapshot|ax|(?:ours|ui5)\/(?:ax|snapshot))\//)
  }
  let differences: string[], allowanceError: string | undefined
  let compared: { ours: typeof a; ui5: typeof b } | undefined
  try {
    const selectFormHost = allowed?.selectFieldParity && /^webcomponents\/(?:ltr|rtl)\/select-a11y-(?:name(?:-ref)?|description(?:-ref)?)(?:-rtl)?$/.test(key)
    if (allowed?.choice && !/^webcomponents\/(?:ltr|rtl)\/(?:checkbox|radio-group|switch)(?:$|-)/.test(key)) {
      throw new Error("Choice control allowances apply only to native Checkbox, RadioGroup and Switch fixtures")
    }
    const adjusted = applyAllowedWrappers(a, b, allowed?.ignore ?? [], allowed?.ui5FormHosts, allowed?.ui5FocusScaffolding, selectFormHost, allowed?.choice?.labels)
    if (allowed?.choice) reconcileChoiceControl(adjusted.ours, adjusted.ui5, id, allowed.choice)
    let native = allowed?.tableLoadingOverlay ? relocateTableLoadingOverlay(adjusted.ui5, allowed.tableLoadingOverlay) : adjusted.ui5
    if (allowed?.tableLoadingOverlay && id === "table-loading") reconcileTableLoadingChannels(adjusted.ours, native)
    if (allowed?.calendarHeaderBug) native = correctCalendarHeaderBugs(adjusted.ours, native, allowed.calendarHeaderBug)
    if (allowed?.pinnedPopupShell) {
      if (allowed.pinnedPopupShell.kind !== "settings-dialog" && !/^(select-dialog|dynamic-date-range)-/.test(id)) throw new Error("Pinned popup shell applies only to H9 paired fixtures")
      reconcilePinnedPopupShell(adjusted.ours, native, allowed.pinnedPopupShell)
      if (allowed.pinnedPopupShell.kind === "settings-dialog") reconcileUserSettingsDialog(adjusted.ours, native, id)
    }
    if (allowed?.selectDialogShape) {
      if (!allowed.pinnedPopupShell || !id.startsWith("select-dialog-")) throw new Error("SelectDialog fixture shape requires its pinned Dialog shell")
      reconcileSelectDialogFixture(adjusted.ours, native, allowed.selectDialogShape)
    }
    if (allowed?.navigationMenu) {
      if (!/^navigation-menu-(?:default|rtl|customise|expanded(?:-rtl)?)$/.test(id)) throw new Error("NavigationMenu allowance is specific to its paired in-place menus")
      reconcileNavigationMenuFixture(adjusted.ours, native, id.startsWith("navigation-menu-expanded"))
    }
    if (allowed?.dynamicDateRangeEditor) {
      if (allowed.pinnedPopupShell?.kind !== "popover") throw new Error("DynamicDateRange needs its verified pinned popover shell")
      reconcileDynamicDateRangeEditor(adjusted.ours, native, id)
    }
    if (allowed?.splitButtonMenu) {
      if (id !== "split-button-menu-open") throw new Error("Menu composition allowance is specific to split-button-menu-open")
      reconcileSplitButtonMenu(adjusted.ours, native, allowed.splitButtonMenu)
    }
    if (allowed?.analyticalTableHeaderText !== undefined) {
      if (!/^analytical-table-(?:select-single-row(?:selector)?|select-disabled|row-highlight|row-navigation)$/.test(id)) {
        throw new Error("Header text allowance applies only to the paired synthetic AnalyticalTable headers")
      }
      reconcileAnalyticalTableHeaderText(adjusted.ours, native, allowed.analyticalTableHeaderText)
    }
    if (allowed?.analyticalTableDisabledSelection) {
      if (id !== "analytical-table-select-disabled") throw new Error("Disabled selection allowance is specific to analytical-table-select-disabled")
      reconcileAnalyticalTableDisabledHeader(adjusted.ours, native)
    }
    if (allowed?.analyticalTableBusyRow) {
      if (id !== "analytical-table-infinite-busy") throw new Error("Busy-row allowance applies only to the loaded AnalyticalTable")
      reconcileAnalyticalTableBusyRow(adjusted.ours, native)
    }
    if (allowed?.analyticalTableDetailRows) {
      if (!/^analytical-table-details-(?:expanded|visible|included-height|included-expandable)$/.test(id)) {
        throw new Error("Detail-cell allowance applies only to the paired AnalyticalTable detail states")
      }
      reconcileAnalyticalTableDetails(adjusted.ours, native, allowed.analyticalTableDetailRows)
    }
    if (allowed?.stepInputParity) {
      if (!/^webcomponents\/(?:ltr|rtl)\/step-input(?:-(?:precision|min|max|negative|critical|positive|information|disabled|readonly))?$/.test(key)) {
        throw new Error("StepInput allowance is specific to the paired closed fixtures")
      }
      reconcileStepInput(adjusted.ours, native, id)
    }
    if (allowed?.numericInputMessage) {
      if (id !== "numeric-input-information") throw new Error("Nested value-state slot allowance is specific to numeric-input-information")
      reconcileNumericInputMessage(adjusted.ours, native, allowed.numericInputMessage)
    }
    if (allowed?.selectFieldParity) {
      if (!/^select(?:-(?:critical|disabled|information|negative|positive|a11y-(?:groups|name(?:-ref)?|description(?:-ref)?)(?:-rtl)?))?$/.test(id)) {
        throw new Error("Select form-host/ref allowance applies only to the closed paired Select fixtures")
      }
      reconcileSelectField(adjusted.ours, native, id)
    }
    if (allowed?.selectPhoneParity) {
      if (!/^phone\/ltr\/select-(?:phone(?:-negative)?|a11y-phone-(?:custom|label|name(?:-ref(?:-rtl)?)?|unnamed))$/.test(key)) {
        throw new Error("Select phone allowance applies only to the paired phone dialog fixtures")
      }
      reconcileSelectPhoneDialog(adjusted.ours, native, id)
    }
    if (allowed?.disabledDatePickerIcon) {
      if (!/^webcomponents\/(?:ltr|rtl)\/date-(?:(?:range|time)-)?picker-disabled$/.test(key)) {
        throw new Error("Disabled icon allowance applies only to the paired desktop date picker fixtures")
      }
      // InputTemplate.js and DatePickerInputTemplate.js expose these two
      // disabled tabindex=-1 shells. DatePicker.js:_onkeydown can open from
      // either shell. Remove only this exact unnamed subtree from the comparison.
      const [root] = native.ax as { children: unknown[] }[]
      const shell = { role: "generic", name: "", properties: { disabled: true, focusable: true }, children: [] }
      expect(root?.children[1]).toEqual({ ...shell, children: [shell] })
      root.children.splice(1, 1)
    }
    if (allowed?.inputPhoneAlerts) {
      if (!id.startsWith("input-suggestions-phone")) throw new Error("Empty phone outlets allowance is specific to Input")
      removeEmptyInputPhoneAlerts(native)
    }
    if (allowed?.datePickerPhonePoliteAlert) {
      if (!/^phone\/ltr\/(?:date-picker-phone(?:-default-title|-negative)?|date-range-picker-phone(?:-negative)?|date-time-picker-phone(?:-negative|-time)?)$/.test(key)) {
        throw new Error("Idle polite outlet allowance applies only to the paired date picker phone dialogs")
      }
      const [dialog] = native.ax as { role: string; children: unknown[] }[]
      const [snapshot] = native.snapshot
      expect(dialog.role).toBe("dialog")
      expect(snapshot.role).toBe("dialog")
      // Popup.js:_registerInvisibleMessageRegion creates both outlets.
      // DayPicker.js:_updateSelectedDates uses Assertive, which stays compared.
      expect(dialog.children.at(-2)).toEqual({
        role: "alert", name: "", properties: { atomic: true, live: "polite", relevant: "additions text" }, children: [],
      })
      expect(snapshot.children.at(-2)).toEqual({ role: "alert", states: [], children: [] })
      dialog.children.splice(-2, 1)
      snapshot.children.splice(-2, 1)
    }
    if (allowed?.dateTimePickerLists) {
      if (!/^(?:webcomponents\/(?:ltr|rtl)\/date-time-picker-popover|phone\/ltr\/date-time-picker-phone(?:-negative|-time)?)$/.test(key)) {
        throw new Error("DateTimePicker listbox allowance applies only to the live paired dialogs")
      }
      for (const { ax, snapshot, name } of allowed.dateTimePickerLists) {
        // SegmentedButtonTemplate.js exposes these native listboxes without a
        // name. Keep the existing Petalo names required by axe. Chromium also
        // adds implicit invalid=false to the option buttons unlike UI5's divs.
        const nodeAt = (capture: unknown, path: string) => path.slice(1).split("/").reduce((node: any, part) => node?.[part], capture as any)
        const reactBox = nodeAt(adjusted.ours, ax), nativeBox = nodeAt(native, ax)
        expect(reactBox).toMatchObject({ role: "listbox", name })
        expect(nativeBox).toMatchObject({ role: "listbox", name: "" })
        expect(reactBox.children).toHaveLength(2)
        expect(nativeBox.children).toHaveLength(2)
        for (const [index, option] of reactBox.children.entries()) {
          expect(option).toMatchObject({ role: "option", properties: { invalid: "false" } })
          expect(nativeBox.children[index].role).toBe("option")
          expect(nativeBox.children[index].properties.invalid).toBeUndefined()
          delete option.properties.invalid
        }
        const reactSnapshot = nodeAt(adjusted.ours, snapshot), nativeSnapshot = nodeAt(native, snapshot)
        expect(reactSnapshot).toMatchObject({ role: "listbox", name })
        expect(nativeSnapshot.role).toBe("listbox")
        expect(nativeSnapshot.name).toBeUndefined()
        reactBox.name = ""
        delete reactSnapshot.name
      }
    }
    if (allowed?.messageBoxNameRef) {
      if (id !== "message-box-confirm") throw new Error("Name reference allowance is specific to message-box-confirm")
      reconcileMessageBoxNameRef(adjusted.ours, native)
    }
    if (allowed?.tableSingleHeaderText) {
      if (id !== "table-single") throw new Error("Single-selector header text allowance is specific to table-single")
      reconcileTableSingleHeaderText(adjusted.ours, native)
    }
    if (allowed?.tableSelectionHosts) {
      if (id !== "table-multi" && id !== "table-multi-all") throw new Error("Table selection host allowance is specific to the multi-select fixtures")
      reconcileTableSelectionHosts(adjusted.ours, native, id === "table-multi-all")
    }
    if (allowed?.uploadProgressName) {
      if (!/^upload-collection-(?:error|ready|uploading)$/.test(id)) throw new Error("Progress name allowance requires a paired upload progress fixture")
      reconcileUploadProgressName(adjusted.ours, native)
    }
    if (allowed?.listAvatarInitials) {
      if (id !== "list-avatar") throw new Error("Avatar initials allowance is specific to list-avatar")
      reconcileListAvatarInitials(adjusted.ours, native)
    }
    if (allowed?.listNameRef) {
      if (!/^(list-a11y-name-ref|tree-a11y-name-ref(?:-rtl)?)$/.test(id)) throw new Error("Name reference allowance is specific to the paired List and Tree name-reference fixtures")
      reconcileListNameRef(adjusted.ours, native, allowed.listNameRef)
    }
    if (allowed?.segmentedButtonRef) reconcileSegmentedButtonRef(adjusted.ours, native, id)
    if (allowed?.labelControlRef) {
      if (id !== "label-custom-host") throw new Error("Label reference allowance requires the paired custom-host fixture")
      reconcileLabelControlRef(adjusted.ours, native)
    }
    if (allowed?.formParity) {
      if (id !== `form-${allowed.formParity}`) throw new Error("Form parity allowance is specific to the paired edit and name-reference fixtures")
      if (allowed.formParity === "edit") reconcileGroupedFormEdit(adjusted.ours, native)
      else reconcileFormNameRefs(adjusted.ours, native)
    }
    if (allowed?.inputSuggestionBanner) {
      if (id !== "input-suggestions-state") throw new Error("Validation header allowance is specific to input-suggestions-state")
      reconcileInputSuggestionBanner(adjusted.ours, native, allowed.inputSuggestionBanner)
    }
    if (allowed?.inputTableSuggest) reconcileInputTableSuggestFixture(adjusted.ours, native, key)
    const [engine, direction, ...casePath] = key.split("/")
    const legacy = existsSync("tests/a11y-tree-baseline.json") && readTreeBaseline().entries.some((entry) =>
      entry.matrix === `${engine}/${direction}` && entry.caseId === casePath.join("/") && !entry.path.startsWith("/wrappers/"))
    differences = diffCapturedTrees(adjusted.ours, native, adjusted.leaves, legacy)
    if (allowed?.variantManagementChoices) {
      if (key !== `openui5/ltr/${id}`) throw new Error("VariantManagement choices require the pinned OpenUI5 dialogs")
      differences = pairVariantManagementChoices(adjusted.ours, native, id, differences)
    }
    if (allowed && differences.length) compared = { ours: adjusted.ours, ui5: native }
  } catch (error) {
    // A stale or invalid allowance is a case failure, never a reason to lose the
    // rest of the matrix. Keep both full captures for reviewing that allowance.
    allowanceError = error instanceof Error ? error.message : String(error)
    differences = [allowanceError, ...diffTree(a, b)]
  }
  // Captures retain every difference; the ratchet changes acceptance, never the
  // compared roles/names/states/relations/descendants or a11yDiff's strict guards.
  // Before E4's one initial --write, capture real differences and fail normally.
  // The absent-baseline path is never an acceptance waiver.
  const failures = allowanceError || !existsSync("tests/a11y-tree-baseline.json") ? differences : ratchetCase(key, differences, readTreeBaseline())
  recordComparison(key, { captured: true, differences, ratchetFailures: failures, allowed, allowanceError, ours: a, ui5: b, compared })
  return failures.map((line) => `${id}${allowed ? ` (${allowed.reason})` : ""}: ${line}`)
}

