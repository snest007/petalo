---
name: petalo-prototype
description: Use when a UX designer, product manager, or developer wants to build, iterate on, or review an interactive SAP Fiori / enterprise React prototype with Petalo — including turning a PRD, wireframe, screenshot, Figma spec, or rough business prompt into a clickable multi-page workbench ready for stakeholder or usability testing. Pair with the `petalo` skill for component selection, tokens, and exact prop APIs.
---

# Build Review-Ready UX Prototypes with Petalo

Turn business requirements, PRDs, sketches, or screenshots into authentic, review-ready SAP Fiori Horizon React prototypes without visual drift, invented non-Fiori chrome, missing edge states, or hallucinated props.

## Companion requirement

Load the **`petalo`** skill alongside this workflow. Before writing JSX, consult:
- `references/fiori-guideline-guardrails.md` (**mandatory** — zero invented chrome, shell selection, Grid Table vs Responsive Table, Object Page header/subsection rules)
- `petalo/references/tokens-cheatsheet.md` (semantic `--sap*` tokens and Tailwind v4 rules)
- `petalo/references/api-gotchas.md` (prop/enum pitfalls and multi-component wiring recipes)
- `petalo/references/floorplans.md` (exact floorplan region nesting)

Never guess UI5 Web Components attributes (`design="Emphasized"`, `<Icon name="...">`), vanilla shadcn variants (`variant="outline"`, `useToast()`), or invent Tailwind SaaS widgets that violate SAP Fiori Design Guidelines.

## Phase 0 — Check or bootstrap the workspace (empty-folder safe)

Why: designers often open an empty directory and drop in a PRD or wireframe; missing SAP `72` font, wrong Tailwind v4 config, or interactive CLI prompts break fidelity before the first screen renders.

1. Inspect the workspace before installing anything:
   - If `components.json` already configures `@petalo` and `src/styles/fiori/` exists, skip scaffolding and only add missing items.
   - If the folder is empty (or has no `@petalo` setup), follow `references/bootstrap-vite.md` after Phase 1 IA confirmation (or immediately if the user asked to skip planning) to scaffold React 19 + Vite + Tailwind v4, install `@petalo/fiori-font` (SAP `72` font) + baseline items, and run `npx -y shadcn@latest init ... --yes` non-interactively.

## Phase 1 — Align Information Architecture before coding

Why: jumping straight into hundreds of lines of JSX locks in the wrong shell or floorplan, invites invented SaaS cards, and causes expensive rewrites.

1. Read the user's input (prompt, PRD, wireframe, or screenshot).
2. Output a short **IA Brief** following `references/ia-brief-template.md` (max ~30 lines):
   - Primary user role & core task
   - Shell choice: **clean top `ShellBar` (no `SideNavigation`)** for single-app List Report / FCL workspaces; add `SideNavigation` only for 3+ distinct top-level modules
   - Screens & official Petalo floorplan for each (`list-report`, `object-page-floorplan`, `flexible-column-layout-floorplan`, `wizard-page`, `launchpad`, `app-shell`)
   - Navigation transitions & multi-view strategy (e.g. Page Variants `My Views` vs FCL drill-down)
   - Primary action (at most one `variant="emphasized"` per screen/dialog) and key secondary/destructive actions
   - Priority review states (`default`, `empty`, `no-results`, `error`, `read-only`) and domain entities
3. Ask the user to confirm or tweak the IA Brief **before writing application code**, unless the user explicitly asked to skip planning.

## Phase 2 — Scaffold Fiori-faithful, 5-state interactive code

Why: monolithic files are fragile, happy-path demos fail stakeholder review, and inventing Tailwind cards breaks SAP Fiori design review.

Follow `references/fiori-guideline-guardrails.md` and `references/prototype-states-and-bar.md`:

1. **Adapt Petalo's installed floorplan blocks** (`list-report.tsx`, `object-page-floorplan.tsx`, `app-shell.tsx`, `flexible-column-layout-floorplan.tsx`) instead of hand-rolling custom page layouts, stat card strips, or ad-hoc table wrappers.
2. **Modular file split** (inside `src/prototype/`):
   - `i18n.ts` — **English (`en-US`) default** with clean secondary locale toggle (e.g. `zh-CN`) wired to `<FioriLocaleProvider>`.
   - `data.ts` — typed domain entities, 8–15 realistic records, plus at least one **stress record** (long name, extreme numeric value). Never use `Lorem ipsum`, `Item 1`, or `Test User`.
   - `review-bar.tsx` — collapsible **UX Review Bar** toggling **Language**, **Scenario** (5 states), **Horizon Theme** (4 themes), **Density** (`cozy` / `compact`), and **Direction** (`ltr` / `rtl`), synced onto `document.documentElement`.
   - One file per screen/column + thin `App.tsx` shell using the Petalo 4-petal mark (`petalo-mark.svg`).
3. **Strict Fiori component discipline**:
   - **List Report**: no hand-rolled KPI card strips between FilterBar and Table; use Page Variants (`My Views`) for stock/view perspectives instead of splicing `<Tabs>` into a table box; keep `AnalyticalTable` single-line compact (`<= 44px`, no 2-line `<ObjectIdentifier>`, no decorative `<Tag>` pills).
   - **Object Page**: build `<ObjectPageHeader>` with `<ObjectAttribute>`, `<ObjectNumber large>`, and `<ObjectStatus large>`; always pass `transparent` on `<ObjectPageSubSection transparent>` wrapping a table; use `<Form>` (`FormGroup` + `FormItem`) or official `<Card>` for structured blocks instead of hand-rolled `bg-(--sapTile_Background)` divs.
4. **Enforce the 5-state contract & real interactions**:
   - Cover `default`, `empty` (`NoData`), `no-results` (`NoFilterResults`), `error` (`MessageStrip design="negative"` + Retry), and `read-only` (`MessageStrip design="information"` + locked writes).
   - Separate draft filters from applied results until **Go**; wire real state updates, declarative `<Toast>`, `useMessageBox()` (rendering `{box}`), and `valueState="negative"` inline validation.
   - Format numbers/dates via `Intl.NumberFormat` / `Intl.DateTimeFormat` (or `@/lib/fiori-numbers`), never `.toFixed(2)`.

## Phase 3 — Run static guardrails & UX visual audit before finishing

Why: `tsc` and `vite build` never catch Fiori guideline drift, double white-box table overflow, missing SAP `72` font, or broken dark mode.

1. **Static guardrail scan**: run the bundled checker on `src/App.tsx` and `src/prototype`:
   ```bash
   node <path-to-petalo-prototype-skill>/scripts/check-prototype.mjs src/App.tsx src/prototype
   ```
   Fix every reported error (and resolve or justify every warning) before proceeding.
2. **Typecheck & build**: run `pnpm typecheck && pnpm build`. Fix any prop mismatch by inspecting `@/components/ui/<name>.tsx`.
3. **Browser UX & Fiori fidelity audit**: follow `references/ux-audit-checklist.md` to inspect real screenshots at `1440×900` and `1024×768`:
   - Confirm SAP `72` font, petal logo, clean shell, zero invented SaaS cards, zero white-box overflow around Object Page tables, and zero horizontal overflow.
   - Sweep Evening Horizon dark mode, HCB, Compact/Cozy, RTL, Language switch (`EN` ↔ secondary), and all 5 Review Bar states.
4. Report what was built, list Review Bar controls, and flag any open UX questions for the designer.
