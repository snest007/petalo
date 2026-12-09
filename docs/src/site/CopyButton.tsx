import * as React from "react"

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

export function CopyButton({ text, label = "Copy", primary = false }: { text: string; label?: string; primary?: boolean }) {
  const { copy, notice } = useCopy()
  return <>
    <button type="button" className={primary ? "docs-button docs-button-primary" : "docs-button"} aria-label={label} onClick={() => void copy(text)}>
      <span aria-hidden="true">⧉ {notice || "Copy"}</span>
    </button>
    <span role="status" className="sr-only">{notice}</span>
  </>
}
