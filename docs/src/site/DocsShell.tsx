import * as React from "react"
import { Select } from "radix-ui"
import { blocks, categories, sidebarPages } from "./catalog"
import { DocsIcon, type DocsIconName } from "./DocsIcons"
import { PetaloMark } from "./PetaloMark"
import { storybookHref } from "./links"
import { THEMES, useDocsDisplay } from "./state"

const desktopQuery = "(min-width: 768px)"
const desktop = () => matchMedia(desktopQuery).matches
function subscribeDesktop(notify: () => void) {
  const media = matchMedia(desktopQuery)
  media.addEventListener("change", notify)
  return () => media.removeEventListener("change", notify)
}

export function SearchButton({ onClick }: { onClick: () => void }) {
  const mac = /Mac|iPhone|iPad/.test(navigator.platform)
  return <button type="button" className="docs-search-trigger" onClick={onClick} aria-keyshortcuts="Meta+K Control+K">
    <span className="docs-search-leading"><DocsIcon name="search" /><span className="docs-search-label">Search<span className="sr-only"> documentation</span></span></span>
    <kbd aria-hidden="true">{mac ? "⌘K" : "Ctrl K"}</kbd>
  </button>
}

export function ThemeControl() {
  const { display, setDisplay } = useDocsDisplay()
  return <Select.Root value={display.theme} onValueChange={(theme) => setDisplay({ theme })} dir={display.dir}>
    <Select.Trigger id="docs-theme" className="docs-theme" aria-label="Theme">
      <DocsIcon name="palette" />
      <Select.Value />
      <DocsIcon name="chevronDown" className="docs-theme-chevron" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Content position="popper" sideOffset={6} align="end" className="docs-theme-menu">
        <Select.Viewport>
          {THEMES.map(([value, label]) => <Select.Item key={value} value={value} className="docs-theme-option">
            <Select.ItemText>{label}</Select.ItemText>
            <Select.ItemIndicator className="docs-theme-check"><DocsIcon name="check" /></Select.ItemIndicator>
          </Select.Item>)}
        </Select.Viewport>
      </Select.Content>
    </Select.Portal>
  </Select.Root>
}

function DisplayControls() {
  const { display, setDisplay } = useDocsDisplay()
  return <div className="docs-display">
    <ThemeControl />
    <div className="docs-tabs" role="group" aria-label="Density">
      <button type="button" aria-pressed={display.density === "cozy"} onClick={() => setDisplay({ density: "cozy" })}>Cozy</button>
      <button type="button" id="docs-density" aria-pressed={display.density === "compact"} onClick={() => setDisplay({ density: "compact" })}>Compact</button>
    </div>
    <div className="docs-tabs" role="group" aria-label="Direction">
      <button type="button" aria-pressed={display.dir === "ltr"} onClick={() => setDisplay({ dir: "ltr" })}>LTR</button>
      <button type="button" aria-pressed={display.dir === "rtl"} onClick={() => setDisplay({ dir: "rtl" })}>RTL</button>
    </div>
    <a href={storybookHref} className="docs-text-button docs-banner-storybook" title="Storybook"><span>Storybook</span> <DocsIcon name="arrowUpRight" /></a>
  </div>
}

export function BrandLink() {
  return <a className="docs-brand" href="#/home"><PetaloMark />petalo</a>
}

const primary = [
  ["home", "home", "Overview"], ["floorplans", "layoutGrid", "Floorplans"], ["icons", "sparkles", "Icons"],
  ["i18n", "globe", "Localization"], ["all", "layers", "All demos"],
] as const

function Navigation({ route, onNavigate }: { route: string; onNavigate?: () => void }) {
  function link(name: string, title: string, icon?: DocsIconName, count?: number) {
    return <a key={name} href={`#/${name}`} aria-current={route === name ? "page" : undefined}
      onClick={(event) => { if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) onNavigate?.() }}>
      {icon && <DocsIcon name={icon} />}
      <span>{title}</span>{count && <span className="docs-count">{count}</span>}
    </a>
  }
  return <nav id="docs-navigation" aria-label="Component library navigation">
    <div className="docs-nav-list">{primary.map(([name, icon, title]) => link(name, title, icon, name === "floorplans" ? blocks.length : undefined))}</div>
    <div className="docs-nav-label">Components <span className="docs-count">{sidebarPages.length}</span></div>
    {categories.map((category) => <details key={category} open>
      <summary className="docs-summary"><DocsIcon name="chevronRight" className="docs-disclosure" />{category}</summary>
      <div className="docs-nav-list">
        {sidebarPages.filter((page) => page.category === category).map((page) => link(page.name, page.title))}
      </div>
    </details>)}
    <details open>
      <summary className="docs-summary"><DocsIcon name="chevronRight" className="docs-disclosure" />Floorplan examples</summary>
      <div className="docs-nav-list">{blocks.map(({ name, title }) => link(name, title))}</div>
    </details>
  </nav>
}

export function DocsShell({ route, title, category, onSearch, onDrawerChange, children }: {
  route: string
  title: string
  category?: string
  onSearch: () => void
  onDrawerChange?: (drawer: HTMLDialogElement | null) => void
  children: React.ReactNode
}) {
  const wide = React.useSyncExternalStore(subscribeDesktop, desktop)
  const [collapsed, setCollapsed] = React.useState(false)
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const drawer = React.useRef<HTMLDialogElement>(null)
  const content = React.useRef<HTMLDivElement>(null)
  const menu = React.useRef<HTMLButtonElement>(null)
  const collapse = React.useRef<HTMLButtonElement>(null)
  const focusToggle = React.useRef(false)

  React.useLayoutEffect(() => {
    if (wide || !drawer.current) return
    if (!mobileOpen) {
      if (drawer.current.open) drawer.current.close()
      return
    }
    if (!drawer.current.open) drawer.current.showModal()
    // A native modal makes the rest of the site inert. Release the search portal host on
    // both route changes (drawer closes) and breakpoint changes (drawer unmounts).
    onDrawerChange?.(drawer.current)
    return () => onDrawerChange?.(null)
  }, [wide, mobileOpen, onDrawerChange])

  React.useLayoutEffect(() => {
    if (!wide || !focusToggle.current) return
    focusToggle.current = false
    ;(collapsed ? menu : collapse).current?.focus()
  }, [wide, collapsed])

  React.useLayoutEffect(() => { content.current?.scrollTo(0, 0) }, [route])
  React.useEffect(() => setMobileOpen(false), [route])

  function toggleNavigation() {
    if (wide) {
      focusToggle.current = true
      setCollapsed(!collapsed)
    } else {
      setMobileOpen(true)
    }
  }

  const sidebar = <div className="docs-sidebar-inner">
    <div className="docs-sidebar-brand">
      <BrandLink />
      <button type="button" className="docs-button" ref={collapse} onClick={() => wide ? toggleNavigation() : setMobileOpen(false)}
        autoFocus={!wide} aria-label={wide ? "Collapse component navigation" : "Close component navigation"} aria-controls="docs-navigation">
        <DocsIcon name={wide ? "panelLeft" : "close"} />
      </button>
    </div>
    <SearchButton onClick={onSearch} />
    <Navigation route={route} onNavigate={wide ? undefined : () => setMobileOpen(false)} />
  </div>

  return <div className="docs-shell" data-docs-shell="" data-sidebar={wide && !collapsed ? "expanded" : "collapsed"}>
    <a className="docs-skip" href="#docs-content">Skip to content</a>
    {wide ? <aside className="docs-sidebar" hidden={collapsed}>{sidebar}</aside> : <dialog aria-label="Component navigation" className="docs-drawer"
      ref={drawer} onCancel={(event) => { event.preventDefault(); setMobileOpen(false) }} onClick={(event) => { if (event.target === event.currentTarget) setMobileOpen(false) }}>
      {sidebar}
    </dialog>}
    <div className="docs-inset">
      <header className="docs-banner">
        <div className="docs-breadcrumbs">
          {(!wide || collapsed) && <button ref={menu} id="docs-menu" type="button" className="docs-button" aria-label="Toggle component navigation"
            aria-controls="docs-navigation" aria-expanded={wide ? !collapsed : mobileOpen} onClick={toggleNavigation}><DocsIcon name={wide ? "panelLeft" : "menu"} /></button>}
          {wide && collapsed && <SearchButton onClick={onSearch} />}
          <div className="docs-trail">
            {category === "Floorplans" && <><a href="#/floorplans">Floorplans</a><DocsIcon name="chevronRight" className="docs-direction-icon" /></>}
            {category && category !== "Floorplans" && <><a href="#/all">Components</a><DocsIcon name="chevronRight" className="docs-direction-icon" /><span>{category}</span><DocsIcon name="chevronRight" className="docs-direction-icon" /></>}
            <span>{title}</span>
          </div>
        </div>
        <DisplayControls />
      </header>
      <div className="docs-scroll" ref={content}>{children}</div>
    </div>
  </div>
}
