import { expect } from "@playwright/test"

type Node = {
  role: string
  name: string
  properties: Record<string, unknown>
  children: Node[]
}
type Capture = { ax: Node[] }

const generic = (children: Node[] = []): Node => ({ role: "generic", name: "", properties: {}, children })
const staticText = (name: string): Node => ({ role: "StaticText", name, properties: {}, children: [] })
const labelRef = (name: string) => [{ text: name, valid: true }]

function verifyCheckbox(react: Node, native: Node, name: string, checked = false) {
  const common = { role: "checkbox", name, properties: { checked: String(checked), focusable: true, labelledby: labelRef(name) } }
  expect(react).toEqual({
    ...common,
    // Chromium adds this implicit default to the React button.
    properties: { ...common.properties, invalid: "false" },
    children: [generic([staticText(name)])],
  })
  // OpenUI5 CheckBoxRenderer.render labels its div from the internal Label and
  // paints a decorative U+E05B via themes/base/CheckBox.less only when checked.
  expect(native).toEqual({
    ...common,
    children: [
      generic(checked ? [generic([staticText("\uE05B")])] : []),
      generic([generic([generic([staticText(name)])])]),
    ],
  })
}

/**
 * Pair only the four nested choice subtrees in the pinned OpenUI5 fixtures.
 * DialogRenderer's named Content region and GridRenderer's cells put the real
 * sap.m.CheckBox elements on a different branch from the inline React dialog.
 * Once those exact controls agree, retire only their unmatched AX lines.
 * Keep the raw trees, snapshots and every other P6 difference for the ratchet.
 */
export function pairVariantManagementChoices(ours: Capture, reference: Capture, id: string, differences: string[]) {
  const roles = id === "variant-management-roles-open"
  const contexts = id === "variant-management-save-contexts"
  expect(id).toMatch(/^variant-management-(?:roles-open|save-(?:contexts|duplicate|options))$/)
  const title = roles ? "Select Roles" : "Save View"
  const react = roles ? ours.ax[0].children[0] : ours.ax[0]
  const native = reference.ax[0].children[1]
  expect(react).toMatchObject({ role: "dialog", name: title })
  expect(native).toMatchObject({ role: "dialog", name: title })
  const content = native.children[roles ? 4 : 2]
  expect(content).toMatchObject({ role: "region", name: "Content" })

  const paired = new Set<string>()
  const markPaired = (index: number) => {
    const path = `/ax/0/children/${roles ? "0/children/" : ""}${index}`
    const line = `${path}: ours ${JSON.stringify(react.children[index])}; UI5 undefined`
    expect(differences, `Expected the exact positional mismatch for ${id}${path}`).toContain(line)
    paired.add(line)
  }

  const nativeBody = content.children[0].children[0]
  if (roles) {
    const choices = nativeBody.children[0].children
    expect(choices).toHaveLength(2)
    for (const [index, name] of ["Sales Team", "Administrators"].entries()) {
      verifyCheckbox(react.children[index + 1], choices[index].children[0], name, index === 0)
      markPaired(index + 1)
    }
  } else {
    const options = nativeBody.children[2].children
    for (const [index, name] of ["Set as Default", "Public", "Apply Automatically"].entries()) {
      if (contexts && index === 1) {
        expect(options[index]).toEqual(generic())
        continue
      }
      const reactIndex = contexts && index === 2 ? 4 : index + 3
      verifyCheckbox(react.children[reactIndex], options[index].children[0], name)
      markPaired(reactIndex)
    }
    if (contexts) {
      const reactGroup = react.children[5], nativeGroup = nativeBody.children[3]
      const label = { role: "Legend", name: "", properties: {}, children: [staticText("Select Roles")] }
      for (const { children, ...group } of [reactGroup, nativeGroup]) {
        expect(group).toEqual({
          role: "group", name: "Select Roles", properties: { invalid: "false", labelledby: labelRef("Select Roles") },
        })
        expect(children).toHaveLength(3)
        expect(children[0]).toEqual(label)
      }
      for (const [index, name] of ["Sales Team", "Administrators"].entries()) {
        verifyCheckbox(reactGroup.children[index + 1], nativeGroup.children[index + 1], name)
      }
      markPaired(5)
    }
  }

  return differences.filter((line) => !paired.has(line))
}
