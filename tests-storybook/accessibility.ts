import AxeBuilder from "@axe-core/playwright"
import { expect, type Locator, type Page, type TestInfo } from "@playwright/test"
import { classifyS3UnnamedModeControl, s3ComponentDefect, type AuditContext } from "./known-issues"

export async function waitForStoryFinished(page: Page) {
  // Storybook 10.6 StoryRender finishes addon-a11y's afterEach scan before phase
  // "finished". Wait for that real lifecycle state so the two axe runs cannot overlap.
  await page.waitForFunction(() => {
    const render = (window as Window & { __STORYBOOK_PREVIEW__?: { currentRender?: { type?: string; phase?: string } } }).__STORYBOOK_PREVIEW__?.currentRender
    return render?.type !== "story" || render.phase === "finished"
  })
}

export async function axeViolations(page: Page, theme: string, include?: string) {
  await waitForStoryFinished(page)
  let builder = new AxeBuilder({ page }).disableRules(["color-contrast"])
  if (include) builder = builder.include(include)
  const result = await builder.analyze()
  if (theme === "sap_horizon") {
    // Exactly tests/a11y.spec.ts's Morning contrast exclusion. Disabled controls
    // remain in the complete non-contrast audit; no ARIA rule is disabled.
    let contrast = new AxeBuilder({ page }).withRules(["color-contrast"]).exclude("[disabled]").exclude("[data-disabled]")
    if (include) contrast = contrast.include(include)
    result.violations.push(...(await contrast.analyze()).violations)
  }
  return result.violations
}

function isBlankAnalyticalTableCell(cell: Locator) {
  return cell.evaluate(node => {
    if (!node.matches('[data-slot="analytical-table-cell"]') || node.hasAttribute("aria-label") ||
        node.textContent?.trim() || node.childElementCount !== 1) return false
    const content = node.firstElementChild!
    const labelledBy = node.getAttribute("aria-labelledby")

    // WCR's default Cell and useA11y.setCellProps reference the empty value
    // in a group row. If VoiceOver adds a header reference, check its name as usual.
    if (node.parentElement?.matches('[role="row"][data-grouped="true"]') &&
        content.matches('span[data-slot="analytical-table-cell-content"][aria-hidden="true"]:empty')) {
      return !!content.id && labelledBy === content.id
    }

    // WCR's row-highlight and row-navigation hooks render indicator cells.
    // useRowSelectionColumn hides its checkbox and setCellProps names the
    // selection action in the cell's description and exposes its selection state.
    if (!node.hasAttribute("data-display") || labelledBy !== null) return false
    switch (node.getAttribute("data-column-id")) {
      case "__ui5wcr__internal_highlight_column":
        return content.matches('span[data-slot="analytical-table-row-highlight"]:empty')
      case "__ui5wcr__internal_navigation_column":
        return content.matches('span[data-slot="analytical-table-row-navigation"]:empty')
      case "__ui5wcr__internal_selection_column":
        return node.hasAttribute("aria-selected") && !!node.getAttribute("aria-describedby") &&
          content.matches('button[data-slot="analytical-table-row-check"][role="checkbox"][aria-hidden="true"][tabindex="-1"]')
      default:
        return false
    }
  })
}

export async function expectNamedControls(page: Page, context?: AuditContext, testInfo?: TestInfo) {
  await waitForStoryFinished(page)
  for (const role of ["button", "link", "textbox", "searchbox", "combobox", "checkbox", "radio", "spinbutton", "slider", "switch", "tab", "option", "menuitem", "menuitemcheckbox", "menuitemradio", "treeitem", "gridcell", "columnheader", "rowheader", "progressbar", "listbox", "dialog", "alertdialog"] as const) {
    for (const control of await page.getByRole(role).all()) {
      // A blank data cell is valid ARIA: it has nothing to name. UI5 renders these too, e.g. VariantManagement's
      // manage table leaves the Standard row's Delete cell empty (OpenUI5 ColumnListItemRenderer.js gives the blank
      // cell role=gridcell without a name). Exempt cells without text or element children.
      if (role === "gridcell" && await control.evaluate((node) => node.childElementCount === 0 && !node.textContent?.trim())) continue
      if (role === "gridcell" && context?.story.startsWith("data-analytical-table--") &&
          await isBlankAnalyticalTableCell(control)) {
        await expect(control).toHaveAccessibleName("")
        continue
      }
      if (role === "gridcell" && context && /^data-(?:data-)?table--/.test(context.story)) {
        // UI5 TableCustomAnnouncement._handleTableCellFocusin exposes the
        // TableRowTemplate action count as the cell's name while it has focus.
        const actionName = await control.evaluate(node => node.matches(
          '[data-table-grid] > .fiori-table__rows > .fiori-table__spacer > [data-slot="table-row"] > [data-actions-cell][data-table-nav-cell]'
        ) ? node.getAttribute("data-ui5-acc-text") : null)
        if (actionName?.trim()) {
          const tabIndex = await control.getAttribute("tabindex")
          try {
            await control.evaluate(node => {
              const cell = node as HTMLElement
              if (!cell.hasAttribute("tabindex")) cell.tabIndex = -1
              cell.focus({ preventScroll: true })
            })
            await expect(control).toBeFocused()
            await expect(control).toHaveAccessibleName(actionName)
          } finally {
            await control.evaluate((node, priorTabIndex) => {
              (node as HTMLElement).blur()
              if (priorTabIndex === null) node.removeAttribute("tabindex")
              else node.setAttribute("tabindex", priorTabIndex)
            }, tabIndex)
          }
          continue
        }
      }
      // component defect, fixed by E4 — see docs/plan/handoff/S3-a11y-candidates
      // This sole approved P4 listbox is checked against its actual owning node.
      // No callback, generic selector or other role can bypass name assertions.
      if (role === "listbox" && context && await classifyS3UnnamedModeControl(control, context)) {
        await expect(control).toHaveAccessibleName("")
        if (testInfo) {
          testInfo.annotations.push({ type: "component defect", description: s3ComponentDefect })
          await testInfo.attach("S3-unnamed-mode-control.json", {
            body: JSON.stringify({ comment: s3ComponentDefect, owner: "P4", context,
              html: await control.evaluate((node) => node.outerHTML), tree: await control.ariaSnapshot() }, null, 2),
            contentType: "application/json",
          })
        }
      } else await expect(control).toHaveAccessibleName(/\S/)
    }
  }
  for (const row of await page.getByRole("row").all()) {
    if (await row.evaluate((node) => node.hasAttribute("tabindex") || node.hasAttribute("data-table-nav-row"))) await expect(row).toHaveAccessibleName(/\S/)
  }
  for (const grid of await page.getByRole("grid").all()) {
    // Calendar's non-focusable structural grids describe their purpose with
    // aria-roledescription; its individually focusable gridcells are checked above.
    if (await grid.evaluate((node) => node.hasAttribute("tabindex") || (node as HTMLElement).isContentEditable)) await expect(grid).toHaveAccessibleName(/\S/)
  }
  // Password fields have no implicit textbox role; keyboard movement handles are images. Check only nodes that are
  // in the accessibility tree: a modal (e.g. Adapt Filters' Reset confirmation) correctly hides the dialog's resize
  // handle behind aria-hidden, and a hidden node has nothing to announce. getByRole skips hidden nodes by default.
  for (const control of await page.locator('input[type="password"]').all()) await expect(control).toHaveAccessibleName(/\S/)
  for (const control of await page.getByRole("img").all()) {
    if (await control.evaluate((node) => node.getAttribute("tabindex") === "0")) await expect(control).toHaveAccessibleName(/\S/)
  }
}
