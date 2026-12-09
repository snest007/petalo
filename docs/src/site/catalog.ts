import * as icons from "@/lib/fiori-icons"
import type { FioriIconData } from "@/lib/fiori-icons"
import iconList from "../icon-names.json"
import type { ComponentDocs, Demo, DemoCategory } from "../demos/types"
import type { extractDemoCode } from "./code-extract"

const demoModules = import.meta.glob<{ default: Demo }>("../demos/*.tsx", { eager: true })
const demoSources = import.meta.glob<ReturnType<typeof extractDemoCode>>("../demos/*.tsx", {
  eager: true, query: "?raw&petalo-example", import: "example",
})

export const demoCode = new Map<Demo, ReturnType<typeof extractDemoCode>>(
  Object.entries(demoModules).map(([path, { default: demo }]) => [demo, demoSources[path]])
)

export const demos = [...demoCode.keys()]
  .sort((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.title.localeCompare(b.title))

export type Usage = {
  summary: string
  useWhen: string[]
  avoidWhen: { when: string; use?: string[] }[]
  source: "sap-fiori-guidelines" | "ui5-apidoc"
  layout?: string[]
  variations?: string[]
}
type RegistryItem = { title: string; type?: string; description?: string; usage?: Usage; registryDependencies?: string[]; files?: { path: string; target?: string }[] }
const itemName = (path: string) => path.split("/").pop()!.replace(/\.json$/, "")
export const registryItems = Object.fromEntries(
  Object.entries(import.meta.glob<RegistryItem>("../../../registry/items/*.json", { eager: true, import: "default" }))
    .map(([path, item]) => [itemName(path), item])
)
export const blocks = Object.entries(import.meta.glob<RegistryItem>("../../../registry/block-items/*.json", { eager: true, import: "default" }))
  .map(([path, item]) => ({ name: itemName(path), ...item }))
  .sort((a, b) => a.title.localeCompare(b.title))
export const categories: DemoCategory[] = ["Actions", "Forms", "Dates", "Data", "Overlays", "Display", "Navigation", "Layout"]
export type ComponentDocPage = { name: string; title: string; category: DemoCategory; examples: { demo: Demo; docs: ComponentDocs }[] }
export const pageByName = new Map<string, ComponentDocPage>()
for (const demo of demos) {
  for (const docs of demo.docs) {
    const item = registryItems[docs.name]
    if (!item) throw new Error(`Unknown docs Registry item: ${docs.name}`)
    const page = pageByName.get(docs.name) ?? { name: docs.name, title: item.title, category: demo.category, examples: [] }
    if (page.category !== demo.category) throw new Error(`Inconsistent docs category: ${docs.name}`)
    page.examples.push({ demo, docs })
    pageByName.set(docs.name, page)
  }
}
for (const name of Object.keys(registryItems)) {
  if (name === "locale") continue
  if (!pageByName.has(name)) throw new Error(`Missing component docs: ${name}`)
}
export const pages = [...pageByName.values()].sort((a, b) => a.title.localeCompare(b.title))
export const publicRoutes = [...pages.map(({ name, title }) => ({ name, title })), ...blocks.map(({ name, title }) => ({ name, title })), { name: "icons", title: "SAP Horizon icons" }, { name: "floorplans", title: "Floorplans" }, { name: "i18n", title: "Localization" }]
export const validRoutes = new Set([...publicRoutes.map(({ name }) => name), "all", "home"])

export const iconNames = iconList as [string, string][]
export const iconByName = new Map<string, FioriIconData>(
  iconNames.map(([name, id]) => [name, (icons as Record<string, FioriIconData>)[id]])
)

export const sidebarPages = categories.flatMap((category) => pages.filter((page) => page.category === category))
