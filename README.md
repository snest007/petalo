# petalo

React components that follow the SAP Fiori (Horizon) design language, in look **and** interaction, distributed as a
[shadcn/ui](https://ui.shadcn.com) registry. *Petalo* is Italian for "petal".
The colors, sizes, shadows and icons are not hand-tuned. They are generated from SAP's open-source theme
packages, and each component is screenshot-compared against [UI5 Web Components](https://github.com/UI5/webcomponents),
SAP's official implementation.

[![CI](https://github.com/snest007/petalo/actions/workflows/ci.yml/badge.svg)](https://github.com/snest007/petalo/actions/workflows/ci.yml)

> An independent project, not affiliated with or endorsed by SAP SE, and not an SAP product. "SAP" and "Fiori" are
> trademarks of SAP SE, used here only to describe the design language this project follows.

**Petalo UI is in on-demand maintenance.** The component-library phase is complete. The December 7, 2026 release
delivers 93 React components and 7 page templates. [Release notes](CHANGELOG.md#2026-12-07) · [Public installation check](https://github.com/snest007/petalo/actions/runs/47727593988/job/146329814446)

[Install into an app](#install-into-an-app) · [Browse the component docs](https://snest007.github.io/petalo/) · [Try Select](https://snest007.github.io/petalo/#/select) · [Open the List Report template](https://snest007.github.io/petalo/block.html?name=list-report)

## Petalo UI and Petalo Kit

Petalo UI provides the React components and floorplans for workbenches and portals.
Petalo Kit is a private companion project for Fiori cards in agent conversations. Its purchase-order
example masks bank details and lets the user review a delivery-date change before SAP CAP applies it.

## Why petalo

[UI5 Web Components](https://github.com/UI5/webcomponents) are SAP's official, framework-independent Fiori
implementation, and a good choice when you want a maintained library you consume as-is. petalo takes the
[shadcn/ui](https://ui.shadcn.com) approach instead: you get the source, so you can change anything.

- **You own the code.** `npx shadcn add @petalo/<name>` copies plain React + TypeScript files into your project.
  Edit markup, behaviour or styles directly; there is no package version to wait for and nothing to fork.
- **No Shadow DOM.** Every element is in your DOM, so Tailwind classes, your CSS, `className` on any part,
  `querySelector` and testing tools reach it. UI5 Web Components render inside Shadow DOM, where outside styles only
  reach what a component exposes through CSS variables, `::part()` and slots.
- **Composable parts.** Build a Select from `Select`, `SelectTrigger`, `SelectContent` and `SelectItem`.
  Components that accept `asChild` can render your own element, such as a router link.
- **React-native data flow.** Controlled and uncontrolled props (`value` / `onValueChange`, `open` /
  `onOpenChange`), typed with TypeScript; DataTable is built on TanStack Table, so column definitions, sorting and
  filtering use its API.
- **Same tokens, your theme.** Styling uses SAP's `--sap*` theme parameters and UI5's component parameters as plain
  CSS variables. Switch the four Horizon themes and cozy/compact density with `data-theme` / `data-density` on any
  element, or override a variable to rebrand.
- **Fidelity is tested, not assumed.** Components are pixel-compared with UI5 Web Components 2.28 in 4 themes ×
  2 densities (the few with no UI5 Web Component, such as FilterBar, are checked against SAP's design guidelines),
  and keyboard models and ARIA are ported from UI5's source. Customization points such as `asChild` keep the
  component's roles, states and focus handling.

Merge upstream updates into your copied files using the [file-by-file install workflow](#install-into-an-app).

## Status: all four phases done (foundation, core, complex controls, layouts & floorplans)

| | |
|---|---|
| Themes | Morning Horizon, Evening Horizon, High Contrast Black, High Contrast White (`data-theme`) |
| Density | cozy (default), compact (`data-density="compact"`, works on any subtree) |
| Tokens | 1479 `--sap*` variables per theme + 1477 component parameters from UI5 (main + fiori packages) |
| Icons | 704 SAP Horizon icons, tree-shakeable |
| Components | **Actions** Button, ButtonBadge, SplitButton, ToggleButton, SegmentedButton · **Forms** Label, Input, TextArea, Select, ComboBox, MultiComboBox, MultiInput (+Token, Tokenizer), NumericInput, StepInput, CheckBox, RadioGroup, Switch, Slider/RangeSlider, RatingIndicator, FileUploader, ColorPalette, ColorPalettePopover, ColorPicker, Form · **Dates** Calendar, DatePicker, DateRangePicker, TimePicker, DateTimePicker, DynamicDateRange · **Data** Table, DataTable (TanStack, virtualized), AnalyticalTable (virtualized rows and columns, grouping, infinite scroll, pop-in and F2 editing), List, Tree, Timeline, UploadCollection, ObjectStatus, ObjectNumber, ObjectIdentifier · **Overlays** Dialog, MessageBox, Popover, ResponsivePopover, Menu, Toast, ViewSettingsDialog, ValueHelpDialog, SelectDialog, AdaptFiltersDialog, UserMenu · **Display** MessageStrip, Tag, Avatar/AvatarGroup, Card, Panel, BusyIndicator, ProgressIndicator, Link, Title, Text, ExpandableText, Carousel, MediaGallery, HeroBanner, IllustratedMessage · **Navigation** Tabs (IconTabBar), Breadcrumbs, Toolbar, Bar, FilterBar, ShellBar, Search, ProductSwitch, NotificationList, SideNavigation, Wizard, VariantManagement · **Layout** Page, DynamicPage, ObjectPage, FlexibleColumnLayout (+`useFlexibleColumnLayout`), DynamicSideContent, NavigationLayout, SplitterLayout |
| Floorplans (blocks) | `app-shell`, `launchpad` (shell + side navigation), `list-report`, `object-page-floorplan`, `flexible-column-layout-floorplan`, `wizard-page`, `empty-states` — preview at `/block.html?name=<block>`, install with `npx shadcn add @petalo/<block>` |
| Illustrations | 118 SAP illustrations (72 Fiori + 46 TNT) in Scene/Dialog/Spot/Dot sizes; `illustrations-core` (14 common states) ships with IllustratedMessage, the rest as `@petalo/illustration-<name>` |
| Verified | The product code in the December 7 release passed 2,340 main tests and 4,817 Storybook tests at the [local milestone](docs/plan/returns/done/P1ed.md). All 12 [release CI jobs](https://github.com/snest007/petalo/actions/runs/47727593941) passed. |

The Flexible Column Layout floorplan installs with `npx shadcn add @petalo/flexible-column-layout-floorplan`.
The legacy `@petalo/master-detail` item also installs the `@/components/master-detail` compatibility entry point.

## Browse in Storybook

Browse [Storybook](https://snest007.github.io/petalo/storybook/) for individual component states, live Controls, source code and usage guidance. Run `pnpm storybook` locally at `http://localhost:6006`.

## Install into an app

Requires Tailwind CSS v4 and React 19.

For an existing app, follow the [configuration, preview and merge steps](skills/petalo/references/install-existing.md)
when adding components, floorplans, fonts or language packs. Use the preset below in a new, disposable app.

```bash
npx shadcn@latest init https://snest007.github.io/petalo/r/petalo.json
```

This writes the theme to `src/styles/fiori/`, adds the imports to your Tailwind CSS entry, maps shadcn's
`--primary` / `--border` / … to Fiori tokens, and installs the components. Add components individually with
`npx shadcn add @petalo/button`.

The SAP 72 font is a separate, optional item (see [License](#license) before you add it):

```bash
npx shadcn@latest add https://snest007.github.io/petalo/r/fiori-font.json
```

To switch themes and density, set attributes on `<html>` (or any element):

```html
<html data-theme="sap_horizon_dark" data-density="compact">
```

Next.js: the CLI writes the theme files to `src/styles/fiori/`. If your CSS entry is `app/globals.css`,
move the folder next to it, or fix the `@import` paths.

## Usage

```tsx
import { Button } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { accept } from "@/lib/fiori-icons"

<Button variant="emphasized">Save</Button>          // default | emphasized | transparent | positive | negative | attention
<Button variant="positive"><Icon icon={accept} />Approve</Button>
<Label htmlFor="name" required showColon>Name</Label>
<Input id="name" valueState="negative" valueStateMessage="Enter at least 3 characters." />
<Select defaultValue="de">
  <SelectTrigger><SelectValue /></SelectTrigger>
  <SelectContent>
    <SelectItem value="de">Germany</SelectItem>
    <SelectItem value="cn">China</SelectItem>
  </SelectContent>
</Select>
```

Fiori behaviour this library reproduces (beyond appearance):

- **Select**: while closed, ↑/↓/Home/End change the value in place; Alt+↓, Alt+↑, F4, Space and Enter open the list.
- **Value states** (negative, critical, positive, information): the field styling, and a message that appears
  while the field is focused, is linked with `aria-describedby`, and defaults to SAP's standard text.
- **Focus**: the inner focus ring appears only for keyboard focus, never on mouse click.
- **F6 navigation**: install `@petalo/f6-navigation` and call `useF6Navigation()` or `installF6Navigation()` to enable page-group navigation. The five main floorplan blocks opt in; Popup scopes keep navigation inside the open surface.
- **Chinese text**: the 72 font has no CJK glyphs, so the font stack falls back to PingFang SC / Microsoft YaHei / Noto Sans CJK.

## Localization

Use the [installation steps for your app](#install-into-an-app) to add the locale utilities and optional SAP translations:

```bash
npx shadcn add @petalo/i18n-de
```

```tsx
import { FioriLocaleProvider } from "@/lib/fiori-locale"
import de from "@/lib/fiori-i18n/de"

<FioriLocaleProvider locale="de-DE" texts={de}>
  <StepInput defaultValue={1.5} valuePrecision={1} />
</FioriLocaleProvider>
```

Component text props override the provider table. A component locale prop overrides the provider locale;
without either, the locale hook resolves the browser language. Existing component defaults remain compatible
without a provider. Set `dir` on your application's root for RTL; the provider exposes direction without changing
the document. The Localization docs page demonstrates text overrides, decimal input, date/time formatting,
collation and plural categories. The Storybook Locale toolbar loads the matching optional pack.

The 48 optional packs are generated deterministically from SAP's UI5 Web Components **2.28.1**,
UI5 Web Components for React **2.28.2** (WCR), and OpenUI5 **1.154.0** translations (© SAP SE, Apache-2.0).
They include the text keys used by the registry and the WCR keys recorded in the localization audit.
WCR text entries use the `wcr:<KEY>` namespace. For example, a WCR port looks up `t("wcr:LIST_NO_DATA", "No data")`.
The source audit records which components own each text. [Localization audit](docs/plan/i18n-audit.md)
Numeric and Gregorian date displays use Latin digits where the pinned UI5 formatters do; Arabic typed digits
and separators are accepted as an input extension. Calendars remain Gregorian.

## Use with coding agents

Copy `skills/petalo` into your project's `.claude/skills/` or `.agents/skills/` directory. The skill helps agents
choose components and floorplans, look up semantic `--sap*` tokens, and avoid common API pitfalls using this registry.
Its category references are generated from the same item metadata as the docs and registry; run `pnpm skill:build`
after editing usage guidance.

For UX prototyping workflows (turning a PRD, sketch, or screenshot into a multi-page interactive Fiori prototype with
IA alignment, 5-state coverage, a collapsible UX Review Bar, and a static anti-drift checker), copy
`skills/petalo-prototype` alongside `skills/petalo`. The [bootstrap recipe](skills/petalo-prototype/references/bootstrap-vite.md)
covers both a fresh Vite scaffold and installation into an existing app.

## Develop

```bash
pnpm install
pnpm dev               # docs at http://localhost:5173; fixtures at /?fixtures, UI5 at /ui5.html; WCR at /wcr.html
pnpm check             # regenerate, typecheck, build registry + site, run all tests
```

| Path | What |
|---|---|
| `scripts/generate-tokens.mjs` | Writes `registry/styles/fiori.css` (tokens, density, shadcn mapping) and `fiori-tailwind.css` from `@sap-theming/theming-base-content` and UI5's compiled theme parameters |
| `scripts/generate-icons.mjs` | Writes `registry/lib/fiori-icons.ts` from `@ui5/webcomponents-icons` |
| `scripts/build-registry-json.mjs` | Writes `registry.json`; `REGISTRY_URL` sets the `@petalo` namespace URL baked into `petalo.json` |
| `registry/` | What gets distributed: `ui/`, `lib/`, `styles/fiori-components.css` |
| `scripts/generate-illustrations.mjs` | Writes `registry/lib/fiori-illustrations/` and their registry items from `@ui5/webcomponents-fiori` |
| `registry/blocks/`, `registry/block-items/` | Floorplans (`registry:block`), previewed by `docs/block.html` |
| `docs/src/fixtures/<name>.tsx` + `.ui5.ts` | Fixtures rendered identically by `index.html?fixtures` (ours) and `ui5.html` (UI5) |
| `tests/visual.spec.ts` | Pixel diff per fixture; failing cells are written to `test-results/visual/` as `-ours/-ui5/-diff.png` |
| `tests/a11y.spec.ts` | axe, keyboard and focus behaviour |

Upgrading SAP's packages: bump `@sap-theming/theming-base-content` / `@ui5/webcomponents*`, then run `pnpm check`.
The visual tests will show any component whose reference changed.

### Shared Horizon assets

Run `pnpm shared:pack` to build local tarballs in `.integration/shared/`.
The [CSS package](packages/fiori-css/README.md) has full and card entry points.
The [icons package](packages/fiori-icons/README.md) has named SVG exports.
Registry installs continue to copy the generated files into the consumer.
Both tarballs include their Apache-2.0 license and SAP attribution.

Adding a component: see [CONTRIBUTING.md](CONTRIBUTING.md).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) for component ownership and reference fixtures, and
[AGENTS.md](AGENTS.md) for task-card workflow and acceptance checks.

## Maintenance

Maintenance prioritizes reproducible problems in applications using Petalo. For an interaction or language issue,
include the component, steps, and expected result. For a customization request, show what the existing API lets
you do and where it falls short. The [backlog](docs/plan/README.md#status-updated-at-each-milestone) records known
differences and when each workstream resumes.

## License

Apache-2.0. Generated theme values, icon paths and illustrations are © SAP SE or an SAP affiliate company, used
under Apache-2.0 (`@sap-theming/theming-base-content`, `@ui5/webcomponents`, `@ui5/webcomponents-fiori`,
`@ui5/webcomponents-icons`). Components and component CSS are partly derived from UI5 Web Components and OpenUI5
(Apache-2.0); each shipped file says so in its header.

**The 72 font is not covered.** Its files carry their own license ("Copyright SAP SE. All rights reserved" plus
Monotype terms that forbid copying and redistribution), even though they sit inside an Apache-2.0 npm package. This
registry does not bundle them. The optional `@petalo/fiori-font` item only adds `@font-face` rules that load the
font from SAP's npm package on jsDelivr, as UI5 Web Components does. Install it only if your use of 72 is permitted
(for example under your SAP license); without it the theme falls back to Arial / Helvetica.

The SAP logo icon (`sap-logo-shape`) is left out of the icon set: Apache-2.0 grants no trademark rights.
