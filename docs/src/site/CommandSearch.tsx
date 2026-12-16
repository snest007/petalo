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

function SearchCommands({ query, setQuery, onClose }: {
  query: string
  setQuery: (query: string) => void
  onClose: () => void
}) {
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
      <DialogClose data-slot="docs-search-close" aria-keyshortcuts="Escape"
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

type SearchProps = { drawer?: HTMLDialogElement | null; onClose: () => void }
type QuerySelection = Parameters<HTMLInputElement["setSelectionRange"]>

function readSelection(input: HTMLInputElement): QuerySelection {
  return [input.selectionStart, input.selectionEnd, input.selectionDirection ?? undefined]
}

function SearchPanel({ drawer, onClose }: SearchProps) {
  // React remounts a portal's contents when its container changes. Keep the query
  // and the original opener for this search session above the portal.
  const [query, setQuery] = React.useState("")
  const origin = React.useRef<Element | null>(null)
  const panel = React.useRef<HTMLDivElement>(null)
  const focusedControl = React.useRef<HTMLElement>(null)
  const selectionOnBlur = React.useRef<QuerySelection | null>(null)
  const container = drawer ?? document.querySelector<HTMLElement>(".docs-root")

  React.useLayoutEffect(() => {
    function saveSelection(event: FocusEvent) {
      const input = focusedControl.current
      if (input instanceof HTMLInputElement && event.target === input) {
        selectionOnBlur.current = readSelection(input)
      }
    }
    // Native showModal()/close() can blur the input before the portal remounts.
    // Capture before Radix FocusScope's focusout handler tries to focus and select it.
    document.addEventListener("blur", saveSelection, true)
    return () => document.removeEventListener("blur", saveSelection, true)
  }, [])

  function focusOnOpen(event: Event) {
    origin.current ??= document.activeElement
    const previous = focusedControl.current
    const nextPanel = panel.current
    if (!previous || !nextPanel) return
    const slot = previous.dataset.slot
    const next = slot === "dialog-content" ? nextPanel : nextPanel.querySelector<HTMLElement>(`[data-slot="${slot}"]`)
    if (!next) return

    // Radix FocusScope's mount autofocus selects its first input. Restore the
    // corresponding focused control and read the old input directly if removal did not fire blur.
    const selection = previous instanceof HTMLInputElement ? selectionOnBlur.current ?? readSelection(previous) : null
    event.preventDefault()
    next.focus({ preventScroll: true })
    if (selection && next instanceof HTMLInputElement) next.setSelectionRange(...selection)
  }

  function restoreFocus(event: Event) {
    event.preventDefault()
    // Radix FocusScope defers unmount autofocus. A replacement panel already owns focus.
    if (panel.current) return
    const previous = origin.current
    const target = previous instanceof HTMLElement && previous !== document.body && previous.getClientRects().length
      ? previous
      : Array.from(document.querySelectorAll<HTMLElement>(".docs-search-trigger")).find((button) => button.getClientRects().length)
        ?? document.getElementById("docs-menu")
    target?.focus({ preventScroll: true })
  }

  return <DialogContent ref={panel} className="docs-search-dialog" container={container} aria-modal="true"
    onOverlayClick={(event) => { if (!event.ctrlKey) onClose() }}
    onFocusCapture={({ target }) => {
      if (target instanceof HTMLElement && target.matches(
        '[data-slot="command"],[data-slot="command-input"],[data-slot="docs-search-close"],[data-slot="dialog-content"]',
      )) {
        focusedControl.current = target
        selectionOnBlur.current = null
      }
    }}
    onOpenAutoFocus={focusOnOpen}
    onCloseAutoFocus={restoreFocus}
    onEscapeKeyDown={(event) => {
      if (event.isComposing || event.keyCode === 229) event.preventDefault()
    }}>
    <DialogHeader className="sr-only">
      <DialogTitle>Search documentation</DialogTitle>
      <DialogDescription>Use the arrow keys to navigate and Enter to open a result.</DialogDescription>
    </DialogHeader>
    <SearchCommands query={query} setQuery={setQuery} onClose={onClose} />
  </DialogContent>
}

export function CommandSearch({ open, ...props }: SearchProps & { open: boolean }) {
  return <Dialog open={open} onOpenChange={(next) => { if (!next) props.onClose() }}>
    {open && <SearchPanel {...props} />}
  </Dialog>
}
