# 5-State Contract, Realistic Data & UX Review Bar

Stakeholders judge enterprise prototypes on edge cases, density, and realism — not on a pristine happy-path card. Every prototype built with `petalo-prototype` implements these three pieces cleanly.

## 1. The 5-state contract

Define a single shared state union so every screen reacts predictably:

```ts
export type PrototypeScenario = "default" | "empty" | "no-results" | "error" | "read-only"
```

| Scenario | Expected UI behaviour | Required Petalo controls |
| --- | --- | --- |
| `default` | Full dataset, live filtering/sorting, row selection, drill-down, edit/save/toast flows | Screen floorplan + `Toast` + `MessageBox` |
| `empty` | Collection has zero records; hide table rows (keep page frame/header) and show recovery CTA | `IllustratedMessage` (`illustration={NoData}`, `design="Scene"` or `"Spot"`) + `Button variant="emphasized"` |
| `no-results` | Filters are active and match zero records; keep `FilterBar` visible so the user can adjust | `IllustratedMessage` (`illustration={NoFilterResults}`) + `Button` ("Clear Filters") |
| `error` | Backend / OData load failed; preserve navigation frame and let user retry | `MessageStrip design="negative"` (inline banner) or `IllustratedMessage` (`illustration={UnableToLoad}`) + Retry `Button` |
| `read-only` | User lacks write permission; lock create/edit/approve buttons and show why | `MessageStrip design="information" hideCloseButton` explaining read-only scope; form fields stay `<Text>` or `readOnly` |

Always include at least one **inline validation state** in editable screens: submitting an empty required field or invalid amount sets `valueState="negative"` and a specific `valueStateMessage` (e.g. `"Delivery date must be today or later."`).

## 2. Realistic enterprise data rules

Never put `Lorem ipsum`, `Item 1`, `Test User`, `foo@bar.com`, or placeholder numbers (`12345`) into a UX prototype.

- **Identifiers**: realistic ERP numbering (`PO-4500018421`, `MAT-90421`, `SUP-100284`).
- **Amounts & dates**: format with `Intl.NumberFormat` / `Intl.DateTimeFormat` (never raw `.toFixed(2)`). In financial tables, prefer right-aligned numbers paired with ISO currency/unit codes (`3,030.00 EUR`, `100 PC`) via `ObjectNumber` or aligned columns.
- **Status distribution**: realistic mix across `positive`, `critical`, `negative`, `information`, `none` (e.g. 60% normal, 25% warning, 15% critical/negative).
- **Mandatory stress record**: include at least one row/object with a long description (50+ characters) and a large monetary figure (`12,494,400.00 CNY`) so truncation and right-aligned number columns are verified during review.

## 3. Drop-in UX Review Bar recipe (English default + Language toggle)

Keep review controls out of the Fiori page's business chrome by placing them in a collapsible, floating review bar in the bottom-end corner. Default `locale` to **`"en-US"`** and expose a `Language` switcher (`EN` / secondary locale) so designers can review English SAP Fiori fidelity and localized layouts side by side. Removing `<PrototypeReviewBar>` leaves a clean production-ready Fiori tree.

```tsx
import * as React from "react"
import { Button } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { Label } from "@/components/ui/label"
import { SegmentedButton, SegmentedButtonItem } from "@/components/ui/segmented-button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { decline, inspect } from "@/lib/fiori-icons"

export type PrototypeLocale = "en-US" | "zh-CN"
export type HorizonTheme = "sap_horizon" | "sap_horizon_dark" | "sap_horizon_hcb" | "sap_horizon_hcw"
export type HorizonDensity = "cozy" | "compact"
export type PrototypeScenario = "default" | "empty" | "no-results" | "error" | "read-only"

export type PrototypeReviewState = {
  locale: PrototypeLocale
  theme: HorizonTheme
  density: HorizonDensity
  dir: "ltr" | "rtl"
  scenario: PrototypeScenario
}

type PrototypeReviewBarProps = {
  state: PrototypeReviewState
  onChange: (next: PrototypeReviewState) => void
}

export function PrototypeReviewBar({ state, onChange }: PrototypeReviewBarProps) {
  const [open, setOpen] = React.useState(false)

  if (!open) {
    return (
      <div className="fixed bottom-4 end-4 z-50">
        <Button
          variant="default"
          className="shadow-fiori-2"
          aria-label="Open UX review controls"
          onClick={() => setOpen(true)}
        >
          <Icon icon={inspect} />
          UX Review
        </Button>
      </div>
    )
  }

  return (
    <aside
      aria-label="UX review controls"
      className="fixed bottom-4 end-4 z-50 flex flex-wrap items-end gap-3 rounded-(--sapElement_BorderCornerRadius) border border-(--sapGroup_ContentBorderColor) bg-(--sapGroup_ContentBackground) p-3 shadow-fiori-2"
    >
      <div className="flex flex-col gap-1">
        <Label>Language</Label>
        <SegmentedButton
          aria-label="Interface language"
          value={state.locale}
          onValueChange={(v) => onChange({ ...state, locale: v as PrototypeLocale })}
        >
          <SegmentedButtonItem value="en-US">EN</SegmentedButtonItem>
          <SegmentedButtonItem value="zh-CN">中文</SegmentedButtonItem>
        </SegmentedButton>
      </div>

      <div className="flex flex-col gap-1">
        <Label htmlFor="ux-review-scenario">State</Label>
        <Select value={state.scenario} onValueChange={(v) => onChange({ ...state, scenario: v as PrototypeScenario })}>
          <SelectTrigger id="ux-review-scenario" wrapperClassName="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="default">Default</SelectItem>
            <SelectItem value="empty">Empty</SelectItem>
            <SelectItem value="no-results">No Results</SelectItem>
            <SelectItem value="error">Error</SelectItem>
            <SelectItem value="read-only">Read-Only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1">
        <Label htmlFor="ux-review-theme">Theme</Label>
        <Select value={state.theme} onValueChange={(v) => onChange({ ...state, theme: v as HorizonTheme })}>
          <SelectTrigger id="ux-review-theme" wrapperClassName="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="sap_horizon">Morning Horizon</SelectItem>
            <SelectItem value="sap_horizon_dark">Evening Horizon</SelectItem>
            <SelectItem value="sap_horizon_hcb">High Contrast Black</SelectItem>
            <SelectItem value="sap_horizon_hcw">High Contrast White</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1">
        <Label>Density</Label>
        <SegmentedButton
          aria-label="Content density"
          value={state.density}
          onValueChange={(v) => onChange({ ...state, density: v as HorizonDensity })}
        >
          <SegmentedButtonItem value="cozy">Cozy</SegmentedButtonItem>
          <SegmentedButtonItem value="compact">Compact</SegmentedButtonItem>
        </SegmentedButton>
      </div>

      <div className="flex flex-col gap-1">
        <Label>Direction</Label>
        <SegmentedButton
          aria-label="Reading direction"
          value={state.dir}
          onValueChange={(v) => onChange({ ...state, dir: v as "ltr" | "rtl" })}
        >
          <SegmentedButtonItem value="ltr">LTR</SegmentedButtonItem>
          <SegmentedButtonItem value="rtl">RTL</SegmentedButtonItem>
        </SegmentedButton>
      </div>

      <Button
        variant="transparent"
        size="icon"
        aria-label="Collapse UX review controls"
        title="Collapse"
        onClick={() => setOpen(false)}
      >
        <Icon icon={decline} />
      </Button>
    </aside>
  )
}
```

Apply `reviewState` onto **`document.documentElement` (`<html>`)** via `useEffect` (not only on an inner `<div>`), because Radix-portalled `Dialog`, `MessageBox`, `SelectContent`, `Popover`, and `Toast` mount on `document.body` and must inherit `lang`, `data-theme`, `data-density`, and `dir`:

```tsx
React.useEffect(() => {
  const html = document.documentElement
  html.setAttribute("lang", review.locale)
  html.setAttribute("data-theme", review.theme)
  if (review.density === "compact") html.setAttribute("data-density", "compact")
  else html.removeAttribute("data-density")
  html.setAttribute("dir", review.dir)
}, [review.locale, review.theme, review.density, review.dir])
```

And wrap the app in `<FioriLocaleProvider locale={review.locale} dir={review.dir} texts={review.locale === "zh-CN" ? zhCN : undefined}>` inside a bounded viewport container (`h-screen`).
