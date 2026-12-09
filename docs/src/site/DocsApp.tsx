import * as React from "react"
import { readPageOptions } from "../fixture-types"
import { useDocsRoute, DocsDisplayProvider } from "./state"
import { demos, pageByName, publicRoutes, blocks } from "./catalog"
import { DocsShell } from "./DocsShell"
import { DocsIconProvider } from "./DocsIcons"
import { CommandSearch } from "./CommandSearch"
import { ComponentPage } from "./ComponentPage"
import { FloorplansPage } from "./FloorplansPage"
import { IconsPage } from "./IconsPage"
import { InstallCard } from "./InstallCard"
import { HomePage } from "./HomePage"
import { I18nPage } from "./I18nPage"
import { Section } from "./Section"
import "./docs-chrome.css"

// The docs render their previews immediately. Keep SAP text visible while
// the existing font files load, without changing the fixture or Registry CSS.
for (const face of document.fonts) {
  if (face.family.startsWith("72")) face.display = "swap"
}

const initial = readPageOptions()

export function DocsApp() {
  const route = useDocsRoute()
  const [commandOpen, setCommandOpen] = React.useState(false)
  const page = pageByName.get(route)
  const block = blocks.find(({ name }) => name === route)
  const title = publicRoutes.find(({ name }) => name === route)?.title ?? "All component demos"

  React.useEffect(() => {
    document.fonts.ready.then(() => (document.documentElement.dataset.ready = "true"))
    function onShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setCommandOpen(true)
      }
    }
    addEventListener("keydown", onShortcut)
    return () => removeEventListener("keydown", onShortcut)
  }, [])

  React.useLayoutEffect(() => { window.scrollTo(0, 0) }, [route])

  const openSearch = () => setCommandOpen(true)

  return <DocsDisplayProvider initial={initial}>
    <div className="docs-root">
      <DocsIconProvider iconSet={route === "home" ? "iconoir" : "docs"}>
        {route === "home" ? <HomePage onSearch={openSearch} /> : <DocsShell route={route} title={title} category={page?.category} onSearch={openSearch}>
          {page ? <ComponentPage key={route} page={page} /> :
            <main key={route} id="docs-content" data-docs-route={route} className={route === "all" ? "docs-all" : "docs-special"}>
              <h1>{title}</h1>
              {route === "i18n" ? <><InstallCard name="locale" /><I18nPage /></>
                : route === "icons" ? <IconsPage />
                : route === "floorplans" || block ? <FloorplansPage name={block?.name} />
                : <>{demos.map(({ title, Demo }) => <Section key={title} title={title}><Demo /></Section>)}<IconsPage /></>}
            </main>}
        </DocsShell>}
        <CommandSearch open={commandOpen} onClose={() => setCommandOpen(false)} />
      </DocsIconProvider>
    </div>
  </DocsDisplayProvider>
}
