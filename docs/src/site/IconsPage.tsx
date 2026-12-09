import * as React from "react"
import { Icon } from "@/components/ui/icon"
import { Input } from "@/components/ui/input"
import { iconNames, iconByName } from "./catalog"
import { InstallCard } from "./InstallCard"
import { PropsTable } from "./PropsTable"
import { Section } from "./Section"

const readIcon = () => location.hash.startsWith("#/icons?")
  ? new URLSearchParams(location.hash.slice(8)).get("icon") ?? ""
  : ""

export function IconsPage() {
  const [query, setQuery] = React.useState(readIcon)
  React.useEffect(() => {
    const onHash = () => setQuery(readIcon())
    window.addEventListener("hashchange", onHash)
    return () => window.removeEventListener("hashchange", onHash)
  }, [])
  const matches = (iconNames as [string, string][]).filter(([n]) => n.includes(query.trim())).slice(0, 120)
  return (
    <div className="grid gap-6">
      <InstallCard name="icons" />
      <p>The Icon component and tree-shakeable SAP Horizon icon data install together.</p>
      <PropsTable props={[{ name: "Icon.icon", type: "FioriIconData", description: "Required SAP icon data imported from fiori-icons." }, { name: "Icon.label", type: "string", description: "Accessible name; omit for a decorative icon." }]} />
        <Section title={`Icons (${iconNames.length})`}>
          <Input aria-label="Filter icons" placeholder="Filter icons" value={query} onChange={(e) => setQuery(e.target.value)} wrapperClassName="mb-4 max-w-xs" />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-2">
            {matches.map(([n]) => (
              <div key={n} className="flex flex-col items-center gap-2 rounded-md p-2 text-center text-(length:--sapFontSmallSize) text-(--sapContent_LabelColor) hover:bg-(--sapList_Hover_Background)">
                <Icon icon={iconByName.get(n)!} className="size-6 text-(--sapContent_IconColor)" />
                <span className="break-all">{n}</span>
              </div>
            ))}
          </div>
        </Section>
    </div>
  )
}
