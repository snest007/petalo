import * as React from "react"
import { iconoirPaths } from "./iconoir-paths"

const paths = {
  search: "M11.8 11.8l2.5 2.5M12.5 7.2a5.3 5.3 0 1 1-10.6 0 5.3 5.3 0 0 1 10.6 0Z",
  panelLeft: "M6 2.5v11M3 2.5h10a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z",
  home: "m2 7 6-5 6 5v6a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1Z M6 14v-4h4v4",
  layoutGrid: "M2.5 2.5H6v3.5H2.5zM10 2.5h3.5v3.5H10zM2.5 10H6v3.5H2.5zM10 10h3.5v3.5H10z",
  sparkles: "M7 2 5.6 5.6 2 7l3.6 1.4L7 12l1.4-3.6L12 7 8.4 5.6 7 2Zm5 9v4m-2-2h4m-1-11v3m-1.5-1.5h3",
  globe: "M14 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM2 8h12M8 2c3 3 3 9 0 12-3-3-3-9 0-12Z",
  layers: "m2 5 6-3 6 3-6 3-6-3Zm0 3.5 6 3 6-3M2 12l6 3 6-3",
  chevronDown: "m4 6 4 4 4-4",
  chevronRight: "m6 4 4 4-4 4",
  arrowUpRight: "M4 12 12 4M5 4h7v7",
  arrowRight: "M2.5 8h11M9 3.5l4.5 4.5L9 12.5",
  arrowLeft: "M13.5 8h-11M7 3.5 2.5 8 7 12.5",
  copy: "M6.5 5.5h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1Zm-3 5H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1h6.5a1 1 0 0 1 1 1v.5",
  check: "m3 8 3 3 7-7",
  palette: "M8 2a6 6 0 0 0 0 12h1a1.4 1.4 0 0 0 1-2.4 1 1 0 0 1 .7-1.6H12a2 2 0 0 0 2-2 6 6 0 0 0-6-6ZM5 7h.01M7 4.8h.01M10 5.2h.01",
  sliders: "M4 2v3m0 4v5M8 2v7m0 4v1m4-12v2m0 4v6M2.5 5h3v4h-3zm4 4h3v4h-3zm4-5h3v4h-3z",
  menu: "M2.5 4h11m-11 4h11m-11 4h11",
  close: "m4 4 8 8m0-8-8 8",
}

export type DocsIconName = keyof typeof paths

type IconSet = "docs" | "iconoir"
const IconSetContext = React.createContext<IconSet>("docs")

export function DocsIconProvider({ iconSet, children }: { iconSet: IconSet; children: React.ReactNode }) {
  return <IconSetContext.Provider value={iconSet}>{children}</IconSetContext.Provider>
}

export function DocsIcon({ name, className }: { name: DocsIconName; className?: string }) {
  const iconSet = React.useContext(IconSetContext)
  const iconoir = iconSet === "iconoir" ? iconoirPaths[name] : undefined
  return <svg className={className ? `docs-icon ${className}` : "docs-icon"} aria-hidden="true" focusable="false"
    width="14" height="14" viewBox={iconoir ? "0 0 24 24" : "0 0 16 16"} fill="none" stroke="currentColor"
    strokeWidth={iconoir ? 2.25 : 1.6} strokeLinecap="round" strokeLinejoin="round">
    {(iconoir ?? [paths[name]]).map((d) => <path key={d} d={d} />)}
  </svg>
}
