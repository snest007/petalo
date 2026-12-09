import * as React from "react"
import { DocsIcon } from "./DocsIcons"
import { blocks, categories, iconNames, sidebarPages } from "./catalog"

const shortcuts = [
  { title: "Overview", name: "home", group: "Pages" },
  { title: "Floorplans", name: "floorplans", group: "Pages" },
  { title: "SAP Horizon icons", name: "icons", group: "Pages" },
  { title: "Localization", name: "i18n", group: "Pages" },
  { title: "All component demos", name: "all", group: "Pages" },
]
const entries = [
  ...shortcuts,
  ...blocks.map(({ title, name }) => ({ title, name, group: "Floorplans" })),
  ...categories.flatMap((title) => {
    const first = sidebarPages.find((page) => page.category === title)
    return first ? [{ title, name: first.name, group: "Component category" }] : []
  }),
  ...sidebarPages.map(({ title, name, category }) => ({ title, name, group: category })),
]
const icons = iconNames.map(([title]) => ({ title, name: `icons?icon=${encodeURIComponent(title)}`, group: "Icons" }))

function search(query: string) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  if (!words.length) return entries.slice(0, 12)
  const matches = [...entries, ...icons].filter(({ title, name, group }) => {
    const text = `${title} ${name} ${group}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
  return matches.sort((a, b) => Number(b.title.toLowerCase() === query.trim().toLowerCase()) - Number(a.title.toLowerCase() === query.trim().toLowerCase())).slice(0, 30)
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
