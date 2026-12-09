import * as React from "react"
import { Tabs } from "radix-ui"
import { DocsTabsList } from "./DocsTabsList"
import { blocks, registryItems, validRoutes } from "./catalog"
import { CopyButton } from "./CopyButton"
import { useDocsDisplay } from "./state"

export const installCommand = (name: string) => `npx shadcn add @petalo/${name}`
const runners = { npm: "npx", pnpm: "pnpm dlx", yarn: "npx", bun: "bunx --bun" }
type Runner = keyof typeof runners
const packageManagers = Object.keys(runners) as Runner[]

function installPaths(name: string, item: (typeof registryItems)[string] | undefined, isBlock: boolean) {
  if (name === "icons") return ["components/ui/icon.tsx", "lib/fiori-icons.ts"]
  const extra = item?.files?.map(({ path, target }) => target ?? path.replace(/^registry\/lib\//, "lib/")) ?? []
  if (item?.type === "registry:lib") return extra
  return [`components/${isBlock ? "" : "ui/"}${name}.tsx`, ...extra]
}

export function InstallCard({ name }: { name: string }) {
  const { display } = useDocsDisplay()
  const [runner, setRunner] = React.useState<Runner>("npm")
  const block = blocks.find((item) => item.name === name)
  const item = registryItems[name] ?? block
  const paths = installPaths(name, item, !!block)
  const command = (manager: Runner) => `${runners[manager]} shadcn add @petalo/${name}`

  return <div className="docs-stack">
    <Tabs.Root className="docs-install" value={runner} onValueChange={(value) => setRunner(value as Runner)} dir={display.dir}>
      <div className="docs-card-toolbar">
        <DocsTabsList className="docs-tabs" aria-label={`Package manager for ${name}`}>
          {packageManagers.map((manager) => <Tabs.Trigger key={manager} value={manager}>{manager}</Tabs.Trigger>)}
        </DocsTabsList>
        <CopyButton text={command(runner)} label="Copy install command" title={`Copy ${command(runner)}`} />
      </div>
      {packageManagers.map((manager) => <Tabs.Content key={manager} value={manager}>
        {runner === manager && <pre className="docs-code" dir="ltr"><code>{command(manager)}</code></pre>}
      </Tabs.Content>)}
    </Tabs.Root>
    <p className="docs-install-note">
      Installs into {paths.map((path, index) => <React.Fragment key={path}>{index > 0 && ", "}<code>{path}</code></React.Fragment>)}.
      {!!item?.registryDependencies?.length && <> Registry dependencies {item.registryDependencies.map((dependency, index) => {
        const route = dependency.replace(/^@petalo\//, "")
        return <React.Fragment key={dependency}>{index > 0 && ", "}{validRoutes.has(route) ? <a href={`#/${route}`}>{dependency}</a> : <code>{dependency}</code>}</React.Fragment>
      })}.</>}
    </p>
  </div>
}
