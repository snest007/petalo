// Docs subset of https://ui.shadcn.com/r/styles/radix-nova/dialog.json
// Copyright (c) 2023 shadcn, MIT (public/licenses/shadcn.txt).
import * as React from "react"
import { Dialog as DialogPrimitive } from "radix-ui"
import { cn } from "@/lib/utils"

export function Dialog(props: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogPortal(props: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

export function DialogClose(props: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return <DialogPrimitive.Overlay data-slot="dialog-overlay"
    className={cn("fixed inset-0 isolate z-50 docs-search-overlay", className)} {...props} />
}

// Search provides its own Esc button. The portal stays in the Docs theme or the open mobile drawer.
export function DialogContent({ container, onOverlayClick, className, children, ...props }: React.ComponentProps<typeof DialogPrimitive.Content> & {
  container: React.ComponentProps<typeof DialogPortal>["container"]
  onOverlayClick?: React.MouseEventHandler<HTMLDivElement>
}) {
  return <DialogPortal container={container}>
    {/* Radix usePointerDownOutside defers its document listener. The first completed
        tap can arrive earlier, so listen on the overlay from the moment it mounts. */}
    <DialogOverlay onClick={onOverlayClick} />
    <DialogPrimitive.Content data-slot="dialog-content" className={cn("fixed z-50 outline-none", className)} {...props}>
      {children}
    </DialogPrimitive.Content>
  </DialogPortal>
}

export function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="dialog-header" className={cn("flex flex-col gap-2", className)} {...props} />
}

export function DialogTitle(props: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title data-slot="dialog-title" {...props} />
}

export function DialogDescription(props: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description data-slot="dialog-description" {...props} />
}
