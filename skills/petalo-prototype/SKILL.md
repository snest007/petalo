---
name: petalo-prototype
description: Use when a UX designer, product manager, or developer wants to build, iterate on, or review an interactive SAP Fiori / enterprise React prototype with Petalo — including turning a PRD, wireframe, screenshot, Figma spec, or rough business prompt into a clickable multi-page workbench ready for stakeholder or usability testing. Pair with the `petalo` skill for component selection, tokens, and exact prop APIs.
---

# Build Review-Ready UX Prototypes with Petalo

Turn business requirements, PRDs, sketches, or screenshots into stable, review-ready SAP Fiori Horizon React prototypes without visual drift, missing edge states, or hallucinated props.

## Companion requirement

Load the **`petalo`** skill alongside this workflow. Before writing JSX, consult:
- `petalo/references/tokens-cheatsheet.md` (semantic `--sap*` tokens and Tailwind v4 rules)
- `petalo/references/api-gotchas.md` (top 20 prop/enum pitfalls and multi-component wiring recipes)
- `petalo/references/floorplans.md` (exact floorplan region nesting)

Never guess UI5 Web Components attributes (`design="Emphasized"`, `<Icon name="...">`) or vanilla shadcn variants (`variant="outline"`, `useToast()`).

## Phase 0 — Check or bootstrap the workspace (empty-folder safe)

Why: designers often open an empty directory and drop in a PRD or wireframe; guessing Vite/Tailwind v4/shadcn config or hitting interactive CLI prompts wastes minutes before the first screen renders.

1. Inspect the workspace before installing anything:
   - If `components.json` already configures `@petalo` and `src/styles/fiori/` exists, skip scaffolding.
   - If the folder is empty (or has no `@petalo` setup), follow `references/bootstrap-vite.md` after Phase 1 IA confirmation (or immediately if the user asked to skip planning) to scaffold React 19 + Vite + Tailwind v4 and run `npx -y shadcn@latest init ... --yes` + `add` non-interactively.

## Phase 1 — Align Information Architecture before coding

Why: jumping straight into hundreds of lines of JSX locks in the wrong floorplan, misses critical edge states, and causes expensive rewrites.

1. Read the user's input (prompt, PRD, wireframe, or screenshot).
2. Output a short **IA Brief** following `references/ia-brief-template.md` (max ~30 lines):
   - Primary user role & core task
   - Screens & chosen Petalo floorplan for each (`list-report`, `object-page-floorplan`, `flexible-column-layout-floorplan`, `wizard-page`, `launchpad`, `app-shell`)
   - Navigation transitions between screens (e.g. row click → Object Page, breadcrumb/Back → List Report)
   - Primary action (at most one `variant="emphasized"` per screen/dialog) and key secondary/destructive actions
   - Which of the 5 prototype states matter most for review (`default`, `empty`, `no-results`, `error`, `read-only`)
   - Domain sample entities (e.g. Purchase Orders with supplier, currency, delivery date, status)
3. Ask the user to confirm or tweak the IA Brief **before writing application code**, unless the user explicitly asked to skip planning and generate immediately.

## Phase 2 — Scaffold modular, 5-state interactive code

Why: putting everything into one monolithic file makes UX iterations fragile, and "happy-path-only" demos collapse the moment a stakeholder asks "what if it's empty, errors, or is read-only?"

Follow `references/prototype-states-and-bar.md` for details and code recipes:

1. **Modular file split** (inside the prototype feature folder, e.g. `src/prototype/`):
   - `data.ts` — typed domain entities, realistic initial dataset (8–15 records), plus at least one **stress record** (long title, multi-segment supplier/CJK text, extreme amount) to expose wrapping/truncation bugs early. Never use `Lorem ipsum`, `Item 1`, or `Test User`.
   - `review-bar.tsx` — a collapsible, non-intrusive **UX Review Bar** toggling theme (`sap_horizon`, `sap_horizon_dark`, `sap_horizon_hcb`, `sap_horizon_hcw`), density (`cozy` / `compact`), direction (`ltr` / `rtl`), and the 5 prototype states (`default`, `empty`, `no-results`, `error`, `read-only`). Keep it isolated so production handoff removes it in one line.
   - One file per screen (e.g. `orders-list.tsx`, `order-detail.tsx`) plus a thin shell/router (`App.tsx`) holding shared state so edits in one screen reflect immediately in the other.
2. **Enforce the 5-state contract**:
   - `default`: full realistic data, working search/filter/sort/selection and drill-down.
   - `empty`: `IllustratedMessage` (`NoData` or domain-matched illustration) with a clear primary recovery action (e.g. "Create Purchase Order").
   - `no-results`: `IllustratedMessage` (`NoSearchResults` / `NoFilterResults`) with a working "Clear Filters" button.
   - `error`: dismissible or persistent `MessageStrip design="negative"` at the top of the work area (or `UnableToLoad` empty state) with a working "Retry" action.
   - `read-only`: disable or hide write actions, render fields as `<Text>` / `readOnly`, and show an informative `MessageStrip design="information"` explaining the permission boundary.
3. **Interactive completeness**:
   - Keep draft filter edits separate from applied table results until **Go** (or explicit instant-filter behavior if requested).
   - Wire real client-side state transitions: approving rows updates their status and shows a declarative `<Toast>`; cancelling dirty edits triggers `useMessageBox()` (remembering to render `{box}`); invalid form submission sets `valueState="negative"` with actionable `valueStateMessage`.
4. **Layout & token discipline**:
   - Wrap `DynamicPage`, `ObjectPage`, and `FlexibleColumnLayout` in bounded-height containers (`h-screen` or `h-full min-h-0`) so header snapping, sticky footers, and scrolling work.
   - Use only `--sap*` / `--fiori-*` tokens or mapped Horizon classes (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`). Never write Tailwind palette colors (`bg-gray-50`, `bg-white`, `text-slate-500`) or raw `#hex` colors.
   - Format currencies, quantities, and dates with `Intl.NumberFormat` / `Intl.DateTimeFormat` (or `@/lib/fiori-numbers` / `@/lib/fiori-dates`), never bare `.toFixed(2)`.

## Phase 3 — Run static guardrails & UX visual audit before finishing

Why: `tsc` and `vite build` only prove the page will not white-screen; they do not catch hard-coded colors that break dark mode, clipped columns, or missing empty states.

1. **Static guardrail scan**: run the bundled checker on the generated prototype directory:
   ```bash
   node <path-to-petalo-prototype-skill>/scripts/check-prototype.mjs src/prototype
   ```
   Fix every reported error (and review every warning) before proceeding.
2. **Typecheck & build**: run the app's typecheck and production build (`pnpm typecheck && pnpm build` or equivalent). If a prop fails typecheck, inspect the installed `@/components/ui/<name>.tsx` source and fix it directly.
3. **Browser UX walk-through**: follow `references/ux-audit-checklist.md` to verify:
   - Desktop standard (`1440×900`) and compact laptop (`1024×768`) viewports — no unexpected horizontal overflow, crushed headers, or clipped popovers.
   - Theme & density sweep — toggle Evening Horizon (`sap_horizon_dark`), High Contrast Black (`sap_horizon_hcb`), and Compact (`data-density="compact"`); verify zero invisible text or broken borders.
   - Interactive smoke path — filter → drill-down → edit/validate → save/cancel → switch through all 5 states via the UX Review Bar.
4. Report what was built, list the available Review Bar states, and note any open UX decisions for the designer's review.
