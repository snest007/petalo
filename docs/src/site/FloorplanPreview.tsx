import * as React from "react"
import { useDocsDisplay } from "./state"
import { blockHref } from "./links"
import { CopyButton } from "./CopyButton"
import { installCommand } from "./InstallCard"

type Viewport = "desktop" | "mobile"

export function FloorplanPreview({ name, title, home = false, viewport, onViewportChange }: {
  name: string
  title: string
  home?: boolean
  viewport?: Viewport
  onViewportChange?: (viewport: Viewport) => void
}) {
  const { display } = useDocsDisplay()
  const [localViewport, setLocalViewport] = React.useState<Viewport>("desktop")
  const width = viewport ?? localViewport
  const setWidth = onViewportChange ?? setLocalViewport
  const href = blockHref(name, display)
  const command = installCommand(name)
  return <div className="docs-floorplan-preview docs-stack">
    <div className="docs-card-toolbar">
      <strong>{title}</strong>
      <div className="docs-inline">
        <div role="group" aria-label="Preview width" className="docs-tabs">
          <button type="button" aria-pressed={width === "desktop"} onClick={() => setWidth("desktop")}>Desktop</button>
          <button type="button" aria-pressed={width === "mobile"} onClick={() => setWidth("mobile")}>Mobile</button>
        </div>
        <a className="docs-button" href={href} target="_blank" rel="noreferrer">Open full page ↗</a>
      </div>
    </div>
    {home && <div className="docs-preview-install docs-card-toolbar">
      <code dir="ltr">{command}</code>
      <CopyButton text={command} label="Copy floorplan install command" />
    </div>}
    <div className="docs-floorplan-window" role="region" aria-label={`${title} preview viewport`} tabIndex={0}>
      <iframe className="docs-floorplan-frame" data-width={width} title={`${title} floorplan preview`} src={href} />
    </div>
  </div>
}
