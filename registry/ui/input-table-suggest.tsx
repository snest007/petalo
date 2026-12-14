// Portions derived from SAP's UI5 projects, © SAP SE or an SAP affiliate company
// and UI5 contributors, licensed under Apache-2.0. Modified by petalo for React.
// SPDX-License-Identifier: Apache-2.0

"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Icon } from "@/components/ui/icon"
import { Input, useValueStateTexts, valueStateIcons, type InputProps, type InputTexts } from "@/components/ui/input"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"
import { collatorIncludes, useFioriLocale, useFioriTexts } from "@/lib/fiori-locale"
import { useIsPhone } from "@/lib/use-is-phone"
import { cn } from "@/lib/utils"

const defaults = {
  tableRole: "Responsive Table", // OpenUI5 TABLE_ROLE_DESCRIPTION
  popin: "Row Popin", // OpenUI5 TABLE_COLUMNHEADER_POPIN
  colon: ":", // OpenUI5 TABLE_POPIN_LABEL_COLON
  title: "All Items", // UI5 INPUT_SUGGESTIONS_TITLE
  ok: "OK", // UI5 INPUT_SUGGESTIONS_OK_BUTTON
  cancel: "Cancel", // UI5 INPUT_SUGGESTIONS_CANCEL_BUTTON
  description: "Suggestions Available", // UI5 INPUT_SUGGESTIONS
  popupLabel: "Available Values", // UI5 INPUT_AVALIABLE_VALUES
  oneHit: "1 result available", // UI5 INPUT_SUGGESTIONS_ONE_HIT
  moreHits: (count: number) => `${count} results are available`, // UI5 INPUT_SUGGESTIONS_MORE_HITS
  noHit: "No results", // UI5 INPUT_SUGGESTIONS_NO_HIT
  expanded: "Expanded", // UI5 INPUT_SUGGESTIONS_EXPANDED
  collapsed: "Collapsed", // UI5 INPUT_SUGGESTIONS_COLLAPSED
  position: (position: number, count: number) => `${position} of ${count}`, // UI5 TABLE_ROW_POSITION
  selected: "Selected", // UI5 TABLE_ROW_SELECTED
}
const textKeys = {
  tableRole: "TABLE_ROLE_DESCRIPTION",
  popin: "TABLE_COLUMNHEADER_POPIN",
  colon: "TABLE_POPIN_LABEL_COLON",
  title: "INPUT_SUGGESTIONS_TITLE",
  ok: "INPUT_SUGGESTIONS_OK_BUTTON",
  cancel: "INPUT_SUGGESTIONS_CANCEL_BUTTON",
  description: "INPUT_SUGGESTIONS",
  popupLabel: "INPUT_AVALIABLE_VALUES",
  oneHit: "INPUT_SUGGESTIONS_ONE_HIT",
  moreHits: "INPUT_SUGGESTIONS_MORE_HITS",
  noHit: "INPUT_SUGGESTIONS_NO_HIT",
  expanded: "INPUT_SUGGESTIONS_EXPANDED",
  collapsed: "INPUT_SUGGESTIONS_COLLAPSED",
  position: "TABLE_ROW_POSITION",
  selected: "TABLE_ROW_SELECTED",
} as const

type InputTableSuggestTexts = typeof defaults & InputTexts
type InputTableSuggestSlot = "root" | "field" | "input" | "message" | "popup" | "grid" | "header" | "column" | "row" | "cell" | "popinLabel" | "phoneHeader" | "phoneInput" | "phoneFooter"
type InputTableSuggestColumn = {
  id: string
  header: string
  align?: "start" | "center" | "end"
  /** Move this column's label and value below the row when the popup is narrower than this CSS pixel width. */
  popInAt?: number
}
type InputTableSuggestRow = {
  /** Business identity. Keys must be unique, including when two rows share a value. */
  key: string
  /** Display value written to the field on selection. */
  value: string
  cells: Readonly<Record<string, string>>
}
type InputTableSuggestSelectionDetail = {
  row: InputTableSuggestRow | null
  source: "keyboard" | "pointer" | "input" | "reset" | "cancel"
  value: string
}
type OwnedInputProp = "children" | "value" | "defaultValue" | "type" | "classNames" | "wrapperClassName" | "texts" |
  "showSuggestions" | "filter" | "open" | "defaultOpen" | "onOpenChange" | "onValueChange" | "onSelectionChange" |
  "onSuggestionItemPreview" | "onTypeAhead" | "role" | "aria-controls" | "aria-haspopup" | "aria-autocomplete" |
  "aria-expanded" | "aria-activedescendant" | "aria-hidden" | "tabIndex" | "aria-owns"
type InputTableSuggestProps = Omit<InputProps, OwnedInputProp> & {
  columns: readonly InputTableSuggestColumn[]
  rows: readonly InputTableSuggestRow[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  selectedKey?: string | null
  defaultSelectedKey?: string | null
  onSelectedKeyChange?: (key: string | null, detail: InputTableSuggestSelectionDetail) => void
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Disable completing a typed prefix with the matching row's display value. */
  noTypeahead?: boolean
  /** With filterSuggestions=false, the caller supplies the available rows. */
  filterSuggestions?: boolean
  /** Experimental: styles the owned hosts. Root className targets the field and popup anchor. */
  classNames?: Partial<Record<InputTableSuggestSlot, string>>
  texts?: Partial<InputTableSuggestTexts>
}

declare const process: { env: { NODE_ENV?: string } }
const ownedAria = ["role", "aria-controls", "aria-haspopup", "aria-autocomplete", "aria-expanded", "aria-activedescendant", "aria-hidden", "tabIndex", "aria-owns"] as const

// OpenUI5 Input.js:fnTabularFilter accepts a word prefix from any cell, including IDs.
function matches(row: InputTableSuggestRow, columns: readonly InputTableSuggestColumn[], query: string, locale: string) {
  return columns.some(({ id }) => (row.cells[id] ?? "").split(/\s+/).some((_, index, words) =>
    collatorIncludes(words.slice(index).join(" "), query, locale, true)
  ))
}

/**
 * @accessibility aria-label, aria-labelledby, aria-description and aria-describedby reach the native text input.
 * The component owns the popup relationship, current row, and grid semantics. A forwarded ref targets the input.
 * Native name and form props submit display text. Use selectedKey for the committed business identity.
 */
function InputTableSuggest({
  columns, rows, className, classNames, texts: overrides, locale: localeProp, dir,
  value: controlledValue, defaultValue, onValueChange, selectedKey: controlledKey, defaultSelectedKey,
  onSelectedKeyChange, open: controlledOpen, defaultOpen = false, onOpenChange, noTypeahead = false,
  filterSuggestions = true, disabled, readOnly, valueState = "none", valueStateMessage, ref,
  onChange, onBlur, onFocus, onKeyDown, onCompositionEnd, onClick, "aria-describedby": describedBy,
  ...props
}: InputTableSuggestProps) {
  for (const attribute of ownedAria) {
    if (process.env.NODE_ENV !== "production" && attribute in props) {
      console.warn("InputTableSuggest: ignored input ownership prop", attribute)
    }
    delete (props as Record<string, unknown>)[attribute]
  }
  const { locale, dir: localeDir, localized, hasProvider } = useFioriLocale(localeProp)
  const direction = dir ?? (hasProvider || localized ? localeDir : undefined)
  const texts = useFioriTexts(defaults, textKeys, overrides, localeProp)
  const valueTexts = useValueStateTexts(overrides)
  const id = React.useId()
  const [input, setInput] = React.useState<HTMLInputElement | null>(null)
  const gridRef = React.useRef<HTMLDivElement>(null)
  const phone = useIsPhone()
  const phoneInput = React.useRef<HTMLInputElement>(null)
  const [fieldLabel, setFieldLabel] = React.useState("")
  const selection = React.useRef<[number, number] | null>(null)
  const initialValue = defaultValue ?? rows.find(row => row.key === defaultSelectedKey)?.value ?? ""
  const [localValue, setLocalValue] = React.useState(initialValue)
  const [localKey, setLocalKey] = React.useState(defaultSelectedKey ?? null)
  const [localOpen, setLocalOpen] = React.useState(defaultOpen)
  const [previewKey, setPreviewKey] = React.useState<string | null>(null)
  const [completionKey, setCompletionKey] = React.useState<string | null>(null)
  const [popupWidth, setPopupWidth] = React.useState<number | null>(null)
  const [announcement, setAnnouncement] = React.useState("")
  const value = controlledValue ?? localValue
  const selectedKey = controlledKey === undefined ? localKey : controlledKey
  const phoneEntry = React.useRef({ value, key: selectedKey })
  const requestedOpen = controlledOpen ?? localOpen
  const enabled = !disabled && !readOnly && columns.length > 0
  const available = filterSuggestions && value ? rows.filter(row => matches(row, columns, value, locale)) : rows
  const hasResults = available.length > 0 && (!phone || !!value)
  const open = enabled && requestedOpen && (phone || hasResults)
  const activeIndex = open ? available.findIndex(row => row.key === (previewKey ?? completionKey)) : -1
  const activeRow = available[activeIndex]
  const display = !activeRow ? value : activeRow.key === previewKey
    ? activeRow.value : value + activeRow.value.slice(value.length)
  const popupId = `${id}-suggestions`
  const rowId = (index: number) => `${id}-row-${index}`
  const message = valueState === "none" ? null : valueStateMessage === undefined ? valueTexts[valueState] : valueStateMessage
  const ariaDescription = [describedBy, enabled && `${id}-hint`, open && message != null && `${id}-message`].filter(Boolean).join(" ") || undefined
  const visibleColumns = columns.filter((column, index) => index === 0 || column.popInAt === undefined
    || popupWidth === null || popupWidth >= column.popInAt)
  const popins = columns.filter(column => !visibleColumns.includes(column))
  const hasPopins = popins.length > 0
  const resultsText = available.length === 0 ? texts.noHit : available.length === 1 ? texts.oneHit : texts.moreHits(available.length)

  const bindInput = React.useCallback((node: HTMLInputElement | null) => {
    setInput(node)
    if (typeof ref === "function") return ref(node)
    if (ref) ref.current = node
  }, [ref])

  React.useLayoutEffect(() => {
    if (!open || !hasResults || !gridRef.current) return
    const observer = new ResizeObserver(([entry]) => setPopupWidth(entry.contentRect.width))
    observer.observe(gridRef.current)
    return () => observer.disconnect()
  }, [open, hasResults])

  React.useLayoutEffect(() => {
    if (selection.current) (phone && open ? phoneInput.current : input)?.setSelectionRange(...selection.current)
    selection.current = null
  })

  function changeOpen(next: boolean) {
    if (controlledOpen === undefined) setLocalOpen(next)
    if (next !== requestedOpen) onOpenChange?.(next)
  }

  function updateValue(next: string) {
    if (controlledValue === undefined) setLocalValue(next)
    if (next !== value) onValueChange?.(next)
  }

  function updateKey(row: InputTableSuggestRow | null, source: InputTableSuggestSelectionDetail["source"], next: string) {
    const key = row?.key ?? null
    if (controlledKey === undefined) setLocalKey(key)
    if (key !== selectedKey) onSelectedKeyChange?.(key, { row, source, value: next })
  }

  function resetPreview() {
    setPreviewKey(null)
    setCompletionKey(null)
    setAnnouncement("")
  }

  function dismiss() {
    resetPreview()
    changeOpen(false)
  }

  React.useEffect(() => {
    const form = input?.form
    if (!form) return
    function reset(event: Event) {
      queueMicrotask(() => {
        if (event.defaultPrevented) return
        const row = rows.find(candidate => candidate.key === defaultSelectedKey) ?? null
        updateValue(initialValue)
        updateKey(row, "reset", initialValue)
        dismiss()
      })
    }
    form.addEventListener("reset", reset)
    return () => form.removeEventListener("reset", reset)
  })

  // InputTableSuggest._input/_handleTabularTypeAhead keep the typed prefix until selection.
  function edit(next: string, field: HTMLInputElement, complete: boolean) {
    const matching = filterSuggestions && next ? rows.filter(row => matches(row, columns, next, locale)) : rows
    const first = next && complete && !noTypeahead && field.selectionEnd === next.length &&
      !/Android/.test(field.ownerDocument.defaultView?.navigator.userAgent ?? "")
      ? matching.find(row => row.value.toLocaleLowerCase(locale).startsWith(next.toLocaleLowerCase(locale)))
      : undefined
    resetPreview()
    updateValue(next)
    updateKey(null, "input", next)
    if (first) {
      setCompletionKey(first.key)
      selection.current = [next.length, first.value.length]
    }
    if (!phone) changeOpen(!!next && matching.length > 0)
  }

  function preview(index: number) {
    const row = available[index]
    if (!row) return
    setCompletionKey(null)
    setPreviewKey(row.key)
    // InputTableSuggest._announceSelectedRow includes column names even for pop-in cells.
    setAnnouncement(`${texts.position(index + 1, available.length)}. ${columns.map(column =>
      `${column.header}: ${row.cells[column.id] ?? ""}`).join(", ")}. ${texts.selected}`)
    const prefix = row.value.toLocaleLowerCase(locale).startsWith(value.toLocaleLowerCase(locale)) ? value.length : 0
    selection.current = [prefix, row.value.length]
    input?.ownerDocument.getElementById(rowId(index))?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }

  function accept(row: InputTableSuggestRow, source: "keyboard" | "pointer") {
    updateValue(row.value)
    updateKey(row, source, row.value)
    selection.current = [row.value.length, row.value.length]
    dismiss()
    if (!phone && source === "pointer") input?.focus()
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.nativeEvent.isComposing || !enabled) return
    const { key } = event
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (key === "Escape" && open && !phone) {
      event.preventDefault()
      event.stopPropagation()
      selection.current = [value.length, value.length]
      dismiss()
      return
    }
    if (!open || !hasResults || (phone && key === "Tab")) return
    // InputTableSuggest._navigateRows keeps DOM focus in the text field and clears
    // virtual focus when moving above the first row.
    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault()
      if (key === "ArrowUp" && activeIndex <= 0) {
        selection.current = [value.length, value.length]
        resetPreview()
      } else preview(activeIndex + (key === "ArrowDown" ? 1 : -1))
    } else if (key === "Home" || key === "End" || key === "PageUp" || key === "PageDown") {
      event.preventDefault()
      const from = Math.max(activeIndex, 0)
      const destinations = { Home: 0, End: available.length - 1, PageUp: Math.max(0, from - 10), PageDown: Math.min(available.length - 1, from + 10) }
      preview(destinations[key])
    } else if (key === "Enter" || key === "Tab") {
      const row = activeRow ?? (key === "Enter" ? available.find(item => item.value.toLocaleLowerCase(locale) === value.toLocaleLowerCase(locale)) : undefined)
      if (key === "Enter") event.preventDefault()
      if (row) accept(row, "keyboard")
      else dismiss()
    }
  }

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    onChange?.(event)
    if (event.defaultPrevented || !enabled) return
    const native = event.nativeEvent as InputEvent
    const next = event.currentTarget.value
    if (native.isComposing) {
      resetPreview()
      updateValue(next)
      updateKey(null, "input", next)
      if (!phone) changeOpen(false)
    } else edit(next, event.currentTarget, !/^(delete|history)/.test(native.inputType ?? ""))
  }

  function handleCompositionEnd(event: React.CompositionEvent<HTMLInputElement>) {
    onCompositionEnd?.(event)
    if (!event.defaultPrevented && enabled) edit(event.currentTarget.value, event.currentTarget, true)
  }

  function openPhone(field: HTMLInputElement) {
    phoneEntry.current = { value, key: selectedKey }
    const labelRefs = field.getAttribute("aria-labelledby")?.split(/\s+/).map(id => field.ownerDocument.getElementById(id)?.textContent)
    setFieldLabel(labelRefs?.filter(Boolean).join(" ") || field.getAttribute("aria-label")
      || Array.from(field.labels ?? [], label => label.textContent?.trim()).filter(Boolean).join(" ") || texts.title)
    changeOpen(true)
  }

  // OpenUI5 Input._handleCancel returns the suggestion dialog to the value at entry.
  function cancelPhone() {
    const entry = phoneEntry.current
    updateValue(entry.value)
    updateKey(rows.find(row => row.key === entry.key) ?? null, "cancel", entry.value)
    dismiss()
  }

  const messageHeader = message != null && valueState !== "none" && <div id={`${id}-message`}
    data-slot="input-table-suggest-message" role="status" data-value-state={valueState}
    className={cn("fiori-value-state-message", classNames?.message)}>
    <Icon icon={valueStateIcons[valueState]} />{message}
  </div>

  // OpenUI5 TableRenderer describes auto-popped columns as one additional
  // gridcell per row. Keep the matching column labels paired with each value.
  const body = hasResults && <div
    className={cn("fiori-input-table-suggest__grid", classNames?.grid)} data-slot="input-table-suggest-grid"
    role="grid" aria-label={texts.popupLabel} aria-roledescription={texts.tableRole} aria-multiselectable={false}
    aria-colcount={visibleColumns.length + Number(hasPopins)} aria-rowcount={available.length + 1}
    ref={gridRef} tabIndex={-1} onMouseDown={event => { if (event.target instanceof Element && !event.target.closest("a")) event.preventDefault() }}
    style={{ "--suggest-columns": visibleColumns.length } as React.CSSProperties}
  >
    <div role="rowgroup" className="fiori-input-table-suggest__sticky">
      <div role="row" aria-rowindex={1} tabIndex={-1} data-slot="input-table-suggest-header" className={cn("fiori-input-table-suggest__header", classNames?.header)}>
        {visibleColumns.map((column, index) => <div key={column.id} role="columnheader" aria-colindex={index + 1}
          tabIndex={-1} data-slot="input-table-suggest-column" data-align={column.align}
          className={cn("fiori-input-table-suggest__column", classNames?.column)}>{column.header}</div>)}
        {hasPopins && <div role="columnheader" aria-colindex={visibleColumns.length + 1} data-slot="input-table-suggest-column"
          className={cn("sr-only", classNames?.column)}>{texts.popin}</div>}
      </div>
    </div>
    <div role="rowgroup">
      {available.map((row, index) => {
        const active = activeIndex === index
        const selected = activeRow ? active : selectedKey === row.key
        return <div key={row.key} id={rowId(index)} role="row" aria-rowindex={index + 2} aria-selected={selected} tabIndex={-1}
          data-slot="input-table-suggest-row" data-active={active && previewKey === row.key || undefined}
          data-selected={selected || undefined} data-popin={hasPopins || undefined}
          className={cn("fiori-input-table-suggest__row", classNames?.row)} onClick={() => accept(row, "pointer")}>
          {visibleColumns.map((column, columnIndex) => <div key={column.id} role="gridcell" aria-colindex={columnIndex + 1}
            aria-selected={selected} tabIndex={-1} data-slot="input-table-suggest-cell" data-align={column.align}
            className={cn("fiori-input-table-suggest__cell", classNames?.cell)}>{row.cells[column.id]}</div>)}
          {hasPopins && <div role="gridcell" aria-colindex={visibleColumns.length + 1} aria-selected={selected} tabIndex={-1}
            data-slot="input-table-suggest-cell" data-popin="" className={cn("fiori-input-table-suggest__popin", classNames?.cell)}>
            {popins.map(column => <div key={column.id} className="fiori-input-table-suggest__popin-entry">
              <span data-slot="input-table-suggest-popin-label" className={classNames?.popinLabel}>
                {column.header}<span>{texts.colon}</span>
              </span>
              {" "}<span>{row.cells[column.id]}</span>
            </div>)}
          </div>}
        </div>
      })}
    </div>
  </div>

  return <Popover open={open} onOpenChange={next => { if (!next) dismiss() }}>
    <PopoverAnchor asChild>
      <div data-slot="input-table-suggest" dir={direction} data-open={open || undefined}
        data-preview={open && previewKey !== null || undefined} className={cn("fiori-input-table-suggest", classNames?.root, className)}>
        <Input {...props} ref={bindInput} type="text" disabled={disabled} readOnly={readOnly || (phone && enabled)}
          data-slot="input-table-suggest-input"
          autoComplete={props.autoComplete ?? "off"} value={display} valueState={valueState}
          valueStateMessage={open ? null : valueStateMessage} texts={overrides}
          classNames={{ root: classNames?.field, field: classNames?.input, message: classNames?.message }}
          aria-haspopup={enabled ? "dialog" : undefined} aria-autocomplete={enabled ? "list" : undefined}
          aria-controls={open ? popupId : undefined} aria-activedescendant={!phone && activeRow ? rowId(activeIndex) : undefined}
          aria-describedby={ariaDescription}
          onChange={handleChange} onCompositionEnd={handleCompositionEnd}
          onKeyDown={event => {
            if (phone && enabled && ["Enter", " "].includes(event.key) && !open) {
              onKeyDown?.(event)
              if (!event.defaultPrevented) { event.preventDefault(); openPhone(event.currentTarget) }
            } else handleKeyDown(event)
          }}
          onFocus={onFocus}
          onBlur={event => {
            onBlur?.(event)
            if (!phone && !event.currentTarget.closest('[data-slot="input-table-suggest"]')?.contains(event.relatedTarget)) dismiss()
          }}
          onClick={event => {
            onClick?.(event)
            if (event.defaultPrevented) return
            if (phone && enabled && !open) openPhone(event.currentTarget)
            else if (previewKey !== null) resetPreview()
          }}
        />
        {enabled && <>
          <span className="sr-only" id={`${id}-hint`}>{texts.description}</span>
          <span className="sr-only" role="status" aria-live="polite">{announcement}</span>
          <span className="sr-only" aria-live="polite">{[value && resultsText, open ? texts.expanded : texts.collapsed].filter(Boolean).join(" ")}</span>
        </>}
        {phone && <Dialog open={open} onOpenChange={next => { if (!next) cancelPhone() }}>
          <DialogContent id={popupId} portal={false} dir={direction} aria-label={texts.popupLabel} aria-labelledby={undefined}
            data-slot="input-table-suggest-popup" aria-modal="true" className={cn("fiori-input-table-suggest__phone", classNames?.popup)}
            onOpenAutoFocus={event => { event.preventDefault(); phoneInput.current?.focus() }}
            onCloseAutoFocus={event => { event.preventDefault(); input?.focus() }}
            onInteractOutside={event => event.preventDefault()}>
            <div data-slot="input-table-suggest-phone-header" className={cn("fiori-input-table-suggest__phone-header", classNames?.phoneHeader)}>
              <DialogTitle>{fieldLabel || texts.title}</DialogTitle>
              <Input ref={phoneInput} aria-label={fieldLabel || texts.title} autoComplete="off" type="text"
                data-slot="input-table-suggest-phone-input" className={classNames?.phoneInput}
                aria-autocomplete="list" aria-activedescendant={activeRow ? rowId(activeIndex) : undefined}
                aria-describedby={ariaDescription} placeholder={props.placeholder} maxLength={props.maxLength} inputMode={props.inputMode}
                value={display} onChange={handleChange} onCompositionEnd={handleCompositionEnd} onKeyDown={handleKeyDown} />
            </div>
            {messageHeader}{body}
            <div data-slot="input-table-suggest-phone-footer" className={cn("fiori-input-table-suggest__phone-footer", classNames?.phoneFooter)}>
              <Button variant="emphasized" type="button" onClick={() => activeRow ? accept(activeRow, "pointer") : dismiss()}>{texts.ok}</Button>
              <Button variant="transparent" type="button" onClick={cancelPhone}>{texts.cancel}</Button>
            </div>
          </DialogContent>
        </Dialog>}
        {!phone && open && <PopoverContent id={popupId} portal={false} side="bottom" align="start" hideArrow dir={direction}
          aria-label={texts.popupLabel} className={cn("fiori-input-table-suggest__popup", classNames?.popup)}
          data-slot="input-table-suggest-popup"
          onOpenAutoFocus={event => event.preventDefault()} onCloseAutoFocus={event => event.preventDefault()}
          onEscapeKeyDown={event => {
            event.preventDefault()
            selection.current = [value.length, value.length]
            dismiss()
          }}
          onInteractOutside={event => {
            if (input?.closest('[data-slot="input-table-suggest"]')?.contains(event.target as Node)) event.preventDefault()
          }}>
          {messageHeader}
          {body}
        </PopoverContent>}
      </div>
    </PopoverAnchor>
  </Popover>
}

export { InputTableSuggest, type InputTableSuggestProps, type InputTableSuggestColumn, type InputTableSuggestRow,
  type InputTableSuggestSelectionDetail, type InputTableSuggestSlot, type InputTableSuggestTexts }
