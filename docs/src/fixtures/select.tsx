import type * as React from "react"
import type { ValueState } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FioriLocaleProvider } from "@/lib/fiori-locale"
import de from "../../../registry/i18n/de.json"
import zh from "../../../registry/i18n/zh-CN.json"
import ar from "../../../registry/i18n/ar.json"

import { defineFixtures, readPageOptions } from "../fixture-types"

type Props = { options: string[]; selected: string; valueState?: ValueState; disabled?: boolean; groups?: { label: string; options: string[] }[]; locale?: string; channel?: "name" | "name-ref" | "description" | "description-ref"; rtl?: boolean }
const states = ["negative", "critical", "positive", "information"] as const
const grouped = { options: ["Standalone"], groups: [{ label: "First", options: ["Alpha", "Beta"] }, { label: "Second", options: ["Gamma"] }], selected: "Standalone" }

export default defineFixtures<Props>({
  name: "select",
  a11yDiffGroups: [
    {
      "cases": ["select", "select-disabled"],
      "diff": {
        "ignore": ["/ours/ax/0", "/ours/ax/0/children/0/children/0", "/ui5/ax/0"],
        "selectFieldParity": true,
        "reason": "SelectTemplate.js uses a tabindex=-1 div for a disabled combobox and describes Negative without aria-invalid. Petalo keeps its native disabled button and conveys the invalid state along with the same error description. The rendering wrappers have no state or semantics."
      }
    },
    {
      "cases": ["select-a11y-groups", "select-a11y-groups-rtl", "select-critical", "select-information", "select-negative", "select-positive"],
      "diff": {
        "ignore": ["/ours/ax/0", "/ours/ax/0/children/0/children/0", "/ours/ax/0/children/1", "/ui5/ax/0"],
        "selectFieldParity": true,
        "reason": "The clipped React description has an inert generic parent. SelectTemplate.js uses a clipped text node and describes Negative without aria-invalid. Petalo keeps the invalid state along with the same error description."
      }
    },
    {
      "cases": ["select-a11y-name", "select-a11y-name-rtl", "select-a11y-name-ref", "select-a11y-name-ref-rtl", "select-a11y-description-ref", "select-a11y-description-ref-rtl"],
      "diff": {
        "ignore": ["/ours/ax/0", "/ours/ax/0/children/0/children/0", "/ui5/ax/0/children/0"],
        "ui5FormHosts": ["/ui5/ax/0"],
        "selectFieldParity": true,
        "reason": "Select.js resolves referenced names and descriptions through the form-associated custom host before SelectTemplate.js emits aria-label and a clipped description copy. React retains the original native IDREFs. Verify the exact target and matched computed text."
      }
    },
    {
      "cases": ["select-a11y-description", "select-a11y-description-rtl"],
      "diff": {
        "ignore": ["/ours/ax/0", "/ours/ax/0/children/0/children/0", "/ours/ax/0/children/1", "/ui5/ax/0/children/0"],
        "ui5FormHosts": ["/ui5/ax/0"],
        "selectFieldParity": true,
        "reason": "SelectTemplate.js renders the resolved direct description as clipped text. React's equivalent is inside one inert generic wrapper. The form-associated SAP host retains only implicit invalid=false."
      }
    }
  ],
  cases: ([
    ...(["name", "name-ref", "description", "description-ref"] as const).flatMap((channel) => [false, true].map((rtl) => ({ id: `select-a11y-${channel}${rtl ? "-rtl" : ""}`, props: { options: ["Germany", "France"], selected: "Germany", channel, rtl } }))),
    { id: "select-a11y-groups", props: { options: ["Germany", "France", "China"], selected: "Germany", groups: [{ label: "Region 1", options: ["Germany", "France"] }, { label: "Region 2", options: ["China"] }] } },
    { id: "select-a11y-groups-rtl", props: { options: ["Germany", "France", "China"], selected: "Germany", groups: [{ label: "Region 1", options: ["Germany", "France"] }, { label: "Region 2", options: ["China"] }], rtl: true } },
    { id: "select", props: { options: ["Germany", "France", "China"], selected: "Germany" } },
    ...["de-DE", "zh-CN", "ar-EG"].map(locale => ({ id: `select-l10n-${locale}`, props: { ...grouped, locale } })),
    ...states.map((valueState) => ({ id: `select-${valueState}`, props: { options: ["Germany", "France"], selected: "Germany", valueState } })),
    { id: "select-disabled", props: { options: ["Germany", "France"], selected: "Germany", disabled: true } },
  ] satisfies import("../fixture-types").FixtureCase<Props>[]).filter(fixture => !fixture.id.includes("-l10n-") || ("locale" in fixture.props && fixture.props.locale === readPageOptions().locale)),
  react: ({ options, selected, valueState, disabled, groups, channel, rtl, locale }) => {
    const query = new URLSearchParams(location.search)
    // Neutral classes exercise the same fixture paired to SAP.
    const classNames = query.has("select-customise")
      ? { root: "select-proof-root", trigger: "select-proof-trigger", valueContainer: "select-proof-value",
          icon: "select-proof-icon", content: "select-proof-content", viewport: "select-proof-viewport",
          group: "select-proof-group", item: "select-proof-item" }
      : undefined
    const requiredForm = query.has("select-required")
    const requestedState = states.find(candidate => candidate === query.get("select-value-state"))
    const state = valueState ?? requestedState
    const targetId = `select-a11y-${channel}${rtl ? "-rtl" : ""}-description-target`
    const stateDescription = state && query.has("select-description-ref") ? targetId : undefined
    const attributes = {
      "aria-label": channel === "name" ? "Country" : channel === "name-ref" ? undefined : "Select",
      "aria-labelledby": channel === "name-ref" ? targetId : undefined,
      "aria-description": channel === "description" ? "Choose an office location" : undefined,
      "aria-describedby": channel === "description-ref" ? targetId : stateDescription,
    }
    const field: React.ReactNode = <>
      {channel && <span hidden id={targetId}>{channel.startsWith("name") ? "Country" : "Choose an office location"}</span>}
      {stateDescription && <span hidden id={targetId}>Choose an office location</span>}
      <Select defaultValue={requiredForm ? undefined : selected} required={requiredForm} name={requiredForm ? "country" : undefined} disabled={disabled} classNames={classNames}
        texts={query.has("select-text-overrides") ? { valueMissing: "Please choose your office.", positiveType: "Selection accepted", positive: "Office confirmed", groupHeader: "Region" } : undefined}>
        <SelectTrigger wrapperClassName="w-(--w)" valueState={state} disabled={disabled} {...attributes}><SelectValue /></SelectTrigger>
        <SelectContent>{options.filter(option => !groups?.some(group => group.options.includes(option))).map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}{groups?.map(group => <SelectGroup key={group.label}><SelectLabel>{group.label}</SelectLabel>{group.options.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectGroup>)}</SelectContent>
      </Select>
    </>
    const wrapped = requiredForm ? <form>{field}</form> : field
    const content = rtl ? <span dir="rtl">{wrapped}</span> : wrapped
    return locale ? <FioriLocaleProvider locale={locale} texts={locale === "de-DE" ? de : locale === "zh-CN" ? zh : ar}>{content}</FioriLocaleProvider> : content
  },
})
