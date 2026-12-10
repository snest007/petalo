// Portions derived from SAP's open-source UI5 projects (UI5 Web Components for React 2.28.2),
// © SAP SE or an SAP affiliate company and UI5 contributors, licensed under Apache-2.0.
// Modified by petalo: ported to React. SPDX-License-Identifier: Apache-2.0

"use client"

import { useRef, type AriaAttributes, type ComponentProps, type KeyboardEvent } from "react"
import { Button } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { PopoverTrigger } from "@/components/ui/popover"
import { alert, error, information, sysEnter2 } from "@/lib/fiori-icons"
import { useFioriLocale, useFioriTexts } from "@/lib/fiori-locale"
import { cn } from "@/lib/utils"

declare const process: { env: { NODE_ENV?: string } }

export type MessageViewButtonSeverity = "none" | "negative" | "critical" | "positive" | "information"
export type MessageViewButtonSlot = "root" | "icon" | "counter"

const defaultTexts = {
  error: "Error", // WCR ERROR
  warning: "Warning", // WCR WARNING
  success: "Success", // WCR SUCCESS
  information: "Information", // WCR INFORMATION
  errorType: "Error Type", // WCR ERROR_TYPE
  warningType: "Warning Type", // WCR WARNING_TYPE
  successType: "Success Type", // WCR SUCCESS_TYPE
  informationType: "Information Type", // WCR INFORMATION_TYPE
}

export type MessageViewButtonTexts = typeof defaultTexts

const textKeys = {
  error: "wcr:ERROR",
  warning: "wcr:WARNING",
  success: "wcr:SUCCESS",
  information: "wcr:INFORMATION",
  errorType: "wcr:ERROR_TYPE",
  warningType: "wcr:WARNING_TYPE",
  successType: "wcr:SUCCESS_TYPE",
  informationType: "wcr:INFORMATION_TYPE",
} as const

const severityDetails = {
  negative: { icon: error, tooltip: "error", label: "errorType" },
  critical: { icon: alert, tooltip: "warning", label: "warningType" },
  positive: { icon: sysEnter2, tooltip: "success", label: "successType" },
  information: { icon: information, tooltip: "information", label: "informationType" },
} as const

const ownedProps = [
  "asChild", "children", "dangerouslySetInnerHTML", "id", "role", "type", "tabIndex", "title", "variant", "size", "badge",
  "data-slot", "data-severity", "data-state", "data-variant",
] as const
const nativeAria = ["aria-label", "aria-labelledby", "aria-description", "aria-describedby", "aria-keyshortcuts"] as const

export type MessageViewButtonProps = Omit<ComponentProps<"button">, typeof ownedProps[number] | keyof AriaAttributes>
  & Pick<AriaAttributes, typeof nativeAria[number]> & {
    severity?: MessageViewButtonSeverity
    /** Count of messages of the displayed severity. The counter is visible only when greater than zero. */
    counter?: number
    /** Join a parent Petalo Popover as its trigger. Control visibility on that Popover. */
    asPopoverTrigger?: boolean
    /** Optional id on the owned button, for consumers that need to refer to the trigger. */
    triggerId?: string
    /** Override the native title independently of the accessible name. */
    tooltip?: string
    locale?: string
    texts?: Partial<MessageViewButtonTexts>
    /** Experimental styling for the owned parts. */
    classNames?: Partial<Record<MessageViewButtonSlot, string>>
  }

/**
 * @accessibility UI5 Button's accessibleName, accessibleNameRef and accessibleDescription map to aria-label, aria-labelledby and aria-description on the button. aria-describedby and aria-keyshortcuts also reach the button. The role is always button, and the parent Popover supplies expanded, controls and hasPopup.
 * @accessibility Tab reaches the button. Enter activates on keydown and Space on release. Both use the button's click path. The button's type prevents submitting a surrounding form.
 */
export function MessageViewButton({
  severity = "negative", counter, asPopoverTrigger = false, triggerId, tooltip, disabled,
  locale: localeProp, texts, className, classNames, dir, ref, "aria-label": label,
  onKeyDown, onKeyUp, onBlur,
  ...nativeProps
}: MessageViewButtonProps) {
  const { locale, dir: localeDir, hasProvider } = useFioriLocale(localeProp)
  const resolved = useFioriTexts(defaultTexts, textKeys, texts, localeProp)
  const spacePressed = useRef(false)
  // WCR MessageViewButton/index.js getTypes uses Information for None and shows
  // the positive counter in the content and before the severity in the name.
  const appearance = severity === "none" ? "information" : severity
  const { icon, tooltip: tooltipKey, label: labelKey } = severityDetails[appearance]
  const count = counter !== undefined && Number.isFinite(counter) && counter > 0
    ? new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: 20 }).format(counter)
    : undefined

  const forwarded: Record<string, unknown> = nativeProps
  for (const key of Object.keys(forwarded)) {
    const ownsAria = key.startsWith("aria-") && !(nativeAria as readonly string[]).includes(key)
    if (!ownsAria && !(ownedProps as readonly string[]).includes(key)) continue
    if (process.env.NODE_ENV !== "production") console.warn(`MessageViewButton: ignored ownership prop ${key}`)
    delete forwarded[key]
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    // Button.js _onkeydown/_onkeyup/_onfocusout activate Enter on press and
    // Space on release, with Escape, Shift and focus loss canceling Space.
    // Own the click before consumer key handlers, through the same path as a
    // pointer click so onClick can still veto the Popover's toggle.
    const { key, repeat, currentTarget, shiftKey, altKey, ctrlKey, metaKey } = event
    const modified = shiftKey || altKey || ctrlKey || metaKey
    if (key === "Escape" || key === "Shift") spacePressed.current = false
    if ((key === "Enter" || key === " ") && !modified && !event.nativeEvent.isComposing) {
      event.preventDefault()
      if (!repeat && !currentTarget.disabled) {
        if (key === "Enter") currentTarget.click()
        else spacePressed.current = true
      }
    }
    onKeyDown?.(event)
  }

  function handleKeyUp(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === " " && spacePressed.current) {
      spacePressed.current = false
      event.preventDefault()
      event.currentTarget.click()
    }
    onKeyUp?.(event)
  }

  const button = <Button
    {...nativeProps}
    ref={ref}
    id={triggerId}
    type="button"
    disabled={disabled}
    dir={dir ?? (localeProp || hasProvider ? localeDir : undefined)}
    data-slot="message-view-button"
    data-severity={severity}
    size={count ? "default" : "icon"}
    className={cn(
      "fiori-message-view-button disabled:pointer-events-auto",
      "bg-(--_message-view-button-background) border-(--_message-view-button-border) text-(--_message-view-button-text)",
      "hover:bg-(--_message-view-button-background) hover:border-(--_message-view-button-border) hover:text-(--_message-view-button-text)",
      "active:bg-(--_message-view-button-background) active:border-(--_message-view-button-border) active:text-(--_message-view-button-text)",
      className, classNames?.root,
    )}
    title={tooltip ?? resolved[tooltipKey]}
    aria-label={label ?? (count ? `${count} ${resolved[labelKey]}` : resolved[labelKey])}
    onKeyDown={handleKeyDown}
    onKeyUp={handleKeyUp}
    onBlur={event => {
      spacePressed.current = false
      onBlur?.(event)
    }}
  >
    {/* ButtonTemplate.js renders a decorative icon and isolates the counter's text direction. */}
    <Icon icon={icon} data-slot="message-view-button-icon" className={classNames?.icon} />
    {count && <bdi data-slot="message-view-button-counter" className={classNames?.counter}>{count}</bdi>}
  </Button>

  // ButtonTemplate.js applies expanded, hasPopup and controls on the focusable button.
  return asPopoverTrigger ? <PopoverTrigger asChild>{button}</PopoverTrigger> : button
}
