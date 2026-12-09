import { iconoirPaths } from "./iconoir-paths"

export type DocsIconName = keyof typeof iconoirPaths

export function DocsIcon({ name, className }: { name: DocsIconName; className?: string }) {
  const size = name === "palette" ? 16 : 14
  return <svg className={className ? `docs-icon ${className}` : "docs-icon"} aria-hidden="true" focusable="false"
    width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth={1.5}>
    {iconoirPaths[name].map((path) => <path key={path.d} stroke="currentColor" {...path} />)}
  </svg>
}
