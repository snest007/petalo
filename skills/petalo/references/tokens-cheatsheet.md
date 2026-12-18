# Tokens & Styling Cheatsheet

Use this guide whenever adding custom layout chrome, page containers, KPI strips, cards, badges or spacing around petalo components. Every value below is verified against `registry/styles/fiori.css` and `registry/styles/fiori-tailwind.css` and adapts automatically across all 4 Horizon themes and both densities.

## Theme, density, locale and RTL switches

Set attributes on `<html>` or any subtree container:

```html
<html data-theme="sap_horizon" data-density="compact" dir="ltr">
```

- **Themes (`data-theme`)**: `sap_horizon` (Morning Horizon, default), `sap_horizon_dark` (Evening Horizon), `sap_horizon_hcb` (High Contrast Black), `sap_horizon_hcw` (High Contrast White).
- **Density (`data-density`)**: cozy by default; set `data-density="compact"` on `<html>` or a subtree (e.g. a dense table workspace).
- **Tailwind custom variants** (defined in `fiori-tailwind.css`):
  - `dark:` activates under `sap_horizon_dark` and `sap_horizon_hcb`.
  - `compact:` activates under `[data-density="compact"]` (e.g. `p-4 compact:p-2`).
- **Locale & RTL**: wrap with `<FioriLocaleProvider locale="de-DE" texts={de}>` from `@/lib/fiori-locale` and set `dir="rtl"` on the root for RTL languages (`ar-EG`, `he-IL`). Use logical CSS classes (`ps-4`, `pe-4`, `ms-auto`, `text-start`, `border-e`) instead of `pl-*`/`pr-*`/`ml-*`/`text-left`.

## Tailwind v4 syntax rules (mandatory)

| Need | Write this | Never write |
| --- | --- | --- |
| Background / text / border color | `bg-(--sapBackgroundColor)`, `text-(--sapTextColor)`, `border-(--sapGroup_ContentBorderColor)` | `bg-gray-50`, `text-slate-600`, `border-gray-200`, `#f5f6f7` |
| Font size from CSS var | `text-(length:--sapFontSize)`, `text-(length:--sapFontSmallSize)` | `text-(--sapFontSize)` *(Tailwind v4 treats it as a color!)* |
| Font family from CSS var | `font-(family-name:--sapFontFamily)`, `font-(family-name:--sapFontHeaderFamily)` | `font-(--sapFontFamily)` |
| Line height | `leading-[normal]` | `leading-normal` *(1.5 in Tailwind, taller than UI5)* |
| Border radius / height / width | `rounded-(--sapElement_BorderCornerRadius)`, `h-(--fiori-button-base-height)` | Hard-coded `rounded-xl` or `h-10` on Fiori chrome |
| Font smoothing | Omit | `-webkit-font-smoothing: antialiased` |

## Mapped shadcn utilities (already bound to Horizon tokens)

These standard shadcn utility classes are already mapped in `fiori-tailwind.css` and automatically follow all 4 themes:

- **Surfaces & text**: `bg-background` (`--sapBackgroundColor`), `text-foreground` (`--sapTextColor`), `bg-card` (`--sapTile_Background`), `text-card-foreground`, `bg-popover` (`--sapGroup_ContentBackground`), `bg-muted` (`--sapNeutralBackground`), `text-muted-foreground` (`--sapContent_LabelColor`), `bg-accent` (`--sapList_Hover_Background`), `border-border` (`--sapGroup_ContentBorderColor`), `border-input` (`--sapField_BorderColor`).
- **Radii**: `rounded-sm` (`--sapField_BorderCornerRadius`, 4px), `rounded-md` (`--sapButton_BorderCornerRadius`, 8px), `rounded-lg` (`--sapElement_BorderCornerRadius`, 12px), `rounded-xl` (`--sapTile_BorderCornerRadius`, 16px).
- **Shadows**: `shadow-fiori-0`, `shadow-fiori-1`, `shadow-fiori-2`, `shadow-fiori-3`.

## Top semantic `--sap*` tokens

### 1. Surfaces & containers

| Token | Role | Morning Horizon value |
| --- | --- | --- |
| `--sapBackgroundColor` | Main application canvas | `#f5f6f7` |
| `--sapBaseColor` | Pure content surface | `#fff` |
| `--sapGroup_ContentBackground` | Card / form group / table wrapper surface | `#fff` |
| `--sapTile_Background` | Tile / KPI card surface | `#fff` |
| `--sapPageHeader_Background` | DynamicPage / ObjectPage header | `#fff` |
| `--sapPageFooter_Background` | Sticky / floating page footer | `#fff` |
| `--sapShell_Background` | Shell area background | `#eff1f2` |
| `--sapToolbar_Background` | Toolbar surface | `#fff` |
| `--sapList_Background` | Table / list row background | `#fff` |
| `--sapList_Hover_Background` | Interactive row hover | `#eaecee` |
| `--sapList_SelectionBackgroundColor` | Selected row highlight | `#ebf8ff` |

### 2. Text, labels & icons

| Token | Role | Morning Horizon value |
| --- | --- | --- |
| `--sapTextColor` | Primary body copy | `#131e29` |
| `--sapTitleColor` | Page / section titles | `#131e29` |
| `--sapContent_LabelColor` | Form labels, subtitles, secondary metadata | `#556b82` |
| `--sapLinkColor` | Interactive links and primary accents | `#0064d9` |
| `--sapContent_IconColor` | Interactive icon foreground | `#131e29` |
| `--sapContent_NonInteractiveIconColor` | Decorative / informational icons | `#758ca4` |
| `--sapContent_DisabledOpacity` | Disabled control opacity | `0.4` |

### 3. Borders, dividers & focus

| Token | Role | Morning Horizon value |
| --- | --- | --- |
| `--sapGroup_ContentBorderColor` | Container / card / section borders | `#d9d9d9` |
| `--sapGroup_TitleBorderColor` | Form group / section title underline | `#a8b2bd` |
| `--sapList_BorderColor` | Table / list row separators | `#e5e5e5` |
| `--sapField_BorderColor` | Input / field borders | `#556b81` |
| `--sapPageFooter_BorderColor` | Footer divider border | `#d9d9d9` |
| `--sapContent_FocusColor` | Keyboard focus ring color (`:focus-visible` only) | `#0032a5` |

### 4. Semantic status tokens

| State | Text | Element / icon | Soft background | Border |
| --- | --- | --- | --- | --- |
| Positive (success) | `--sapPositiveTextColor` | `--sapPositiveElementColor` | `--sapSuccessBackground` | `--sapSuccessBorderColor` |
| Negative (error) | `--sapNegativeTextColor` | `--sapNegativeElementColor` | `--sapErrorBackground` | `--sapErrorBorderColor` |
| Critical (warning) | `--sapCriticalTextColor` | `--sapCriticalElementColor` | `--sapWarningBackground` | `--sapWarningBorderColor` |
| Information | `--sapInformativeTextColor` | `--sapInformativeElementColor` | `--sapInformationBackground` | `--sapInformationBorderColor` |
| Neutral | `--sapNeutralTextColor` | `--sapNeutralElementColor` | `--sapNeutralBackground` | `--sapNeutralBorderColor` |

### 5. Typography, radii, shadows & density heights

- **Font families**: `--sapFontFamily` (body, includes CJK fallback stack), `--sapFontHeaderFamily` (headings), `--sapFontBoldFamily` (strong emphasis), `--sapFontSemiboldDuplexFamily`.
- **Font sizes**: `--sapFontSmallSize` (`0.75rem`), `--sapFontSize` (`0.875rem`), `--sapFontLargeSize` (`1rem`), `--sapFontHeader6Size` (`0.875rem`), `--sapFontHeader5Size` (`1rem`), `--sapFontHeader4Size` (`1.25rem`), `--sapFontHeader3Size` (`1.5rem`), `--sapFontHeader2Size` (`2rem`), `--sapFontHeader1Size` (`3rem`).
- **Shadows**: `--sapContent_Shadow0` (subtle card/bar), `--sapContent_Shadow1` (elevated surface), `--sapContent_Shadow2` (popover/dialog), `--sapContent_Shadow3` (modal), `--sapContent_HeaderShadow` (snapped page header).
- **Control heights**: `--sapElement_Height` (`2.25rem` cozy), `--sapElement_Compact_Height` (`1.625rem` compact).
- **Component-specific parameters**: look up `--fiori-<component>-*` in your installed `fiori.css` (e.g. `grep -- '--fiori-button' src/styles/fiori/fiori.css | sort -u`).

## Anti-patterns (avoid visual drift)

| AI habit that breaks Horizon | Why it breaks | Do this instead |
| --- | --- | --- |
| `bg-white`, `bg-gray-50`, `text-slate-500`, `#0070f2` | Invisible or harsh in Dark, HCB and HCW themes | `bg-(--sapGroup_ContentBackground)`, `bg-(--sapBackgroundColor)`, `text-(--sapContent_LabelColor)`, `text-(--sapLinkColor)` |
| Wrapping `Card`, `Dialog`, `Input` or `Table` in `rounded-xl shadow-md border` | Doubles Fiori's built-in chrome and breaks density metrics | Let petalo components render their own border/radius; only style custom layout wrappers |
| Adding `focus:ring-2 focus:outline-none` on interactive elements | Shows focus ring on mouse click, violating Fiori keyboard-only focus | Rely on petalo's built-in `:focus-visible` inset ring |
| Using `text-(--sapFontSize)` in Tailwind v4 | Parsed as `color` instead of `font-size` | Always prefix length tokens with `text-(length:--sapFontSize)` |
| Using `toFixed(2)` or hard-coded `MM/DD/YYYY` in localized views | Breaks `de-DE`, `zh-CN`, `ar-EG` formatting | Use `Intl.NumberFormat` / `Intl.DateTimeFormat`, or `@/lib/fiori-numbers` / `@/lib/fiori-dates` |
| Giving every button `variant="emphasized"` | Breaks Horizon visual hierarchy | At most one `variant="emphasized"` per page or dialog; use `default` or `transparent` for secondary actions |
