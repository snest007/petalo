import { expect, test } from "@playwright/test"
import { expectNamedControls } from "./accessibility"

const grid = (cell: string) => `<div role="grid" aria-label="Views"><div role="row"><div role="gridcell">Standard</div>${cell}</div></div>`

test("a completely empty gridcell needs no name", async ({ page }) => {
  await page.setContent(grid('<div role="gridcell" tabindex="-1"></div>'))
  await expectNamedControls(page)
})

for (const [label, cell] of [
  ["an empty element inside it", '<div role="gridcell"><span class="icon"></span></div>'],
  ["an unnamed button inside it", '<div role="gridcell"><button></button></div>'],
]) {
  test(`a gridcell with ${label} still needs a name`, async ({ page }) => {
    await page.setContent(grid(cell))
    await expect(expectNamedControls(page)).rejects.toThrow(/toHaveAccessibleName/)
  })
}

const groupedCell = (content: string) => `<div role="treegrid" aria-label="Inventory">
  <div role="row" data-grouped="true">
    <div role="gridcell" data-slot="analytical-table-cell" aria-labelledby="value">${content}</div>
  </div>
</div>`
const analyticalTableStory = { story: "data-analytical-table--grouped", theme: "sap_horizon" }

test("AnalyticalTable accepts an empty group value referenced by its cell", async ({ page }) => {
  await page.setContent(groupedCell('<span id="value" data-slot="analytical-table-cell-content" aria-hidden="true"></span>'))
  await expectNamedControls(page, analyticalTableStory)
  await expect(expectNamedControls(page)).rejects.toThrow(/toHaveAccessibleName/)
})

test("AnalyticalTable still checks an empty customized group cell for a name", async ({ page }) => {
  await page.setContent(groupedCell('<span id="value" data-slot="analytical-table-cell-content"></span>'))
  await expect(expectNamedControls(page, analyticalTableStory)).rejects.toThrow(/toHaveAccessibleName/)
})

// Focusable movement handles (role=img, tabindex=0) need a name only while they are in the accessibility tree.
test("a focusable image handle hidden by a modal needs no name", async ({ page }) => {
  await page.setContent('<div aria-hidden="true"><div role="img" tabindex="0"></div></div><div role="alertdialog" aria-label="Warning"></div>')
  await expectNamedControls(page)
})

test("a visible focusable image handle still needs a name", async ({ page }) => {
  await page.setContent('<div role="img" tabindex="0"></div>')
  await expect(expectNamedControls(page)).rejects.toThrow(/toHaveAccessibleName/)
})
