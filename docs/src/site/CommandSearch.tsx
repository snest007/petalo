import * as React from "react"
import { DocsIcon } from "./DocsIcons"
import { blocks, categories, iconNames, registryItems, sidebarPages } from "./catalog"

type SearchEntry = { title: string; name: string; group: string; terms?: string[]; installNames?: string[] }

const shortcuts = [
  { title: "Overview", name: "home", group: "Pages" },
  { title: "Floorplans", name: "floorplans", group: "Pages" },
  { title: "SAP Horizon icons", name: "icons", group: "Pages", installNames: ["icons"] },
  { title: "Localization", name: "i18n", group: "Pages" },
  { title: "All component demos", name: "all", group: "Pages" },
]
const entries: SearchEntry[] = [
  ...shortcuts,
  ...blocks.map(({ title, name, legacyName, searchTerms = [] }) => ({
    title, name, group: "Floorplans",
    terms: legacyName ? [legacyName, ...searchTerms] : searchTerms,
    installNames: legacyName ? [name, legacyName] : [name],
  })),
  ...categories.flatMap((title) => {
    const first = sidebarPages.find((page) => page.category === title)
    return first ? [{ title, name: first.name, group: "Component category" }] : []
  }),
  ...sidebarPages.map(({ title, name, category }) => ({
    title, name, group: category, terms: registryItems[name].searchTerms, installNames: [name],
  })),
]
const icons: SearchEntry[] = iconNames.map(([title]) => ({ title, name: `icons?icon=${encodeURIComponent(title)}`, group: "Icons" }))
const compact = (value: string) => value.replace(/[\s-]+/g, "")

function search(query: string) {
  const normalized = query.toLowerCase().trim()
  if (!normalized) return entries.slice(0, 12)
  const namespace = "@petalo/"
  if (namespace.startsWith(normalized) || normalized.startsWith(namespace)) {
    const installName = normalized.slice(namespace.length)
    const exact = entries.filter((entry) => entry.installNames?.includes(installName))
    if (exact.length) return exact
    return entries.filter((entry) => entry.installNames?.some((name) => name.startsWith(installName))).slice(0, 30)
  }
  const aliases = entries.filter((entry) => entry.terms?.some((term) => term.toLowerCase() === normalized))
  if (aliases.length) return aliases

  const words = normalized.split(/\s+/)
  const matches = [...entries, ...icons].filter(({ title, name, group, terms = [] }) => {
    const text = [title, name, group, ...terms].map((term) => term.toLowerCase())
    return words.every((word) => text.some((term) => term.includes(word) ||
      (compact(word) !== "" && compact(term).includes(compact(word)))))
  })
  const isExact = ({ title, name }: SearchEntry) => title.toLowerCase() === normalized || name === normalized
  return matches.sort((a, b) => Number(isExact(b)) - Number(isExact(a))).slice(0, 30)
}

export function CommandSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = React.useState("")
  const [selected, setSelected] = React.useState(0)
  const dialog = React.useRef<HTMLDialogElement>(null)
  const field = React.useRef<HTMLInputElement>(null)
  const list = React.useRef<HTMLUListElement>(null)
  const listId = React.useId()
  const matches = search(query)

  React.useLayoutEffect(() => {
    if (open && !dialog.current?.open) {
      setQuery("")
      setSelected(0)
      dialog.current?.showModal()
      field.current?.focus()
    } else if (!open && dialog.current?.open) {
      dialog.current.close()
    }
  }, [open])

  React.useEffect(() => {
    list.current?.children[selected]?.scrollIntoView({ block: "nearest" })
  }, [selected])

  function choose(index: number) {
    const match = matches[index]
    if (!match) return
    onClose()
    location.hash = `#/${match.name}`
  }

  return <dialog className="docs-search-dialog" aria-label="Search documentation" ref={dialog}
    onCancel={(event) => { event.preventDefault(); onClose() }}
    onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <div className="docs-search-inner">
      <div className="docs-search-field">
        <DocsIcon name="search" />
        <input ref={field} value={query} placeholder="Search components, floorplans, icons…"
          role="combobox" aria-label="Search documentation" aria-autocomplete="list" aria-expanded={open} aria-controls={listId}
          aria-activedescendant={matches.length ? `${listId}-${selected}` : undefined}
          onChange={(event) => { setQuery(event.target.value); setSelected(0) }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              choose(selected)
            }
            if (matches.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
              event.preventDefault()
              const step = event.key === "ArrowDown" ? 1 : -1
              setSelected((value) => (value + step + matches.length) % matches.length)
            }
          }} />
        <button type="button" aria-label="Close search" onClick={onClose}><kbd>Esc</kbd></button>
      </div>
      {!matches.length && <p role="status">No matches found.</p>}
      <ul id={listId} ref={list} role="listbox" aria-label="Search results">
        {matches.map((entry, index) => <li key={`${entry.name}/${entry.group}`} id={`${listId}-${index}`} role="option"
          aria-selected={index === selected} onMouseDown={(event) => event.preventDefault()} onClick={() => choose(index)}>
          <strong>{entry.title}</strong><span>{entry.group}</span>
        </li>)}
      </ul>
    </div>
  </dialog>
}
