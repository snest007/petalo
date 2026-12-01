// Portions derived from SAP's open-source UI5 projects (UI5 Web Components 2.28 / OpenUI5),
// © SAP SE or an SAP affiliate company and UI5 contributors, licensed under Apache-2.0.
// Modified by petalo: ported to React. SPDX-License-Identifier: Apache-2.0

import * as React from "react"
import { getCustomAnnouncement as describeCustomContent, type CustomAccessibilityInfo } from "@/lib/fiori-custom-announcement"
import { createPortal } from "react-dom"
import { useFioriLocale, useFioriTexts } from "@/lib/fiori-locale"

// UI5 2.28 List fastNavigation metadata; UI5Element.onEnterDOM marks this root unless overridden.

import { useFioriDragAndDrop, type FioriMoveHandlers } from "@/lib/fiori-drag-and-drop"

import { accept, decline, edit, slimArrowRight } from "@/lib/fiori-icons"
import { cn } from "@/lib/utils"
import { BusyIndicator } from "@/components/ui/busy-indicator"
import { Button } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import type { FioriIconData } from "@/lib/fiori-icons"

// Mirrors ui5-list / ui5-li / ui5-li-custom / ui5-li-group (Horizon).
// The List owns selection, roving focus (UI5 ItemNavigation: ↑/↓, Home/End, PageUp/PageDown by 10,
// no wrap) and Tab forwarding: Tab from an item (or its last tabbable content) leaves the list,
// Shift+Tab from an item leaves it backwards, re-entering focuses the previously focused item.
// F2 moves focus between an item and its content. Styles: registry/styles/components/list.css.

type ListSelectionMode = "none" | "single" | "singleStart" | "singleEnd" | "singleAuto" | "multiple" | "delete"
type ListItemType = "active" | "inactive" | "inactiveSelectable" | "detail" | "navigation"
type ListItemHighlight = "none" | "negative" | "critical" | "positive" | "information"
type ListSeparators = "all" | "inner" | "none"
type ListGrowing = "none" | "button" | "scroll"
type ListAdditionalTextState = "none" | "negative" | "critical" | "positive" | "information"
type ListAccessibleRole = "list" | "listbox" | "menu" | "tree"

const listSlots = ["root", "container", "scroll", "list", "header", "footer", "empty", "emptyText",
  "busy", "growing", "growingButton", "growingText", "growingBusy"] as const
const itemSlots = ["root", "selection", "deleteButton", "highlight", "content", "detail", "detailButton",
  "navigation", "navigated"] as const
const standardItemSlots = [...itemSlots, "image", "icon", "text", "title", "descriptionRow", "description", "additionalText"] as const
const groupSlots = ["root", "list", "header", "headerContent", "headerTitle", "content"] as const
const groupHeaderSlots = ["root", "content", "title"] as const

type ListSlot = typeof listSlots[number]
type ListCustomItemSlot = typeof itemSlots[number]
type ListStandardItemSlot = typeof standardItemSlots[number]
type ListGroupSlot = typeof groupSlots[number]
type ListGroupHeaderSlot = typeof groupHeaderSlots[number]
type ListClasses<Slot extends string> = Partial<Record<Slot, string>>

declare const process: { env: { NODE_ENV?: string } }

function resolveListClasses<Slot extends string>(part: string, slots: readonly Slot[], classes?: ListClasses<Slot>) {
  const result: ListClasses<Slot> = {}
  if (classes) {
    for (const key of Object.keys(classes) as Slot[]) {
      const value = classes[key]
      if (slots.includes(key) && (typeof value === "string" || value === undefined)) result[key] = value
      else if (process.env.NODE_ENV !== "production") console.warn(`${part}: ignored unsupported classNames.${key}`)
    }
  }
  return result
}

type ListTexts = {
  selected: string; notSelected: string; active: string; customItem: string
  required: string; disabled: string; readonly: string; empty: string
  singleControl: string; multipleControls: string; buttonType: string; linkType: string
  checkboxType?: string; checkboxChecked?: string; checkboxNotChecked?: string; iconImage?: string; iconInteractive?: string
  listDescription: string; groupHeader: string; selectable: string; multiSelectable: string; deletable: string
  checkboxLabel: string; radioLabel: string; loadMore: string; delete: string
  inactive: string; navigation: string; detail: string
  growing?: string
  interactiveDescription?: string
  groups?: (count: number, items: number) => string
  listboxGroups?: (count: number) => string
  groupDescription: (groups: number, items: number) => string
  listboxGroupDescription: (groups: number) => string
}
const defaultListTexts: ListTexts = {
  selected: "Selected", // UI5 LIST_ITEM_SELECTED
  notSelected: "Not Selected", // UI5 LIST_ITEM_NOT_SELECTED
  active: "Is Active", // UI5 LIST_ITEM_ACTIVE
  customItem: "List Item", // UI5 LISTITEMCUSTOM_TYPE_TEXT
  required: "Required", // UI5 ACC_STATE_REQUIRED
  disabled: "Disabled", // UI5 ACC_STATE_DISABLED
  readonly: "Read Only", // UI5 ACC_STATE_READONLY
  empty: "Empty", // UI5 ACC_STATE_EMPTY
  singleControl: "Includes element", // UI5 ACC_STATE_SINGLE_CONTROL
  multipleControls: "Includes elements", // UI5 ACC_STATE_MULTIPLE_CONTROLS
  buttonType: "Button", // UI5 BUTTON_ROLE_DESCRIPTION
  linkType: "Link", // UI5 LINK_ROLE_DESCRIPTION
  checkboxType: "Checkbox", // UI5 CHECKBOX_ARIA_TYPE
  checkboxChecked: "Checked", // UI5 CHECKBOX_CHECKED
  checkboxNotChecked: "Not checked", // UI5 CHECKBOX_NOT_CHECKED
  iconImage: "Image", // UI5 ICON_ARIA_TYPE_IMAGE
  iconInteractive: "Button", // UI5 ICON_ARIA_TYPE_INTERACTIVE
  listDescription: "List with interactive items. To move to the content, press F2.", // UI5 LIST_ROLE_DESCRIPTION
  groupHeader: "Group Header", // UI5 GROUP_HEADER_TEXT
  selectable: "Contains Selectable Items", // UI5 ARIA_LABEL_LIST_SELECTABLE
  multiSelectable: "Contains Multi-Selectable Items", // UI5 ARIA_LABEL_LIST_MULTISELECTABLE
  deletable: "Contains Deletable Items", // UI5 ARIA_LABEL_LIST_DELETABLE
  checkboxLabel: "Multiple Selection Mode", // UI5 ARIA_LABEL_LIST_ITEM_CHECKBOX
  radioLabel: "Item Selection.", // UI5 ARIA_LABEL_LIST_ITEM_RADIO_BUTTON
  loadMore: "More", // UI5 LOAD_MORE_TEXT
  delete: "Delete", // UI5 DELETE
  // UI5 ListItemStandardTemplate.js:listItemContent announces enum values (no i18n key).
  inactive: "Inactive", navigation: "Navigation", detail: "Detail",
  groupDescription: (groups, items) => `contains ${formatListCount(groups)} sub groups with ${formatListCount(items)} items`, // UI5 LIST_ROLE_LIST_GROUP_DESCRIPTION
  listboxGroupDescription: (groups) => `contains ${formatListCount(groups)} sub groups`, // UI5 LIST_ROLE_LISTBOX_GROUP_DESCRIPTION
}
const defaultListTextsKeys = {
  active: "LIST_ITEM_ACTIVE", customItem: "LISTITEMCUSTOM_TYPE_TEXT",
  // CustomAnnouncement.js reads its six ACC_STATE_* strings from the base
  // bundle, which omits them in 2.28.1. Its English fallbacks stay overridable.
  buttonType: "BUTTON_ROLE_DESCRIPTION", linkType: "LINK_ROLE_DESCRIPTION",
  checkboxType: "CHECKBOX_ARIA_TYPE", checkboxChecked: "CHECKBOX_CHECKED", checkboxNotChecked: "CHECKBOX_NOT_CHECKED",
  iconImage: "ICON_ARIA_TYPE_IMAGE", iconInteractive: "ICON_ARIA_TYPE_INTERACTIVE",
  checkboxLabel: "ARIA_LABEL_LIST_ITEM_CHECKBOX", radioLabel: "ARIA_LABEL_LIST_ITEM_RADIO_BUTTON",
  selectable: "ARIA_LABEL_LIST_SELECTABLE", multiSelectable: "ARIA_LABEL_LIST_MULTISELECTABLE",
  deletable: "ARIA_LABEL_LIST_DELETABLE", delete: "DELETE", selected: "LIST_ITEM_SELECTED",
  notSelected: "LIST_ITEM_NOT_SELECTED", loadMore: "LOAD_MORE_TEXT", listDescription: "LIST_ROLE_DESCRIPTION",
  groupDescription: "LIST_ROLE_LIST_GROUP_DESCRIPTION", listboxGroupDescription: "LIST_ROLE_LISTBOX_GROUP_DESCRIPTION",
  groupHeader: "GROUP_HEADER_TEXT",
} as const
function formatListCount(count: number) { return new Intl.NumberFormat(typeof navigator === "undefined" ? "en" : navigator.language).format(count) }

/** Keep the existing List defaults for consumers composing their own items. */
function getCustomAnnouncement(element: Node | null, texts: ListTexts = defaultListTexts, options: { lessDetails?: boolean; rootInfo?: CustomAccessibilityInfo } = {}, root = true) {
  return describeCustomContent(element, texts, options, root)
}

const PAGE_SIZE = 10
const SINGLE_MODES: ListSelectionMode[] = ["single", "singleStart", "singleEnd", "singleAuto"]
const isSingle = (m: ListSelectionMode) => SINGLE_MODES.includes(m)
const TABBABLE =
  'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

type ListCore = {
  rootRef: React.RefObject<HTMLDivElement | null>
  mode: ListSelectionMode
  itemRole: "listitem" | "option" | "treeitem" | "menuitem"
  isSelected: (value: string) => boolean
  /** source "component": the radio / check box was pressed (no item-click). */
  select: (value: string, selected: boolean) => void
  press: (value: string, type: ListItemType) => void
  remove: (value: string) => void
  currentKey: string | null
  setCurrentKey: (key: string) => void
  hasBorder: (key: string) => boolean
  forwardAfter: (e: React.KeyboardEvent) => void
  forwardBefore: () => void
  deleteText: string
  selectedText: string
  notSelectedText: string
  texts?: ListTexts
}

const ListCoreContext = React.createContext<ListCore | null>(null)

function useListCore() {
  const ctx = React.useContext(ListCoreContext)
  if (!ctx) throw new Error("List items must be rendered inside <List> or <Tree>.")
  return ctx
}

/** Items the user navigates among, in DOM order (disabled ones are skipped, as in UI5). */
function navItems(root: HTMLElement | null) {
  if (!root) return []
  return [...root.querySelectorAll<HTMLElement>("[data-nav-key]")].filter(
    (el) => el.closest('[data-slot="list"], [data-slot="tree"]') === root && !el.hasAttribute("data-disabled")
  )
}

/** Tabbable content inside an item's own row (not the item itself, not nested tree items). */
function tabbablesIn(item: HTMLElement) {
  const row = item.querySelector<HTMLElement>(":scope > [data-li-row]") ?? item
  return [...row.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (el) => el !== item && el.closest("[data-nav-key]") === item && !el.closest("[data-li-selection]")
  )
}

type CoreOptions = {
  mode: ListSelectionMode
  itemRole: ListCore["itemRole"]
  separators: ListSeparators
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[], detail: { item: string; selected: boolean }) => void
  onBeforeValueChange?: (detail: { item: string; selected: boolean }) => boolean | void
  onItemClick?: (value: string) => void
  onItemDelete?: (value: string) => void
  deleteText: string
  selectedText: string
  notSelectedText: string
  announceSelection?: (selected: boolean) => void
  growingButtonRef?: React.RefObject<HTMLDivElement | null>
}

/** Shared by List and Tree: selection state, roving tab stop, separators and Tab forwarding. */
function useListCoreValue(opts: CoreOptions) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const beforeRef = React.useRef<HTMLDivElement>(null)
  const afterRef = React.useRef<HTMLDivElement>(null)
  const forwarding = React.useRef(false)
  const [inner, setInner] = React.useState<string[]>(opts.defaultValue ?? [])
  const selected = opts.value ?? inner
  const selectedRef = React.useRef(selected)
  selectedRef.current = selected
  const optsRef = React.useRef(opts)
  optsRef.current = opts
  const [currentKey, setCurrentKey] = React.useState<string | null>(null)
  const [lastKey, setLastKey] = React.useState<string | null>(null)

  // Keep one tab stop: the current item if it still exists, else the first selected item, else the first.
  React.useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const items = navItems(root)
    const keys = items.map((el) => el.dataset.navKey!)
    if (!currentKey || !keys.includes(currentKey)) {
      const sel = items.find((el) => el.hasAttribute("data-selected"))
      const next = sel?.dataset.navKey ?? keys[0] ?? null
      if (next !== currentKey) setCurrentKey(next)
    }
    const all = [...root.querySelectorAll<HTMLElement>("[data-nav-key]")].filter(
      (el) => el.closest('[data-slot="list"], [data-slot="tree"]') === root
    )
    const last = all.at(-1)?.dataset.navKey ?? null
    if (last !== lastKey) setLastKey(last)
  })

  const commit = React.useCallback((next: string[], item: string, isSel: boolean) => {
    // List.js:onSelectionRequested reverts a canceled selection before announcing it.
    if (optsRef.current.onBeforeValueChange?.({ item, selected: isSel }) === false) return
    if (optsRef.current.value === undefined) setInner(next)
    optsRef.current.onValueChange?.(next, { item, selected: isSel })
    // List.js:onSelectionRequested announces only an actual selection change;
    // reselecting Single or toggling to the existing Multiple value returns above.
    optsRef.current.announceSelection?.(isSel)
  }, [])

  const select = React.useCallback(
    (value: string, want: boolean) => {
      const { mode } = optsRef.current
      const cur = selectedRef.current
      if (isSingle(mode)) {
        if (cur.includes(value)) return // UI5 handleSingle: re-selecting is no change
        commit([value], value, true)
      } else if (mode === "multiple") {
        const has = cur.includes(value)
        if (has === want) return
        commit(want ? [...cur, value] : cur.filter((v) => v !== value), value, want)
      }
    },
    [commit]
  )

  const core: ListCore = {
    rootRef,
    mode: opts.mode,
    itemRole: opts.itemRole,
    isSelected: (v) => selected.includes(v),
    select,
    press: (value, type) => {
      if (type !== "inactiveSelectable") optsRef.current.onItemClick?.(value)
      if (optsRef.current.mode !== "delete" && optsRef.current.mode !== "none") select(value, !selectedRef.current.includes(value))
    },
    remove: (value) => optsRef.current.onItemDelete?.(value),
    currentKey,
    setCurrentKey,
    hasBorder: (key) => opts.separators === "all" || (opts.separators === "inner" && key !== lastKey),
    forwardAfter: (e) => {
      const growing = optsRef.current.growingButtonRef?.current
      if (growing) {
        e.preventDefault()
        growing.focus()
        return
      }
      // Focus the end marker without preventing Tab: the browser then moves on past the list.
      forwarding.current = true
      afterRef.current?.focus()
    },
    forwardBefore: () => {
      forwarding.current = true
      beforeRef.current?.focus()
    },
    deleteText: opts.deleteText,
    selectedText: opts.selectedText,
    notSelectedText: opts.notSelectedText,
  }

  const focusCurrent = () => {
    const items = navItems(rootRef.current)
    ;(items.find((el) => el.dataset.navKey === currentKey) ?? items[0])?.focus()
  }
  const focusArea = (which: "before" | "after") => (
    <div
      ref={which === "before" ? beforeRef : afterRef}
      tabIndex={0}
      className="fiori-list__focusarea"
      onFocus={() => {
        if (forwarding.current) {
          forwarding.current = false
          return
        }
        const growing = optsRef.current.growingButtonRef?.current
        if (which === "after" && growing) growing.focus()
        else focusCurrent()
      }}
    />
  )

  return { core, focusArea, focusCurrent }
}

/** Arrow / Home / End / PageUp / PageDown between items (UI5 ItemNavigation, static behaviour). */
function handleNavigationKey(e: React.KeyboardEvent, core: ListCore, opts?: { growingButton?: HTMLElement | null }) {
  const root = core.rootRef.current
  const target = e.target as HTMLElement
  const item = target.closest<HTMLElement>("[data-nav-key]")
  if (!root || !item || e.altKey || e.ctrlKey || e.metaKey) return
  const items = navItems(root)
  const idx = items.indexOf(item)
  if (idx === -1) return
  const onItem = target === item
  if (!onItem) {
    // Focus is on content inside the item: ↑/↓ go to the same content element of the adjacent item.
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return
    const own = tabbablesIn(item)
    const at = own.indexOf(target)
    if (at === -1) return
    const withContent = items.filter((el) => tabbablesIn(el).length > 0)
    const next = withContent[withContent.indexOf(item) + (e.key === "ArrowUp" ? -1 : 1)]
    if (!next) return
    e.preventDefault()
    const f = tabbablesIn(next)
    f[Math.min(at, f.length - 1)].focus()
    return
  }
  const growing = opts?.growingButton
  let next = idx
  switch (e.key) {
    case "ArrowDown":
      if (growing && idx === items.length - 1) {
        e.preventDefault()
        growing.focus()
        return
      }
      next = Math.min(idx + 1, items.length - 1)
      break
    case "ArrowUp":
      next = Math.max(idx - 1, 0)
      break
    case "Home":
      next = 0
      break
    case "End":
      if (growing && idx === items.length - 1) {
        e.preventDefault()
        growing.focus()
        return
      }
      next = items.length - 1
      break
    case "PageUp":
      next = Math.max(idx - PAGE_SIZE, 0)
      break
    case "PageDown":
      next = Math.min(idx + PAGE_SIZE, items.length - 1)
      break
    default:
      return
  }
  e.preventDefault()
  items[next].focus()
}

// ---------------------------------------------------------------------------------------------
// List

/**
 * @accessibility aria-label / aria-labelledby name the internal list/listbox. accessibleRole chooses listitem or option semantics. ListItemCustom preserves owned roles, selection state and roving tabindex; selectedText/notSelectedText and deleteText/detailText name item actions.
 * @accessibility Items form one Tab stop. Up/Down, Home/End and PageUp/Down move items. Enter/Space activates or selects; Delete requests deletion. Tab enters custom controls. F7 remembers the internal focus position on return to the row. Movable items request order changes with Ctrl/Cmd+arrows or Home/End.
 */
type ListProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> & FioriMoveHandlers & {
  /** Experimental style classes for List-owned parts. `className` still applies to the root. */
  classNames?: ListClasses<ListSlot>
  texts?: Partial<ListTexts>
  /** Locale used by the default group-count descriptions. */
  locale?: string
  selectionMode?: ListSelectionMode
  /** Values of the selected items (controlled). Every mode uses an array; single modes hold at most one. */
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[], detail: { item: string; selected: boolean }) => void
  /** Return false to keep the previous selection and suppress its announcement. */
  onBeforeValueChange?: (detail: { item: string; selected: boolean }) => boolean | void
  /** Fired when an item is activated (click, Enter, Space), unless its type is inactive / detail. */
  onItemClick?: (value: string) => void
  /** Delete mode: the item's delete button was pressed (or Delete pressed on the item). */
  onItemDelete?: (value: string) => void
  headerText?: string
  /** Custom header content; replaces `headerText`. */
  header?: React.ReactNode
  footerText?: string
  /** Shown when the list has no items. */
  noDataText?: string
  separators?: ListSeparators
  /** Adds 2rem padding around the list. */
  indent?: boolean
  stickyHeader?: boolean
  growing?: ListGrowing
  growingButtonText?: string
  /** aria-label on the growing button (UI5 accessibilityAttributes.growingButton.name). */
  growingButtonName?: string
  /** aria-description on the growing button (UI5 accessibilityAttributes.growingButton.description). */
  growingButtonDescription?: string
  onLoadMore?: () => void
  loading?: boolean
  loadingDelay?: number
  /** Role on the inner ul; inherited item roles follow UI5 List.js:LIST_ACCESSIBLE_ROLE_TO_ITEM_ROLE. */
  accessibleRole?: ListAccessibleRole
  /** Tooltip of the delete buttons (default "Delete"). */
  deleteText?: string
  /** Screen-reader texts used to announce selection on list items. */
  selectedText?: string
  notSelectedText?: string
}

/** Native aria-label/aria-labelledby apply to the inner ul (UI5 ListTemplate.js).
 * aria-description and resolved aria-describedby text compose its aria-description
 * with the component-owned descriptions (UI5 List.js:ariaDescriptionText).
 */
function List({
  selectionMode = "none",
  value,
  defaultValue,
  onValueChange,
  onBeforeValueChange,
  onItemClick,
  onItemDelete,
  onMoveOver,
  onMove,
  headerText,
  header,
  footerText,
  noDataText,
  separators = "all",
  indent,
  stickyHeader,
  growing = "none",
  growingButtonText: growingButtonTextProp,
  growingButtonName,
  growingButtonDescription,
  onLoadMore,
  loading,
  loadingDelay = 1000,
  accessibleRole = "list",
  deleteText: deleteTextProp,
  selectedText: selectedTextProp,
  notSelectedText: notSelectedTextProp,
  texts: textsProp,
  locale: localeProp,
  className,
  classNames,
  ref,
  children,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-description": ariaDescription,
  "aria-describedby": ariaDescriptionRef,
  onDragStart,
  onDragEnd,
  onDragEnter,
  onDragLeave,
  onDragOver,
  onDrop,
  ...props
}: ListProps) {
  const classes = resolveListClasses("List", listSlots, classNames)
  const { locale } = useFioriLocale(localeProp)
  const defaults = React.useMemo(() => {
    const number = new Intl.NumberFormat(locale)
    return { ...defaultListTexts,
      groupDescription: (groups: number, items: number) => `contains ${number.format(groups)} sub groups with ${number.format(items)} items`,
      listboxGroupDescription: (groups: number) => `contains ${number.format(groups)} sub groups` }
  }, [locale])
  const t = useFioriTexts(defaults, defaultListTextsKeys, {
    ...textsProp, loadMore: growingButtonTextProp ?? textsProp?.loadMore ?? textsProp?.growing,
    delete: deleteTextProp ?? textsProp?.delete, selected: selectedTextProp ?? textsProp?.selected,
    notSelected: notSelectedTextProp ?? textsProp?.notSelected,
    listDescription: textsProp?.listDescription ?? textsProp?.interactiveDescription,
    groupDescription: textsProp?.groupDescription ?? textsProp?.groups,
    listboxGroupDescription: textsProp?.listboxGroupDescription ?? textsProp?.listboxGroups,
  }, localeProp)
  const id = React.useId()
  const [announcement, setAnnouncement] = React.useState({ text: "", sequence: 0 })
  const [announcementTarget, setAnnouncementTarget] = React.useState<HTMLElement | null>(null)
  const announceSelection = (selected: boolean) => setAnnouncement((old) => ({ text: selected ? t.selected : t.notSelected, sequence: old.sequence + 1 }))
  const growingRef = React.useRef<HTMLDivElement>(null)
  const { core, focusArea } = useListCoreValue({
    mode: selectionMode,
    itemRole: accessibleRole === "listbox" ? "option" : accessibleRole === "tree" ? "treeitem" : accessibleRole === "menu" ? "menuitem" : "listitem",
    separators,
    value,
    defaultValue,
    onValueChange,
    onBeforeValueChange,
    onItemClick,
    onItemDelete,
    deleteText: t.delete,
    selectedText: t.selected,
    notSelectedText: t.notSelected,
    announceSelection,
    growingButtonRef: growing === "button" ? growingRef : undefined,
  })
  React.useImperativeHandle(ref, () => core.rootRef.current!, [core.rootRef])
  core.texts = t
  React.useEffect(() => setAnnouncementTarget(core.rootRef.current?.closest<HTMLElement>('[role="dialog"], [role="alertdialog"]') ?? document.body), [])
  React.useEffect(() => {
    if (!announcement.text) return
    // InvisibleMessage.js:announce clears the announcement after 3000 ms.
    const timer = setTimeout(() => setAnnouncement((old) => old.sequence === announcement.sequence ? { ...old, text: "" } : old), 3000)
    return () => clearTimeout(timer)
  }, [announcement])
  const dragAndDrop = useFioriDragAndDrop({
    rootRef: core.rootRef,
    kind: "list",
    // List._dragAndDropHandler uses top-level List.items; grouped children are represented by their group.
    getItems: () => [...(core.rootRef.current?.querySelectorAll<HTMLElement>('[data-slot="list-item"], [data-slot="list-item-group"], [data-slot="list-item-group-header"]') ?? [])].filter((item) => item.closest('[data-slot="list"]') === core.rootRef.current && !item.parentElement?.closest('[data-slot="list-item-group"]')),
    onMoveOver,
    onMove,
    dragHandlers: { onDragStart, onDragEnd, onDragEnter, onDragLeave, onDragOver, onDrop },
  })
  const hasData = React.Children.toArray(children).length > 0
  const [structure, setStructure] = React.useState({ groups: 0, items: 0, interactive: false })
  React.useLayoutEffect(() => {
    const root = core.rootRef.current
    if (!root) return
    const update = () => {
      const groups = [...root.querySelectorAll<HTMLElement>('[data-slot="list-item-group"]')].filter((group) => group.closest('[data-slot="list"]') === root)
      const items = [...root.querySelectorAll<HTMLElement>('[data-slot="list-item"]')].filter((item) => item.closest('[data-slot="list"]') === root)
      // List.js:_hasInteractiveItems / _getDescriptionForGroups inspect slotted
      // content; custom React children retain the same generated descriptions.
      const next = { groups: groups.length, items: groups.reduce((count, group) => count + items.filter((item) => item.closest('[data-slot="list-item-group"]') === group).length, 0),
        interactive: selectionMode === "delete" || items.some((item) => item.dataset.itemType === "detail" || item.hasAttribute("data-custom") && tabbablesIn(item).some((control) => control.checkVisibility())) }
      setStructure((old) => old.groups === next.groups && old.items === next.items && old.interactive === next.interactive ? old : next)
    }
    update()
    const observer = new MutationObserver(update)
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "tabindex", "data-item-type", "data-custom"] })
    return () => observer.disconnect()
  }, [selectionMode, core.rootRef])
  const [referencedDescription, setReferencedDescription] = React.useState("")
  React.useLayoutEffect(() => {
    if (!ariaDescriptionRef) { setReferencedDescription(""); return }
    const root = core.rootRef.current?.getRootNode() as Document | ShadowRoot | undefined
    if (!root) return
    const update = () => setReferencedDescription(ariaDescriptionRef.trim().split(/\s+/).map((target) => root.getElementById(target)?.textContent?.trim()).filter(Boolean).join(" "))
    update()
    const observer = new MutationObserver(update)
    observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["id"] })
    return () => observer.disconnect()
  }, [ariaDescriptionRef, core.rootRef])
  const headerId = `${id}-header`
  const modeId = `${id}-mode`
  const modeText = hasData ? (isSingle(selectionMode) ? t.selectable : selectionMode === "multiple" ? t.multiSelectable : selectionMode === "delete" ? t.deletable : undefined) : undefined
  const contentDescription = accessibleRole === "list" && structure.interactive ? t.listDescription : undefined
  const groupDescription = structure.groups ? accessibleRole === "list" ? t.groupDescription(structure.groups, structure.items) : accessibleRole === "listbox" ? t.listboxGroupDescription(structure.groups) : undefined : undefined
  // List.js:ariaDescriptionText resolves accessibleDescriptionRef before composing
  // the list's owned interactive/group text on ListTemplate.js's ul aria-description.
  const description = [contentDescription, referencedDescription || ariaDescription, groupDescription].filter(Boolean).join(" ") || undefined
  const labelledBy =
    ariaLabelledBy ?? (ariaLabel ? undefined : cn(modeText && modeId, !header && headerText && headerId) || undefined)

  // Scroll growing: load more when the end marker comes into view after the user has scrolled.
  const startRef = React.useRef<HTMLSpanElement>(null)
  const endRef = React.useRef<HTMLSpanElement>(null)
  const onLoadMoreRef = React.useRef(onLoadMore)
  onLoadMoreRef.current = onLoadMore
  React.useEffect(() => {
    if (growing !== "scroll" || !startRef.current || !endRef.current) return
    let startOut = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const start = new IntersectionObserver(([e]) => (startOut = !e.isIntersecting))
    const end = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      clearTimeout(timer)
      timer = setTimeout(() => startOut && onLoadMoreRef.current?.(), 250)
    })
    start.observe(startRef.current)
    end.observe(endRef.current)
    return () => {
      start.disconnect()
      end.disconnect()
      clearTimeout(timer)
    }
  }, [growing])

  const [moreActive, setMoreActive] = React.useState(false)
  const lastContentIndex = React.useRef(0)
  const loadMore = () => onLoadMoreRef.current?.()

  const body = (
    <div data-slot="list-container" className={cn("fiori-list__container", classes.container)}>
      {header}
      {!header && headerText && (
        <header id={headerId} data-slot="list-header" className={cn("fiori-list__header", classes.header)}>
          {headerText}
        </header>
      )}
      <div data-slot="list-scroll" className={cn("fiori-list__scroll", classes.scroll)}>
        <span ref={startRef} aria-hidden className="fiori-list__marker" />
        {hasData && focusArea("before")}
        {modeText && (
          <span id={modeId} className="sr-only">
            {modeText}
          </span>
        )}
        <ul
          role={accessibleRole}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          aria-description={description}
          aria-multiselectable={accessibleRole === "listbox" && selectionMode === "multiple" ? true : undefined}
          data-slot="list-body"
          className={cn("fiori-list__ul", classes.list)}
          onKeyDown={(e) => {
            if (e.defaultPrevented || dragAndDrop.handleKeyDown(e)) return
            // List.js:_handleF7 remembers the last internal focus index across rows.
            if (e.key === "F7" && !(e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)) {
              const target = e.target as HTMLElement
              const item = target.closest<HTMLElement>('[data-slot="list-item"]')
              if (!item || item.closest('[data-slot="list"]') !== core.rootRef.current) return
              const controls = tabbablesIn(item).filter(control => control.checkVisibility() && !control.closest("[inert]"))
              if (!controls.length) return
              e.preventDefault()
              e.stopPropagation()
              if (target === item) {
                lastContentIndex.current = Math.min(lastContentIndex.current, controls.length - 1)
                controls[lastContentIndex.current].focus()
              } else {
                lastContentIndex.current = Math.max(0, controls.indexOf(target))
                item.focus()
              }
            } else handleNavigationKey(e, core, { growingButton: growingRef.current })
          }}
        >
          {children}
          {!hasData && noDataText && (
            <li tabIndex={0} role={core.itemRole} data-slot="list-empty" className={cn("fiori-list__nodata", classes.empty)}>
              <div data-slot="list-empty-text" className={cn("fiori-list__nodata-text", classes.emptyText)}>{noDataText}</div>
            </li>
          )}
        </ul>
        {growing === "button" && (
          <div data-slot="list-growing" className={cn("fiori-list__growing", classes.growing)}>
            <div
              ref={growingRef}
              id={`${id}-growing`}
              role="button"
              tabIndex={0}
              aria-label={growingButtonName}
              aria-labelledby={growingButtonName ? undefined : `${id}-growing-text`}
              aria-describedby={growingButtonDescription ? `${id}-growing-description` : undefined}
              data-active={moreActive ? "" : undefined}
              data-slot="list-growing-button"
              className={cn("fiori-list__growing-inner", classes.growingButton)}
              onClick={loadMore}
              onPointerDown={() => setMoreActive(true)}
              onPointerUp={() => setMoreActive(false)}
              onPointerLeave={() => setMoreActive(false)}
              onKeyDown={(e) => {
                if (e.key === " ") {
                  e.preventDefault()
                  setMoreActive(true)
                } else if (e.key === "Enter") {
                  e.preventDefault()
                  loadMore()
                  setMoreActive(true)
                } else if (e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey)) {
                  e.preventDefault()
                  const items = navItems(core.rootRef.current)
                  if (e.key === "ArrowUp") items.at(-1)?.focus()
                  else (items.find((el) => el.dataset.navKey === core.currentKey) ?? items[0])?.focus()
                }
                // Plain Tab continues past the list (there is no end marker after the growing button).
              }}
              onKeyUp={(e) => {
                if (e.key === " ") loadMore()
                setMoreActive(false)
              }}
            >
              {loading && <BusyIndicator active delay={loadingDelay} size="M" data-list-part="growingBusy" className={cn("fiori-list__growing-busy", classes.growingBusy)} />}
              <span id={`${id}-growing-text`} data-slot="list-growing-text" className={cn("fiori-list__growing-text", classes.growingText)}>
                {t.loadMore}
              </span>
            </div>
            {growingButtonDescription && <span id={`${id}-growing-description`} className="sr-only">{growingButtonDescription}</span>}
          </div>
        )}
        {footerText && <footer data-slot="list-footer" className={cn("fiori-list__footer", classes.footer)}>{footerText}</footer>}
        {hasData && growing !== "button" && focusArea("after")}
        <span ref={endRef} aria-hidden className="fiori-list__marker" />
      </div>
    </div>
  )

  return (
    <ListCoreContext.Provider value={core}>
      <div
        ref={core.rootRef}
        data-slot="list" data-sap-ui-fastnavgroup="true"
        data-selection-mode={selectionMode}
        data-separators={separators}
        data-indent={indent ? "" : undefined}
        data-sticky-header={stickyHeader ? "" : undefined}
        data-growing={growing}
        data-loading={loading ? "" : undefined}
        className={cn("fiori-list", classes.root, className)}
        {...dragAndDrop.handlers}
        {...props}
      >
        {loading && growing !== "button" ? (
          <BusyIndicator active delay={loadingDelay} data-list-part="busy" className={cn("fiori-list__busy", classes.busy)}>
            {body}
          </BusyIndicator>
        ) : (
          body
        )}
        {dragAndDrop.indicator}
      </div>
      {announcementTarget && createPortal(<span data-slot="list-announcement" data-owner={props.id} className="sr-only" role="alert" aria-live="polite" aria-atomic="true"><span key={announcement.sequence}>{announcement.text}</span></span>, announcementTarget)}
    </ListCoreContext.Provider>
  )
}

// ---------------------------------------------------------------------------------------------
// Items

type ItemBehaviourOptions = {
  value?: string
  type: ListItemType
  disabled?: boolean
  onKeyDown?: React.KeyboardEventHandler<HTMLElement>
  onKeyUp?: React.KeyboardEventHandler<HTMLElement>
  onClick?: React.MouseEventHandler<HTMLElement>
  onFocus?: React.FocusEventHandler<HTMLElement>
  onPointerDown?: React.PointerEventHandler<HTMLElement>
}

/** Behaviour shared by every selectable item (list items and tree items). */
function useListItemBehaviour(opts: ItemBehaviourOptions) {
  const core = useListCore()
  const autoId = React.useId()
  const value = opts.value ?? autoId
  const selected = core.isSelected(value)
  const [active, setActive] = React.useState(false)
  const pressable = opts.type === "active" || opts.type === "navigation"
  const inactive = opts.type === "inactive" || opts.type === "detail"
  const actionable = pressable && core.mode !== "delete"

  React.useEffect(() => {
    if (!active) return
    const off = () => setActive(false)
    document.addEventListener("pointerup", off)
    document.addEventListener("keyup", off)
    return () => {
      document.removeEventListener("pointerup", off)
      document.removeEventListener("keyup", off)
    }
  }, [active])

  const press = () => {
    if (opts.disabled || inactive) return
    core.press(value, opts.type)
  }
  // The item's own element: events coming from nested tree items are ignored.
  const own = (e: React.SyntheticEvent<HTMLElement>) => (e.target as HTMLElement).closest("[data-nav-key]") === e.currentTarget
  const contentFocused = (e: React.SyntheticEvent<HTMLElement>) => e.target !== e.currentTarget

  const handlers = {
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      opts.onFocus?.(e)
      if (!own(e)) return
      core.setCurrentKey(value)
      if (contentFocused(e)) setActive(false)
      else if (core.mode === "singleAuto" && opts.type !== "inactiveSelectable" && !opts.disabled) core.select(value, true)
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      opts.onKeyDown?.(e)
      if (e.defaultPrevented || !own(e)) return
      const item = e.currentTarget
      if (e.key === "Tab") {
        if (e.shiftKey) {
          if (!contentFocused(e)) core.forwardBefore()
        } else {
          const t = tabbablesIn(item)
          if (t.length === 0 || t.at(-1) === document.activeElement) core.forwardAfter(e)
        }
        return
      }
      if (e.key === "F2") {
        e.preventDefault()
        if (!contentFocused(e)) tabbablesIn(item)[0]?.focus()
        else item.focus()
        return
      }
      if (contentFocused(e)) return
      if (e.key === " ") e.preventDefault()
      if (e.key === "Enter") {
        e.preventDefault()
        press()
      }
      if ((e.key === " " || e.key === "Enter") && pressable && !opts.disabled) setActive(true)
    },
    onKeyUp: (e: React.KeyboardEvent<HTMLElement>) => {
      opts.onKeyUp?.(e)
      if (!own(e) || contentFocused(e)) return
      if (e.key === " ") press()
      if (e.key === " " || e.key === "Enter") setActive(false)
      if (core.mode === "delete" && e.key === "Delete" && !opts.disabled) core.remove(value)
    },
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      opts.onPointerDown?.(e)
      if (!own(e) || opts.disabled) return
      if (pressable && !(e.target as HTMLElement).closest("button, a, input, select, textarea")) setActive(true)
    },
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      opts.onClick?.(e)
      if (e.defaultPrevented || !own(e)) return
      const t = e.target as HTMLElement
      const interactive = t.closest("button, a, input, select, textarea, [role=button], [data-li-selection]")
      if (interactive && e.currentTarget.contains(interactive)) return
      press()
      if (document.activeElement !== e.currentTarget && !e.currentTarget.contains(document.activeElement)) e.currentTarget.focus()
    },
  }

  return { core, value, selected, active, actionable, inactive, handlers }
}

/** The radio button / check box / delete button UI5 places before or after an item's content. */
function SelectionElement({
  core,
  value,
  selected,
  inactive,
  disabled,
  option = core.itemRole === "option",
  indicatorTexts,
  listClasses,
}: {
  core: ListCore
  value: string
  selected: boolean
  inactive: boolean
  disabled?: boolean
  option?: boolean
  indicatorTexts?: Pick<ListTexts, "checkboxLabel" | "radioLabel">
  listClasses?: ListClasses<"selection" | "deleteButton">
}) {
  const mode = core.mode
  const off = inactive || disabled
  const texts = indicatorTexts ?? core.texts ?? defaultListTexts
  if (isSingle(mode) && mode !== "single" && mode !== "singleAuto") {
    // Drawn like ui5-radio-button but not focusable: the item is the focus stop (UI5 tabindex -1).
    return (
      <span
        // ListItem.js:ariaSelectedText explains why selection is carried on an option
        // rather than exposing a nested interactive radio or checkbox.
        role={option ? undefined : "radio"}
        aria-hidden={option || undefined}
        aria-label={option ? undefined : texts.radioLabel}
        aria-checked={option ? undefined : selected}
        aria-disabled={option ? undefined : off || undefined}
        tabIndex={option ? undefined : -1}
        data-li-selection=""
        data-slot={listClasses ? "list-item-selection" : undefined}
        data-state={selected ? "checked" : "unchecked"}
        data-disabled={off ? "" : undefined}
        className={cn("fiori-radio fiori-li__selection", listClasses?.selection)}
        onKeyDown={option ? undefined : (event) => { if (event.key === " ") event.preventDefault(); if (!off && event.key === "Enter") core.select(value, true) }}
        onKeyUp={option ? undefined : (event) => { if (!off && event.key === " ") core.select(value, true) }}
        onClick={(e) => {
          e.stopPropagation()
          if (!off) {
            if (option) e.currentTarget.closest<HTMLElement>("[data-li-row]")?.focus()
            core.select(value, true)
          }
        }}
      >
        <span className="fiori-radio__inner">
          <svg className="fiori-radio__svg" focusable="false" aria-hidden="true">
            <circle className="fiori-radio__outer" cx="50%" cy="50%" r="50%" />
            <circle className="fiori-radio__dot" cx="50%" cy="50%" />
          </svg>
        </span>
      </span>
    )
  }
  if (mode === "multiple") {
    return (
      <span
        // ListItemTemplate.js:selectionElement supplies the checkbox in a plain list.
        // A listbox option owns the state and the inner indicator is decorative.
        role={option ? undefined : "checkbox"}
        aria-hidden={option || undefined}
        aria-label={option ? undefined : texts.checkboxLabel}
        aria-checked={option ? undefined : selected}
        aria-disabled={option ? undefined : off || undefined}
        aria-required={option ? undefined : false}
        tabIndex={option ? undefined : -1}
        data-li-selection=""
        data-slot={listClasses ? "list-item-selection" : undefined}
        data-state={selected ? "checked" : "unchecked"}
        data-disabled={off ? "" : undefined}
        className={cn("fiori-checkbox fiori-li__selection", listClasses?.selection)}
        // CheckBox.js:_onkeydown toggles Enter, _onkeyup toggles Space.
        onKeyDown={option ? undefined : (event) => { if (event.key === " ") event.preventDefault(); if (!off && event.key === "Enter") core.select(value, !selected) }}
        onKeyUp={option ? undefined : (event) => { if (!off && event.key === " ") core.select(value, !selected) }}
        onClick={(e) => {
          e.stopPropagation()
          if (!off) {
            if (option) e.currentTarget.closest<HTMLElement>("[data-li-row]")?.focus()
            core.select(value, !selected)
          }
        }}
      >
        <span className="fiori-checkbox__inner">
          <Icon icon={accept} className="fiori-checkbox__icon size-(--fiori-checkbox-icon-size)" />
        </span>
      </span>
    )
  }
  if (mode === "delete") {
    return (
      <div data-slot={listClasses ? "list-item-selection" : undefined} className={cn("fiori-li__deletebtn", listClasses?.selection)}>
        <Button
          variant="transparent"
          size="icon"
          // The icon-only UI5 action uses the tooltip as its accessible name.
          title={core.deleteText}
          data-list-part={listClasses ? "deleteButton" : undefined}
          className={listClasses?.deleteButton}
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation()
            core.remove(value)
          }}
        >
          <Icon icon={decline} />
        </Button>
      </div>
    )
  }
  return null
}

type ListItemBaseProps = Omit<React.ComponentProps<"li">, "value" | "type" | "content"> & {
  /** Native aria-* apply to the li: role overrides the inherited role, aria-label
   * maps to UI5 accessibleName, and aria-posinset/aria-setsize map to accessibilityAttributes.
   * Description refs are combined with the component-owned selection description.
   */
  /** Identifies the item for selection, click and delete callbacks. */
  value?: string
  type?: ListItemType
  highlight?: ListItemHighlight
  /** Shows the navigation indicator at the end of the item. */
  navigated?: boolean
  disabled?: boolean
  /** Allows mouse dragging and Ctrl/Cmd+Arrow or Home/End move requests. */
  movable?: boolean
  /** Fired by the edit button of `type="detail"` items. */
  onDetailClick?: () => void
  /** Accessible name of the internal detail-action button; defaults to "Edit". API extension: UI5 ListItemTemplate renders an icon-only detail button without an i18n text key. */
  detailText?: string
}

type ItemRenderOptions = ListItemBaseProps & {
  partClasses: ListClasses<ListCustomItemSlot>
  /** Explicit native-state fixture paint; roles, selection and tabindex remain owned. */
  "data-active"?: string
  /** data-* layout flags for the root (UI5 host attributes). */
  flags: Record<string, string | undefined>
  content: React.ReactNode
  /** Content rendered after `.fiori-li__content` (icon at the end). */
  afterContent?: React.ReactNode
  /** Pads the selection-element side (ui5-li / ui5-li-custom do, tree items don't). */
  padSelection: boolean
  /** Hides the radio / check box (ui5-tree-item-custom hide-selection-element). */
  hideSelectionElement?: boolean
}

function ListItemRoot({
  value: valueProp,
  type = "active",
  highlight = "none",
  navigated,
  disabled,
  movable = false,
  onDetailClick,
  detailText: detailTextProp,
  flags,
  content,
  afterContent,
  padSelection,
  className,
  partClasses: classes,
  onKeyDown,
  onKeyUp,
  onClick,
  onFocus,
  onBlur,
  onPointerDown,
  "aria-label": accessibleName,
  "aria-labelledby": externalNameRef,
  "aria-describedby": externalDescriptionRef,
  "data-active": activeFlag,
  ...props
}: ItemRenderOptions) {
  const { t } = useFioriLocale()
  const detailText = detailTextProp ?? t("UPLOADCOLLECTIONITEM_EDIT_BUTTON_TEXT", "Edit") // UI5 UPLOADCOLLECTIONITEM_EDIT_BUTTON_TEXT

  const { core, value, selected, active, actionable, inactive, handlers } = useListItemBehaviour({
    value: valueProp,
    type,
    disabled,
    onKeyDown,
    onKeyUp,
    onClick,
    onFocus,
    onPointerDown,
  })
  const contentId = React.useId()
  const descId = React.useId()
  const nameId = React.useId()
  const customId = React.useId()
  const [customText, setCustomText] = React.useState("")
  const listTexts = core.texts ?? defaultListTexts
  const custom = flags["data-custom"] !== undefined
  const nameText = [accessibleName, type === "active" && listTexts.active].filter(Boolean).join(" ")
  const mode = core.mode
  // UI5: only Multiple / Single / SingleStart / SingleEnd announce selection (not SingleAuto).
  const ariaSelected = mode === "multiple" || (isSingle(mode) && mode !== "singleAuto") ? selected : undefined
  const effectiveRole = props.role ?? core.itemRole
  const before = mode === "multiple" || mode === "singleStart"
  const after = mode === "singleEnd" || mode === "delete"
  const sel = <SelectionElement core={core} value={value} selected={selected} inactive={inactive} disabled={disabled} option={effectiveRole === "option"} listClasses={classes} />
  return (
    <li
      {...props}
      data-slot="list-item"
      data-item-type={type}
      // UI5 ListItemTemplate uses movable independently of disabled; List._moveItem accepts programmatic focus moves.
      data-movable={movable ? "" : undefined}
      draggable={movable}
      data-nav-key={value}
      data-li-row=""
      data-selected={selected ? "" : undefined}
      data-actionable={actionable && !disabled ? "" : undefined}
      // Preserve the existing native-state fixture flag when spreading other
      // consumer attributes before the component-owned accessibility channels.
      data-active={activeFlag ?? (active && actionable ? "" : undefined)}
      data-has-border={core.hasBorder(value) ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-highlight={highlight !== "none" ? highlight : undefined}
      data-navigated={navigated ? "" : undefined}
      data-mode={mode}
      data-pad-selection={padSelection ? "" : undefined}
      {...flags}
      role={effectiveRole}
      tabIndex={props.tabIndex ?? (disabled ? -1 : core.currentKey === value ? 0 : -1)}
      // ListItem.js:_ariaSelected derives state from mode, and _accInfo uses
      // the effective item role. A caller's valid Option/TreeItem role keeps it.
      aria-selected={effectiveRole === "option" || effectiveRole === "treeitem" ? ariaSelected : undefined}
      aria-disabled={disabled || undefined}
      aria-labelledby={cn(customText && customId, externalNameRef, !custom && !accessibleName && !externalNameRef && contentId, nameId)}
      aria-describedby={cn(externalDescriptionRef, descId)}
      className={cn("fiori-li", classes.root, className)}
      {...handlers}
      onFocus={(event) => {
        handlers.onFocus?.(event)
        // ListItemCustom.js:_onfocusin prepends CustomAnnouncement to the
        // existing labelled-by targets, and _onfocusout clears it again.
        if (custom && !accessibleName && !event.currentTarget.hasAttribute("data-moving")) {
          const content = event.currentTarget.querySelector<HTMLElement>(".fiori-li__content")
          // ListItemCustom.js:accessibilityInfo includes default-slot content and
          // _getDeleteButtonNodes; selection/detail controls are not content nodes.
          const deleteButtons = event.currentTarget.querySelectorAll<HTMLElement>(".fiori-li__deletebtn [data-slot='button']")
          setCustomText(getCustomAnnouncement(event.currentTarget, listTexts, { rootInfo: { type: listTexts.customItem, children: [...(content?.childNodes ?? []), ...deleteButtons] } }))
        }
      }}
      onBlur={(event) => { onBlur?.(event); if (custom && !accessibleName && !event.currentTarget.hasAttribute("data-moving")) setCustomText("") }}
    >
      {before && sel}
      {highlight !== "none" && <div data-slot="list-item-highlight" className={cn("fiori-li__highlight", classes.highlight)} />}
      <div id={contentId} data-slot="list-item-content" className={cn("fiori-li__content", classes.content)}>
        {content}
      </div>
      {afterContent}
      {type === "detail" && (
        <div data-slot="list-item-detail" className={cn("fiori-li__detailbtn", classes.detail)}>
          <Button
            variant="transparent"
            size="icon"
            aria-label={detailText}
            data-list-part="detailButton"
            className={classes.detailButton}
            disabled={disabled}
            onClick={(e) => {
              e.stopPropagation()
              onDetailClick?.()
            }}
          >
            <Icon icon={edit} />
          </Button>
        </div>
      )}
      {type === "navigation" && <Icon icon={slimArrowRight} data-list-part="navigation" className={cn("fiori-li__nav-icon", classes.navigation)} />}
      {navigated && <div data-slot="list-item-navigated" className={cn("fiori-li__navigated", classes.navigated)} />}
      {after && sel}
      <span id={nameId} className="sr-only">{nameText}</span>
      {customText && <span id={customId} hidden>{customText}</span>}
      <span id={descId} className="sr-only">{ariaSelected === undefined ? "" : selected ? core.selectedText : core.notSelectedText}</span>
    </li>
  )
}

type ListItemStandardProps = Omit<ListItemBaseProps, "children"> & {
  /** Experimental style classes for standard item parts. */
  classNames?: ListClasses<ListStandardItemSlot>
  /** Title. `children` is used when omitted. */
  text?: React.ReactNode
  children?: React.ReactNode
  description?: React.ReactNode
  icon?: FioriIconData
  /** Shows `icon` at the end of the item instead of the beginning. */
  iconEnd?: boolean
  additionalText?: React.ReactNode
  additionalTextState?: ListAdditionalTextState
  /** An <Avatar> or <img> shown at the start (UI5 `image` slot). */
  image?: React.ReactNode
}

function renderAdditionalText(text: React.ReactNode, state: ListAdditionalTextState, className?: string, slot?: string) {
  return (
    <span className={cn("fiori-li__additional-text", className)} data-slot={slot} data-state={state !== "none" ? state : undefined}>
      {text}
    </span>
  )
}

function AdditionalText({ text, state }: { text: React.ReactNode; state: ListAdditionalTextState }) {
  return renderAdditionalText(text, state)
}

/** ui5-li */
function ListItemStandard({
  text,
  children,
  description,
  icon,
  iconEnd,
  additionalText,
  additionalTextState = "none",
  image,
  classNames,
  ...props
}: ListItemStandardProps) {
  const classes = resolveListClasses("ListItemStandard", standardItemSlots, classNames)
  const texts = useListCore().texts ?? defaultListTexts
  const title = text ?? children
  const hasTitle = title != null && title !== ""
  const additional = additionalText
    ? renderAdditionalText(additionalText, additionalTextState, classes.additionalText, "list-item-additional-text")
    : null
  return (
    <ListItemRoot
      {...props}
      partClasses={classes}
      padSelection
      flags={{
        "data-description": description ? "" : undefined,
        "data-has-title": hasTitle ? "" : undefined,
        "data-image": image ? "" : undefined,
        "data-icon-end": icon && iconEnd ? "" : undefined,
      }}
      content={
        <>
          {image && <div data-slot="list-item-image" className={cn("fiori-li__image", classes.image)}>{image}</div>}
          {icon && !iconEnd && <Icon icon={icon} data-list-part="icon" className={cn("fiori-li__icon", classes.icon)} />}
          <div data-slot="list-item-text" className={cn("fiori-li__text-wrapper", classes.text)}>
            <span data-slot="list-item-title" className={cn("fiori-li__title", classes.title)}>{title}</span>
            {description && (
              <div data-slot="list-item-description-row" className={cn("fiori-li__description-wrapper", classes.descriptionRow)}>
                <span data-slot="list-item-description" className={cn("fiori-li__desc", classes.description)}>{description}</span>
                {additional}
              </div>
            )}
            {/* ListItemStandardTemplate.js:listItemContent includes the non-active type hint.
             * Separate its text from the title in React's inline DOM as Chromium does
             * when composing the native shadow content's accessible name. */}
            {props.type && props.type !== "active" && props.type !== "inactiveSelectable" && <span className="sr-only"> {texts[props.type]}</span>}
          </div>
          {!description && additional}
        </>
      }
      afterContent={icon && iconEnd ? <Icon icon={icon} data-list-part="icon" className={cn("fiori-li__icon", classes.icon)} /> : undefined}
    />
  )
}

type ListItemCustomProps = ListItemBaseProps & {
  /** Experimental style classes for custom item parts. */
  classNames?: ListClasses<ListCustomItemSlot>
}

/** ui5-li-custom: any content. Tab moves into the content; F2 toggles between item and content. */
function ListItemCustom({ children, classNames, ...props }: ListItemCustomProps) {
  const classes = resolveListClasses("ListItemCustom", itemSlots, classNames)
  return <ListItemRoot {...props} partClasses={classes} padSelection flags={{ "data-custom": "" }} content={children} />
}

type ListItemGroupHeaderProps = Omit<React.ComponentProps<"li">, "value"> & {
  /** Experimental style classes for the group header parts. */
  classNames?: ListClasses<ListGroupHeaderSlot>
  /** Identifies the header for keyboard navigation. */
  value?: string
  /** UI5 accessibleName is appended to the visible title on the header li. Native aria-label overrides it. */
  accessibleName?: string
  texts?: { groupHeader?: string }
}

/** ui5-li-group-header: focusable in the arrow-key order, never selectable. */
function ListItemGroupHeader({ value: valueProp, className, classNames, children, onFocus, accessibleName, ownedGroup, texts, ...props }: ListItemGroupHeaderProps & { ownedGroup?: { id: string; label: string } }) {
  const classes = resolveListClasses("ListItemGroupHeader", groupHeaderSlots, classNames)
  const { t } = useFioriLocale()
  const core = useListCore()
  const autoId = React.useId()
  const key = valueProp ?? autoId
  const titleRef = React.useRef<HTMLSpanElement>(null)
  const [titleText, setTitleText] = React.useState(typeof children === "string" ? children : "")
  React.useLayoutEffect(() => { setTitleText(titleRef.current?.textContent ?? "") }, [children])
  return (
    <li
      data-slot="list-item-group-header"
      data-nav-key={key}
      data-has-border={core.hasBorder(key) ? "" : undefined}
      role={core.itemRole === "option" ? undefined : "listitem"}
      // ListItemGroupHeaderTemplate.js names the visible title plus accessibleName.
      aria-label={[titleText, accessibleName].filter(Boolean).join(" ") || undefined}
      aria-roledescription={texts?.groupHeader ?? core.texts?.groupHeader ?? t("GROUP_HEADER_TEXT", "Group Header")}
      tabIndex={core.currentKey === key ? 0 : -1}
      className={cn("fiori-li-group-header", classes.root, className)}
      onFocus={(e) => {
        onFocus?.(e)
        core.setCurrentKey(key)
      }}
      onKeyDown={(e) => {
        props.onKeyDown?.(e)
        if (e.defaultPrevented || e.key !== "Tab") return
        if (e.shiftKey) core.forwardBefore()
        else core.forwardAfter(e)
      }}
      {...props}
    >
      <div data-slot="list-group-header-content" className={cn("fiori-li-group-header__content", classes.content)}>
        <span ref={titleRef} data-slot="list-group-header-title" className={cn("fiori-li-group-header__title", classes.title)}>{children}</span>
      </div>
      {/* ListItemGroupTemplate.js: the header owns a named sub-list of sibling items. */}
      {ownedGroup && <div role="list" aria-label={ownedGroup.label} aria-owns={ownedGroup.id} />}
    </li>
  )
}

type ListItemGroupProps = Omit<React.ComponentProps<"li">, "value"> & {
  /** Experimental style classes for a generated group and its header. */
  classNames?: ListClasses<ListGroupSlot>
  headerText?: string
  /** Custom header content; replaces `headerText`. */
  header?: React.ReactNode
}

/** ui5-li-group: a header followed by its items. */
function ListItemGroup({ headerText, header, className, classNames, children, ...props }: ListItemGroupProps) {
  const classes = resolveListClasses("ListItemGroup", groupSlots, classNames)
  const core = useListCore()
  const headerId = React.useId()
  const contentId = React.useId()
  const listbox = core.itemRole === "option"
  const hasHeader = !!(header ?? headerText)
  return (
    <li
      data-slot="list-item-group"
      role={listbox ? "group" : "none"}
      aria-labelledby={listbox && hasHeader ? headerId : undefined}
      className={cn("fiori-li-group", classes.root, className)}
      {...props}
    >
      <ul role="none" data-slot="list-group-list" className={cn("fiori-li-group__ul", classes.list)}>
        {hasHeader && <ListItemGroupHeader
          id={headerId}
          classNames={{ root: classes.header, content: classes.headerContent, title: classes.headerTitle }}
          ownedGroup={listbox ? undefined : { id: contentId, label: headerText ?? "" }}
        >{header ?? headerText}</ListItemGroupHeader>}
        <div id={contentId} data-slot="list-group-content" className={classes.content}>{children}</div>
      </ul>
    </li>
  )
}

export {
  List,
  ListItemStandard,
  ListItemStandard as ListItem,
  ListItemCustom,
  ListItemGroup,
  ListItemGroupHeader,
  // Shared with Tree (registry/ui/tree.tsx); not meant for direct use.
  ListCoreContext,
  useListCoreValue,
  useListItemBehaviour,
  handleNavigationKey,
  SelectionElement,
  AdditionalText,
  isSingle,
  navItems,
  type ListProps,
  type ListSlot,
  type ListCustomItemSlot,
  type ListStandardItemSlot,
  type ListGroupSlot,
  type ListGroupHeaderSlot,
  type ListTexts,
  type ListItemStandardProps,
  type ListItemCustomProps,
  type ListItemGroupProps,
  type ListItemGroupHeaderProps,
  type ListSelectionMode,
  type ListItemType,
  type ListItemHighlight,
  type ListSeparators,
  type ListGrowing,
  type ListAdditionalTextState,
  type ListAccessibleRole,
  type ListCore,
  type CustomAccessibilityInfo,
  getCustomAnnouncement,
}
