import * as React from "react"
import { DocsIcon } from "./DocsIcons"

export function useCopy() {
  const [notice, setNotice] = React.useState("")
  const timeout = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  React.useEffect(() => () => clearTimeout(timeout.current), [])

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setNotice("Copied")
    } catch {
      setNotice("Copy unavailable")
    }
    clearTimeout(timeout.current)
    timeout.current = setTimeout(() => setNotice(""), 1500)
  }

  return { copy, notice }
}

export function CopyButton({ text, label = "Copy", title = label }: { text: string; label?: string; title?: string }) {
  const { copy, notice } = useCopy()
  return <>
    <button type="button" className="docs-button docs-copy" aria-label={label} title={title} onClick={() => void copy(text)}>
      <DocsIcon name={notice === "Copied" ? "check" : "copy"} />
      <span aria-hidden="true">{notice || "Copy"}</span>
    </button>
    <span role="status" className="sr-only">{notice}</span>
  </>
}
