import type { ComponentDocs } from "../demos/types"
import type { PageOptions } from "../fixture-types"
import { fixtureSets } from "../fixtures"
import { sapui5FixtureSets } from "../fixtures-sapui5"

// Look up filenames without bringing reference modules or their theme boot
// into the docs build graph. Reference pages own their own executable imports.
const ui5 = import.meta.glob("../fixtures/*.ui5.ts", { query: "?raw", import: "default" })
type Display = Pick<PageOptions, "theme" | "density" | "dir" | "locale">

function pageHref(file: string, display: Display, params: Record<string, string>) {
  const { theme, density, dir, locale } = display
  const search = new URLSearchParams({ ...params, theme, density, dir })
  if (locale) search.set("locale", locale)
  return `${import.meta.env.BASE_URL}${file}?${search}`
}

export const storybookHref = import.meta.env.PROD ? `${import.meta.env.BASE_URL}storybook/` : "http://localhost:6006/"
export const blockHref = (name: string, display: Display) => pageHref("block.html", display, { name })

export function exampleReference(docs: ComponentDocs, display: Display) {
  const name = docs.fixtureSet ?? docs.name
  const set = fixtureSets.find((set) => set.name === name) ?? sapui5FixtureSets.find((set) => set.name === name)
  if (!set) return { note: "This API is shown in the consuming component. It has no standalone UI5 fixture." }

  // The fixture pages accept an exact case ID, including for compound components.
  const comparable = (id: string) => !set.skipCompare?.includes(id)
  const fixture = set.cases.find((entry) => entry.id === docs.fixtureId)
    ?? set.cases.find((entry) => comparable(entry.id)) ?? set.cases[0]
  if (!fixture) return { note: "This component has no standalone UI5 fixture." }

  const sapui5 = sapui5FixtureSets.includes(set)
  const reactHref = pageHref("index.html", display, {
    [sapui5 ? "fixtures-sapui5" : "fixtures"]: "",
    only: fixture.id,
    ...(set.reference === "wcr" ? { ref: "wcr" } : {}),
  })
  const isWcr = set.reference === "wcr"
  const hasReference = comparable(fixture.id) && (isWcr || `../fixtures/${name}.ui5.ts` in ui5)
  return {
    id: fixture.id,
    reactHref,
    referenceHref: hasReference ? pageHref(isWcr ? "wcr.html" : "ui5.html", display, { only: fixture.id }) : undefined,
    render: () => set.react(fixture.props),
    label: isWcr ? "SAP UI5 Web Components for React 2.28.2" : "SAP UI5 Web Components 2.28.1",
    note: sapui5
      ? "This component uses the local OpenUI5 comparison harness."
      : "This component is reviewed against SAP Fiori guidance. A paired UI5 fixture is unavailable for this example.",
  }
}
