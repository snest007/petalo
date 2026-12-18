# UX Visual & Interaction Audit Checklist

Run this audit after the prototype compiles and before handing it to a designer or stakeholder. Fix every failure instead of papering over it.

## 1. Static guardrail check (automated)

Run the bundled script against the prototype directory:

```bash
node <path-to-petalo-prototype-skill>/scripts/check-prototype.mjs src/prototype
```

Confirm **0 errors** (and justify or fix any warnings):
- Zero Tailwind palette colors (`bg-gray-*`, `bg-white`, `text-slate-*`, `border-zinc-*`, etc.) or inline `#hex` colors.
- Zero wrong Tailwind v4 var syntax (`text-(--sapFontSize)` without `(length:...)`, `leading-normal`).
- Zero `focus:ring` overrides that leak focus rings onto mouse clicks.
- Zero hallucinated UI5 / vanilla shadcn APIs (`design="Emphasized"`, `valueState="Error"`, `<Icon name=`, `useToast(`, `DropdownMenu`, `indication01`).
- Zero placeholder copy (`Lorem ipsum`, `Item 1`, `Test User`).
- At most **one** `Button variant="emphasized"` per visible screen or dialog.

## 2. Layout & viewport walk-through

Open the running prototype in a browser (headless Playwright screenshot or live preview) at two desktop widths:

| Check | `1440×900` (Standard Desktop) | `1024×768` (Compact Laptop) |
| --- | --- | --- |
| Horizontal overflow | `document.documentElement.scrollWidth <= window.innerWidth` | Same — tables pop-in or scroll internally, never push the whole page sideways |
| Header & footer bounds | `DynamicPage` / `ObjectPage` snaps header cleanly on scroll; floating footer never hides last row | Same — toolbar actions overflow cleanly into `...` menu |
| Stress row legibility | Long / CJK title wraps or truncates cleanly without overlapping status or amounts | Same — right-aligned numbers stay aligned and readable |
| Overlay positioning | `Select`, `Popover`, `Menu`, `Dialog`, `MessageBox` are never clipped by `overflow-hidden` ancestors | Same |

## 3. Theme, density & RTL sweep (via UX Review Bar)

Toggle each mode and inspect visually:
- **Evening Horizon (`sap_horizon_dark`)**: no white boxes, dark-on-dark text, or harsh light borders left behind by hard-coded classes.
- **High Contrast Black (`sap_horizon_hcb`)**: borders, focus rings, and semantic status badges remain unmistakably distinct.
- **Compact (`data-density="compact"`)**: row heights, input heights, and toolbar controls tighten smoothly without clipped text or overlapping icons.
- **RTL (`dir="rtl"`)**: page layout, table alignment, and icons mirror properly (no stuck `pl-*` / `ml-*` / `text-left` classes).

## 4. Core interaction smoke path

Execute the primary end-to-end user task rather than stopping at first paint:
1. **Filter & Reset**: enter a search/filter value, click **Go**, confirm row count updates and `filterSummary` reflects active filters; clear filters and confirm full list returns.
2. **Drill-down & Return**: click a row to open Detail (`ObjectPage` or mid column), confirm matching data renders, navigate back without console errors.
3. **Edit, Validate & Guard**: enter edit mode, trigger a validation error (`valueState="negative"` + visible `valueStateMessage` on focus), fix it and save (confirm `<Toast>` announces success); make another edit and cancel to confirm `MessageBox` discard warning appears.
4. **All 5 Review Bar states**: switch through `Empty`, `No Results`, `Error`, `Read-Only`, and back to `Default`; verify every state's recovery action works and console remains error-free.
