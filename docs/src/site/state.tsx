import * as React from "react"
import type { PageOptions } from "../fixture-types"
import { resolveFloorplanName } from "../registry-metadata"
import { validRoutes } from "./catalog"
import { readDocsPageOptions } from "./page-options"

export const THEMES = [
  ["sap_horizon", "Morning Horizon"],
  ["sap_horizon_dark", "Evening Horizon"],
  ["sap_horizon_hcb", "High Contrast Black"],
  ["sap_horizon_hcw", "High Contrast White"],
] as const

function routeFromHash(fallback = "home") {
  // Demo links such as #subtle and #breadcrumbs-home remain native anchors. Keep the owning
  // component in history state so Back also restores that page after following one of those links.
  if (!location.hash || location.hash === "#/") return "home"
  if (!location.hash.startsWith("#/")) return history.state?.docsRoute ?? fallback
  try {
    const fragment = location.hash.slice(2)
    const route = resolveFloorplanName(decodeURIComponent(fragment.startsWith("icons?") ? "icons" : fragment))
    return validRoutes.has(route) ? route : "button"
  } catch {
    return "button"
  }
}

export function useDocsRoute() {
  const [route, setRoute] = React.useState(() => routeFromHash())
  const current = React.useRef(route)
  React.useEffect(() => {
    const update = () => {
      const next = routeFromHash(current.current)
      current.current = next
      if (history.state?.docsRoute !== next) history.replaceState({ ...history.state, docsRoute: next }, "")
      setRoute(next)
    }
    update()
    window.addEventListener("hashchange", update)
    // Back and Forward can change the density query and route together, firing only popstate.
    window.addEventListener("popstate", update)
    return () => {
      window.removeEventListener("hashchange", update)
      window.removeEventListener("popstate", update)
    }
  }, [])
  return route
}

type DisplayState = Pick<PageOptions, "theme" | "density" | "dir" | "locale">

const DisplayContext = React.createContext<{
  display: DisplayState
  setDisplay: (choice: Partial<DisplayState>) => void
} | null>(null)

export function DocsDisplayProvider({ children }: { children: React.ReactNode }) {
  const [display, updateDisplay] = React.useState<DisplayState>(readDocsPageOptions)
  function setDisplay(choice: Partial<DisplayState>) {
    const url = new URL(location.href)
    for (const [key, value] of Object.entries(choice)) {
      if (value !== undefined) url.searchParams.set(key, value)
    }
    history.replaceState(history.state, "", url)
    updateDisplay((previous) => ({ ...previous, ...choice }))
  }

  React.useLayoutEffect(() => {
    document.documentElement.dir = display.dir
    document.documentElement.dataset.theme = display.theme
    document.documentElement.dataset.density = display.density
  }, [display])

  React.useEffect(() => {
    const restoreDisplay = () => {
      const { theme, density, dir, locale } = readDocsPageOptions()
      updateDisplay((previous) => previous.theme === theme && previous.density === density && previous.dir === dir && previous.locale === locale
        ? previous : { theme, density, dir, locale })
    }
    window.addEventListener("popstate", restoreDisplay)
    return () => window.removeEventListener("popstate", restoreDisplay)
  }, [])

  return <DisplayContext.Provider value={{ display, setDisplay }}>{children}</DisplayContext.Provider>
}

export function useDocsDisplay() {
  const value = React.useContext(DisplayContext)
  if (!value) throw new Error("DocsDisplayProvider is required")
  return value
}
