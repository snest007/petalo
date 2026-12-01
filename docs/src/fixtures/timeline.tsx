import { calendar, email, phone } from "@/lib/fiori-icons"
import { Timeline, TimelineGroupItem, TimelineItem, type TimelineItemState, type TimelineLayout } from "@/components/ui/timeline"

import { FioriLocaleProvider } from "@/lib/fiori-locale"
import ar from "../../../registry/i18n/ar.json"
import de from "../../../registry/i18n/de.json"
import zh from "../../../registry/i18n/zh-CN.json"

import { defineFixtures, readPageOptions } from "../fixture-types"

const icons = { calendar, email, phone }

export type TimelineFixtureItem = {
  icon?: keyof typeof icons
  iconTooltip?: string
  name?: string
  clickable?: boolean
  title: string
  subtitle?: string
  text?: string
  state?: TimelineItemState
}
export type TimelineFixtureGroup = { group: string; collapsed?: boolean; items: TimelineFixtureItem[] }
export type TimelineFixtureEntry = TimelineFixtureItem | TimelineFixtureGroup

type Props = { layout?: TimelineLayout; width: string; entries: TimelineFixtureEntry[]; growing?: boolean; accessibleName?: string; dir?: "rtl" }
const packs = { "ar-EG": ar, "de-DE": de, "zh-CN": zh }

const meeting: TimelineFixtureItem = { icon: "calendar", name: "John Smith", title: "Weekly sync", subtitle: "Dec 21, 2026, 10:00" }
const call: TimelineFixtureItem = { icon: "phone", title: "Called supplier", subtitle: "Dec 20, 2026, 16:30", text: "Delivery confirmed." }
const mail: TimelineFixtureItem = { icon: "email", name: "Ann Lee", clickable: true, title: "Sent a message", subtitle: "Dec 19, 2026, 09:15" }
const plain: TimelineFixtureItem = { title: "Order created", subtitle: "Dec 18, 2026" }
const plain2: TimelineFixtureItem = { title: "Order approved", subtitle: "Dec 19, 2026" }
const tooltip: TimelineFixtureItem = { icon: "calendar", iconTooltip: "Meeting", title: "Supplier sync", state: "Positive" }

const isGroup = (e: TimelineFixtureEntry): e is TimelineFixtureGroup => "group" in e

const item = (e: TimelineFixtureItem, key: number) => (
  <TimelineItem
    key={key}
    icon={e.icon && icons[e.icon]}
    iconTooltip={e.iconTooltip}
    stateText={e.iconTooltip && new URLSearchParams(location.search).has("timeline-overrides") ? "Stage complete" : undefined}
    texts={e.iconTooltip && new URLSearchParams(location.search).has("timeline-overrides") ? { Positive: "Mapped text" } : undefined}
    name={e.name}
    nameClickable={e.clickable}
    titleText={e.title}
    subtitleText={e.subtitle}
    state={e.state}
  >
    {e.text}
  </TimelineItem>
)

export default defineFixtures<Props>({
  name: "timeline",
  cases: [
    { id: "timeline-tooltip", props: { width: "24rem", entries: [tooltip], accessibleName: "Orders" } },
    { id: "timeline-tooltip-rtl", props: { width: "24rem", entries: [tooltip], accessibleName: "Orders", dir: "rtl" } },
    { id: "timeline-vertical", props: { width: "24rem", entries: [meeting, call, mail] } },
    { id: "timeline-vertical-no-icons", props: { width: "24rem", entries: [plain, plain2, plain] } },
    { id: "timeline-vertical-mixed", props: { width: "24rem", entries: [meeting, plain, call, plain2] } },
    {
      id: "timeline-vertical-states",
      props: {
        width: "24rem",
        entries: [
          { icon: "calendar", title: "Positive", state: "Positive" },
          { icon: "calendar", title: "Negative", state: "Negative" },
          { icon: "calendar", title: "Critical", state: "Critical" },
          { icon: "calendar", title: "Information", state: "Information" },
        ],
      },
    },
    { id: "timeline-vertical-growing", props: { width: "24rem", entries: [meeting, call], growing: true } },
    { id: "timeline-vertical-group", props: { width: "24rem", entries: [meeting, { group: "Last week", items: [call, mail] }, plain] } },
    { id: "timeline-vertical-group-collapsed", props: { width: "24rem", entries: [meeting, { group: "Last week", collapsed: true, items: [call, mail] }, plain] } },
    { id: "timeline-horizontal", props: { layout: "Horizontal", width: "60rem", entries: [meeting, call, mail] } },
    { id: "timeline-horizontal-no-icons", props: { layout: "Horizontal", width: "50rem", entries: [plain, plain2, plain] } },
    { id: "timeline-horizontal-mixed", props: { layout: "Horizontal", width: "60rem", entries: [meeting, plain, call] } },
    { id: "timeline-horizontal-growing", props: { layout: "Horizontal", width: "50rem", entries: [meeting, call], growing: true } },
    { id: "timeline-horizontal-group", props: { layout: "Horizontal", width: "70rem", entries: [meeting, { group: "Last week", items: [call, mail] }] } },
    { id: "timeline-horizontal-group-collapsed", props: { layout: "Horizontal", width: "50rem", entries: [meeting, { group: "Last week", collapsed: true, items: [call, mail] }, plain] } },
  ],
  a11yDiffGroups: [
    {
      "cases": [
        "timeline-horizontal-group-collapsed",
        "timeline-vertical-group-collapsed"
      ],
      "diff": {
        "ignore": [
          "/ui5/ax/0/children/0/children/0/children/0/children/2",
          "/ui5/ax/0/children/0/children/0/children/0/children/2/children/0/children/2/children/0/children/0",
          "/snapshot/0/children/0/children/0/name",
          "/snapshot/0/children/0/children/0/text",
          "/snapshot/0/children/0/children/2/name",
          "/snapshot/0/children/0/children/2/text",
          "/ax/0/children/0/children/0/children/0/children/1/name",
          "/ax/0/children/0/children/0/children/0/children/4/name"
        ],
        "ui5FormHosts": [
          "/ui5/ax/0/children/0/children/0/children/0/children/2/children/0/children/2"
        ],
        "reason": "TimelineTemplate.js and TimelineGroupItemTemplate.js mount an unnamed group host and a form-associated ToggleButton. ButtonTemplate.js adds an inert text span. Keep the treeitem, button and all content. TimelineItem.js:_getAccessibleLabel separates visible fragments with commas and omits slotted body text. Preserve the full visible label for WCAG 2.5.3. The listed name leaves and the redundant Playwright text summaries differ. All roles, states and descendants remain compared."
      }
    },
    {
      "cases": [
        "timeline-vertical-group"
      ],
      "diff": {
        "ignore": [
          "/ui5/ax/0/children/0/children/0/children/0/children/2",
          "/ui5/ax/0/children/0/children/0/children/0/children/2/children/0/children/2/children/0/children/0",
          "/snapshot/0/children/0/children/0/name",
          "/snapshot/0/children/0/children/0/text",
          "/snapshot/0/children/0/children/1/children/1/children/0/name",
          "/snapshot/0/children/0/children/1/children/1/children/0/text",
          "/snapshot/0/children/0/children/1/children/1/children/1/name",
          "/snapshot/0/children/0/children/2/name",
          "/snapshot/0/children/0/children/2/text",
          "/ax/0/children/0/children/0/children/0/children/1/name",
          "/ax/0/children/0/children/0/children/0/children/2/children/3/children/1/name",
          "/ax/0/children/0/children/0/children/0/children/2/children/3/children/3/name",
          "/ax/0/children/0/children/0/children/0/children/4/name"
        ],
        "ui5FormHosts": [
          "/ui5/ax/0/children/0/children/0/children/0/children/2/children/0/children/2"
        ],
        "reason": "TimelineTemplate.js and TimelineGroupItemTemplate.js mount an unnamed group host and a form-associated ToggleButton. ButtonTemplate.js adds an inert text span. Keep the treeitem, button and all content. TimelineItem.js:_getAccessibleLabel separates visible fragments with commas and omits slotted body text. Preserve the full visible label for WCAG 2.5.3. The listed name leaves and the redundant Playwright text summaries differ. All roles, states and descendants remain compared."
      }
    },
    {
      "cases": [
        "timeline-horizontal-group"
      ],
      "diff": {
        "ignore": [
          "/ui5/ax/0/children/0/children/0/children/0/children/2",
          "/ui5/ax/0/children/0/children/0/children/0/children/2/children/0/children/1/children/0/children/0",
          "/snapshot/0/children/0/children/0/name",
          "/snapshot/0/children/0/children/0/text",
          "/snapshot/0/children/0/children/1/children/1/children/0/name",
          "/snapshot/0/children/0/children/1/children/1/children/0/text",
          "/snapshot/0/children/0/children/1/children/1/children/1/name",
          "/ax/0/children/0/children/0/children/0/children/1/name",
          "/ax/0/children/0/children/0/children/0/children/2/children/2/children/1/name",
          "/ax/0/children/0/children/0/children/0/children/2/children/2/children/3/name"
        ],
        "ui5FormHosts": [
          "/ui5/ax/0/children/0/children/0/children/0/children/2/children/0/children/1"
        ],
        "reason": "TimelineTemplate.js and TimelineGroupItemTemplate.js mount an unnamed group host and a form-associated ToggleButton. ButtonTemplate.js adds an inert text span. Keep the treeitem, button and all content. TimelineItem.js:_getAccessibleLabel separates visible fragments with commas and omits slotted body text. Preserve the full visible label for WCAG 2.5.3. The listed name leaves and the redundant Playwright text summaries differ. All roles, states and descendants remain compared."
      }
    },
    {
      "cases": [
        "timeline-vertical-growing",
        "timeline-horizontal-growing"
      ],
      "diff": {
        "ignore": [],
        "ui5FormHosts": [
          "/ui5/ax/0/children/0/children/0/children/0/children/4/children/0/children/0"
        ],
        "reason": "TimelineTemplate.js:moreRow mounts a form-associated ui5-button. Unwrap its inert outer host and retain the Load More button and its state."
      }
    }
  ],
  react: ({ layout = "Vertical", width, entries, growing, accessibleName, dir }) => {
    const { locale } = readPageOptions()
    const override = accessibleName && new URLSearchParams(location.search).has("timeline-overrides")
    return (
      <FioriLocaleProvider locale={locale} texts={packs[locale as keyof typeof packs]}>
        <Timeline
          layout={layout} growing={growing ? "Button" : "None"} style={{ width }} dir={dir} accessibleName={accessibleName}
          timelineText={override ? "Activity" : undefined}
          texts={override ? { timeline: "Mapped timeline text" } : undefined}
        >
          {entries.map((e, i) => isGroup(e) ? (
            <TimelineGroupItem key={i} groupName={e.group} defaultCollapsed={e.collapsed}>
              {e.items.map(item)}
            </TimelineGroupItem>
          ) : item(e, i))}
        </Timeline>
      </FioriLocaleProvider>
    )
  },
})
