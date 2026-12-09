import { blocks } from "./catalog"
import { useDocsDisplay } from "./state"
import { InstallCard } from "./InstallCard"
import { UsageCard } from "./UsageCard"
import { Section } from "./Section"
import { blockHref } from "./links"

export function FloorplansPage({ name }: { name?: string }) {
  const { display } = useDocsDisplay()
  return <div className="grid gap-6">{blocks.filter((block) => !name || block.name === name).map((block) => <Section key={block.name} title={block.title}><div className="grid gap-4"><p>{block.description}</p><InstallCard name={block.name} /><a className="text-(--sapLinkColor) underline" href={blockHref(block.name, display)}>Open {block.title}</a>{block.usage && <UsageCard usage={block.usage} />}</div></Section>)}</div>
}
