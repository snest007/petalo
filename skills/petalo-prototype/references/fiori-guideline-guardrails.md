# SAP Fiori Design Guidelines Guardrails (Zero Invented Chrome)

AI coding agents default to "Tailwind SaaS Dashboard" habits (4 stat cards above tables, colored pill tags in every cell, persistent left sidebars for 1-page apps, hand-rolled rounded cards). Those habits break SAP Fiori Horizon authenticity immediately in a UX design review.

**Follow these non-negotiable Fiori rules on every prototype.** Always inspect Petalo's installed floorplan blocks (`list-report.tsx`, `object-page-floorplan.tsx`, `app-shell.tsx`, `flexible-column-layout-floorplan.tsx`) before writing a screen, and adapt their anatomy instead of inventing custom layouts.

## 1. Typography, Language & Brand Mark

- **Official SAP `72` Font**: install `@petalo/fiori-font` (`fiori-font.css`) during Phase 0 so English copy, bold titles, and tabular financial figures render in SAP's `72` typeface rather than falling back to Arial/Helvetica. (Note SAP's non-Apache font license during production handoff.)
- **Default English + Language Toggle**: default prototypes to **English (`en-US`)** and include a `Language` toggle (`EN` / secondary locale such as `中文`) in `PrototypeReviewBar` driving `<FioriLocaleProvider>` and domain copy, unless the user explicitly locks a single locale.
- **Petalo Petal Mark**: pass the Petalo 4-petal SVG mark (`petalo-mark.svg`) to `<AppShell logoSrc={...}>` or `<ShellBarBranding logo={...}>` instead of keeping generic placeholder rectangles.

## 2. Shell Selection (`ShellBar` vs `SideNavigation`)

- **Single-app analytical, List Report, or FCL workbenches**: use a **clean top `ShellBar` with NO persistent `SideNavigation`** (`<AppShell>` without `sideNavigation`, or `<ShellBar>` directly). Reserve 100% horizontal viewport width for wide ERP tables and FCL columns.
- **Multi-module suites (3+ distinct top-level work areas)**: only then pass `sideNavigation` to `AppShell` (or use `NavigationLayout`). Never create a left navigation rail for 1 main page plus 1 modal/job drawer.

## 3. List Report Anatomy (`DynamicPage` + `FilterBar` + Table)

Mirror `registry/blocks/list-report.tsx` and SAP Fiori Elements:

- **`DynamicPageTitle`**:
  - Left (`heading` / `snappedHeading`): `<VariantManagement>` (`My Views`, with a `"standard"` key default).
  - Right (`actions`): keep minimal — subtle transparent global links/actions (e.g. secondary navigation link + Share `ActionSheet`). Avoid oversized badged buttons in the title.
- **`DynamicPageHeader`**: `<FilterBar showToggle={false} showExpandedSummary={false}>` only (hiding the redundant expanded summary row because `DynamicPageTitle.snappedSubheading` owns the collapsed filter summary per SAP Fiori List Report v1.154). Mark mandatory scoping filters (`Ledger`, `Plant`, `Period`, `Currency Type`) with `required: true`.
- **Between `DynamicPageHeader` and the Table**: **NOTHING** except transient status `<MessageStrip>` banners (error, read-only, or background-job confirmation with link).
  - **FORBIDDEN**: inserting hand-rolled KPI summary cards (`<div className="... bg-(--sapTile_Background)">`) between FilterBar and Table. Fiori List Reports do not have SaaS stat card strips.
- **Multi-perspective stock/category views** (e.g. Standard / General Stock / Sales Order Stock / Project Stock):
  - Prefer **Page Variants (`My Views`)** that preset filters and toggle variant-specific columns (exact SAP S/4HANA Cloud pattern), OR use `DynamicPage`'s `subheader` slot for a top-edge `IconTabBar`.
  - **FORBIDDEN**: splicing `<Tabs>` inside a bordered table card directly above the table toolbar.
- **Table Toolbar**: left = `<Title level="H2" size="H4">` (`Materials (189)`), right = `<ToolbarSpacer />` + compact standard tools (View Settings gear `settings`, Export `Menu` or action button, line-item actions). Do not jam wide inline filter `Select` dropdowns into the table toolbar when View Settings belongs in a dialog.

## 4. Grid Table (`AnalyticalTable`) vs Responsive Table (`DataTable` / `Table`)

- **Grid / Analytical Table (`AnalyticalTable`)** — for wide, high-density financial & analytical datasets:
  - Keep **single-line compact rows** (`rowHeight` default / `32px` compact, never `> 44px`).
  - **FORBIDDEN**: placing 2-line `<ObjectIdentifier>` cells inside `AnalyticalTable`. Render the primary identifier as a single-line `<Link>` (`ID (Description)`, e.g. `FG228 (FIN228, MTO, Fifo)`) or separate atomic columns (`Material`, `Description`).
- **Responsive Table (`Table` / `DataTable`)** — for moderate column counts (≤ 6 columns) and line-item lists where `<ObjectIdentifier>` and `overflowMode="popin"` belong.
- **Zero Gratuitous `<Tag>` Pills in Tables**:
  - Plain attributes (`Plant`, `Period`, `Stock Type`, `Currency`, `UoM`) are plain text, NOT colored `<Tag>` pills.
  - Reserve semantic color strictly for real exceptions or statuses via `<ObjectStatus>` or semantic `<ObjectNumber>` (e.g. red text on threshold-breaching deviations; neutral text on `0.00 %`).
- **ERP Financial Numeral Formatting**:
  - Right-align numbers with clearly separated ISO currency/UoM codes (`3,030.00 EUR`, `100 PC` via `<ObjectNumber>` or aligned number + unit cells) rather than noisy prefixed symbols (`CN¥`).

## 5. Object Page Anatomy (`ObjectPage` + `ObjectPageHeader` + `ObjectPageSection`)

Mirror `registry/blocks/object-page-floorplan.tsx`:

- **Header Facets (`<ObjectPageHeader>`)**:
  - Key-value metadata block: `<ObjectPageHeaderFacet>` (**no `title`**) containing `<ObjectAttribute title="Plant" text="..." />` items. **Do NOT** hand-roll `<div>`/`<span>` stacks or `<Tag>` pills for header attributes.
  - Monetary / KPI facet: `<ObjectPageHeaderFacet title="Actual Value">` containing `<ObjectNumber large emphasized={false} number="12,494,400.00" unit="CNY" />`.
  - Status / Deviation facet: `<ObjectPageHeaderFacet title="Cost Deviation">` containing `<ObjectStatus large state="negative" text="+32.8%" />`.
- **Tables inside `<ObjectPageSubSection>`**:
  - **ALWAYS set `transparent`** (`<ObjectPageSubSection transparent>`) whenever the block contains a `Table`, `DataTable`, or `AnalyticalTable` (or its own bordered card wrapper). Without `transparent`, `.fiori-object-page-subsection__block` paints an extra white box + vertical padding that overflows outside the table border.
  - Omit `titleText` on single-table subsections and let the table's own `<Toolbar>` (`<Title level="H3" size="H5">`) own the heading. Keep `titleText` short (noun phrase, never a full sentence with parentheses).
- **Avoid `popin` Collapse on Wide Financial Tables inside FCL**:
  - In an FCL mid column, wide numeric tables using `Table overflowMode="popin"` collapse trailing monetary columns into multi-line stacks, destroying vertical comparison. Use `AnalyticalTable` (single-line horizontal scroll) or keep columns concise so figures stay aligned in one row.
- **Structured Details & Allocations (Zero Wild Cards)**:
  - Use `<Form layout="S1 M2 L2 XL2">` (`<FormGroup>` + `<FormItem>` + `<Label showColon>` + `<Text>` / `<ObjectNumber>` / `<ProgressIndicator>`) inside a standard (non-transparent) `<ObjectPageSubSection>`, or official `<Card>` with `<CardHeader>` / `<AnalyticalCardHeader>`.
  - **FORBIDDEN**: hand-rolling Tailwind `<div className="rounded-... border bg-(--sapTile_Background) p-4">` cards inside an Object Page.
