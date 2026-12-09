import * as React from "react"
import { Icon } from "@/components/ui/icon"
import { Input } from "@/components/ui/input"
import { iconNames, iconByName } from "./catalog"
import { useCopy } from "./CopyButton"
import { InstallCard } from "./InstallCard"
import { PropsTable } from "./PropsTable"

const readIcon = () => location.hash.startsWith("#/icons?")
  ? new URLSearchParams(location.hash.slice(8)).get("icon") ?? ""
  : ""

const defaultLimit = 120

export function IconsPage() {
  const [query, setQuery] = React.useState(readIcon)
  const [showAll, setShowAll] = React.useState(false)
  const { copy, notice } = useCopy()
  const matches = iconNames.filter(([name]) => name.includes(query.trim().toLowerCase()))
  React.useEffect(() => {
    const onHash = () => { setQuery(readIcon()); setShowAll(false) }
    window.addEventListener("hashchange", onHash)
    return () => window.removeEventListener("hashchange", onHash)
  }, [])

  return <div className="docs-stack docs-icons">
    <InstallCard name="icons" />
    <p>The Icon component and tree-shakeable SAP Horizon icon data install together. Select an icon to copy its import.</p>
    <PropsTable props={[
      { name: "Icon.icon", type: "FioriIconData", description: "Required SAP icon data imported from fiori-icons." },
      { name: "Icon.label", type: "string", description: "Accessible name for an icon that conveys meaning on its own." },
    ]} />
    <section className="docs-stack">
      <h2>Icons ({iconNames.length})</h2>
      <Input aria-label="Filter icons" placeholder="Filter icons" value={query} onChange={(event) => {
        setQuery(event.target.value)
        setShowAll(false)
      }} wrapperClassName="max-w-xs" />
      <div className="docs-icon-grid">
        {(showAll ? matches : matches.slice(0, defaultLimit)).map(([name, identifier]) => <button type="button" className="docs-icon-button" key={name}
          aria-label={`Copy ${name} import`} onClick={() => void copy(`import { ${identifier} } from "@/lib/fiori-icons"`)}>
          <Icon icon={iconByName.get(name)!} className="size-6" />
          <span>{name}</span>
        </button>)}
      </div>
      {!matches.length && <p>No icons match this filter.</p>}
      {!showAll && matches.length > defaultLimit && <div><button type="button" className="docs-button" onClick={() => setShowAll(true)}>Show all {matches.length} matches</button></div>}
      <div role="status" className={notice ? "docs-icon-notice" : "sr-only"}>{notice}</div>
    </section>
  </div>
}
