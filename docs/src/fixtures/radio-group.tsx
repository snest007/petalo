import type { ValueState } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"

import { defineFixtures } from "../fixture-types"
import { ChoiceLocale } from "./choice-locale.cases"

type Props = { checked?: boolean; text?: string; disabled?: boolean; readOnly?: boolean; valueState?: ValueState; nameRef?: boolean; requiredGroup?: boolean }
const states = ["negative", "critical", "positive", "information"] as const

export default defineFixtures<Props>({
  name: "radio-group",
  cases: [
    { id: "radio-group", props: {} },
    { id: "radio-group-checked", props: { checked: true } },
    { id: "radio-group-text", props: { text: "Option A" }, interact: { selector: '[data-slot="radio-group-item"]', ui5Selector: "ui5-radio-button" } },
    { id: "radio-group-text-checked", props: { text: "Option A", checked: true } },
    { id: "radio-group-name-ref", props: { nameRef: true } },
    { id: "radio-group-required-form", props: { requiredGroup: true } },
    { id: "radio-group-disabled", props: { text: "Disabled", disabled: true } },
    { id: "radio-group-disabled-checked", props: { text: "Disabled", disabled: true, checked: true } },
    { id: "radio-group-readonly", props: { text: "Read only", readOnly: true } },
    { id: "radio-group-readonly-checked", props: { text: "Read only", readOnly: true, checked: true } },
    ...states.map((valueState) => ({ id: `radio-group-${valueState}`, props: { valueState, text: "Option" } })),
    ...states.map((valueState) => ({ id: `radio-group-${valueState}-checked`, props: { valueState, checked: true } })),
  ],
  a11yDiff: {
    "radio-group": {"ignore":["/ax/0/children/0/properties/invalid"],"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-checked": {"ignore":["/ax/0/children/0/properties/invalid"],"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-text": {"ignore":["/ax/0/children/0/properties/invalid","/ours/ax/0/children/0/children/0"],"choice":{"labels":["/ui5/ax/0/children/0/children/0"]},"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-text-checked": {"ignore":["/ax/0/children/0/properties/invalid","/ours/ax/0/children/0/children/0"],"choice":{"labels":["/ui5/ax/0/children/0/children/0"]},"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-name-ref": {"ignore":["/ax/0/children/0/properties/invalid"],"choice":{"nameRef":"/ax/0/children/0"},"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-required-form": {"ignore":["/ax/0/children/0/children/0/properties/invalid","/ax/0/children/0/children/1/properties/invalid","/ours/ax/0/children/0/children/1/children/0","/ax/0/children/0/children/2/properties/invalid","/ours/ax/0/children/0/children/2/children/0"],"choice":{"disabledRadio":"/ax/0/children/0/children/1","labels":["/ui5/ax/0/children/0/children/1/children/0","/ui5/ax/0/children/0/children/2/children/0"]},"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-disabled": {"ignore":["/ax/0/children/0/properties/invalid","/ours/ax/0/children/0/children/0"],"choice":{"disabledRadio":"/ax/0/children/0","labels":["/ui5/ax/0/children/0/children/0"]},"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-disabled-checked": {"ignore":["/ax/0/children/0/properties/invalid","/ours/ax/0/children/0/children/0"],"choice":{"disabledRadio":"/ax/0/children/0","labels":["/ui5/ax/0/children/0/children/0"]},"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-readonly": {"ignore":["/ax/0/children/0/properties/invalid","/ours/ax/0/children/0/children/0"],"choice":{"labels":["/ui5/ax/0/children/0/children/0"]},"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-readonly-checked": {"ignore":["/ax/0/children/0/properties/invalid","/ours/ax/0/children/0/children/0"],"choice":{"labels":["/ui5/ax/0/children/0/children/0"]},"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-negative": {"ignore":["/ours/ax/0/children/0/children/0","/ours/ax/0/children/0/children/1"],"choice":{"invalid":{"ax":"/ax/0/children/0"},"labels":["/ui5/ax/0/children/0/children/0"]},"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-critical": {"ignore":["/ax/0/children/0/properties/invalid","/ours/ax/0/children/0/children/0","/ours/ax/0/children/0/children/1"],"choice":{"labels":["/ui5/ax/0/children/0/children/0"]},"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-positive": {"ignore":["/ax/0/children/0/properties/invalid","/ours/ax/0/children/0/children/0","/ours/ax/0/children/0/children/1"],"choice":{"labels":["/ui5/ax/0/children/0/children/0"]},"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-information": {"ignore":["/ax/0/children/0/properties/invalid","/ours/ax/0/children/0/children/0","/ours/ax/0/children/0/children/1"],"choice":{"labels":["/ui5/ax/0/children/0/children/0"]},"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-negative-checked": {"ignore":["/ours/ax/0/children/0/children/0"],"choice":{"invalid":{"ax":"/ax/0/children/0"}},"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-critical-checked": {"ignore":["/ax/0/children/0/properties/invalid","/ours/ax/0/children/0/children/0"],"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-positive-checked": {"ignore":["/ax/0/children/0/properties/invalid","/ours/ax/0/children/0/children/0"],"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "radio-group-information-checked": {"ignore":["/ax/0/children/0/properties/invalid","/ours/ax/0/children/0/children/0"],"reason":"RadioButtonTemplate.js uses a shadow Label and a div with tabindex. Chromium adds implicit button validity; Petalo also announces the negative state."}
  },
  react: ({ checked, text, disabled, readOnly, valueState, nameRef, requiredGroup }) => {
    const group = <RadioGroup defaultValue={checked ? "a" : undefined} aria-label="Group" required={requiredGroup} name={requiredGroup ? "delivery" : undefined}>
      <RadioGroupItem value="a" text={text} disabled={disabled} readOnly={readOnly} valueState={valueState}
        aria-label={text || nameRef ? undefined : "Radio"} aria-labelledby={nameRef ? "radio-reference-label" : undefined} />
      {requiredGroup && <><RadioGroupItem value="b" text="Pickup" disabled /><RadioGroupItem value="c" text="Courier" /></>}
    </RadioGroup>
    if (nameRef) return <><span id="radio-reference-label" hidden>Radio from reference</span>{group}</>
    return <ChoiceLocale>{requiredGroup ? <form className="contents">{group}</form> : group}</ChoiceLocale>
  },
})
