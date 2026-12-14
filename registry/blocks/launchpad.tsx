import * as React from "react"

import { useF6Navigation } from "@/lib/fiori-f6"

import AppShell from "@/components/blocks/app-shell"
import { Icon } from "@/components/ui/icon"
import { SideNavigation, SideNavigationGroup, SideNavigationItem, SideNavigationSubItem } from "@/components/ui/side-navigation"
import { Text } from "@/components/ui/text"
import { Title } from "@/components/ui/title"
import { actionSettings, customer, home, product, salesOrder, sysHelp } from "@/lib/fiori-icons"

// F6 follows ShellBar, SideNavigation, and the home application's tiles.
// Install on document so portalled Popup containers participate; duplicate block installations share one listener.
// Sample launchpad entry page with business app tiles and an optional side-navigation route picker.

const PAGES: Record<string, string> = {
  home: "Home",
  customers: "Customers",
  "customers-active": "Active customers",
  products: "Products",
  orders: "Sales orders",
  settings: "Settings",
}

const APPLICATIONS = [
  { id: "customers", icon: customer },
  { id: "products", icon: product },
  { id: "orders", icon: salesOrder },
]

export default function Launchpad({ logoSrc }: Pick<React.ComponentProps<typeof AppShell>, "logoSrc">) {
  useF6Navigation()
  const [value, setValue] = React.useState("home")
  const heading = React.useRef<HTMLHeadingElement>(null)
  const focusDestination = React.useRef(false)
  React.useLayoutEffect(() => {
    if (!focusDestination.current) return
    focusDestination.current = false
    heading.current?.focus()
  }, [value])
  return (
    <AppShell
      logoSrc={logoSrc}
      sideNavigation={({ collapsed }) => (
        <div data-slot="launchpad-navigation" className="h-full">
          <SideNavigation
            accessibleName="Main navigation"
            collapsed={collapsed}
            value={value}
            onValueChange={setValue}
            fixedItems={
              <>
                <SideNavigationItem text="Settings" value="settings" icon={actionSettings} />
                <SideNavigationItem text="Help" icon={sysHelp} unselectable />
              </>
            }
          >
            <SideNavigationItem text="Home" value="home" icon={home} />
            <SideNavigationGroup text="Business" defaultExpanded>
              <SideNavigationItem text="Customers" value="customers" icon={customer} defaultExpanded>
                <SideNavigationSubItem text="Active customers" value="customers-active" />
              </SideNavigationItem>
              <SideNavigationItem text="Products" value="products" icon={product} />
              <SideNavigationItem text="Sales orders" value="orders" icon={salesOrder} />
            </SideNavigationGroup>
          </SideNavigation>
        </div>
      )}
    >
      <div className="grid gap-4" data-slot="launchpad-page">
        <Title ref={heading} tabIndex={-1} level="H2" size="H3">{PAGES[value] ?? value}</Title>
        {value === "home" ? (
          <section aria-labelledby="launchpad-applications">
            <Title id="launchpad-applications" level="H3" size="H5" className="mb-4">Business Applications</Title>
            <ul className="grid grid-cols-[repeat(2,minmax(0,9.25rem))] gap-2 sm:flex sm:flex-wrap">
              {APPLICATIONS.map(({ id, icon }) => (
                <li key={id}>
                  {/* SAPUI5 GenericTileRenderer and base GenericTile.less: OneByOne application launcher. */}
                  <button type="button" data-slot="launchpad-app-tile" className="flex aspect-square w-full flex-col items-start justify-between rounded-(--sapTile_BorderCornerRadius) border border-(--sapTile_BorderColor) bg-(--sapTile_Background) p-4 text-start leading-[normal] text-(length:--sapFontHeader5Size) text-(--sapTile_TitleTextColor) shadow-(--sapContent_Shadow0) hover:bg-(--sapTile_Hover_Background) active:bg-(--sapTile_Active_Background) focus-visible:outline-(length:--sapContent_FocusWidth) focus-visible:outline-offset-[-0.25rem] focus-visible:outline-(--sapContent_FocusColor) sm:size-44"
                    onClick={() => {
                      focusDestination.current = true
                      setValue(id)
                    }}>
                    {PAGES[id]}
                    <Icon icon={icon} className="text-(--sapTile_IconColor)" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : <Text>Content for “{PAGES[value] ?? value}”.</Text>}
      </div>
    </AppShell>
  )
}

export { Launchpad }
