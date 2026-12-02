import { Form, FormGroup, FormItem } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Text } from "@/components/ui/text"

import { FioriLocaleProvider } from "@/lib/fiori-locale"
import ar from "../../../registry/i18n/ar.json"
import de from "../../../registry/i18n/de.json"
import zh from "../../../registry/i18n/zh-CN.json"

import { defineFixtures, readPageOptions } from "../fixture-types"

/** 40rem = 640px: the M range (600–1024px). 30rem = S range. */
export const FORM_WIDTH_M = "40rem"
export const FORM_WIDTH_S = "30rem"
const formLocalePacks = { "de-DE": de, "zh-CN": zh, "ar-EG": ar }
export const formCustomTexts = {
  formName: "Vendor details",
  groupName: (position: number) => `Section ${position}`,
}
export const formNameOverrides = {
  root: { id: "form-fx-root-label", text: "Vendor record" },
  group: { id: "form-fx-group-label", text: "Warehouse" },
  contact: "Supplier contact",
}

type Props = {
  width: string
  layout?: string
  labelSpan?: string
  groups?: boolean
  edit?: boolean
  unnamedGroups?: boolean
  nameOverrides?: boolean
  customTexts?: boolean
  header?: boolean
  itemSpacing?: "normal" | "large"
}

export const formData: { group: string; items: [string, string][] }[] = [
  { group: "Address", items: [["Name", "Red Point Stores"], ["Street", "Main St 1618"], ["City", "Walldorf"]] },
  { group: "Contact", items: [["Phone", "+49 6227 747474"], ["Email", "john@sap.com"]] },
]

export default defineFixtures<Props>({
  name: "form",
  cases: [
    { id: "form-one-column", props: { width: FORM_WIDTH_M, header: true } },
    { id: "form-two-columns", props: { width: FORM_WIDTH_M, layout: "S1 M2 L2 XL3", groups: true, header: true } },
    { id: "form-label-span-top", props: { width: FORM_WIDTH_M, labelSpan: "S12 M12 L12 XL12", groups: true } },
    { id: "form-small", props: { width: FORM_WIDTH_S, groups: true } },
    { id: "form-edit", props: { width: FORM_WIDTH_M, layout: "S1 M2 L2 XL3", groups: true, edit: true, header: true } },
    { id: "form-unnamed-groups", props: { width: FORM_WIDTH_M, groups: true, unnamedGroups: true } },
    { id: "form-name-refs", props: { width: FORM_WIDTH_M, groups: true, nameOverrides: true, header: true } },
    { id: "form-custom-texts", props: { width: FORM_WIDTH_M, groups: true, unnamedGroups: true, customTexts: true } },
    { id: "form-label-span-6", props: { width: FORM_WIDTH_M, labelSpan: "S12 M6 L6 XL6", itemSpacing: "large" } },
  ],
  a11yDiffGroups: [
    { "cases": ["form-custom-texts","form-unnamed-groups"], "diff": {
      "ignore": [
        "/ui5/ax/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/1/children/0/children/0",
        "/ui5/ax/0/children/0/children/2/children/0",
        "/ui5/ax/0/children/0/children/3/children/0/children/0",
        "/ui5/ax/0/children/0/children/4/children/0",
        "/ui5/ax/0/children/0/children/5/children/0/children/0",
        "/ui5/ax/0/children/1/children/0/children/0",
        "/ui5/ax/0/children/1/children/1/children/0/children/0",
        "/ui5/ax/0/children/1/children/2/children/0",
        "/ui5/ax/0/children/1/children/3/children/0/children/0"
      ],
      "reason": "UI5 FormTemplate, LabelTemplate and TextTemplate introduce unnamed state-free wrappers. Preserve every descendant."
    } },
    { "cases": ["form-edit"], "diff": {
      "ignore": [
        "/ui5/ax/0/children/0",
        "/ui5/ax/0/children/1/children/0",
        "/ui5/ax/0/children/1/children/1/children/0",
        "/ui5/ax/0/children/1/children/2/children/0/children/0/children/0",
        "/ui5/ax/0/children/1/children/2/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/1/children/3/children/0",
        "/ui5/ax/0/children/1/children/4/children/0/children/0/children/0",
        "/ui5/ax/0/children/1/children/4/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/1/children/5/children/0",
        "/ui5/ax/0/children/1/children/6/children/0/children/0/children/0",
        "/ui5/ax/0/children/1/children/6/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/2/children/0",
        "/ui5/ax/0/children/2/children/1/children/0",
        "/ui5/ax/0/children/2/children/2/children/0/children/0/children/0",
        "/ui5/ax/0/children/2/children/2/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/2/children/3/children/0",
        "/ui5/ax/0/children/2/children/4/children/0/children/0/children/0",
        "/ui5/ax/0/children/2/children/4/children/0/children/0/children/0/children/0"
      ],
      "reason": "Form.js:setItemsState leaves grouped items in Display. Preserve field names, required state, value, focus and label relationships while accounting for the extra term/definition roles and InputTemplate hosts.",
      "ui5FormHosts": ["/ui5/ax/0/children/1/children/2/children/0/children/0","/ui5/ax/0/children/1/children/4/children/0/children/0","/ui5/ax/0/children/1/children/6/children/0/children/0","/ui5/ax/0/children/2/children/2/children/0/children/0","/ui5/ax/0/children/2/children/4/children/0/children/0"],
      "formParity": "edit"
    } },
    { "cases": ["form-label-span-6"], "diff": {
      "ignore": [
        "/ui5/ax/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/1/children/0/children/0",
        "/ui5/ax/0/children/0/children/2/children/0",
        "/ui5/ax/0/children/0/children/3/children/0/children/0",
        "/ui5/ax/0/children/0/children/4/children/0",
        "/ui5/ax/0/children/0/children/5/children/0/children/0",
        "/ui5/ax/0/children/0/children/6/children/0",
        "/ui5/ax/0/children/0/children/7/children/0/children/0",
        "/ui5/ax/0/children/0/children/8/children/0",
        "/ui5/ax/0/children/0/children/9/children/0/children/0"
      ],
      "reason": "UI5 FormTemplate, LabelTemplate and TextTemplate introduce unnamed state-free wrappers. Preserve every descendant."
    } },
    { "cases": ["form-label-span-top","form-small"], "diff": {
      "ignore": [
        "/ui5/ax/0/children/0",
        "/ui5/ax/0/children/1/children/0/children/0",
        "/ui5/ax/0/children/1/children/1/children/0/children/0",
        "/ui5/ax/0/children/1/children/2/children/0",
        "/ui5/ax/0/children/1/children/3/children/0/children/0",
        "/ui5/ax/0/children/1/children/4/children/0",
        "/ui5/ax/0/children/1/children/5/children/0/children/0",
        "/ui5/ax/0/children/2",
        "/ui5/ax/0/children/3/children/0/children/0",
        "/ui5/ax/0/children/3/children/1/children/0/children/0",
        "/ui5/ax/0/children/3/children/2/children/0",
        "/ui5/ax/0/children/3/children/3/children/0/children/0"
      ],
      "reason": "UI5 FormTemplate, LabelTemplate and TextTemplate introduce unnamed state-free wrappers. Preserve every descendant."
    } },
    { "cases": ["form-name-refs"], "diff": {
      "ignore": [
        "/ui5/ax/0/children/0",
        "/ui5/ax/0/children/1",
        "/ui5/ax/0/children/2/children/0/children/0",
        "/ui5/ax/0/children/2/children/1/children/0/children/0",
        "/ui5/ax/0/children/2/children/2/children/0",
        "/ui5/ax/0/children/2/children/3/children/0/children/0",
        "/ui5/ax/0/children/2/children/4/children/0",
        "/ui5/ax/0/children/2/children/5/children/0/children/0",
        "/ui5/ax/0/children/3",
        "/ui5/ax/0/children/4/children/0/children/0",
        "/ui5/ax/0/children/4/children/1/children/0/children/0",
        "/ui5/ax/0/children/4/children/2/children/0",
        "/ui5/ax/0/children/4/children/3/children/0/children/0"
      ],
      "reason": "Form.js:effectiveAccessibleName and FormGroup.js:getEffectiveAccessibleName resolve external references into aria-label. Preserve the exact names and valid React references after removing inert wrappers.",
      "formParity": "name-refs"
    } },
    { "cases": ["form-one-column"], "diff": {
      "ignore": [
        "/ui5/ax/0/children/0",
        "/ui5/ax/0/children/1/children/0/children/0",
        "/ui5/ax/0/children/1/children/1/children/0/children/0",
        "/ui5/ax/0/children/1/children/2/children/0",
        "/ui5/ax/0/children/1/children/3/children/0/children/0",
        "/ui5/ax/0/children/1/children/4/children/0",
        "/ui5/ax/0/children/1/children/5/children/0/children/0",
        "/ui5/ax/0/children/1/children/6/children/0",
        "/ui5/ax/0/children/1/children/7/children/0/children/0",
        "/ui5/ax/0/children/1/children/8/children/0",
        "/ui5/ax/0/children/1/children/9/children/0/children/0"
      ],
      "reason": "UI5 FormTemplate, LabelTemplate and TextTemplate introduce unnamed state-free wrappers. Preserve every descendant."
    } },
    { "cases": ["form-two-columns"], "diff": {
      "ignore": [
        "/ui5/ax/0/children/0",
        "/ui5/ax/0/children/1",
        "/ui5/ax/0/children/2/children/0/children/0",
        "/ui5/ax/0/children/2/children/1/children/0/children/0",
        "/ui5/ax/0/children/2/children/2/children/0",
        "/ui5/ax/0/children/2/children/3/children/0/children/0",
        "/ui5/ax/0/children/2/children/4/children/0",
        "/ui5/ax/0/children/2/children/5/children/0/children/0",
        "/ui5/ax/0/children/3",
        "/ui5/ax/0/children/4/children/0/children/0",
        "/ui5/ax/0/children/4/children/1/children/0/children/0",
        "/ui5/ax/0/children/4/children/2/children/0",
        "/ui5/ax/0/children/4/children/3/children/0/children/0"
      ],
      "reason": "UI5 FormTemplate, LabelTemplate and TextTemplate introduce unnamed state-free wrappers. Preserve every descendant."
    } }
  ],
  react: ({ width, layout, labelSpan, groups, edit, header, itemSpacing, unnamedGroups, nameOverrides, customTexts }) => {
    const item = ([label, value]: [string, string], key: string) => {
      const required = edit && label === "Name"
      return (
        <FormItem key={key} label={<Label showColon required={required} htmlFor={edit ? key : undefined}>{label}</Label>}>
          {edit ? <Input id={key} required={required} defaultValue={value} /> : <Text>{value}</Text>}
        </FormItem>
      )
    }
    const { root, group, contact } = formNameOverrides
    const explicitRoles = nameOverrides && new URLSearchParams(location.search).has("form-explicit-roles")
    const descriptionId = "form-fx-role-description"
    const form = (
      <Form
        texts={customTexts ? formCustomTexts : undefined}
        role={explicitRoles ? "search" : undefined}
        aria-label={explicitRoles ? "Supplier search" : undefined}
        aria-labelledby={nameOverrides && !explicitRoles ? root.id : undefined}
        aria-describedby={explicitRoles ? descriptionId : undefined}
        // 1rem: the font size the UI5 form inherits from its <body> (sets the line boxes around the texts).
        style={{ width, fontSize: "1rem" }}
        layout={layout}
        labelSpan={labelSpan}
        itemSpacing={itemSpacing}
        accessibleMode={edit ? "edit" : "display"}
        headerText={header ? "Supplier" : undefined}
      >
        {groups
          ? formData.map((g, index) => (
              <FormGroup
                key={g.group}
                headerText={unnamedGroups ? undefined : g.group}
                role={explicitRoles && index === 0 ? "group" : undefined}
                aria-labelledby={nameOverrides && index === 0 ? group.id : undefined}
                aria-describedby={explicitRoles && index === 0 ? descriptionId : undefined}
                accessibleName={nameOverrides && index === 1 ? contact : undefined}
              >
                {g.items.map((it) => item(it, `form-fx-${width}-${g.group}-${it[0]}`))}
              </FormGroup>
            ))
          : formData.flatMap((g) => g.items).map((it) => item(it, `form-fx-${it[0]}`))}
      </Form>
    )
    if (nameOverrides) {
      return (
        <div>
          <span hidden id={root.id}>{root.text}</span>
          <span hidden id={group.id}>{group.text}</span>
          {explicitRoles && <span hidden id={descriptionId}>Use the fields to find a supplier</span>}
          {form}
        </div>
      )
    }
    const locale = readPageOptions().locale as keyof typeof formLocalePacks | undefined
    return locale && formLocalePacks[locale] ? <FioriLocaleProvider locale={locale} texts={formLocalePacks[locale]}>{form}</FioriLocaleProvider> : form
  },
})
