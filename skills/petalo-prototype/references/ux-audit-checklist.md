# UX Visual & Fiori Fidelity Audit Checklist

Run this audit after the prototype compiles and before handing it to a designer or stakeholder. Fix every failure instead of papering over it.

## 1. Static guardrail check (automated)

Run the bundled script against the prototype entry and feature folder:

```bash
node <path-to-petalo-prototype-skill>/scripts/check-prototype.mjs src/App.tsx src/prototype
```

Confirm **0 errors** (and resolve or justify every warning):
- Zero Tailwind palette colors (`bg-gray-*`, `bg-white`, `text-slate-*`, etc.) or inline `#hex` colors.
- Zero wrong Tailwind v4 var syntax (`text-(--sapFontSize)` without `(length:...)`, `leading-normal`).
- Zero `focus:ring` overrides that leak focus rings onto mouse clicks.
- Zero hallucinated UI5 / vanilla shadcn APIs (`design="Emphasized"`, `valueState="Error"`, `<Icon name=`, `useToast(`, `DropdownMenu`, `indication01`).
- Zero Fiori Guideline structural violations:
  - No `<ObjectPageSubSection>` wrapping a table without `transparent` (prevents white-background overflow).
  - No 2-line `<ObjectIdentifier>` or bloated `rowHeight > 44` inside `<AnalyticalTable>`.
  - No hand-rolled `bg-(--sapTile_Background)` SaaS stat/KPI cards in List Report or Object Page.
  - No `<Tabs>` spliced inside a List Report table box or `<Tag>` pills replacing `<ObjectAttribute>` in Object Page headers.
- Zero placeholder copy (`Lorem ipsum`, `Item 1`, `Test User`) and at most **one** visible `Button variant="emphasized"` per screen or dialog.

## 2. SAP Fiori Guideline fidelity check (visual screenshot inspection)

Inspect real rendered screenshots (never rely on `tsc` alone):
- **Font & Brand**: verify SAP `72` font loaded (`document.fonts` includes `"72"`) and ShellBar shows the Petalo petal mark (`petalo-mark.svg`) with no unrequested `SideNavigation` rail on single-app List Report / FCL workbenches.
- **List Report purity**: `DynamicPageTitle` holds `VariantManagement` + restrained global actions; `DynamicPageHeader` holds `FilterBar`; immediately below is the Table with zero KPI card strips and zero spliced `<Tabs>` boxes.
- **Grid Table density**: compact single-line rows, plain text attributes (no decorative `<Tag>` pills), right-aligned numeric columns with aligned currency/UoM codes, semantic highlight only on real exceptions.
- **Object Page purity**: `<ObjectPageHeader>` uses `<ObjectAttribute>`, `<ObjectNumber large>`, and `<ObjectStatus large>`; table sections use `<ObjectPageSubSection transparent>` with zero white border overflow and titles inside the table's `<Toolbar>`; structured detail sections use `<Form>` (`FormGroup` + `FormItem`) or official `<Card>`.

## 3. Layout & viewport walk-through

Verify at two desktop widths (`1440×900` and `1024×768`):

| Check | `1440×900` (Standard Desktop) | `1024×768` (Compact Laptop) |
| --- | --- | --- |
| Horizontal overflow | `document.documentElement.scrollWidth <= window.innerWidth` | Same — tables scroll internally without pushing the page sideways |
| Header & footer bounds | `DynamicPage` / `ObjectPage` snaps cleanly on scroll; floating footer never obscures rows | Same — toolbar actions overflow cleanly |
| Stress row legibility | Long description truncates cleanly without overlapping numbers | Same — financial figures remain right-aligned and scannable |
| Overlay positioning | `Select`, `Popover`, `Menu`, `Dialog`, `MessageBox` render unobstructed | Same |

## 4. Theme, density, language & RTL sweep (via UX Review Bar)

Toggle each mode and inspect visually:
- **Language (`EN` default ↔ secondary locale)**: default loads cleanly in English with zero stray untranslated strings; switching locale updates both Petalo built-ins (`Go`, `Adapt Filters`, dialog actions) and domain copy.
- **Evening Horizon (`sap_horizon_dark`)**: portalled dialogs, menus, and popovers inherit dark surface tokens with zero white boxes.
- **High Contrast Black (`sap_horizon_hcb`)**: borders, focus rings, and semantic indicators remain unmistakably distinct.
- **Compact / Cozy & RTL (`dir="rtl"`)**: spacing tightens cleanly without text clipping and logical spacing mirrors properly.

## 5. Core interaction smoke path

Execute the primary end-to-end user task:
1. **Views & Filter**: switch Page Variants (`My Views`), adjust filters, click **Go**, confirm row count and dynamic columns update.
2. **Drill-down & Return**: open detail (`ObjectPage` / FCL columns), trace nested details, toggle full screen / close cleanly.
3. **Actions, Validation & Guards**: trigger form validation (`valueState="negative"`), submit real state change (`<Toast>` / inline `MessageStrip`), and trigger a destructive `MessageBox` guard.
4. **All 5 Review Bar states**: cycle through `Empty`, `No Results`, `Error`, `Read-Only`, and back to `Default` with zero console errors.
