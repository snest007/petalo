import * as React from "react"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "./shadcn/command"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./shadcn/dialog"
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

function SearchCommands({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = React.useState("")
  const list = React.useRef<HTMLDivElement>(null)
  const matches = search(query)

  // A new query returns to the first row, even when that row is unchanged after a manual scroll.
  React.useLayoutEffect(() => { if (list.current) list.current.scrollTop = 0 }, [query])

  function choose(entry: SearchEntry) {
    onClose()
    location.hash = `#/${entry.name}`
  }

  // cmdk's Vim bindings would treat the existing Ctrl+K shortcut as ArrowUp.
  return <Command label="Search documentation" shouldFilter={false} loop vimBindings={false}>
    <CommandInput value={query} onValueChange={setQuery} placeholder="Search components, floorplans, icons…">
      <DialogClose aria-keyshortcuts="Escape"
        onKeyDown={(event) => { if (event.key === "Enter") event.stopPropagation() }}>
        <kbd>Esc</kbd><span className="sr-only"> Close search</span>
      </DialogClose>
    </CommandInput>
    <CommandEmpty><p role="status">No matches found.</p></CommandEmpty>
    <CommandList ref={list} label="Search results">
      {matches.length > 0 && <CommandGroup value="results">
        {matches.map((entry) => {
          // Categories share their first component's route. Titles can also repeat across groups.
          const id = `${entry.group}/${entry.name}`
          return <CommandItem key={id} value={id} onSelect={() => choose(entry)}>
            <strong>{entry.title}</strong><span>{entry.group}</span>
          </CommandItem>
        })}
      </CommandGroup>}
    </CommandList>
  </Command>
}

export function CommandSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const origin = React.useRef<Element | null>(null)
  // A native modal drawer makes everything outside it inert, including a body-level portal.
  const container = open ? document.querySelector<HTMLElement>(".docs-drawer[open]") ?? document.querySelector<HTMLElement>(".docs-root") : null

  return <Dialog open={open} onOpenChange={(next) => { if (!next) onClose() }}>
    <DialogContent className="docs-search-dialog" container={container} aria-modal="true"
      onOpenAutoFocus={() => { origin.current = document.activeElement }}
      onCloseAutoFocus={(event) => {
        // There are multiple Search buttons, and a shortcut can start from any focused control.
        event.preventDefault()
        if (origin.current instanceof HTMLElement) origin.current.focus({ preventScroll: true })
      }}
      onEscapeKeyDown={(event) => {
        if (event.isComposing || event.keyCode === 229) event.preventDefault()
      }}>
      <DialogHeader className="sr-only">
        <DialogTitle>Search documentation</DialogTitle>
        <DialogDescription>Use the arrow keys to navigate and Enter to open a result.</DialogDescription>
      </DialogHeader>
      <SearchCommands onClose={onClose} />
    </DialogContent>
  </Dialog>
}
