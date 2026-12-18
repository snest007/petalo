# IA Brief Template (Phase 1 Gate)

Present this concise brief to the designer before writing prototype code. Keep it under ~30 lines so it takes 30 seconds to review.

```markdown
## Prototype IA Brief — <Workflow Name>

- **Primary persona & goal**: <Role, e.g. Procurement Specialist> wants to <core job to be done>.
- **Locale & density default**: <e.g. zh-CN or en-US> · <Cozy (default) / Compact>

### Screens & Floorplans
1. **<Screen 1, e.g. Purchase Orders List>** → `@petalo/list-report` (inside `@petalo/app-shell` if multi-page)
   - Key controls: `VariantManagement`, `FilterBar` (<3–4 filter fields>), `DataTable` or `AnalyticalTable` (<5–7 columns>), floating mass-action `Bar`.
2. **<Screen 2, e.g. Purchase Order Detail>** → `@petalo/object-page-floorplan`
   - Key sections: Header KPI facets (`ObjectStatus`, `ObjectNumber`), General Info (`Form` view/edit toggle), Line Items (`Table`), Notes.
   - *(Swap for `@petalo/flexible-column-layout-floorplan` when side-by-side list + detail comparison is required, or `@petalo/wizard-page` for 3–8 step creation.)*

### Transitions & Actions
- **Navigation**: Click table row → open Detail; Breadcrumb / Back → return to List (preserving applied filters).
- **Primary action (`variant="emphasized"`, max 1/screen)**: <e.g. "Approve (n)" on List selection footer; "Edit" / "Save" on Detail>.
- **Secondary & guarded actions**: <e.g. "Reject" (opens `Dialog` requiring reason); "Discard changes" (opens `MessageBox` Warning)>.

### Review States (wired in UX Review Bar)
- `default`: <10 realistic records + 1 long-text stress record>
- `empty`: `NoData` illustration + "<Create ...>" primary action
- `no-results`: `NoFilterResults` illustration + "Clear Filters" action
- `error`: `MessageStrip design="negative"` ("Service temporarily unavailable") + "Retry"
- `read-only`: `MessageStrip design="information"` + edit/approve actions locked

### Open UX Decisions (if any)
- <At most 2 concrete questions, e.g. "Should filters apply on Go (standard List Report) or live as you type?">
```

## Floorplan selection quick check

- **Search/filter a collection + mass actions** → `list-report`
- **Inspect/edit one rich business object with sections** → `object-page-floorplan`
- **Browse list while keeping detail open beside it (2–3 columns)** → `flexible-column-layout-floorplan`
- **Linear multi-step creation (3–8 steps + review)** → `wizard-page`
- **Multi-app entry + side navigation** → `launchpad` or `app-shell`
- **Standalone empty/error gallery** → `empty-states`
