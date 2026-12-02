import "@ui5/webcomponents/dist/Form.js"
import "@ui5/webcomponents/dist/FormGroup.js"
import "@ui5/webcomponents/dist/FormItem.js"
import "@ui5/webcomponents/dist/Input.js"
import "@ui5/webcomponents/dist/Label.js"
import "@ui5/webcomponents/dist/Text.js"

import { defineUi5, h } from "../fixture-types"
import set, { formCustomTexts, formData, formNameOverrides } from "./form"

export default defineUi5(set, ({ width, layout, labelSpan, groups, edit, header, itemSpacing, unnamedGroups, nameOverrides, customTexts }) => {
  const item = ([label, value]: [string, string]) => {
    const id = edit ? `form-fx-native-${label}` : undefined
    const required = edit && label === "Name"
    return h(
      "ui5-form-item",
      {},
      h("ui5-label", { slot: "labelContent", "show-colon": true, required, for: id }, label),
      edit ? h("ui5-input", { value, id, required }) : h("ui5-text", {}, value)
    )
  }
  const { root, group, contact } = formNameOverrides
  const form = h(
    "ui5-form",
    {
      layout,
      "accessible-name": customTexts ? formCustomTexts.formName : undefined,
      "accessible-name-ref": nameOverrides ? root.id : undefined,
      "label-span": labelSpan,
      "item-spacing": itemSpacing === "large" ? "Large" : undefined,
      "accessible-mode": edit ? "Edit" : undefined,
      "header-text": header ? "Supplier" : undefined,
    },
    ...(groups
      ? formData.map((g, index) => h("ui5-form-group", {
          "header-text": unnamedGroups ? undefined : g.group,
          "accessible-name-ref": nameOverrides && index === 0 ? group.id : undefined,
          "accessible-name": nameOverrides && index === 1 ? contact : customTexts ? formCustomTexts.groupName(index + 1) : undefined,
        }, ...g.items.map(item)))
      : formData.flatMap((g) => g.items).map(item))
  )
  form.style.width = width
  if (!nameOverrides) return form
  return h("div", {}, h("span", { id: root.id, hidden: true }, root.text), h("span", { id: group.id, hidden: true }, group.text), form)
})
