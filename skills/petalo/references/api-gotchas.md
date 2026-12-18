# API Gotchas & Composition Recipes

Petalo mirrors SAP Fiori Horizon visuals and keyboard behaviour, but uses **idiomatic React + shadcn APIs**, not UI5 Web Components attributes and not vanilla shadcn variants. Read this before writing code to avoid the most common type and runtime mistakes.

## Part 1: Top 20 API gotchas

| # | Component | Common wrong guess (UI5 / vanilla shadcn) | Actual petalo API |
| --- | --- | --- | --- |
| 1 | `Icon` | `<Icon name="accept" />` or `<AcceptIcon />` | `import { Icon } from "@/components/ui/icon"` + `import { accept } from "@/lib/fiori-icons"` → `<Icon icon={accept} />`. Reserved JS words are **`deleteIcon`** and **`privateIcon`**. Omit `label` for decorative icons; pass `label="..."` for meaningful standalone icons. |
| 2 | `Button` | `design="Emphasized"` or `variant="outline"` / `variant="ghost"` / `size="sm"` | `variant="default" \| "emphasized" \| "transparent" \| "positive" \| "negative" \| "attention"`, `size="default" \| "icon"`. Supports `asChild` (e.g. `<Button asChild><a href="...">Open</a></Button>`) and `badge={<ButtonBadge ... />}`. |
| 3 | `ValueState` | `"Error" \| "Warning" \| "Success" \| "None"` (PascalCase) | Always lowercase: `"none" \| "negative" \| "critical" \| "positive" \| "information"`. Pass `valueStateMessage="..."` (shown while focused) or `valueStateMessage={null}` to suppress SAP's default text. |
| 4 | `Input` & `InputIcon` | `showValueHelp` prop or `<input>` wrapper breaking native props | Standard `<input>` props (`inputMode`, `readOnly`, `aria-*`) pass directly to the inner `<input>`. Trailing icon uses `icon={<InputIcon><button type="button" aria-label="Open value help" onClick={...}><Icon icon={valueHelp} /></button></InputIcon>}`. Tabular suggestions use the separate `InputTableSuggest` (`columns`, `rows`, `selectedKey`, `onSelectedKeyChange`). |
| 5 | `Select` | `<Select valueState="negative">` or `<Option>` children | Compound parts: `Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem`. Put **`valueState`, `valueStateMessage`, `disabled`, `readOnly` on `<SelectTrigger>`**, not on `<Select>`. Set fixed widths with **`wrapperClassName="w-36"`** (the wrapper defaults to full width). Controlled via `value` + `onValueChange`. |
| 6 | `ComboBox` | `<ComboBoxItem value="de">Germany</ComboBoxItem>` | `<ComboBoxItem text="Germany" additionalText="DE" />` — no `children` and no `value` prop (the `text` is the value). Controlled via `value`, `onValueChange`, `onCommit`, `onSelectionChange`. |
| 7 | `MultiComboBox` | `value={selectedArray}` / `onValueChange={setSelectedArray}` | Selected tokens use **`selectedValues` + `onSelectionChange`** (`defaultSelectedValues` for uncontrolled). `value` / `onValueChange` is the typed filter text. Items use `<MultiComboBoxItem text="Germany" value="DE" />` (no `children`). |
| 8 | `Checkbox` & `RadioGroupItem` | `<CheckBox>` or `<RadioGroupItem value="a">Standard</RadioGroupItem>` | Export is `Checkbox` (lowercase `b`). Both `Checkbox` and `RadioGroupItem` take **`text="..."`** directly as a prop (`RadioGroupItem` omits `children`). |
| 9 | `Switch` | `design="Graphical"` (PascalCase) | `design="textual" \| "graphical"` (lowercase), `textOn`, `textOff`, `checked`, `onCheckedChange`. |
| 10 | `DatePicker` | Expecting `onChange={(e) => ...}` or `Date` object as `value` | `value` is formatted text matching `formatPattern` (default `"medium"`, or LDML like `"yyyy-MM-dd"` / `"dd.MM.yyyy"`). **`onValueChange={(value, date) => ...}`** fires on commit; **`onInput={(value) => ...}`** fires on every keystroke. |
| 11 | `Toast` | `const { toast } = useToast()` or `toast.success("Saved")` | **Declarative component only**: `<Toast open={open} onOpenChange={setOpen} duration={3000} placement="bottom-center">Saved</Toast>`. Placements are kebab-case (`top-start` … `bottom-end`). |
| 12 | `MessageBox` | `type="confirm"` (lowercase) or forgetting `{box}` with `useMessageBox` | **PascalCase exception**: `type="Confirm" \| "Error" \| "Information" \| "Success" \| "Warning"`, `actions={["Delete", "Cancel"]}`, `emphasizedAction="Delete"`. With `const { show, box } = useMessageBox()`, **always render `{box}`** in JSX. |
| 13 | `MessageStrip`, `Tag`, `ObjectStatus` | `state="indication01"` or `variant="destructive"` | `MessageStrip`: `design="information" \| "positive" \| "negative" \| "critical" \| "color-set-1" \| "color-set-2"`. `Tag`: `design="neutral" \| "positive" \| "negative" \| "critical" \| "information" \| "set1" \| "set2"`, `colorScheme={1..10}`, `size="S" \| "L"`. `ObjectStatus`: `text="..."`, `state="none" \| "negative" \| "critical" \| "positive" \| "information" \| "indication1".."indication10"` (no leading zero). |
| 14 | `Dialog`, `Popover`, `Menu` | `DropdownMenu`, or skipping `DialogBody` / `PopoverBody` | `Dialog` uses `DialogHeader`, `DialogTitle`, `DialogBody`, `DialogFooter` (`state` goes on `DialogContent`). `Popover` uses `PopoverHeader`, `PopoverTitle`, `PopoverBody`, `PopoverFooter` (default `side="right"`). Context menus are named `Menu`, `MenuTrigger`, `MenuContent`, `MenuItem` (with `icon={FioriIconData}`, `additionalText`, `onSelect`). |
| 15 | `IllustratedMessage` | `<IllustratedMessage illustration="NoData" design="spot" />` | Import the data module: `import NoData from "@/lib/fiori-illustrations/NoData"` → `<IllustratedMessage illustration={NoData} design="Spot" titleText="..." subtitleText="...">`. `design` is **PascalCase** (`"Auto" \| "Base" \| "Dot" \| "Spot" \| "Dialog" \| "Scene"`). |
| 16 | `Avatar` | `<Avatar>JD</Avatar>` or `size="md"` | `Avatar` omits `children`. Pass `initials="JD"`, `icon={machine}`, or `image="..."`; `size="XS" \| "S" \| "M" \| "L" \| "XL"`, `shape="circle" \| "square"`. |
| 17 | `Form` | React Hook Form `<FormField>` / `<FormControl>` pattern | Fiori responsive layout grid: `<Form layout="S1 M1 L2 XL3" labelSpan="S12 M4 L4 XL4">` with `<FormGroup headerText="...">` and `<FormItem label={<Label showColon htmlFor={id}>Name</Label>}><Input id={id} /></FormItem>`. |
| 18 | `DataTable` vs `AnalyticalTable` | Using WCR `accessor: "name"` on `AnalyticalTable` or plain v8 array on `DataTable` | `DataTable` uses TanStack v9 helper: `const col = createDataTableColumnHelper<Row>()` + `col.columns([...])`, `selectionMode="none" \| "single" \| "multi"`, `selectedRows`, `onSelectionChange`, `getRowId`. `AnalyticalTable` uses `AnalyticalTableColumnDef<Row>[]` with **`accessorKey`**, `hAlign="Begin" \| "End" \| "Center"`, `selectionMode="None" \| "Single" \| "Multiple"`, `selectionBehavior="RowSelector"` (keeps checkbox selection separate from `onRowClick`), `rowHeight={52}` when cells hold 2-line `<ObjectIdentifier>`, `visibleRows`, `sorting`, `groupBy`, `columnPinning`. |
| 19 | `DynamicPage`, `ObjectPage`, `FlexibleColumnLayout`, `AppShell` | Placing them inside an unbounded auto-height `<div>`, or keeping `AppShell`'s default padded `<main>` | **Always wrap in a bounded-height flex container** (`h-screen` / `flex-1 min-h-0 h-full`). When hosting `DynamicPage` / `ObjectPage` / `FlexibleColumnLayout` inside `AppShell`, change `AppShell`'s `<main>` to `flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden` (full-bleed, no padding). `ObjectPage` accepts `<DynamicPageTitle>` in `title` and toggles its footer with `showFooter={editing}`. |
| 20 | `SideNavigation`, `Tabs`, `Toolbar`, `useVariantState` | `<SideNavigationItem>Home</SideNavigationItem>`, UI5 `<TabContainer>`, or omitting `key: "standard"` in `useVariantState` | `SideNavigationItem` takes **`text="Home" value="home" icon={home}`** (`children` is for nested `SideNavigationSubItem`). Tabs use shadcn-style `Tabs`, `TabsList`, `TabsTrigger` (`value`, `icon`, `additionalText`, `design`), `TabsContent`. `Toolbar` uses `design="solid" \| "transparent"`, `alignContent="start" \| "end"`, `ToolbarSpacer`, `ToolbarButton` (`variant`, `overflowPriority="neverOverflow"`). **`useVariantState`** requires an entry with `key: "standard"` to supply the baseline `visibleKeys` and localized default view title. |

---

## Part 2: Multi-component wiring recipes

### Recipe A: List Report draft vs applied filters + row selection footer + Toast

Keep draft filter edits (`views.state`) separate from applied results (`applied`) until the user triggers **Go** or selects a saved view:

```tsx
import * as React from "react"
import { Bar } from "@/components/ui/bar"
import { Button } from "@/components/ui/button"
import { DataTable, createDataTableColumnHelper } from "@/components/ui/data-table"
import { DynamicPage, DynamicPageHeader, DynamicPageTitle } from "@/components/ui/dynamic-page"
import { FilterBar, filterSummary, type FilterBarState, type FilterDefinition } from "@/components/ui/filter-bar"
import { Input } from "@/components/ui/input"
import { ObjectStatus } from "@/components/ui/object-status"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Toast } from "@/components/ui/toast"
import { VariantManagement } from "@/components/ui/variant-management"
import { localStorageAdapter, useVariantState, type Variant } from "@/lib/fiori-variants"

type Order = { id: string; supplier: string; status: "positive" | "critical" | "negative"; statusText: string }

const col = createDataTableColumnHelper<Order>()
const columns = col.columns([
  col.accessor("id", { header: "Order", meta: { minWidth: "8rem", importance: 10 } }),
  col.accessor("supplier", { header: "Supplier", meta: { minWidth: "10rem" } }),
  col.accessor("statusText", {
    header: "Status",
    cell: (c) => <ObjectStatus text={c.getValue()} state={c.row.original.status} />,
  }),
])

const filters: FilterDefinition[] = [
  {
    key: "status", label: "Status", group: "general", groupLabel: "General",
    render: ({ id, conditions, onConditionsChange, disabled, valueState, valueStateMessage }) => (
      <Select value={String(conditions[0]?.values[0] ?? "all")} onValueChange={(v) => onConditionsChange(v === "all" ? [] : [{ operator: "EQ", values: [v] }])}>
        <SelectTrigger id={id} aria-label="Status" disabled={disabled} valueState={valueState} valueStateMessage={valueStateMessage}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All</SelectItem>
          <SelectItem value="positive">Approved</SelectItem>
          <SelectItem value="critical">Pending</SelectItem>
        </SelectContent>
      </Select>
    ),
  },
  {
    key: "supplier", label: "Supplier", group: "general", groupLabel: "General",
    render: ({ id, conditions, onConditionsChange, disabled, valueState, valueStateMessage }) => (
      <Input id={id} aria-label="Supplier" disabled={disabled} valueState={valueState} valueStateMessage={valueStateMessage}
        value={String(conditions[0]?.values[0] ?? "")}
        onChange={(e) => onConditionsChange(e.target.value ? [{ operator: "Contains", values: [e.target.value] }] : [])} />
    ),
  },
]

const initialVariants: Variant[] = [{ key: "standard", title: "Standard", state: { values: {}, visibleKeys: ["status", "supplier"], search: "" } }]
const storage = localStorageAdapter("orders-list-variants")

export function OrdersList({ orders }: { orders: Order[] }) {
  const [applied, setApplied] = React.useState({ search: "", status: "all", supplier: "" })
  const [selected, setSelected] = React.useState<string[]>([])
  const [toastOpen, setToastOpen] = React.useState(false)

  const apply = (state: FilterBarState) => {
    setApplied({
      search: state.search,
      status: String(state.values.status?.[0]?.values[0] ?? "all"),
      supplier: String(state.values.supplier?.[0]?.values[0] ?? ""),
    })
    setSelected([])
  }
  const views = useVariantState({ initialVariants, storage, onExecute: apply })
  const rows = orders.filter((o) =>
    (applied.status === "all" || o.status === applied.status) &&
    o.supplier.toLowerCase().includes(applied.supplier.toLowerCase()) &&
    `${o.id} ${o.supplier}`.toLowerCase().includes(applied.search.toLowerCase())
  )
  const active = [applied.search && "Search", applied.status !== "all" && "Status", applied.supplier && "Supplier"].filter(Boolean) as string[]
  const title = (
    <VariantManagement id="orders-variants" items={views.variants} selectedKey={views.selectedKey} defaultKey={views.defaultKey}
      modified={views.modified} level="H1" titleStyle="H3" onClick={(e) => e.stopPropagation()}
      onSelect={({ key }) => views.selectVariant(key)} onSave={views.saveVariant} onManage={views.manageVariants} />
  )

  return (
    <div className="h-screen">
      <DynamicPage showFooter={selected.length > 0}
        title={<DynamicPageTitle heading={title} snappedHeading={title} snappedSubheading={<span>{filterSummary(active)}</span>} />}
        header={
          <DynamicPageHeader accessibleName="Filter Bar">
            <FilterBar className="!p-0 !bg-transparent" showToggle={false} filters={filters}
              state={views.state} onStateChange={views.setState} initialState={views.savedState} onGo={() => apply(views.state)} />
          </DynamicPageHeader>
        }
        footer={
          <Bar design="floating-footer" endContent={
            <>
              <Button variant="emphasized" onClick={() => { setSelected([]); setToastOpen(true) }}>Approve ({selected.length})</Button>
              <Button variant="transparent" onClick={() => setSelected([])}>Cancel</Button>
            </>
          } />
        }>
        <DataTable data={rows} columns={columns} getRowId={(r) => r.id} selectionMode="multi" selectedRows={selected} onSelectionChange={setSelected} stickyHeader />
      </DynamicPage>
      <Toast open={toastOpen} onOpenChange={setToastOpen}>Selected orders approved.</Toast>
    </div>
  )
}
```

### Recipe B: Object Page view/edit toggle + validation + `useMessageBox` discard guard

```tsx
import * as React from "react"
import { Bar } from "@/components/ui/bar"
import { Button } from "@/components/ui/button"
import { DynamicPageTitle } from "@/components/ui/dynamic-page"
import { Form, FormGroup, FormItem } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useMessageBox } from "@/components/ui/message-box"
import { ObjectPage, ObjectPageSection, ObjectPageSubSection } from "@/components/ui/object-page"
import { Text } from "@/components/ui/text"
import { Title } from "@/components/ui/title"
import { Toolbar, ToolbarButton } from "@/components/ui/toolbar"

export function SupplierObjectPage() {
  const [saved, setSaved] = React.useState({ name: "Robotech GmbH", city: "Munich" })
  const [draft, setDraft] = React.useState(saved)
  const [editing, setEditing] = React.useState(false)
  const [submitted, setSubmitted] = React.useState(false)
  const { show, box } = useMessageBox()

  const dirty = draft.name !== saved.name || draft.city !== saved.city
  const nameInvalid = editing && submitted && draft.name.trim().length < 2

  const handleCancel = async () => {
    if (dirty) {
      const action = await show({ type: "Warning", actions: ["Yes", "No"], emphasizedAction: "No", initialFocus: "No", children: "Discard unsaved changes?" })
      if (action !== "Yes") return
    }
    setDraft(saved)
    setEditing(false)
    setSubmitted(false)
  }

  return (
    <div className="h-screen">
      <ObjectPage showFooter={editing}
        title={
          <DynamicPageTitle heading={<Title level="H1">{saved.name}</Title>} snappedHeading={<Title level="H1">{saved.name}</Title>}
            actions={
              <Toolbar aria-label="Object actions" design="transparent">
                {!editing && <ToolbarButton variant="emphasized" overflowPriority="neverOverflow" onClick={() => { setDraft(saved); setEditing(true) }}>Edit</ToolbarButton>}
              </Toolbar>
            } />
        }
        footer={
          <Bar design="floating-footer" endContent={
            <>
              <Button variant="emphasized" onClick={() => {
                setSubmitted(true)
                if (draft.name.trim().length < 2) return
                setSaved(draft); setEditing(false); setSubmitted(false)
              }}>Save</Button>
              <Button variant="transparent" onClick={handleCancel}>Cancel</Button>
            </>
          } />
        }>
        <ObjectPageSection id="general" titleText="General Information">
          <ObjectPageSubSection titleText="Basic Data">
            <Form layout="S1 M2 L2 XL2">
              <FormGroup>
                <FormItem label={<Label showColon required={editing} htmlFor={editing ? "supplier-name" : undefined}>Supplier Name</Label>}>
                  {editing ? (
                    <Input id="supplier-name" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                      valueState={nameInvalid ? "negative" : "none"} valueStateMessage={nameInvalid ? "Enter at least 2 characters." : undefined} />
                  ) : <Text>{saved.name}</Text>}
                </FormItem>
              </FormGroup>
            </Form>
          </ObjectPageSubSection>
        </ObjectPageSection>
      </ObjectPage>
      {box}
    </div>
  )
}
```

### Recipe C: AnalyticalTable with sorting, grouping & pinning

```tsx
import * as React from "react"
import { AnalyticalTable, type AnalyticalTableColumnDef, type GroupingState, type SortingState } from "@/components/ui/analytical-table"

type StockRow = { sku: string; category: string; qty: number }

const columns: AnalyticalTableColumnDef<StockRow>[] = [
  { accessorKey: "sku", header: "SKU", width: 140, sortable: true },
  { accessorKey: "category", header: "Category", width: 160, sortable: true, filterable: true },
  { accessorKey: "qty", header: "On Hand", width: 120, hAlign: "End", sortable: true },
]

export function StockGrid({ data }: { data: StockRow[] }) {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [groupBy, setGroupBy] = React.useState<GroupingState>([])
  const [columnPinning, setColumnPinning] = React.useState<{ start: string[]; end: string[] }>({ start: ["sku"], end: [] })

  return (
    <AnalyticalTable aria-label="Inventory stock" data={data} columns={columns} visibleRows={10} minRows={5}
      enableColumnFreeze sorting={sorting} onSortingChange={setSorting}
      groupBy={groupBy} onGroupByChange={setGroupBy}
      columnPinning={columnPinning} onColumnPinningChange={setColumnPinning} />
  )
}
```

### Recipe D: Multi-page shell with `AppShell`, `SideNavigation`, theme & density toggle

```tsx
import * as React from "react"
import AppShell from "@/components/app-shell"
import { SegmentedButton, SegmentedButtonItem } from "@/components/ui/segmented-button"
import { SideNavigation, SideNavigationItem } from "@/components/ui/side-navigation"
import { home, salesOrder } from "@/lib/fiori-icons"

export function PrototypeShell() {
  const [route, setRoute] = React.useState("orders")
  const [theme, setTheme] = React.useState<"sap_horizon" | "sap_horizon_dark">("sap_horizon")
  const [density, setDensity] = React.useState<"cozy" | "compact">("cozy")

  return (
    <div data-theme={theme} data-density={density === "compact" ? "compact" : undefined} className="h-screen bg-(--sapBackgroundColor) text-(--sapTextColor)">
      <AppShell
        sideNavigation={({ collapsed }) => (
          <div className="h-full">
            <SideNavigation accessibleName="Workspace navigation" collapsed={collapsed} value={route} onValueChange={setRoute}>
              <SideNavigationItem text="Home" value="home" icon={home} />
              <SideNavigationItem text="Orders" value="orders" icon={salesOrder} />
            </SideNavigation>
          </div>
        )}>
        <div className="flex items-center justify-end gap-2 border-b border-(--sapGroup_ContentBorderColor) bg-(--sapToolbar_Background) px-4 py-2">
          <SegmentedButton value={theme} onValueChange={(v) => setTheme(v as typeof theme)} aria-label="Theme">
            <SegmentedButtonItem value="sap_horizon">Morning</SegmentedButtonItem>
            <SegmentedButtonItem value="sap_horizon_dark">Evening</SegmentedButtonItem>
          </SegmentedButton>
          <SegmentedButton value={density} onValueChange={(v) => setDensity(v as typeof density)} aria-label="Density">
            <SegmentedButtonItem value="cozy">Cozy</SegmentedButtonItem>
            <SegmentedButtonItem value="compact">Compact</SegmentedButtonItem>
          </SegmentedButton>
        </div>
        <div className="p-4">{/* Render the active page for `route` */}</div>
      </AppShell>
    </div>
  )
}
```
