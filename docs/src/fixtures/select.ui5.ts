import "@ui5/webcomponents/dist/Select.js"
import "@ui5/webcomponents/dist/Option.js"
import "@ui5/webcomponents/dist/OptionGroup.js"

import { defineUi5, FIELD_WIDTH, h } from "../fixture-types"
import { ui5State } from "./ui5-helpers"
import set from "./select"

export default defineUi5(set, ({ options, selected, valueState, disabled, groups, channel, rtl }) => {
  const query = new URLSearchParams(location.search)
  const requiredForm = query.has("select-required")
  const requestedState = (["negative", "critical", "positive", "information"] as const).find(candidate => candidate === query.get("select-value-state"))
  const state = valueState ?? requestedState
  const targetId = `select-a11y-${channel}${rtl ? "-rtl" : ""}-description-target-ui5`
  const el = h(
    "ui5-select",
    { "value-state": ui5State(state), disabled, required: requiredForm, name: requiredForm ? "country" : undefined,
      "accessible-name": channel === "name" ? "Country" : channel === "name-ref" ? undefined : "Select",
      "accessible-name-ref": channel === "name-ref" ? targetId : undefined,
      "accessible-description": channel === "description" ? "Choose an office location" : undefined,
      "accessible-description-ref": channel === "description-ref" ? targetId : undefined,
    },
    ...(requiredForm ? [h("ui5-option", { value: "", selected: true })] : []),
    ...options.filter(option => !groups?.some(group => group.options.includes(option))).map(o => h("ui5-option", { value: requiredForm ? o : undefined, selected: !requiredForm && o === selected }, o)),
    ...(groups?.map(group => h("ui5-option-group", { "header-text": group.label }, ...group.options.map(option => h("ui5-option", { value: requiredForm ? option : undefined, selected: !requiredForm && option === selected }, option)))) ?? [])
  )
  el.style.width = FIELD_WIDTH
  const field = requiredForm ? h("form", {}, el) : el
  return channel || rtl ? h("span", { dir: rtl ? "rtl" : undefined }, ...(channel ? [h("span", { hidden: true, id: targetId }, channel.startsWith("name") ? "Country" : "Choose an office location")] : []), field) : field
})
