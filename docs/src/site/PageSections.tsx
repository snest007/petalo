import * as React from "react"

export type PageSection = { id: string; label: string }

export function useActiveSection(sections: PageSection[]) {
  const [active, setActive] = React.useState(sections[0].id)

  React.useEffect(() => {
    const targets = sections.flatMap(({ id }) => document.getElementById(id) ?? []).reverse()
    const scroll = targets.at(-1)?.closest<HTMLElement>(".docs-scroll")
    if (!scroll) return

    const end = scroll.querySelector(".docs-pagination")
    let observer: IntersectionObserver | undefined
    let endObserver: IntersectionObserver | undefined
    const desktop = matchMedia("(min-width: 768px)")
    function observe() {
      observer?.disconnect()
      endObserver?.disconnect()
      const root = desktop.matches ? scroll : null
      const height = root?.clientHeight ?? document.documentElement.clientHeight
      const band = Math.min(144, Math.round(height * 0.18))
      const update = () => {
        const bounds = root?.getBoundingClientRect()
        const line = (bounds?.top ?? 0) + band
        // The final short section may never reach the reading band.
        const footerVisible = end && end.getBoundingClientRect().bottom <= (bounds?.bottom ?? height)
        const current = footerVisible ? targets[0] : targets.find((target) => target.getBoundingClientRect().top <= line)
        setActive(current?.id ?? sections[0].id)
      }
      observer = new IntersectionObserver(update, { root, rootMargin: `0px 0px -${height - band}px 0px` })
      targets.forEach((target) => observer?.observe(target))
      if (end) {
        endObserver = new IntersectionObserver(update, { root, threshold: 1 })
        endObserver.observe(end)
      }
      update()
    }

    const resize = new ResizeObserver(observe)
    resize.observe(scroll)
    addEventListener("resize", observe)
    observe()
    return () => {
      observer?.disconnect()
      endObserver?.disconnect()
      resize.disconnect()
      removeEventListener("resize", observe)
    }
  }, [sections])

  return active
}

export function PageSectionLinks({ sections, active }: { sections: PageSection[]; active: string }) {
  return <ul className="docs-section-links">{sections.map(({ id, label }) => <li key={id}>
    <a href={`#${id}`} aria-current={id === active ? "location" : undefined}>{label}</a>
  </li>)}</ul>
}
