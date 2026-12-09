import * as React from "react"

const controls = "a[href],button,input,select,textarea,summary,[role],[contenteditable=true]"
const roles: Partial<Record<string, string>> = {
  a: "link", button: "button", textarea: "textbox", summary: "button",
}
const inputRoles: Partial<Record<string, string>> = {
  button: "button", checkbox: "checkbox", image: "button", radio: "radio", range: "slider",
  number: "spinbutton", reset: "button", search: "searchbox", submit: "button",
  email: "textbox", tel: "textbox", text: "textbox", url: "textbox",
}

function controlRole(element: HTMLElement) {
  const explicit = element.getAttribute("role")?.split(/\s+/)[0]
  if (explicit) return explicit === "none" || explicit === "presentation" ? undefined : explicit
  const view = element.ownerDocument.defaultView!
  if (element instanceof view.HTMLSelectElement) return element.multiple || element.size > 1 ? "listbox" : "combobox"
  if (element instanceof view.HTMLInputElement) return element.list ? "combobox" : inputRoles[element.type]
  return roles[element.localName] ?? (element.isContentEditable ? "textbox" : undefined)
}

function visibleText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? ""
  const view = node.ownerDocument?.defaultView
  if (!view || !(node instanceof view.Element) || node.matches('[aria-hidden="true"],[hidden]')) return ""
  if (node instanceof view.HTMLImageElement) return node.alt
  return [...node.childNodes].map(visibleText).join("")
}

function referencedText(element: Element, attribute: string) {
  return (element.getAttribute(attribute) ?? "").split(/\s+/)
    .flatMap((id) => {
      const reference = element.ownerDocument.getElementById(id)
      return reference ? [reference.getAttribute("aria-label") || reference.textContent || ""] : []
    }).join(" ").trim()
}

function controlName(element: HTMLElement, role: string) {
  const label = referencedText(element, "aria-labelledby") || element.getAttribute("aria-label")
  if (label) return label
  if ("labels" in element) {
    const labels = Array.from((element as HTMLInputElement).labels ?? []).map(visibleText).join(" ").trim()
    if (labels) return labels
  }
  if (element instanceof element.ownerDocument.defaultView!.HTMLInputElement) {
    if (element.type === "image") return element.alt
    if (role === "button") return element.value || (element.type === "submit" ? "Submit" : element.type === "reset" ? "Reset" : "")
  }
  if (["button", "link", "tab", "checkbox", "radio", "switch", "option", "menuitem", "menuitemcheckbox", "menuitemradio", "treeitem", "heading", "gridcell", "rowheader", "columnheader"].includes(role)) {
    return visibleText(element).replace(/\s+/g, " ").trim() || element.title
  }
  return element.getAttribute("alt") || element.title
}

function controlStates(element: HTMLElement) {
  const states: string[] = []
  if (element.matches(":disabled") || element.getAttribute("aria-disabled") === "true") states.push("disabled")
  for (const state of ["expanded", "pressed", "checked", "selected", "invalid", "readonly", "required", "valuenow"]) {
    const value = element.getAttribute(`aria-${state}`)
    if (value !== null) states.push(`${state}: ${value}`)
  }
  if (element instanceof element.ownerDocument.defaultView!.HTMLInputElement && (element.type === "checkbox" || element.type === "radio") && !element.hasAttribute("aria-checked")) {
    states.push(`checked: ${element.indeterminate ? "mixed" : element.checked}`)
  }
  return states
}

function inspect(canvas: HTMLElement) {
  return [...canvas.querySelectorAll<HTMLElement>(controls)].flatMap((element) => {
    if (element.closest('[aria-hidden="true"],[inert]') || !element.checkVisibility({ visibilityProperty: true })) return []
    const role = controlRole(element)
    if (!role) return []
    return [{
      name: controlName(element, role) || "",
      role,
      states: controlStates(element),
      description: referencedText(element, "aria-describedby") || element.getAttribute("aria-description"),
    }]
  })
}

export function A11yInspector({ canvas, id }: { canvas: HTMLElement | null; id: string }) {
  const [rows, setRows] = React.useState<ReturnType<typeof inspect>>([])
  React.useLayoutEffect(() => {
    if (!canvas?.ownerDocument.defaultView) { setRows([]); return }
    let frame = 0
    function update() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setRows(inspect(canvas!)))
    }
    setRows(inspect(canvas))
    const changes = new MutationObserver(update)
    changes.observe(canvas, { subtree: true, childList: true, characterData: true, attributes: true })
    const layout = new ResizeObserver(update)
    layout.observe(canvas)
    canvas.addEventListener("input", update)
    canvas.addEventListener("change", update)
    return () => {
      cancelAnimationFrame(frame)
      changes.disconnect()
      layout.disconnect()
      canvas.removeEventListener("input", update)
      canvas.removeEventListener("change", update)
    }
  }, [canvas])

  const named = rows.filter(({ name }) => name).length
  return <div id={id} className="docs-inspector docs-stack">
    <div className="docs-card-toolbar">
      <strong>Accessible names, roles and states</strong>
      <span className={named === rows.length && named > 0 ? "docs-count docs-count-positive" : "docs-count"}>{rows.length} controls · {named} named</span>
    </div>
    {rows.length ? <ul>{rows.map((row, index) => <li key={index}>
      <strong>{row.name || "Unnamed"}</strong>
      <span><code>{`role="${row.role}"`}</code>{row.states.map((state) => <code key={state}>{state}</code>)}</span>
      {row.description && <span>{row.description}</span>}
    </li>)}</ul> : <p>No visible controls in this example.</p>}
  </div>
}
