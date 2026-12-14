export type Usage = {
  summary: string
  useWhen: string[]
  avoidWhen: { when: string; use?: string[] }[]
  source: "sap-fiori-guidelines" | "ui5-apidoc"
  layout?: string[]
  variations?: string[]
}
type RegistryItem = {
  title: string
  type?: string
  description?: string
  usage?: Usage
  searchTerms?: string[]
  registryDependencies?: string[]
  files?: { path: string; target?: string }[]
}
type Floorplan = Pick<RegistryItem, "title" | "description" | "usage" | "searchTerms"> & { legacyName?: string }

const itemName = (path: string) => path.split("/").pop()!.replace(/\.json$/, "")
export const registryItems = Object.fromEntries(
  Object.entries(import.meta.glob<RegistryItem>("../../registry/items/*.json", { eager: true, import: "default" }))
    .map(([path, item]) => [itemName(path), item])
)
export const floorplans = Object.entries(import.meta.glob<Floorplan>("../../registry/block-items/*.json", { eager: true, import: "default" }))
  .map(([path, item]) => ({ name: itemName(path), ...item }))
  .sort((a, b) => a.title.localeCompare(b.title))

export function resolveFloorplanName(name: string) {
  return floorplans.find((floorplan) => floorplan.legacyName === name)?.name ?? name
}
