import * as React from "react"

import { useF6Navigation } from "@/lib/fiori-f6"
import { useIsPhone } from "@/lib/use-is-phone"

import { Avatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Icon } from "@/components/ui/icon"
import { NotificationList, NotificationListGroupItem, NotificationListItem } from "@/components/ui/notification-list"
import { Popover, PopoverAnchor, PopoverBody, PopoverContent, PopoverHeader, PopoverTitle } from "@/components/ui/popover"
import { ProductSwitch, ProductSwitchItem } from "@/components/ui/product-switch"
import { SearchItem, ShellBarSearch } from "@/components/ui/search"
import { ShellBar, ShellBarBranding, ShellBarItem, type ShellBarClickEvent } from "@/components/ui/shell-bar"
import { SideNavigationLayoutContext } from "@/components/ui/side-navigation"
import { Text } from "@/components/ui/text"
import { Title } from "@/components/ui/title"
import { UserMenu, UserMenuItem } from "@/components/ui/user-menu"
import { actionSettings, customer, globe, home, menu2, product, settings, sysHelp, travelExpense } from "@/lib/fiori-icons"

// F6 follows the shell, optional navigation and application content groups in DOM order.
// Install on document so portalled Popup containers participate; duplicate block installations share one listener.
// SAP Fiori launchpad-style shell: a ShellBar wired to the notifications, user menu and product switch popovers, above a
// side navigation slot and the page's content. Sample data is inline; replace it with your own.

// Default brand mark: Petalo 4-petal emblem (matches public/petalo-mark.svg).
const LOGO =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="152 152 720 720" width="24" height="24" fill="none"><defs><linearGradient id="p1" x1="305" y1="538" x2="465" y2="195" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#0C44DB"/><stop offset="40%" stop-color="#0284FF"/><stop offset="100%" stop-color="#08C7FF"/></linearGradient><linearGradient id="p2" x1="486" y1="305" x2="829" y2="465" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#0936C4"/><stop offset="40%" stop-color="#0875FA"/><stop offset="100%" stop-color="#00BBFF"/></linearGradient><linearGradient id="p3" x1="719" y1="486" x2="559" y2="829" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#06238D"/><stop offset="40%" stop-color="#0E55EA"/><stop offset="100%" stop-color="#01A5FF"/></linearGradient><linearGradient id="p4" x1="538" y1="719" x2="195" y2="559" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#0936C4"/><stop offset="40%" stop-color="#0875FA"/><stop offset="100%" stop-color="#00BBFF"/></linearGradient><clipPath id="o"><rect x="150" y="450" width="318" height="118"/></clipPath></defs><path d="M330 486h32a176 176 0 0 1 176 176v32a148 148 0 0 1-148 148H264a82 82 0 0 1-82-82V634a148 148 0 0 1 148-148Z" fill="url(#p4)"/><path d="M662 486h32a148 148 0 0 1 148 148v126a82 82 0 0 1-82 82H634a148 148 0 0 1-148-148v-32a176 176 0 0 1 176-176Z" fill="url(#p3)"/><path d="M634 182h126a82 82 0 0 1 82 82v126a148 148 0 0 1-148 148h-32a176 176 0 0 1-176-176v-32a148 148 0 0 1 148-148Z" fill="url(#p2)"/><path d="M264 182h126a148 148 0 0 1 148 148v32a176 176 0 0 1-176 176h-32a148 148 0 0 1-148-148V264a82 82 0 0 1 82-82Z" fill="url(#p1)"/><g clip-path="url(#o)"><path d="M330 486h32a176 176 0 0 1 176 176v32a148 148 0 0 1-148 148H264a82 82 0 0 1-82-82V634a148 148 0 0 1 148-148Z" fill="url(#p4)"/></g></svg>`
  )

const PRODUCTS = [
  { icon: home, title: "Home", subtitle: "Launchpad" },
  { icon: customer, title: "Customers", subtitle: "CRM" },
  { icon: product, title: "Products", subtitle: "Catalog" },
  { icon: travelExpense, title: "Travel & Expenses", subtitle: "Concur" },
  { icon: settings, title: "Settings" },
  { icon: sysHelp, title: "Support", subtitle: "Help Portal" },
]

const NOTIFICATIONS = [
  { id: "delayed", group: "Orders", title: "Order #2565 delayed", text: "Shipping was delayed by the carrier.", state: "negative", notes: ["Logistics", "3 Hours"] },
  { id: "shipped", group: "Orders", title: "Order #2566 shipped", text: "The order left the warehouse.", state: "positive", notes: ["Logistics", "1 Day"] },
  { id: "requisition", group: "Approvals", title: "Purchase requisition", text: "Needs your approval.", state: "information", notes: ["Anna Bauer"] },
] as const

const narrowNavigation = "(width < 600px)"
const isNarrowNavigation = () => window.matchMedia(narrowNavigation).matches

function subscribeToNavigationWidth(callback: () => void) {
  const media = window.matchMedia(narrowNavigation)
  media.addEventListener("change", callback)
  return () => media.removeEventListener("change", callback)
}

type OpenPopup = { name: "notifications" | "profile" | "products"; target: HTMLElement } | null

type AppShellProps = {
  /** @experimental Source of the decorative shell logo. The branding link is named by its title. */
  logoSrc?: string
  /**
   * The side navigation, shown between the bar and the content (e.g. <SideNavigation collapsed={collapsed} />).
   * With a function, the bar's menu button collapses and expands it; a node is simply shown. Without it, no button.
   */
  sideNavigation?: React.ReactNode | ((state: { collapsed: boolean }) => React.ReactNode)
  /** The page. Defaults to a placeholder. */
  children?: React.ReactNode
}

/** A popover positioned against whichever element the shell bar reports as `targetRef` (the overflow button, once it has moved there). */
function ShellPopover({ target, onClose, title, children, ...props }: Omit<React.ComponentProps<typeof PopoverContent>, "title"> & { target: HTMLElement | null; onClose: () => void; title?: string }) {
  // The target is cleared on close, but it still anchors the closing surface and gets the focus back.
  const last = React.useRef(target)
  if (target) last.current = target
  // Decided as it closes: Radix's close-focus callback can run later, when focus may be in another popup's hands.
  const surface = React.useRef<HTMLDivElement>(null)
  const restoreFocus = React.useRef(false)
  React.useLayoutEffect(() => {
    if (target) return
    const active = document.activeElement
    restoreFocus.current = active === document.body || !!surface.current?.contains(active)
  }, [target])
  return (
    <Popover open={!!target} onOpenChange={(o) => !o && onClose()}>
      <PopoverAnchor virtualRef={last as React.RefObject<HTMLElement>} />
      <PopoverContent
        ref={surface}
        side="bottom"
        align="end"
        hideArrow
        // The button that opened it toggles it on its own click.
        onInteractOutside={(e) => {
          if (last.current?.contains(e.target as Node)) e.preventDefault()
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          if (restoreFocus.current && document.activeElement === document.body) last.current?.focus()
        }}
        {...props}
      >
        {title && (
          <PopoverHeader>
            <PopoverTitle>{title}</PopoverTitle>
          </PopoverHeader>
        )}
        <PopoverBody className="p-0">{children}</PopoverBody>
      </PopoverContent>
    </Popover>
  )
}

export default function AppShell({ logoSrc = LOGO, sideNavigation, children }: AppShellProps) {
  useF6Navigation()
  const [popup, setPopup] = React.useState<OpenPopup>(null)
  const [closed, setClosed] = React.useState<string[]>([])
  const [read, setRead] = React.useState<string[]>([])
  const [desktopCollapsed, setDesktopCollapsed] = React.useState(false)
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const narrow = React.useSyncExternalStore(subscribeToNavigationWidth, isNarrowNavigation, () => false)
  const phone = useIsPhone()
  const overlayNavigation = narrow || phone
  const managedNavigation = typeof sideNavigation === "function"
  const toggleRef = React.useRef<HTMLButtonElement>(null)
  const navigationId = React.useId()
  const collapsed = overlayNavigation ? !mobileOpen : desktopCollapsed
  const closeMobileNavigation = () => {
    setMobileOpen(false)
    toggleRef.current?.focus()
  }
  const notifications = NOTIFICATIONS.filter((n) => !closed.includes(n.id))
  const unread = notifications.filter((n) => !read.includes(n.id)).length
  const groups = [...new Set(notifications.map((n) => n.group))]

  const toggle = (name: NonNullable<OpenPopup>["name"]) => (e: ShellBarClickEvent) => {
    setPopup((p) => (p?.name === name ? null : { name, target: e.targetRef }))
  }
  const close = () => setPopup(null)
  const targetOf = (name: NonNullable<OpenPopup>["name"]) => (popup?.name === name ? popup.target : null)

  return (
    <div data-slot="app-shell" className="flex h-dvh flex-col bg-(--sapBackgroundColor) font-(family-name:--sapFontFamily) text-(--sapTextColor)">
      <ShellBar
        className="shrink-0"
        startButton={
          managedNavigation ? (
            <Button ref={toggleRef} variant="transparent" size="icon" aria-label={collapsed ? "Expand navigation" : "Collapse navigation"} aria-expanded={!collapsed} aria-controls={navigationId}
              onClick={() => overlayNavigation ? setMobileOpen((open) => !open) : setDesktopCollapsed((value) => !value)}>
              <Icon icon={menu2} />
            </Button>
          ) : undefined
        }
        branding={<ShellBarBranding href="#" logo={<img src={logoSrc} alt="" />}>Corporate Portal</ShellBarBranding>}
        search={
          <ShellBarSearch placeholder="Search">
            <SearchItem text="Sales orders" />
            <SearchItem text="Sales analytics" description="Report" />
            <SearchItem text="Suppliers" />
          </ShellBarSearch>
        }
        showNotifications
        notificationsCount={unread ? String(unread) : undefined}
        onNotificationsClick={toggle("notifications")}
        profile={<Avatar initials="JD" />}
        onProfileClick={toggle("profile")}
        showProductSwitch
        onProductSwitchClick={toggle("products")}
        accessibilityAttributes={{
          notifications: { hasPopup: "dialog", expanded: popup?.name === "notifications" },
          profile: { hasPopup: "menu", expanded: popup?.name === "profile" },
          product: { hasPopup: "dialog", expanded: popup?.name === "products" },
        }}
      >
        <ShellBarItem key="help" icon={sysHelp} text="Help" />
      </ShellBar>

      <ShellPopover target={targetOf("notifications")} onClose={close} title="Notifications" aria-label="Notifications" className="w-[30rem] max-w-[calc(100vw-20px)]">
        <NotificationList
          noDataText="You do not have any notifications."
          onItemClick={(id) => setRead((r) => [...r, id])}
          onItemClose={(id) => setClosed((c) => [...c, id])}
        >
          {groups.map((g) => (
            <NotificationListGroupItem key={g} value={g} titleText={g}>
              {notifications
                .filter((n) => n.group === g)
                .map((n) => (
                  <NotificationListItem key={n.id} value={n.id} titleText={n.title} state={n.state} read={read.includes(n.id)} showClose footnotes={[...n.notes]}>
                    {n.text}
                  </NotificationListItem>
                ))}
            </NotificationListGroupItem>
          ))}
        </NotificationList>
      </ShellPopover>

      <ShellPopover target={targetOf("products")} onClose={close} aria-label="Products" className="max-w-[calc(100vw-20px)]">
        <ProductSwitch>
          {PRODUCTS.map((p) => (
            <ProductSwitchItem key={p.title} icon={p.icon} titleText={p.title} subtitleText={p.subtitle} onClick={close} />
          ))}
        </ProductSwitch>
      </ShellPopover>

      <UserMenu
        open={popup?.name === "profile"}
        onOpenChange={(o) => !o && close()}
        opener={targetOf("profile")}
        account={{ titleText: "John Doe", subtitleText: "john.doe@example.com", avatarInitials: "JD" }}
        showManageAccount
      >
        <UserMenuItem value="settings" icon={actionSettings}>Settings</UserMenuItem>
        <UserMenuItem value="language" icon={globe} additionalText="English">Language</UserMenuItem>
        <UserMenuItem value="help" icon={sysHelp}>Help</UserMenuItem>
      </UserMenu>

      <div className="relative flex min-h-0 flex-1">
        {managedNavigation ? (
          // NavigationLayout.js _isSmallScreen/_handleItemClick: overlay takes the available width and closes on selection.
          <div id={navigationId} data-overlay={overlayNavigation || undefined}
            className="data-[overlay]:absolute data-[overlay]:inset-0 data-[overlay]:z-2 data-[overlay]:[&_[data-slot=side-navigation]]:w-full"
            hidden={overlayNavigation && collapsed}
            onKeyDown={(event) => {
              if (overlayNavigation && event.key === "Escape" && !event.defaultPrevented) closeMobileNavigation()
            }}>
            <SideNavigationLayoutContext.Provider value={{ collapsed, onItemClick: overlayNavigation ? closeMobileNavigation : undefined }}>
              {sideNavigation({ collapsed })}
            </SideNavigationLayoutContext.Provider>
          </div>
        ) : sideNavigation}
        <main data-sap-ui-fastnavgroup="true" inert={managedNavigation && overlayNavigation && mobileOpen || undefined} className="min-w-0 flex-1 overflow-auto p-4 sm:p-8">
          {children ?? (
            <Card className="max-w-3xl">
              <div className="grid gap-2 p-4">
                <Title level="H3">Welcome to the launchpad</Title>
                <Text>Your page goes here. Pass it as children, and your side navigation as the sideNavigation prop.</Text>
              </div>
            </Card>
          )}
        </main>
      </div>
    </div>
  )
}

export { AppShell, type AppShellProps }
