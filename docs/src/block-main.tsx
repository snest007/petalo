// Full-page preview of one block: block.html?name=<block>&theme=…&density=…
// Each registry/blocks/<name>.tsx default-exports its page component.
import * as React from "react"
import { createRoot } from "react-dom/client"
import { FioriLocaleProvider } from "@/lib/fiori-locale"
import AppShell from "@/components/blocks/app-shell"
import Launchpad from "@/components/blocks/launchpad"

import { readPageOptions } from "./fixture-types"
import { floorplans, resolveFloorplanName } from "./registry-metadata"
import { petaloMarkSrc } from "./site/PetaloMark"
import "./index.css"

const blocks = import.meta.glob<{ default: React.ComponentType }>("../../registry/blocks/*.tsx", { eager: true })
const brandedPreviews: Record<string, React.ComponentType | undefined> = {
  "app-shell": () => <AppShell logoSrc={petaloMarkSrc} />,
  launchpad: () => <Launchpad logoSrc={petaloMarkSrc} />,
}

const opts = readPageOptions()
document.documentElement.dir = opts.dir
document.documentElement.dataset.theme = opts.theme
document.documentElement.dataset.density = opts.density
const locale = (() => {
  try { return Intl.getCanonicalLocales(opts.locale)[0] } catch { return undefined }
})()
if (locale) document.documentElement.lang = locale
const name = resolveFloorplanName(new URLSearchParams(location.search).get("name") ?? "")
const floorplan = floorplans.find((item) => item.name === name)
const Block = floorplan && (brandedPreviews[floorplan.name] ?? blocks[`../../registry/blocks/${floorplan.name}.tsx`].default)
if (floorplan) document.title = `${floorplan.title} · Petalo`

function Index() {
  return (
    <main className="p-6">
      <h1 className="mb-4 font-(family-name:--sapFontBoldFamily) text-(length:--sapFontHeader3Size)">Blocks</h1>
      <ul className="grid gap-2">
        {floorplans.map(({ name, title }) => (
          <li key={name}><a className="text-(--sapLinkColor) underline" href={`${import.meta.env.BASE_URL}block.html?name=${name}`}>{title}</a></li>
        ))}
      </ul>
    </main>
  )
}

function Ready({ children }: { children: React.ReactNode }) {
  React.useEffect(() => {
    document.fonts.ready.then(() => (document.documentElement.dataset.ready = "true"))
  }, [])
  return <>{children}</>
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Ready>{Block
      ? locale ? <FioriLocaleProvider locale={locale} dir={opts.dir}><Block /></FioriLocaleProvider> : <Block />
      : <Index />}</Ready>
  </React.StrictMode>
)
