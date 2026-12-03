# Petalo Fiori CSS

Import `@petalo/fiori-css/full.css` for all Horizon tokens and Petalo UI component CSS.
Tailwind v4 consumers can add `@petalo/fiori-css/tailwind.css` for the Tailwind variant,
theme mappings and base rules.

Import `@petalo/fiori-css/card.css` for the shared card tokens and density parameters.
The Kit preset adds its own card styles and semantic extensions. Set
`data-theme` to `sap_horizon`, `sap_horizon_dark`, `sap_horizon_hcb` or
`sap_horizon_hcw` and `data-density` to `cozy` or `compact`.
The card entry follows the browser color scheme when the theme is unset.
Theme and component rules are layered below Tailwind utilities.

The styles are generated from the Petalo UI sources. See LICENSE and NOTICE.
