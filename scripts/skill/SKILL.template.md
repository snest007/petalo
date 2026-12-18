---
name: petalo
description: Build React enterprise pages with the petalo registry. Use for SAP Fiori, Horizon or UI5 styling with shadcn, and for choosing its components and floorplan blocks.
---

# Build with petalo

Choose a floorplan for the page's task, then read the relevant category reference to choose its controls.

## Install

Requires React 19 and Tailwind CSS v4.

### New, disposable app

In a fresh app, install the Petalo preset and any other items you need before adding custom code. These commands can replace component files and theme values.

```bash
npx shadcn@latest init https://snest007.github.io/petalo/r/petalo.json
npx shadcn add @petalo/<name> --yes --overwrite
```

### Existing app

Use [Install into an existing app](references/install-existing.md) before running the per-item commands in the category references. Configure `@petalo` in `components.json`, keeping any existing configuration and CSS entry. Preview the requested item and its dependencies, resolve file and CSS conflicts individually, then read back the installed item and verify that local customizations still work.

With the default aliases, components install into `@/components/ui/<name>` and floorplan blocks into `@/components/<name>`.
Read the installed source for props; the references list composition exports, not the full API.
Replace floorplan sample data and action handlers with the application's own data flow.

## Fiori rules

- Use `--sap*` tokens and `--fiori-*` parameters for visual values. Set `data-theme` and `data-density` for theme and density.
- Use `none | negative | critical | positive | information` for value states. Supply a useful `valueStateMessage` where the control supports it.
- Keep at most one `Button variant="emphasized"` per page or dialog; label actions with verbs.
- Give fields visible labels and icon buttons accessible names. Keep keyboard rings on `:focus-visible`.
- Use the actual React prop names and enum values; SAPUI5 APIs are not interchangeable with this registry.

## Quick references (read before coding)

- [Tokens & Styling Cheatsheet](references/tokens-cheatsheet.md) — top semantic `--sap*` tokens, Tailwind v4 syntax (`text-(length:...)`, `compact:`), theme/density/RTL switches, and styling anti-patterns.
- [API Gotchas & Composition Recipes](references/api-gotchas.md) — top 20 props/enums/imports agents frequently guess wrong (vs UI5 Web Components and vanilla shadcn) plus multi-component wiring recipes.

## Floorplan picker

{{FLOORPLAN_PICKER}}

Read [Floorplans](references/floorplans.md) for region nesting, alternatives and valid adaptations.

## Category index

{{REFERENCE_INDEX}}

## Verify

Before reporting done, run the app's typecheck and build, then open the page and check for browser console and page errors.
If a prop does not type-check, re-read that installed component's source, correct the API usage, and repeat verification.

Guidance is adapted from SAP's Apache-2.0 ai-skills-library at the pinned revision in [NOTICE](NOTICE).
