// Portions derived from SAP's open-source UI5 projects (UI5 Web Components 2.28 / OpenUI5),
// © SAP SE or an SAP affiliate company and UI5 contributors, licensed under Apache-2.0.
// Modified by petalo: ported to React. SPDX-License-Identifier: Apache-2.0

import * as React from "react"
import { useFioriTexts, useFioriLocale, collatorIncludes } from "@/lib/fiori-locale"
import { useIsMobileDevice, useIsPhone } from "@/lib/use-is-phone"

import { decline, navigationRightArrow, search as searchIcon, slimArrowLeft } from "@/lib/fiori-icons"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FilterBarItem } from "@/components/ui/filter-bar"
import { Icon } from "@/components/ui/icon"
import { Input, InputIcon } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

// ValueHelpDialog after the SAP Fiori design guidelines ("Value Help Dialog") and SAPUI5's
// sap.ui.comp.valuehelpdialog.ValueHelpDialog / sap.ui.mdc value help. There is no UI5 Web Component.
// Anatomy: header title; icon tab bar "Search and Select (n)" / "Define Conditions (n)" (tabs only when
// conditions are supported); basic search with "Go" and "Show Filters" / "Hide Filters" (filter fields
// above the result table); "Items (n)" result table (checkbox column in multi selection); "Selected Items
// and Conditions (n)" with the tokens (selected items as "Description (Key)", conditions as "=X", "X*",
// "*X*", "X...Y", "!(=X)", ...) and a clear-all button; footer OK + Cancel (single selection: Cancel only,
// choosing a row confirms it at once).
// Keyboard: dialog focus trap and Escape (Cancel) come from Dialog. Result table rows form one Tab stop:
// ↑/↓ / Home / End move, Space toggles (multi) or Enter / Space chooses (single). Enter in the search or a
// filter field runs Go. Tokens: Delete or Backspace on a token removes it.
// Searching: without `onSearch` the dialog filters `items` itself (search across all columns, filter fields
// "contains" per column) when Go is pressed; with `onSearch` the caller filters and passes new `items`.

type ValueHelpColumn = { key: string; label: string }
type ValueHelpItem = Record<string, string>
type ConditionOperator = "EQ" | "BT" | "Contains" | "StartsWith" | "EndsWith" | "LT" | "LE" | "GT" | "GE" | "NE"
type ValueHelpCondition = { operator: ConditionOperator; values: [string] | [string, string] }
type ValueHelpValue = { keys: string[]; conditions: ValueHelpCondition[] }
type ValueHelpResult = ValueHelpValue & { items: ValueHelpItem[] }
type ValueHelpSearchQuery = { search: string; filters: Record<string, string> }
type ValueHelpExternalSearch = {
  /** Echo this request ID in completion when the application settles this request. */
  onRequest: (query: ValueHelpSearchQuery, requestId: symbol) => void
  /** Commit a successful completion and its matching items together. Success supersedes older pending requests. An error settles only that request. */
  completion?: { requestId: symbol; status: "success" | "error" }
}
type PhonePage = "start" | "search" | "conditions" | "filters"

const operatorLabels: Record<ConditionOperator, string> = {
  EQ: "equal to",
  BT: "between",
  Contains: "contains",
  StartsWith: "starts with",
  EndsWith: "ends with",
  LT: "less than",
  LE: "less than or equal to",
  GT: "greater than",
  GE: "greater than or equal to",
  NE: "not equal to",
}

/** Token text of a condition, as SAPUI5 formats it. */
function formatCondition({ operator, values: [a, b] }: ValueHelpCondition) {
  switch (operator) {
    case "EQ": return `=${a}`
    case "BT": return `${a}...${b ?? ""}`
    case "Contains": return `*${a}*`
    case "StartsWith": return `${a}*`
    case "EndsWith": return `*${a}`
    case "LT": return `<${a}`
    case "LE": return `<=${a}`
    case "GT": return `>${a}`
    case "GE": return `>=${a}`
    case "NE": return `!(=${a})`
  }
}

const conditionFilled = (c: ValueHelpCondition) => !!c.values[0] && (c.operator !== "BT" || !!c.values[1])

type ValueHelpTexts = {
  /** Counted UI5 titles; existing scalar title texts keep precedence when supplied. */
  searchAndSelectWithCount?: (count: number) => string
  defineConditionsWithCount?: (count: number) => string
  itemsWithCount?: (count: number) => string
  selectedItemsAndConditionsWithCount?: (count: number) => string
  searchAndSelect: string
  defineConditions: string
  search: string
  go: string
  showFilters: string
  hideFilters: string
  items: string
  selectedItemsAndConditions: string
  ok: string
  cancel: string
  add: string
  removeCondition: string
  removeAll: string
  removeToken: string
  selectAll: string
  operator: string
  value: string
  from: string
  to: string
  noData: string
  back?: string
}
const defaultTexts: Required<ValueHelpTexts> = {
  searchAndSelectWithCount: count => `Search and Select (${count})`, // UI5 valuehelp.SELECTFROMLIST
  defineConditionsWithCount: count => `Define Conditions (${count})`, // UI5 valuehelp.DEFINECONDITIONS
  itemsWithCount: count => `Items (${count})`, // UI5 valuehelp.TABLETITLE
  selectedItemsAndConditionsWithCount: count => `Selected Items and Conditions (${count})`, // UI5 valuehelp.TOKENIZERTITLE
  searchAndSelect: "Search and Select",
  defineConditions: "Define Conditions",
  search: "Search",
  go: "Go",
  showFilters: "Show Filters",
  hideFilters: "Hide Filters",
  items: "Items",
  selectedItemsAndConditions: "No Items or Conditions Selected", // UI5 valuehelp.TOKENIZERTITLENONUMBER
  ok: "OK",
  cancel: "Cancel",
  add: "Add",
  removeCondition: "Remove Condition",
  removeAll: "Remove All",
  removeToken: "Remove",
  selectAll: "Select All",
  operator: "Operator",
  value: "Value",
  from: "From",
  to: "To",
  noData: "No data",
  back: "Back", // OpenUI5 sap.m PAGE_NAVBUTTON_TEXT
}

/** @accessibility title names the dialog. texts names search, conditions, selection and token-removal controls; operatorTexts names operators. Arrow Up/Down and Home/End move result-row focus; Space toggles multiple selection, Enter/Space confirms single selection, and Escape cancels and restores focus. */
type ValueHelpDialogProps = {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Dialog title, e.g. "Product" (multi) or "Select: Product" (single). */
  title: string
  columns: ValueHelpColumn[]
  items: ValueHelpItem[]
  /** Column holding the key (token: "Description (Key)"). */
  keyField: string
  /** Column holding the description; tokens show the key only without it. */
  descriptionField?: string
  selectionMode?: "single" | "multiple"
  /** "Define Conditions" tab or phone page (multi selection only). Default true. */
  supportConditions?: boolean
  /** Title above the condition rows (the field's label), e.g. "Product". Defaults to `title`. */
  conditionLabel?: string
  operators?: ConditionOperator[]
  /** Fields of the filter area ("Show Filters"); text inputs filtering the matching column. */
  filters?: ValueHelpColumn[]
  /** Initial selection when the dialog opens. */
  defaultValue?: ValueHelpValue
  /** Experimental. Fresh basic search on each open. The local results are filtered immediately. Supply the initial matching items for external search. */
  defaultSearchValue?: string
  /** Legacy server-side search: called on Go; pass the new `items`. Use externalSearch for completion announcements. */
  onSearch?: (query: { search: string; filters: Record<string, string> }) => void
  /** Experimental. Request-correlated server search. When present, onRequest handles submission in place of onSearch. */
  externalSearch?: ValueHelpExternalSearch
  onConfirm?: (result: ValueHelpResult) => void
  onCancel?: () => void
  locale?: string
  texts?: Partial<ValueHelpTexts>
  operatorTexts?: Partial<Record<ConditionOperator, string>>
  /** Render in place instead of in a portal (no overlay). */
  portal?: boolean
  className?: string
  /** Opener (e.g. a DialogTrigger). */
  children?: React.ReactNode
}

const emptyCondition = (op: ConditionOperator): ValueHelpCondition => ({ operator: op, values: [""] })
const initialSearchNotification: { revision: number; pending: symbol[]; count?: number } = { revision: 0, pending: [] }

function ValueHelpDialog({
  open: openProp,
  defaultOpen,
  onOpenChange,
  title,
  columns,
  items,
  keyField,
  descriptionField,
  selectionMode = "multiple",
  supportConditions = true,
  conditionLabel,
  operators = ["EQ", "BT", "Contains", "StartsWith", "EndsWith", "LT", "LE", "GT", "GE", "NE"],
  filters = [],
  defaultValue,
  defaultSearchValue,
  onSearch,
  externalSearch,
  onConfirm,
  onCancel,
  texts,
  locale: localeProp,
  operatorTexts,
  portal = true,
  className,
  children,
}: ValueHelpDialogProps) {
  const phone = useIsPhone()
  const mobileDevice = useIsMobileDevice()
  const { locale, localized, hasProvider } = useFioriLocale(localeProp)
  const matchLocale = localized ? locale : undefined
  const t = useFioriTexts<Required<ValueHelpTexts>>(defaultTexts, defaultTextsKeys, texts, localeProp)
  // Conditions.getFormattedTitle, FilterableListContent.getFormattedTitle and
  // MTable._updateHeaderText choose numbered keys for nonzero counts. Preserve
  // the existing desktop defaults. Phone page titles use the no-count keys when
  // empty, as in ValueHelpDialog._getTabSearchAndSelectText/_getTabRangesText.
  const countedTitle = (base: string, explicitBase: string | undefined, count: number, formatted: (count: number) => string, explicitCounted: ((count: number) => string) | undefined) => explicitCounted ? formatted(count) : explicitBase !== undefined ? `${base} (${count})` : count > 0 || !(phone || localized || hasProvider) ? formatted(count) : base
  const opLabel = { ...operatorLabels, ...operatorTexts }
  const multi = selectionMode === "multiple"
  const withConditions = multi && supportConditions
  const [innerOpen, setInnerOpen] = React.useState(!!defaultOpen)
  const open = openProp ?? innerOpen
  const setOpen = (o: boolean) => {
    if (openProp === undefined) setInnerOpen(o)
    onOpenChange?.(o)
  }

  const initialConditions = () => {
    const cs = defaultValue?.conditions ?? []
    return cs.length ? cs : [emptyCondition(operators[0])]
  }
  const [keys, setKeys] = React.useState<string[]>(defaultValue?.keys ?? [])
  const [conditions, setConditions] = React.useState<ValueHelpCondition[]>(initialConditions)
  const [tab, setTab] = React.useState("search")
  const [phonePage, setPhonePage] = React.useState<PhonePage>("start")
  const [searchText, setSearchText] = React.useState(defaultSearchValue ?? "")
  const [filterValues, setFilterValues] = React.useState<Record<string, string>>({})
  const [showFilters, setShowFilters] = React.useState(false)
  const [applied, setApplied] = React.useState<ValueHelpSearchQuery>({ search: defaultSearchValue ?? "", filters: {} })
  const [searchNotification, setSearchNotification] = React.useState(initialSearchNotification)
  const [focusedRowKey, setFocusedRowKey] = React.useState<string>()
  const surfaceRef = React.useRef<HTMLDivElement>(null)
  const returnFocusRef = React.useRef<HTMLElement>(null)
  const phoneFocus = React.useRef<string>(null)
  const filterId = React.useId()
  const [wasOpen, setWasOpen] = React.useState(open)
  const completion = externalSearch?.completion
  const completedIndex = completion ? searchNotification.pending.indexOf(completion.requestId) : -1

  // Initialize the draft before mounting the first page and measuring the dialog.
  if (open !== wasOpen) {
    setWasOpen(open)
    setSearchNotification(initialSearchNotification)
    if (open) {
      setKeys(defaultValue?.keys ?? [])
      setConditions(initialConditions())
      setTab("search")
      setPhonePage("start")
      setShowFilters(false)
      setFocusedRowKey(undefined)
      if (defaultSearchValue !== undefined) {
        // ValueHelpDialog.setBasicSearchText seeds the field. The Fiori guideline
        // also applies that basic search as the dialog opens.
        setSearchText(defaultSearchValue)
        setFilterValues({})
        setApplied({ search: defaultSearchValue, filters: {} })
      }
    }
  } else if (open && completion && completedIndex >= 0) {
    // SAP ValueHelpDialog.update reads the count on dataReceived. Here the
    // caller commits the result and its request ID in the same render.
    if (completion.status === "success") {
      setSearchNotification({
        revision: searchNotification.revision + 1,
        pending: searchNotification.pending.slice(completedIndex + 1),
        count: items.length,
      })
    } else {
      setSearchNotification({
        ...searchNotification,
        pending: searchNotification.pending.filter(id => id !== completion.requestId),
      })
    }
  }

  const attachSurface = React.useCallback((node: HTMLDivElement | null) => {
    surfaceRef.current = node
    if (node && portal && !phone) {
      // sap.ui.comp ValueHelpDialog.onAfterRendering fixes the first rendered height.
      node.style.removeProperty("--fiori-vhd-measured-height")
      node.style.setProperty("--fiori-vhd-measured-height", `${node.getBoundingClientRect().height}px`)
    }
    return () => { surfaceRef.current = null }
  }, [phone, portal])

  const navigatePhone = (next: PhonePage, focus: string) => {
    phoneFocus.current = focus
    setPhonePage(next)
  }
  React.useLayoutEffect(() => {
    if (!phoneFocus.current) return
    surfaceRef.current?.querySelector<HTMLElement>(phoneFocus.current)?.focus()
    phoneFocus.current = null
  }, [phonePage])

  const usesExternalRows = !!(onSearch || externalSearch)
  const rows = React.useMemo(() => {
    if (usesExternalRows) return items
    const s = applied.search.trim()
    const searchKeys = [...new Set([...columns, ...filters].map(({ key }) => key))]
    return items.filter(
      (it) =>
        (!s || searchKeys.some((key) => collatorIncludes(it[key] ?? "", s, matchLocale))) &&
        Object.entries(applied.filters).every(([k, v]) => !v.trim() || collatorIncludes(it[k] ?? "", v.trim(), matchLocale))
    )
  }, [items, applied, columns, filters, usesExternalRows, matchLocale])

  // ValueHelpDialog._updateView: the phone starts with navigation rows; the
  // advanced filter page returns to the results after FilterBar fires search.
  const phoneFilters = phone && phonePage === "filters"
  const phoneStart = phone && withConditions && phonePage === "start"
  const phoneConditions = phone && withConditions && phonePage === "conditions"
  const showBack = phoneFilters || (phone && withConditions && !phoneStart)
  const showResults = phone ? !(phoneStart || phoneFilters || phoneConditions) : !withConditions || tab === "search"

  const go = () => {
    const q = { search: searchText, filters: filterValues }
    setApplied(q)
    if (externalSearch) {
      const requestId = Symbol()
      setSearchNotification(previous => ({ ...previous, pending: [...previous.pending, requestId] }))
      externalSearch.onRequest(q, requestId)
    } else if (onSearch) {
      onSearch(q)
    } else {
      setSearchNotification(previous => ({ ...previous, revision: previous.revision + 1 }))
    }
    if (phoneFilters) navigatePhone("search", '[data-vhd-phone-filters]')
  }
  const submitSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return
    // When Go returns from the phone filter page, Enter must not activate
    // the Show Filters button that just received focus.
    e.preventDefault()
    go()
  }
  const tokenText = (key: string) => {
    const it = items.find((i) => i[keyField] === key)
    return descriptionField && it?.[descriptionField] ? `${it[descriptionField]} (${key})` : key
  }
  const filledConditions = conditions.filter(conditionFilled)
  const result = (): ValueHelpResult => ({
    keys,
    conditions: filledConditions,
    items: keys.map((k) => items.find((i) => i[keyField] === k)).filter(Boolean) as ValueHelpItem[],
  })
  const confirm = (r: ValueHelpResult) => {
    onConfirm?.(r)
    setOpen(false)
  }
  const cancel = () => {
    onCancel?.()
    setOpen(false)
  }
  const toggleKey = (k: string) => setKeys((ks) => (ks.includes(k) ? ks.filter((x) => x !== k) : [...ks, k]))
  const choose = (row: ValueHelpItem) => {
    if (multi) toggleKey(row[keyField])
    else confirm({ keys: [row[keyField]], conditions: [], items: [row] })
  }
  const visibleKeys = rows.map((r) => r[keyField])
  const allSelected = visibleKeys.length > 0 && visibleKeys.every((k) => keys.includes(k))
  const someSelected = visibleKeys.some((k) => keys.includes(k))

  // A new portal or filter result set must already have a tab stop on first paint.
  const rowTabStop = focusedRowKey !== undefined && visibleKeys.includes(focusedRowKey) ? focusedRowKey : visibleKeys[0]

  const itemsTitle = countedTitle(t.items, texts?.items, rows.length, t.itemsWithCount, texts?.itemsWithCount)
  const localCount = showResults || searchNotification.revision > 0 ? rows.length : undefined
  const announcedCount = externalSearch ? searchNotification.count : onSearch ? undefined : localCount
  const announcedTitle = announcedCount === rows.length ? itemsTitle : announcedCount === undefined ? "" :
    countedTitle(t.items, texts?.items, announcedCount, t.itemsWithCount, texts?.itemsWithCount)
  const resultsAnnouncement = announcedCount === 0 ? `${announcedTitle}: ${t.noData}` : announcedTitle
  const searchTitle = countedTitle(t.searchAndSelect, texts?.searchAndSelect, keys.length, t.searchAndSelectWithCount, texts?.searchAndSelectWithCount)
  const conditionsTitle = countedTitle(t.defineConditions, texts?.defineConditions, filledConditions.length, t.defineConditionsWithCount, texts?.defineConditionsWithCount)
  const searchField = (
    <Input
      type="search"
      aria-label={t.search}
      placeholder={t.search}
      value={searchText}
      onChange={(e) => setSearchText(e.target.value)}
      onKeyDown={submitSearch}
      wrapperClassName="fiori-vhd__search"
      icon={
        <InputIcon>
          {phone && !phoneFilters
            ? <Button variant="transparent" size="icon" aria-label={t.go} onClick={go}><Icon icon={searchIcon} /></Button>
            : <Icon icon={searchIcon} />}
        </InputIcon>
      }
    />
  )
  const filterFields = (
    <div className="fiori-vhd__filters" data-slot="value-help-filters" id={filterId}>
      {filters.map((f, index) => (
        <FilterBarItem key={f.key} label={f.label} fieldId={`${filterId}-${index}`}>
          <Input
            id={`${filterId}-${index}`}
            value={filterValues[f.key] ?? ""}
            onChange={(e) => setFilterValues((v) => ({ ...v, [f.key]: e.target.value }))}
            onKeyDown={submitSearch}
          />
        </FilterBarItem>
      ))}
    </div>
  )
  const searchPage = phoneFilters ? (
    <div className="fiori-vhd__filter-page">
      {searchField}
      {filterFields}
    </div>
  ) : (
    <div className="fiori-vhd__search-page">
      <div className="fiori-vhd__search-row">
        {searchField}
        <div className="fiori-vhd__search-actions">
          {!phone && <Button variant="emphasized" onClick={go}>{t.go}</Button>}
          {filters.length > 0 && (phone ? (
            <Button variant="transparent" data-vhd-phone-filters="" onClick={() => navigatePhone("filters", '[data-vhd-back]')}>
              {t.showFilters}
            </Button>
          ) : (
            <Button variant="transparent" aria-expanded={showFilters} aria-controls={showFilters ? filterId : undefined} onClick={() => setShowFilters((s) => !s)}>
              {showFilters ? t.hideFilters : t.showFilters}
            </Button>
          ))}
        </div>
      </div>
      {!phone && filters.length > 0 && showFilters && filterFields}
      <h2 className="fiori-vhd__section-title fiori-vhd__items-title">{itemsTitle}</h2>
      <div className="fiori-vhd__table-wrap">
        <table className="fiori-vhd__table" aria-label={itemsTitle} aria-multiselectable={multi || undefined} role="grid">
          <thead>
            <tr>
              {multi && (
                <th className="fiori-vhd__select-cell" scope="col">
                  <Checkbox
                    aria-label={t.selectAll}
                    disabled={rows.length === 0}
                    checked={allSelected ? true : someSelected ? "indeterminate" : false}
                    onCheckedChange={() =>
                      setKeys((ks) => (allSelected ? ks.filter((k) => !visibleKeys.includes(k)) : [...new Set([...ks, ...visibleKeys])]))
                    }
                  />
                </th>
              )}
              {columns.map((c) => (
                <th key={c.key} scope="col">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody
            onKeyDown={(e) => {
              const tr = (e.target as HTMLElement).closest<HTMLElement>("tr[data-row]")
              if (!tr || e.target !== tr) return
              const trs = [...e.currentTarget.querySelectorAll<HTMLElement>("tr[data-row]")]
              const i = trs.indexOf(tr)
              const n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: trs.length - 1 }[e.key]
              if (n !== undefined) {
                e.preventDefault()
                const next = trs[Math.min(Math.max(n, 0), trs.length - 1)]
                next.focus()
                return
              }
              if (e.key === " " || (e.key === "Enter" && !multi)) {
                e.preventDefault()
                choose(rows[i])
              }
            }}
          >
            {rows.map((row) => {
              const k = row[keyField]
              const selected = keys.includes(k)
              return (
                <tr
                  key={k}
                  data-row=""
                  data-selected={multi && selected ? "" : undefined}
                  aria-selected={multi ? selected : undefined}
                  tabIndex={rowTabStop === k ? 0 : -1}
                  onClick={() => choose(row)}
                  onFocus={() => setFocusedRowKey(k)}
                >
                  {multi && (
                    <td className="fiori-vhd__select-cell">
                      <Checkbox
                        checked={selected}
                        tabIndex={-1}
                        aria-label={tokenText(k)}
                        // The row handles the toggle (also for clicks on the box).
                        onClick={(e) => e.preventDefault()}
                      />
                    </td>
                  )}
                  {columns.map((c) => (
                    <td key={c.key}>{row[c.key]}</td>
                  ))}
                </tr>
              )
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + (multi ? 1 : 0)} className="fiori-vhd__no-data">
                  {t.noData}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )

  const conditionsPage = (
    <div className="fiori-vhd__conditions" data-slot="value-help-conditions">
      <h2 className="fiori-vhd__section-title">{conditionLabel ?? title}</h2>
      {conditions.map((c, i) => {
        const set = (next: ValueHelpCondition) => setConditions((cs) => cs.map((x, j) => (j === i ? next : x)))
        return (
          <div key={i} className="fiori-vhd__condition" data-slot="value-help-condition">
            <Select
              value={c.operator}
              onValueChange={(op) =>
                set({ operator: op as ConditionOperator, values: op === "BT" ? [c.values[0], c.values[1] ?? ""] : [c.values[0]] })
              }
            >
              <SelectTrigger aria-label={t.operator} wrapperClassName="fiori-vhd__operator">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {operators.map((op) => (
                  <SelectItem key={op} value={op}>
                    {opLabel[op]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="fiori-vhd__condition-values">
              <Input
                aria-label={c.operator === "BT" ? t.from : t.value}
                placeholder={c.operator === "BT" ? t.from : phone ? t.value : undefined}
                value={c.values[0]}
                onChange={(e) => set({ ...c, values: c.operator === "BT" ? [e.target.value, c.values[1] ?? ""] : [e.target.value] })}
                onPaste={(e) => {
                  // P13nConditionPanel's value input duplicates single-value operators for multiline pastes.
                  if (c.operator === "BT") return
                  const pasted = e.clipboardData.getData("text/plain").split(/\r\n|\r|\n/).map(value => value.trim()).filter(Boolean)
                  if (pasted.length < 2) return
                  e.preventDefault()
                  setConditions(cs => [
                    ...cs.slice(0, i + (conditionFilled(c) ? 1 : 0)),
                    ...pasted.map((value): ValueHelpCondition => ({ operator: c.operator, values: [value] })),
                    ...cs.slice(i + 1),
                  ])
                }}
              />
              {c.operator === "BT" && (
                <Input
                  aria-label={t.to}
                  placeholder={t.to}
                  value={c.values[1] ?? ""}
                  onChange={(e) => set({ ...c, values: [c.values[0], e.target.value] })}
                />
              )}
            </div>
            <Button
              variant="transparent"
              size="icon"
              aria-label={t.removeCondition}
              title={t.removeCondition}
              onClick={() => setConditions((cs) => (cs.length === 1 ? [emptyCondition(operators[0])] : cs.filter((_, j) => j !== i)))}
            >
              <Icon icon={decline} />
            </Button>
          </div>
        )
      })}
      <div className="fiori-vhd__add-row">
        <Button onClick={() => setConditions((cs) => [...cs, emptyCondition(operators[0])])}>{t.add}</Button>
      </div>
    </div>
  )

  const tokenCount = keys.length + filledConditions.length
  const selectedTitle = countedTitle(t.selectedItemsAndConditions, texts?.selectedItemsAndConditions, tokenCount, t.selectedItemsAndConditionsWithCount, texts?.selectedItemsAndConditionsWithCount)
  const removeToken = (kind: "key" | "condition", id: string | number) => {
    if (kind === "key") setKeys((ks) => ks.filter((k) => k !== id))
    else setConditions((cs) => {
      const filled = cs.filter(conditionFilled)
      const target = filled[id as number]
      const rest = cs.filter((c) => c !== target)
      return rest.length ? rest : [emptyCondition(operators[0])]
    })
  }
  const tokens = [
    ...keys.map((k) => ({ kind: "key" as const, id: k as string | number, text: tokenText(k) })),
    ...filledConditions.map((c, i) => ({ kind: "condition" as const, id: i as string | number, text: formatCondition(c) })),
  ]

  const focusAfterTokenRemoval = (button: HTMLButtonElement) => {
    const list = button.closest('[role="list"]')
    const index = [...(list?.querySelectorAll<HTMLButtonElement>("button") ?? [])].indexOf(button)
    requestAnimationFrame(() => {
      if (!list?.isConnected) return
      const buttons = list.querySelectorAll<HTMLButtonElement>("button")
      const fallback = tab === "conditions" && !phone
        ? surfaceRef.current?.querySelector<HTMLElement>('[data-slot="value-help-condition"] input')
        : surfaceRef.current?.querySelector<HTMLElement>('[data-vhd-confirm]')
      const next = buttons[Math.min(index, buttons.length - 1)] ?? fallback
      next?.focus()
    })
  }
  const selectedArea = multi && (
    <div className="fiori-vhd__selected" data-slot="value-help-selected">
      <h2 className="fiori-vhd__section-title">{selectedTitle}</h2>
      <div className="fiori-vhd__tokens-row">
        <div
          className="fiori-vhd__tokens"
          role="list"
          aria-label={selectedTitle}
          onKeyDown={(e) => {
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return
            const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")]
            const current = buttons.indexOf(e.target as HTMLButtonElement)
            if (current < 0) return
            // Tokenizer.js uses ItemNavigation, which reverses horizontal movement in RTL.
            const rtl = getComputedStyle(e.currentTarget).direction === "rtl"
            const next = { ArrowLeft: current + (rtl ? 1 : -1), ArrowRight: current + (rtl ? -1 : 1), Home: 0, End: buttons.length - 1 }[e.key]!
            e.preventDefault()
            buttons[Math.min(Math.max(next, 0), buttons.length - 1)]?.focus()
          }}
        >
          {tokens.map((tk) => (
            <div key={`${tk.kind}-${tk.id}`} role="listitem" className="fiori-vhd__token" data-slot="value-help-token">
              <span className="fiori-vhd__token-text">{tk.text}</span>
              <button
                type="button"
                className="fiori-vhd__token-remove"
                aria-label={`${t.removeToken} ${tk.text}`}
                title={t.removeToken}
                onClick={(e) => {
                  if (e.currentTarget === document.activeElement) focusAfterTokenRemoval(e.currentTarget)
                  removeToken(tk.kind, tk.id)
                }}
                onKeyDown={(e) => {
                  if (e.key === "Delete" || e.key === "Backspace") {
                    e.preventDefault()
                    focusAfterTokenRemoval(e.currentTarget)
                    removeToken(tk.kind, tk.id)
                  }
                }}
              >
                <Icon icon={decline} />
              </button>
            </div>
          ))}
        </div>
        <Button
          variant="transparent"
          size="icon"
          aria-label={t.removeAll}
          title={t.removeAll}
          disabled={!tokenCount}
          onClick={() => {
            setKeys([])
            setConditions([emptyCondition(operators[0])])
          }}
        >
          <Icon icon={decline} />
        </Button>
      </div>
    </div>
  )

  const phoneMenu = (
    <ul
      className="fiori-vhd__phone-menu"
      aria-label={title}
      role="list"
      onKeyDown={(e) => {
        // List.js uses vertical ItemNavigation for directional keys.
        if (e.altKey || e.ctrlKey || e.metaKey) return
        const target = { ArrowUp: "search", Home: "search", ArrowDown: "conditions", End: "conditions" }[e.key]
        if (!target) return
        e.preventDefault()
        e.currentTarget.querySelector<HTMLElement>(`[data-vhd-phone-${target}]`)?.focus()
      }}
    >
      <li>
        <Button variant="transparent" className="justify-between font-(family-name:--sapFontFamily) text-(--sapList_TextColor)" data-vhd-phone-search="" onClick={() => navigatePhone("search", '[data-vhd-back]')}>
          {searchTitle}<Icon icon={navigationRightArrow} />
        </Button>
      </li>
      <li>
        <Button variant="transparent" className="justify-between font-(family-name:--sapFontFamily) text-(--sapList_TextColor)" data-vhd-phone-conditions="" onClick={() => navigatePhone("conditions", '[data-vhd-back]')}>
          {conditionsTitle}<Icon icon={navigationRightArrow} />
        </Button>
      </li>
    </ul>
  )
  // ValueHelpDialog._updateDlgTitle/_createHeaderBar use a page title and Back on phone subpages.
  const pageTitle = phoneFilters ? t.showFilters : phoneConditions ? conditionsTitle
    : phone && multi && !phoneStart ? searchTitle : title

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (o) setOpen(true)
        else cancel()
      }}
      modal={portal}
    >
      {children}
      <DialogContent
        ref={attachSurface}
        portal={portal}
        aria-describedby={undefined}
        data-slot="value-help-dialog"
        data-vhd-device={phone ? "phone" : mobileDevice ? "tablet" : "desktop"}
        data-vhd-viewport={portal || undefined}
        className={cn("fiori-vhd", portal && "w-(--fiori-vhd-width) h-(--fiori-vhd-open-height)", phone && "fiori-vhd--phone", !multi && "fiori-vhd--single", className)}
        onOpenAutoFocus={(e) => {
          if (!portal) {
            e.preventDefault()
          } else {
            const active = document.activeElement
            returnFocusRef.current = active instanceof HTMLElement ? active : null
          }
        }}
        onCloseAutoFocus={() => {
          // Callers may open via an input's value-help action instead of DialogTrigger.
          const previous = returnFocusRef.current
          requestAnimationFrame(() => {
            if (previous?.isConnected && document.activeElement === document.body) previous.focus()
          })
        }}
      >
        <DialogHeader>
          {showBack && (
            <Button
              variant="transparent" size="icon" aria-label={t.back} title={t.back} data-vhd-back=""
              onClick={() => phoneFilters
                ? navigatePhone("search", '[data-vhd-phone-filters]')
                : navigatePhone("start", phoneConditions ? '[data-vhd-phone-conditions]' : '[data-vhd-phone-search]')}
            >
              <Icon icon={slimArrowLeft} />
            </Button>
          )}
          <DialogTitle>{pageTitle}</DialogTitle>
        </DialogHeader>
        {/* InvisibleMessage.js/announce replaces identical text. Keep the polite
            region mounted across phone pages and replace its content per search. */}
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          <span key={searchNotification.revision}>{resultsAnnouncement}</span>
        </span>
        <div className="fiori-vhd__main">
          {phoneStart ? phoneMenu : phone ? (
            <div className="fiori-vhd__body">{phoneConditions ? conditionsPage : searchPage}</div>
          ) : withConditions ? (
            <Tabs value={tab} onValueChange={setTab} className="fiori-vhd__tabs">
              <TabsList aria-label={title}>
                <TabsTrigger value="search">{searchTitle}</TabsTrigger>
                <TabsTrigger value="conditions">{conditionsTitle}</TabsTrigger>
              </TabsList>
              <TabsContent value="search" className="p-0">{searchPage}</TabsContent>
              <TabsContent value="conditions" className="p-0">{conditionsPage}</TabsContent>
            </Tabs>
          ) : (
            <div className="fiori-vhd__body">{searchPage}</div>
          )}
          {(!phone || phoneStart || (!withConditions && !phoneFilters)) && selectedArea}
        </div>
        <DialogFooter>
          {phoneFilters ? (
            <Button variant="emphasized" onClick={go}>{t.go}</Button>
          ) : multi && (
            <Button variant="emphasized" data-vhd-confirm="" onClick={() => confirm(result())}>
              {t.ok}
            </Button>
          )}
          <Button variant="transparent" onClick={cancel}>
            {t.cancel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export {
  ValueHelpDialog,
  formatCondition,
  type ValueHelpDialogProps,
  type ValueHelpColumn,
  type ValueHelpItem,
  type ValueHelpCondition,
  type ValueHelpValue,
  type ValueHelpResult,
  type ValueHelpSearchQuery,
  type ValueHelpExternalSearch,
  type ConditionOperator,
  type ValueHelpTexts,
}

// UI5 keys resolved at the existing rendered/announced text owner.
const defaultTextsKeys = {
  searchAndSelectWithCount: "valuehelp.SELECTFROMLIST",
  defineConditionsWithCount: "valuehelp.DEFINECONDITIONS",
  itemsWithCount: "valuehelp.TABLETITLE",
  selectedItemsAndConditionsWithCount: "valuehelp.TOKENIZERTITLE",
  selectedItemsAndConditions: "valuehelp.TOKENIZERTITLENONUMBER",
  defineConditions: "valuehelp.DEFINECONDITIONSNONUMBER",
  search: "filterbar.SEARCH",
  go: "filterbar.GO",
  items: "valuehelp.TABLETITLENONUMBER",
  ok: "valuehelp.OK",
  cancel: "valuehelp.CANCEL",
  add: "p13n.ADD_FILTER_CRITERIA",
  removeToken: "TOKEN_ARIA_DELETE",
  selectAll: "TABLE_SELECT_ALL_TOOLTIP",
  value: "valuehelp.DEFINECONDITIONS_VALUE",
  from: "valuehelp.DEFINECONDITIONS_FROM",
  to: "valuehelp.DEFINECONDITIONS_TO",

  "searchAndSelect": "valuehelp.SELECTFROMLISTNONUMBER",
  "showFilters": "valuehelp.SHOWADVSEARCH",
  "hideFilters": "valuehelp.HIDEADVSEARCH",
  "removeCondition": "CONDITIONPANEL_REMOVE_CONDITION_TOOLTIP",
  "removeAll": "CONDITIONPANEL_REMOVE_ALL",
  "operator": "valuehelp.DEFINECONDITIONS_OPERATORLABEL",
  "noData": "LIST_NO_DATA",
  back: "PAGE_NAVBUTTON_TEXT",
} as const
