// Docs subset of https://ui.shadcn.com/r/styles/radix-nova/command.json
// Copyright (c) 2023 shadcn, MIT (public/licenses/shadcn.txt).
import * as React from "react"
import { Command as CommandPrimitive, useCommandState } from "cmdk"
import { cn } from "@/lib/utils"
import { DocsIcon } from "../DocsIcons"

export function Command({ className, ...props }: React.ComponentProps<typeof CommandPrimitive>) {
  return <CommandPrimitive data-slot="command"
    className={cn("flex min-w-0 flex-col overflow-hidden", className)} {...props} />
}

// cmdk 1.1.1 selectFirstItem can emit the value before selectedItemId exists in the DOM.
// Use the same stable id on the option and the combobox, including on first open and query changes.
const optionId = (value: string) => `docs-search-${encodeURIComponent(value)}`

// Inline the search-only InputGroup and addon, using the Docs icon and close action.
export function CommandInput({ className, children, ...props }: React.ComponentProps<typeof CommandPrimitive.Input>) {
  const active = useCommandState((state) => state.value)
  return <div data-slot="command-input-wrapper">
    <div data-slot="input-group" role="group" className="docs-search-field">
      <DocsIcon name="search" />
      <CommandPrimitive.Input data-slot="command-input" className={cn("min-w-0 w-full outline-none", className)}
        {...props} asChild>
        <input aria-activedescendant={active ? optionId(active) : undefined} />
      </CommandPrimitive.Input>
      {children}
    </div>
  </div>
}

export function CommandList({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.List>) {
  return <CommandPrimitive.List data-slot="command-list"
    className={cn("scroll-py-1 overflow-x-hidden overflow-y-auto outline-none", className)} {...props} />
}

export function CommandEmpty({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Empty>) {
  return <CommandPrimitive.Empty data-slot="command-empty" className={cn("p-4 text-center text-sm", className)} {...props} />
}

export function CommandGroup({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Group>) {
  return <CommandPrimitive.Group data-slot="command-group" className={cn("p-2", className)} {...props} />
}

export function CommandItem({ className, children, value, ...props }: React.ComponentProps<typeof CommandPrimitive.Item> & { value: string }) {
  return <CommandPrimitive.Item data-slot="command-item" value={value} asChild
    className={cn("relative flex cursor-pointer items-center justify-between gap-2 select-none", className)} {...props}>
    <div id={optionId(value)}>{children}</div>
  </CommandPrimitive.Item>
}
