import * as React from "react"
import { DocsIcon } from "./DocsIcons"
import { blocks } from "./catalog"
import { useDocsDisplay } from "./state"
import { FloorplanPreview } from "./FloorplanPreview"
import { InstallCard } from "./InstallCard"
import { UsageCard } from "./UsageCard"
import { blockHref } from "./links"

function FloorplanCard({ block, detail }: { block: typeof blocks[number]; detail: boolean }) {
  const { display } = useDocsDisplay()
  const [open, setOpen] = React.useState(detail)
  const [viewport, setViewport] = React.useState<"desktop" | "mobile">("desktop")
  return <section className="docs-floorplan-card docs-stack">
    {!detail && <h2>{block.title}</h2>}
    <p>{block.description}</p>
    <div className="docs-inline">
      {!detail && <a className="docs-button" href={`#/${block.name}`}>View {block.title} docs</a>}
      <a className="docs-button" href={blockHref(block.name, display)}>Open {block.title} <DocsIcon name="arrowUpRight" /></a>
    </div>
    <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)} className="docs-floorplan-details">
      <summary className="docs-summary"><DocsIcon name="chevronRight" className="docs-disclosure" />{open ? "Hide interactive preview" : "Show interactive preview"}</summary>
      {open && <FloorplanPreview name={block.name} title={block.title} viewport={viewport} onViewportChange={setViewport} />}
    </details>
    {detail && <InstallCard name={block.name} />}
    {block.usage && <UsageCard usage={block.usage} />}
  </section>
}

export function FloorplansPage({ name }: { name?: string }) {
  return <div className="docs-stack docs-floorplans-list">
    {blocks.filter((block) => !name || block.name === name).map((block) => <FloorplanCard key={block.name} block={block} detail={!!name} />)}
  </div>
}
