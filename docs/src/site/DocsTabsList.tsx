import type { ComponentProps } from "react"
import { Tabs } from "radix-ui"

export function DocsTabsList(props: ComponentProps<typeof Tabs.List>) {
  // Radix TabsTrigger focuses the button in its onMouseDown handler. Chromium
  // can report focus-visible for that programmatic focus, even after a click.
  return <Tabs.List {...props}
    onPointerDownCapture={({ currentTarget }) => { currentTarget.dataset.pointerFocus = "" }}
    onKeyDownCapture={({ currentTarget }) => { delete currentTarget.dataset.pointerFocus }}
    onBlurCapture={({ currentTarget, relatedTarget }) => {
      if (!currentTarget.contains(relatedTarget)) delete currentTarget.dataset.pointerFocus
    }}
  />
}
