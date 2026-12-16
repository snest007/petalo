// Generate a source-backed inventory. An inferred prop name is never a verified equivalent.
import { readFileSync, readdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import ts from "typescript"
import { componentOwner } from "../tests/a11y-tree-baseline.ts"

const root = process.cwd()
const read = (file) => readFileSync(path.join(root, file), "utf8")
const owners = readdirSync("registry/ui").filter((name) => name.endsWith(".tsx"))
const exported = new Map()
for (const file of owners) {
  const source = read(`registry/ui/${file}`)
  for (const match of source.matchAll(/(?:function|const)\s+([A-Z]\w*)\b/g)) exported.set(match[1], file.replace(/\.tsx$/, ""))
}
const aliases = {
  SuggestionItem: "input", SuggestionItemGroup: "input",
  TextArea: "textarea", CheckBox: "checkbox", ComboBoxItem: "combobox", ComboBoxItemGroup: "combobox", Option: "select", OptionGroup: "select",
  MultiComboBoxItem: "multi-combobox", MultiComboBoxItemGroup: "multi-combobox", RadioButton: "radio-group",
  ListItemStandard: "list", ListItemCustom: "list", ListItemGroup: "list", ListItemBase: "list", ListItem: "list",
  TableSelectionMulti: "table", TableSelectionSingle: "table", TableGrowing: "table", DayPicker: "calendar", MonthPicker: "calendar", YearPicker: "calendar", YearRangePicker: "calendar",
  NotificationListItem: "notification-list", NotificationListGroupItem: "notification-list", UploadCollectionItem: "upload-collection", TimelineItem: "timeline",
  Tab: "tabs", TabSeparator: "tabs", TabContainer: "tabs", TreeItem: "tree", TreeItemCustom: "tree", TreeItemBase: "tree",
  SideNavigationItem: "side-navigation", SideNavigationSubItem: "side-navigation", SideNavigationGroup: "side-navigation",
  ProductSwitchItem: "product-switch", CardHeader: "card", WizardStep: "wizard", BreadcrumbsItem: "breadcrumbs",
  UserSettingsItem: "user-settings-dialog",
  UserMenuAccount: "user-menu", UserMenuItem: "user-menu", MediaGalleryItem: "media-gallery", CarouselItem: "carousel",
}
const sourceOwner = (name) => aliases[name] ?? exported.get(name)
const packages = ["@ui5/webcomponents", "@ui5/webcomponents-fiori"]
const verified = Object.fromEntries([
  ["Input", "inner native input", "tests/input.spec.ts: Input <channel> reaches the same native textbox as UI5", "ok"],
  ["DatePicker", "inner native input", "tests/date-picker.spec.ts: DatePicker [ltr/rtl] input owns the native name and description channels", "ok"],
  ["DateTimePicker", "inner native input", "tests/date-time-picker.spec.ts: both directions name the input and the live dialog from each native label channel", "ok"],
  ["DateRangePicker", "inner native input", "tests/date-range-picker.spec.ts: both directions own the input name and description channels and name the live dialog", "ok"],
  ["SegmentedButton", "root listbox", "tests/segmented-button.spec.ts: root <channel> reaches the UI5 owning element", "ok"],
  ["SegmentedButtonItem", "option host (including asChild); description refs include the owned hint target", "tests/segmented-button.spec.ts: item <channel> reaches the UI5 owning element", "fixed in E4"],
].flatMap(([component, element, proof, status]) => [
  ["accessibleName", "aria-label"], ["accessibleNameRef", "aria-labelledby"],
  ["accessibleDescription", "aria-description"], ["accessibleDescriptionRef", "aria-describedby"],
].map(([member, equivalent]) => [`${component}.${member}`, { equivalent: `${equivalent} on the ${element}`, status, proof }])))
for (const [component, owner] of [["CheckBox", "checkbox"], ["RadioButton", "radio-group"], ["Switch", "switch"]]) {
  for (const [member, equivalent] of [["accessibleName", "aria-label"], ["accessibleNameRef", "aria-labelledby"]]) {
    verified[`${component}.${member}`] = {
      equivalent: `${equivalent} on the owned choice button`, status: "ok",
      proof: `tests/${owner}.spec.ts: explicit and referenced names reach the owning control`,
    }
  }
}
const verify = (component, member, equivalent, proof) => {
  verified[`${component}.${member}`] = { equivalent, proof, status: "fixed in E4" }
}
const formNamesProof = "tests/form.spec.ts: explicit names and external references reach the native owning elements"
for (const [component, element] of [["Form", "form or region"], ["FormGroup", "edit form or display definition list"]]) {
  for (const [member, channel] of [["accessibleName", "aria-label"], ["accessibleNameRef", "aria-labelledby"]]) {
    verified[`${component}.${member}`] = { equivalent: `${channel} on the owned ${element}`, status: "ok", proof: formNamesProof }
  }
}
verified["Form.accessibleMode"] = {
  equivalent: "display definition list or labelled edit form groups with native field focus",
  status: "ok",
  proof: "tests/form.spec.ts: paired required label focus and Tab order in LTR and RTL",
}
for (const [member, equivalent] of [
  ["accessibleName", "aria-label on inner ul"],
  ["accessibleNameRef", "aria-labelledby on inner ul"],
  ["accessibleDescription", "aria-description on inner ul, composed with owned text"],
  ["accessibleDescriptionRef", "aria-describedby prop resolved onto inner ul aria-description, tracking target changes"],
]) verify("List", member, equivalent, "tests/list.spec.ts: List <channel> reaches the native owning element; description refs track changed targets on the native ul description channel")
verify("List", "accessibleRole", "accessibleRole on inner ul; list/listbox/menu/tree item roles inherit", "tests/list.spec.ts: List <role> inherits the UI5 item role")
verify("List", "accessibilityAttributes", "growingButtonName / growingButtonDescription on the owned growing button and description target", "tests/list.spec.ts: List growing reaches the native owning element")
verify("ListItemStandard", "accessibleName", "aria-label prop composed with the active hint in li aria-labelledby", "tests/list.spec.ts: List list-a11y-standard-name preserves UI5 descriptions and custom content semantics")
verify("ListItemCustom", "accessibleName", "aria-label prop composed with the active hint in li aria-labelledby", "tests/list.spec.ts: List list-a11y-custom-name preserves UI5 descriptions and custom content semantics")
verify("ListItemCustom", "accessibleRole", "role on the owned li, overriding parent inheritance and retaining selection under an ordinary list", "tests/list.spec.ts: List list-a11y-custom-name preserves UI5 descriptions and custom content semantics; list: an explicit Option item keeps its selected state under an ordinary list")
verify("ListItemCustom", "accessibilityAttributes", "aria-posinset / aria-setsize on the owned li, retaining selected/description/tabindex", "tests/list.spec.ts: List list-a11y-custom-name preserves UI5 descriptions and custom content semantics")
for (const component of ["ListItem", "ListItemStandard"]) {
  verify(component, "accessibleRole", "role on the owned item host with its native selection state",
    "tests/list.spec.ts: grouped listbox summarizes its groups and names its native options")
  verify(component, "accessibilityAttributes", "aria-haspopup, aria-posinset and aria-setsize on the owned item",
    "tests/list.spec.ts: List list-a11y-standard-name preserves UI5 descriptions and custom content semantics")
}
verify("Table", "accessibleName", "aria-label names the owned grid",
  "tests/table.spec.ts: grid semantics; the paired UI5 table fixtures compare the Products grid name")
verify("Table", "accessibleNameRef", "aria-labelledby names the owned grid through the external target",
  "tests/table.spec.ts: external accessible name reaches the owned grid")
verify("TreeItemBase", "accessibleName", "an explicit name on the owned TreeNode and its inherited active hint",
  "tests/tree.spec.ts: item name and popup channel retain the native active hint")
verify("TreeItemBase", "accessibilityAttributes", "aria-haspopup on the shared TreeNode item owner",
  "tests/tree.spec.ts: item name and popup channel retain the native active hint")
verify("TreeItemBase", "accessibleRole", "the owning treeitem role from TreeItemBase.js:_accInfo",
  "tests/tree.spec.ts: custom content cannot replace owned role, states, ids or tab stops")
verify("UploadCollection", "accessibleName", "aria-label names the file list inside the owned region",
  "tests/upload-collection.spec.ts: region with a list, including the paired LTR/RTL fixture evidence")
verify("UploadCollectionItem", "accessibleRole", "role lands on the file row",
  "tests/upload-collection.spec.ts: inherited item role and popup attributes reach the native file row")
verify("UploadCollectionItem", "accessibilityAttributes", "aria-haspopup, aria-posinset and aria-setsize on the file row",
  "tests/upload-collection.spec.ts: inherited item role and popup attributes reach the native file row")
verify("ListItemGroupHeader", "accessibleName", "accessibleName appended to visible title in the owned li aria-label", "tests/list.spec.ts: List list-a11y-group-header-name preserves UI5 descriptions and custom content semantics")
for (const [member, equivalent] of [
  ["accessibleName", "aria-label on SelectTrigger combobox"],
  ["accessibleNameRef", "aria-labelledby on SelectTrigger combobox"],
  ["accessibleDescription", "aria-description on SelectTrigger combobox"],
  ["accessibleDescriptionRef", "aria-describedby on SelectTrigger combobox"],
]) verify("Select", member, equivalent + (member === "accessibleName" || member === "accessibleNameRef" ? "; resolved field name also reaches the phone listbox and prefixed dialog name" : ""), "tests/select.spec.ts: Select <channel> reaches the same native combobox as UI5; phone name/name-ref/label/unnamed cases follow live label updates")
for (const [member, equivalent] of [
  ["accessibleName", "aria-label on inner ul role=tree"],
  ["accessibleNameRef", "aria-labelledby on inner ul role=tree"],
  ["accessibleDescription", "aria-description on inner ul role=tree"],
  ["accessibleDescriptionRef", "aria-describedby targets resolved to inner ul aria-description, tracking target changes"],
]) verify("Tree", member, equivalent, "tests/tree.spec.ts: Tree [RTL] <channel> reaches UI5's owning tree")
verify("TreeItem", "accessibleName", "aria-label prop composed with the native active hint in the owned treeitem aria-labelledby", "tests/tree.spec.ts: Tree [RTL] item name and popup channel retain the native active hint")
verify("TreeItem", "accessibilityAttributes", "aria-haspopup on the owned treeitem; positions remain owned as TreeItemBase.js:_accInfo specifies", "tests/tree.spec.ts: Tree [RTL] item name and popup channel retain the native active hint")
for (const component of ["TreeItem", "TreeItemCustom"]) verify(component, "accessibleRole", "role=treeitem owned on the row; UI5 TreeItemBase.js:_accInfo overrides inherited accessibleRole", "tests/tree.spec.ts: Tree [RTL] custom content cannot replace owned role, states, ids or tab stops (shared TreeNode owner)")
verify("TreeItemCustom", "accessibleName", "aria-label composes with the native active hint on the shared TreeNode owner",
  "tests/tree.spec.ts: custom content cannot replace owned role, states, ids or tab stops")
verify("TreeItemCustom", "accessibilityAttributes", "aria-haspopup reaches the shared TreeNode item",
  "tests/tree.spec.ts: custom content cannot replace owned role, states, ids or tab stops")
verified["Timeline.accessibleName"] = {
  equivalent: "accessibleName joins the localized name on the owned region and list/tree",
  status: "ok",
  proof: "tests/timeline.spec.ts: Timeline locale keeps the region, item names and decorative tooltip",
}
const h10Proof = "tests/a11y-tree-customizations.spec.ts: NavigationMenu protects disclosure roles, name references, descriptions and roving focus"
verify("NavigationMenuItem", "accessibleName", "accessibleName and LIST_ITEM_ACTIVE name the owned menuitem", h10Proof)
verify("NavigationMenuItem", "accessibleRole", "NavigationMenuItem.js _accInfo overrides the inherited ListItem role. Petalo owns the required menuitem role on the focus target.", h10Proof)
verify("NavigationMenuItem", "accessibilityAttributes", "popup and disabled semantics on the owned menuitem with native aria-describedby and aria-keyshortcuts", h10Proof)
const h8NativeProof = "tests/a11y-tree-customizations.spec.ts: H8 native names, relationships and text overrides reach their owning controls"
for (const [component, member, equivalent] of [
  ["SplitButton", "accessibleName", "aria-label augments the group’s name in its owned hidden label"],
  ["SplitButton", "accessibilityAttributes", "aria-haspopup and aria-keyshortcuts reach the group; arrowHasPopup and arrowExpanded reach its arrow"],
  ["NumericInput", "accessibleName", "aria-label on the native textbox"],
  ["NumericInput", "accessibleNameRef", "aria-labelledby on the native textbox"],
]) verified[`${component}.${member}`] = { equivalent, proof: h8NativeProof, status: "ok" }
for (const [member, attribute] of [["accessibleName", "aria-label"], ["accessibleNameRef", "aria-labelledby"]]) {
  verified[`StepInput.${member}`] = { equivalent: `${attribute} on the owned spinbutton input`, status: "ok",
    proof: "tests/step-input.spec.ts: StepInput resolves the direct label and an external name reference on the actual field" }
}
for (const component of ["Slider", "RangeSlider"]) {
  verify(component, "accessibleName", "aria-label prefixes the names on the owned slider targets",
    "tests/slider.spec.ts verifies handle names and range tab order in LTR and RTL")
}
for (const [member, attribute] of [["accessibleName", "aria-label"], ["accessibleNameRef", "aria-labelledby"]]) {
  verify("RatingIndicator", member, `${attribute} on the owned slider`,
    "tests/rating-indicator.spec.ts: direct and external names reach the owned slider")
}
const h1Source = "node_modules/@ui5/webcomponents-react/dist/components/AnalyticalTable"
const h1Proof = "tests/a11y-tree-customizations.spec.ts: AnalyticalTable protects custom cell semantics and preserves native grid naming"
const h1Members = [
  ["accessibleName", "aria-label on the inner grid", "index.js"],
  ["accessibleNameRef", "aria-labelledby on the inner grid", "index.js"],
  ["headerLabel", "column.headerLabel on the owned columnheader", "hooks/useA11y.js"],
  ["cellLabel", "column.cellLabel on the owned gridcell", "hooks/useA11y.js"],
]
const h1Texts = [
  ["wcr:FIXED_COLUMN", "fixedColumn", "pluginHooks/useStickyColumns.js"],
  ["wcr:FREEZE_COLUMN", "freezeColumn", "pluginHooks/useStickyColumns.js"],
  ["wcr:UNFREEZE_COLUMN", "unfreezeColumn", "pluginHooks/useStickyColumns.js"],
  ["wcr:MOVE_TO_CONTENT_F2", "moveToContent", "pluginHooks/useF2CellEdit.js"],
  ["wcr:INCLUDES_X", "includesContent", "pluginHooks/useF2CellEdit.js"],
  ["ARIA_LABEL_EMPTY_CELL", "emptyCell", "pluginHooks/useAnnounceEmptyCells.js"],
  ["wcr:SELECT_PRESS_SPACE", "selectRow", "index.js"],
  ["wcr:UNSELECT_PRESS_SPACE", "unselectRow", "index.js"],
  ["wcr:SELECT_ALL_PRESS_SPACE", "selectAll", "index.js"],
  ["wcr:UNSELECT_ALL_PRESS_SPACE", "unselectAll", "index.js"],
  ["wcr:EXPAND_PRESS_SPACE", "expandRow", "index.js"],
  ["wcr:COLLAPSE_PRESS_SPACE", "collapseRow", "index.js"],
]
const inputSuggestionsProof = "tests/input.spec.ts: Input suggestions preview, selection, announcements and phone editor"
const verifiedTexts = {
  "timeline.TIMELINE_ARIA_LABEL": {
    equivalent: "Timeline.texts.timeline or timelineText on the owned region and list/tree",
    status: "ok",
    proof: "tests/timeline.spec.ts: Timeline locale keeps the region, item names and decorative tooltip",
  },
  "timeline.TIMELINE_LOAD_MORE_BUTTON_TEXT": {
    equivalent: "Timeline.texts.loadMore or loadMoreText names and describes the owned button",
    status: "ok",
    proof: "tests/timeline.spec.ts: Timeline keeps explicit text precedence and uses the Load More name on its button",
  },
  "table.TABLE_GENERATED_BY_AI": { equivalent: "Table.texts.generatedByAI names the AI action and supplies the focused header and pop-in description", proof: "tests/table.spec.ts: AI header action owns activation and focus in LTR/RTL and uses the native tooltip and name", status: "ok" },
  "segmented-button.LIST_ITEM_SELECTED": { equivalent: "SegmentedButton.texts.selected", proof: "tests/segmented-button.spec.ts: selection announces assertively and deselection does not announce", status: "fixed in E4" },
  "segmented-button.SEGMENTEDBUTTON_ARIA_DESCRIBEDBY": { equivalent: "SegmentedButton.texts.itemDescription / SegmentedButtonItem.texts.itemDescription", proof: "tests/segmented-button.spec.ts: item description and description-ref reach the UI5 owning element", status: "fixed in E4" },
  "label.LABEL_COLON": { equivalent: "Label.texts.colon and locale provider", proof: "tests/label.spec.ts: the localized colon remains visible and aria-hidden in de-DE, zh-CN and ar-EG on both references", status: "ok" },
}
for (const [owner, component, key, equivalent, test] of [
  ["checkbox", "Checkbox", "FORM_CHECKABLE_REQUIRED", "texts.valueMissing on the native form input", "native required validity and state description"],
  ["checkbox", "Checkbox", "VALUE_STATE_ERROR", "valueStateText or texts.negative", "paired AX trees and native required validity and state description"],
  ["checkbox", "Checkbox", "VALUE_STATE_WARNING", "valueStateText or texts.critical", "native required validity and state description"],
  ["checkbox", "Checkbox", "VALUE_STATE_SUCCESS", "valueStateText or texts.positive", "paired AX trees and native required validity and state description"],
  ["radio-group", "RadioGroup", "FORM_SELECTABLE_REQUIRED2", "texts.valueMissing on named form inputs", "native required validity, roving selection and state description"],
  ["radio-group", "RadioGroup", "VALUE_STATE_ERROR", "RadioGroupItem.valueStateText or texts.negative", "paired AX trees and Space and Enter select the focused radio"],
  ["radio-group", "RadioGroup", "VALUE_STATE_WARNING", "RadioGroupItem.valueStateText or texts.critical", "paired AX trees"],
  ["radio-group", "RadioGroup", "VALUE_STATE_SUCCESS", "RadioGroupItem.valueStateText or texts.positive", "paired AX trees"],
  ["radio-group", "RadioGroup", "VALUE_STATE_INFORMATION", "RadioGroupItem.valueStateText or texts.information", "native required validity, roving selection and state description"],
  ["switch", "Switch", "FORM_CHECKABLE_REQUIRED", "texts.valueMissing on the native form input", "native required validity and readonly description"],
  ["switch", "Switch", "ACC_STATE_READONLY", "readOnlyText or texts.readOnly in the owned description", "native required validity and readonly description"],
  ["switch", "Switch", "SWITCH_ON", "texts.on for duplicate state-announcement detection", "suppresses only the localized duplicate track labels"],
  ["switch", "Switch", "SWITCH_OFF", "texts.off for duplicate state-announcement detection", "suppresses only the localized duplicate track labels"],
]) verifiedTexts[`${owner}.${key}`] = { equivalent: `${component} ${equivalent}`, status: "ok", proof: `tests/${owner}.spec.ts: ${test}` }
for (const key of ["CHECKBOX_ARIA_TYPE", "CHECKBOX_CHECKED", "CHECKBOX_NOT_CHECKED"]) {
  verifiedTexts[`checkbox.${key}`] = {
    equivalent: "CheckBox.js/accessibilityInfo is composite CustomAnnouncement metadata. The standalone checkbox exposes the native role and checked state.",
    status: "ok", proof: "tests/checkbox.spec.ts: role, name, Space and Enter toggle; mixed state proof",
  }
}
for (const [key, equivalent, proof] of [
  ["LIST_ROLE_DESCRIPTION", "listDescription", "List list-custom / list-types preserves UI5 descriptions and custom content semantics; List texts overrides keep owned selection, group and focus descriptions"],
  ["LIST_ROLE_LIST_GROUP_DESCRIPTION", "groupDescription", "List list-groups preserves UI5 descriptions and custom content semantics; List texts overrides keep owned selection, group and focus descriptions"],
  ["LIST_ITEM_SELECTED", "selected (legacy selectedText wins)", "List selection changes announce politely with the same selected/not-selected text; List texts overrides keep owned selection, group and focus descriptions"],
  ["LIST_ITEM_NOT_SELECTED", "notSelected (legacy notSelectedText wins)", "List selection changes announce politely with the same selected/not-selected text"],
  ["LIST_ITEM_ACTIVE", "active", "List list-a11y-standard-name / list-a11y-custom-name preserves UI5 descriptions and custom content semantics; List texts overrides keep owned selection, group and focus descriptions"],
  ["LISTITEMCUSTOM_TYPE_TEXT", "customItem", "List custom focus description matches UI5 content and controls and clears on blur (actual Chromium AX names and label targets)"],
  ["GROUP_HEADER_TEXT", "groupHeader", "List list-a11y-group-header-name preserves UI5 descriptions and custom content semantics"],
  ["ARIA_LABEL_LIST_MULTISELECTABLE", "multiSelectable", "list: roles, header label and selection announced on list items"],
  ["ARIA_LABEL_LIST_ITEM_CHECKBOX", "checkboxLabel", "List multiple selection control keeps its UI5 role, state, label and keyboard activation; List texts overrides keep owned selection, group and focus descriptions"],
  ["ARIA_LABEL_LIST_ITEM_RADIO_BUTTON", "radioLabel", "List single-start selection control keeps its UI5 role, state, label and keyboard activation"],
]) verifiedTexts[`list.${key}`] = { equivalent: `List.texts.${equivalent}`, proof: `tests/list.spec.ts: ${proof}`, status: "fixed in E4" }
for (const [key, equivalent] of [
  ["SELECT_ROLE_DESCRIPTION", "roleDescription"],
  ["SELECT_OPTIONS_IN_GROUPS", "optionsInGroups"],
  ["LIST_ITEM_POSITION", "itemPosition"],
]) verifiedTexts[`select.${key}`] = { equivalent: `Select.texts.${equivalent}`, proof: "tests/select.spec.ts: Select group summary and selection announcements preserve UI5 text and politeness; Select lets callers override role, group and position texts", status: "fixed in E4" }
for (const [key, equivalent, proof] of [
  ["LIST_ITEM_GROUP_HEADER", "Select.texts.groupHeader sets the OptionGroup role description", "Select matches native success, group names and required validation"],
  ["FORM_SELECTABLE_REQUIRED", "Select.texts.valueMissing localizes the owned form-control validation", "Select matches native success, group names and required validation"],
  ["VALUE_STATE_SUCCESS", "Select.js:hasValueStateText excludes Positive from the default message. Explicit valueStateMessage still supplies caller text.", "Select matches native success, group names and required validation"],
  ["VALUE_STATE_ERROR", "Select.texts.negative supplies the default message to the linked closed description and popup", "Select localizes state types and text and retains external description references"],
  ["VALUE_STATE_WARNING", "Select.texts.critical supplies the default message to the linked closed description and popup", "Select localizes state types and text and retains external description references"],
  ["VALUE_STATE_INFORMATION", "Select.texts.information supplies the default message to the linked closed description and popup", "Select localizes state types and text and retains external description references"],
  ["VALUE_STATE_TYPE_ERROR", "Select.texts.negativeType prefixes the owned description, with valueStateTypeText override", "Select localizes state types and text and retains external description references"],
  ["VALUE_STATE_TYPE_WARNING", "Select.texts.criticalType prefixes the owned description, with valueStateTypeText override", "Select localizes state types and text and retains external description references"],
  ["VALUE_STATE_TYPE_INFORMATION", "Select.texts.informationType prefixes the owned description, with valueStateTypeText override", "Select localizes state types and text and retains external description references"],
  ["VALUE_STATE_TYPE_SUCCESS", "Select.texts.positiveType prefixes the linked success description", "Select matches native success, group names and required validation"],
  ["SELECT_LISTBOX_LABEL", "SelectContent.dialogTitle supplies the heading and unnamed listbox fallback", "select: phone names dialog and list separately and follows live label updates"],
  ["SELECT_DIALOG_CANCEL_BUTTON", "SelectContent.cancelText names the close action", "Select phone localizes its dialog regions and controls"],
  ["SELECT_POPOVER_ACCESSIBLE_NAME_PREFIX", "SelectContent.dialogNamePrefix prefixes the resolved field name", "Select phone localizes its dialog regions and controls"],
]) verifiedTexts[`select.${key}`] = { status: "ok", equivalent, proof: `tests/select.spec.ts: ${proof}` }
for (const [key, equivalent, proof] of [
  ["TREE_ITEM_ARIA_LABEL", "treeItem", "Tree row label references retain only owned content through expansion"],
  ["LIST_ITEM_ACTIVE", "active", "Tree [RTL] item name and popup channel retain the native active hint"],
  ["LIST_ITEM_SELECTED", "selected", "Tree text overrides keep selection descriptions and polite announcements connected"],
  ["LIST_ITEM_NOT_SELECTED", "notSelected", "Tree text overrides keep selection descriptions and polite announcements connected"],
  ["TREE_ITEM_EXPAND_NODE", "expandText (legacy expandText wins)", "Tree text overrides keep selection descriptions and polite announcements connected"],
  ["TREE_ITEM_COLLAPSE_NODE", "collapseText (legacy collapseText wins)", "Tree text overrides keep selection descriptions and polite announcements connected"],
]) verifiedTexts[`tree.${key}`] = { equivalent: `Tree.texts.${equivalent}`, proof: `tests/tree.spec.ts: ${proof}`, status: "fixed in E4" }
for (const [key, equivalent] of [
  ["CALENDAR_HEADER_MONTH_PREVIOUS_BUTTON_SHORTCUT", "previousButtonShortcut"],
  ["CALENDAR_HEADER_MONTH_NEXT_BUTTON_SHORTCUT", "nextButtonShortcut"],
]) verifiedTexts[`calendar.${key}`] = { equivalent: `Calendar.texts.${equivalent}`, proof: "tests/calendar.spec.ts: Calendar header arrows preserve UI5 descriptions and localized shortcuts in every picker and direction", status: "fixed in E4" }
verifiedTexts["calendar.LIST_ITEM_SELECTED"] = { equivalent: "Calendar.texts.selected", proof: "tests/calendar.spec.ts: Calendar [ltr/rtl] [single/range/multiple] selection announces with native conditions and assertive politeness; Calendar selection text override reaches the assertive announcement", status: "fixed in E4" }
for (const [key, equivalent, proof] of [
  ["DATEPICKER_DATE_DESCRIPTION", "DatePicker.texts.roleDescription", "tests/date-picker.spec.ts: DatePicker [ltr/rtl] input owns the native name and description channels"],
  ["DATETIME_COMPONENTS_PLACEHOLDER_PREFIX", "DatePicker.texts.placeholderPrefix on the empty input", "tests/date-picker.spec.ts: DatePicker exposes the native example only while the input is empty"],
  ["DATEPICKER_OPEN_ICON_TITLE", "DatePicker.openIconLabel / locale pack", "tests/date-picker.spec.ts: DatePicker phone cancel uses the native picker's Danish text"],
  ["DATEPICKER_OPEN_ICON_TITLE_OPENED", "DatePicker.closeIconLabel / locale pack", "tests/date-picker.spec.ts: DatePicker phone cancel uses the native picker's Danish text"],
  ["DATEPICKER_MOBILE_HEADER_TITLE", "DatePicker.phoneHeaderText or the field name, then DatePicker.texts.phoneHeaderText for an unnamed field", "tests/phone-popups.spec.ts: date-picker uses its native default phone title without a field label; tests/date-picker.spec.ts: DatePicker phone dialog follows its live field name"],
  ["DATEPICKER_POPOVER_ACCESSIBLE_NAME", "DatePicker resolves the field name into texts.pickerLabel or the locale default. Explicit pickerLabel takes precedence.", "tests/date-picker.spec.ts: DatePicker dialog follows its live field name and applies dialog text precedence; tests/a11y-tree-phone.spec.ts: DatePicker phone dialog captures name the actual modal"],
  ["TIMEPICKER_CANCEL_BUTTON", "DatePicker.cancelLabel / locale pack", "tests/date-picker.spec.ts: DatePicker phone cancel uses the native picker's Danish text"],
  ["VALUE_STATE_SUCCESS", "Default success message is not rendered. DatePicker.js:hasValueStateText and Input.js:hasValueStateMessage exclude Positive.", "tests/date-picker.spec.ts: DatePicker desktop and phone RTL describe success without a visible message"],
]) verifiedTexts[`date-picker.${key}`] = { equivalent, proof, status: "ok" }
for (const [key, state] of [
  ["VALUE_STATE_ERROR", "negative"],
  ["VALUE_STATE_WARNING", "critical"],
  ["VALUE_STATE_INFORMATION", "information"],
]) verifiedTexts[`date-picker.${key}`] = {
  equivalent: `PickerField localized ${state} message and DatePicker.valueStateMessage override in the field description and popup`,
  proof: `tests/date-picker.spec.ts: DatePicker ${state} shows the native default and custom value-state message`,
  status: "ok",
}
for (const [key, field] of [
  ["DATEPICKER_VALUE_MISSING", "valueMissing"],
  ["DATEPICKER_PATTERN_MISSMATCH", "invalidFormat"],
  ["DATEPICKER_RANGE_UNDERFLOW", "rangeUnderflow"],
  ["DATEPICKER_RANGE_OVERFLOW", "rangeOverflow"],
]) verifiedTexts[`date-picker.${key}`] = {
  equivalent: `DatePicker.texts.${field} on the input's validity channel`,
  proof: "tests/i18n.spec.ts: picker required, format and bounds texts reach native input validation without replacing value-state text",
  status: "ok",
}
for (const [key, equivalent, proof] of [
  ["DATERANGE_DESCRIPTION", "DateRangePicker.texts.roleDescription", "tests/date-range-picker.spec.ts: both directions own native input semantics and the phone fixture localizes them"],
  ["DATETIME_COMPONENTS_PLACEHOLDER_PREFIX", "DateRangePicker.texts.placeholderPrefix on the empty input", "tests/date-range-picker.spec.ts: native date hint and localized phone fixtures"],
  ["DATERANGEPICKER_POPOVER_ACCESSIBLE_NAME", "DateRangePicker resolves the owned input name into texts.pickerLabel. Explicit pickerLabel takes precedence.", "tests/date-range-picker.spec.ts: direct, referenced and associated names reach the live dialog in both directions"],
  ["CALENDAR_FOOTER_CANCEL_BUTTON", "DateRangePicker.cancelLabel or the translated phone Cancel text", "tests/date-range-picker.spec.ts: localized phone footer matches UI5 in de-DE, zh-CN and ar-EG"],
  ["CALENDAR_FOOTER_OK_BUTTON", "DateRangePicker.submitLabel or the translated phone OK text", "tests/date-range-picker.spec.ts: localized phone footer matches UI5 in de-DE, zh-CN and ar-EG"],
  ["DATERANGE_VALUE_MISSING", "DateRangePicker.texts.valueMissing on the native input", "tests/i18n.spec.ts: picker required, format and bounds texts reach native input validation without replacing value-state text"],
  ["DATERANGE_PATTERN_MISMATCH", "DateRangePicker.texts.invalidFormat on the native input", "tests/i18n.spec.ts: picker required, format and bounds texts reach native input validation without replacing value-state text"],
  ["DATERANGE_UNDERFLOW", "DateRangePicker.texts.rangeUnderflow on the native input", "tests/i18n.spec.ts: picker required, format and bounds texts reach native input validation without replacing value-state text"],
  ["DATERANGE_OVERFLOW", "DateRangePicker.texts.rangeOverflow on the native input", "tests/i18n.spec.ts: picker required, format and bounds texts reach native input validation without replacing value-state text"],
]) verifiedTexts[`date-range-picker.${key}`] = { equivalent, proof, status: "ok" }
for (const [key, equivalent] of [
  ["DATETIME_DESCRIPTION", "DateTimePicker.texts.roleDescription on the input"],
  ["DATETIMEPICKER_POPOVER_ACCESSIBLE_NAME", "DateTimePicker resolves the input name into texts.pickerLabel or the translated default; pickerLabel takes precedence"],
]) verifiedTexts[`date-time-picker.${key}`] = {
  equivalent, status: "ok", proof: "tests/date-time-picker.spec.ts: both directions name the input and the live dialog from each native label channel",
}
for (const [key, field] of [
  ["TIMEPICKER_SUBMIT_BUTTON", "submitLabel"], ["TIMEPICKER_CANCEL_BUTTON", "cancelLabel"],
  ["DATETIME_PICKER_DATE_BUTTON", "dateLabel"], ["DATETIME_PICKER_TIME_BUTTON", "timeLabel"],
]) verifiedTexts[`date-time-picker.${key}`] = {
  equivalent: `DateTimePicker.${field} or the translated default`, status: "ok",
  proof: "tests/date-time-picker.spec.ts: live phone dialog and toggle in de-DE, zh-CN and ar-EG",
}
for (const [key, field] of [
  ["DATETIME_VALUE_MISSING", "valueMissing"], ["DATETIME_PATTERN_MISMATCH", "invalidFormat"],
  ["DATETIME_RANGEUNDERFLOW", "rangeUnderflow"], ["DATETIME_RANGEOVERFLOW", "rangeOverflow"],
]) verifiedTexts[`date-time-picker.${key}`] = {
  equivalent: `DateTimePicker.texts.${field} on the input's validity channel`, status: "ok",
  proof: "tests/i18n.spec.ts: picker required, format and bounds texts reach native input validation without replacing value-state text",
}
for (const [labels, proof] of [
  [{
    CALENDAR_HEADER_MONTH_BUTTON: "Calendar.labels.monthButton",
    CALENDAR_HEADER_YEAR_BUTTON: "Calendar.labels.yearButton",
    CALENDAR_HEADER_YEAR_RANGE_BUTTON: "Calendar.labels.yearRangeButton",
    CALENDAR_HEADER_MONTH_PREVIOUS_BUTTON_TITLE: "Calendar.labels.previousMonth",
    CALENDAR_HEADER_MONTH_NEXT_BUTTON_TITLE: "Calendar.labels.nextMonth",
    CALENDAR_HEADER_YEAR_PREVIOUS_BUTTON_TITLE: "Calendar.labels.previousYear",
    CALENDAR_HEADER_YEAR_NEXT_BUTTON_TITLE: "Calendar.labels.nextYear",
    CALENDAR_HEADER_YEAR_RANGE_PREVIOUS_BUTTON_TITLE: "Calendar.labels.previousYearRange",
    CALENDAR_HEADER_YEAR_RANGE_NEXT_BUTTON_TITLE: "Calendar.labels.nextYearRange",
    CALENDAR_HEADER_MONTH_BUTTON_SHORTCUT: "Calendar.labels.monthShortcut",
    CALENDAR_HEADER_YEAR_BUTTON_SHORTCUT: "Calendar.labels.yearShortcut",
    CALENDAR_HEADER_YEAR_RANGE_BUTTON_SHORTCUT: "Calendar.labels.yearRangeShortcut",
    MONTH_PICKER_DESCRIPTION: "Calendar.labels.monthPicker",
    YEAR_PICKER_DESCRIPTION: "Calendar.labels.yearPicker",
    YEAR_RANGE_PICKER_DESCRIPTION: "Calendar.labels.yearRangePicker",
  }, "Calendar header arrows preserve UI5 descriptions and localized shortcuts in every picker and direction"],
  [{
    CAL_LEGEND_ROLE_DESCRIPTION: "CalendarLegend aria-roledescription / locale pack",
    CAL_LEGEND_TODAY_TEXT: "CalendarLegend.todayText",
    CAL_LEGEND_SELECTED_TEXT: "CalendarLegend.selectedDayText",
    CAL_LEGEND_WORKING_DAY_TEXT: "CalendarLegend.workingDayText",
    CAL_LEGEND_NON_WORKING_DAY_TEXT: "CalendarLegend.nonWorkingDayText",
  }, "calendar: calendar-special preserves native grid selection channels and legend day names"],
  [{
    DAY_PICKER_NON_WORKING_DAY: "Calendar.labels.nonWorkingDay",
    DAY_PICKER_TODAY: "Calendar.labels.today",
    DAY_PICKER_WEEK_NUMBER_TEXT: "Calendar.labels.weekNumber",
    DAY_PICKER_CALENDAR_WEEK: "Calendar.labels.calendarWeek",
  }, "calendar: calendar-today preserves native grid selection channels and legend day names"],
  [{
    DAY_PICKER_SELECTED_RANGE_START: "Calendar.labels.rangeStart",
    DAY_PICKER_SELECTED_RANGE_BETWEEN: "Calendar.labels.rangeBetween",
    DAY_PICKER_SELECTED_RANGE_END: "Calendar.labels.rangeEnd",
  }, "calendar: calendar-range preserves native grid selection channels and legend day names"],
]) for (const [key, equivalent] of Object.entries(labels)) {
  verifiedTexts[`calendar.${key}`] = { equivalent, proof: `tests/calendar.spec.ts: ${proof}`, status: "ok" }
}
for (const [key, equivalent] of [["LIST_ITEM_POSITION", "itemPosition"], ["LIST_ITEM_GROUP_HEADER", "groupHeader"]]) verifiedTexts[`combobox.${key}`] = { equivalent: `ComboBox.texts.${equivalent}`, proof: "tests/combobox.spec.ts: ComboBox [ltr/rtl] keyboard announcements use displayed rows, group headers and additional text; ComboBox lets callers override group and displayed-position announcement texts", status: "fixed in E4" }
for (const [owner, key, equivalent] of [
  ["button", "BUTTON_BADGE_ONE_ITEM", "ButtonBadge.texts.oneItem via Button.badge"],
  ["button", "BUTTON_BADGE_MANY_ITEMS", "ButtonBadge.texts.manyItems via Button.badge"],
  ["split-button", "SPLIT_BUTTON_DESCRIPTION", "SplitButton.texts.description"],
  ["split-button", "SPLIT_BUTTON_KEYBOARD_HINT", "SplitButton.texts.keyboardHint"],
  ["split-button", "SPLIT_BUTTON_ARROW_BUTTON_TOOLTIP", "SplitButton.texts.arrowLabel"],
  ["numeric-input", "NUMBERINPUT_PATTERN_MISSMATCH", "NumericInput.texts.invalidFormat"],
  ["numeric-input", "NUMBERINPUT_RANGEUNDERFLOW", "NumericInput.texts.belowMinimum"],
  ["numeric-input", "NUMBERINPUT_RANGEOVERFLOW", "NumericInput.texts.aboveMaximum"],
]) verifiedTexts[`${owner}.${key}`] = { equivalent, proof: h8NativeProof, status: "ok" }
for (const [key, equivalent] of [
  ["RANGE_SLIDER_ARIA_DESCRIPTION", "RangeSlider.texts.rangeDescription"],
  ["RANGE_SLIDER_END_HANDLE_DESCRIPTION", "RangeSlider.texts.endHandleDescription"],
  ["RANGE_SLIDER_START_HANDLE_DESCRIPTION", "RangeSlider.texts.startHandleDescription"],
  ["SLIDER_ARIA_DESCRIPTION", "Slider.texts.handleDescription"],
  ["SLIDER_TOOLTIP_INPUT_DESCRIPTION", "Slider and RangeSlider texts.tooltipInputDescription"],
  ["SLIDER_TOOLTIP_INPUT_LABEL", "Slider and RangeSlider texts.tooltipInputLabel"],
]) verifiedTexts[`slider.${key}`] = {
  equivalent,
  status: "ok",
  proof: "tests/slider.spec.ts compares direct names, range endpoints and localized editable tooltips with UI5",
}
for (const [key, field] of [
  ["RATING_INDICATOR_TOOLTIP_TEXT", "tooltip"],
  ["RATING_INDICATOR_TEXT", "roleDescription"],
  ["RATING_INDICATOR_ARIA_DESCRIPTION", "required"],
]) verifiedTexts[`rating-indicator.${key}`] = {
  equivalent: `RatingIndicator.texts.${field}`,
  status: "ok",
  proof: "tests/rating-indicator.spec.ts compares localized required text, tooltip and keyboard. LocalizedTextOverrides verifies consumer text.",
}
for (const [key, field] of [
  ["NUMBERINPUT_PATTERN_MISSMATCH", "invalidFormat"],
  ["NUMBERINPUT_RANGEUNDERFLOW", "belowMinimum"],
  ["NUMBERINPUT_RANGEOVERFLOW", "aboveMaximum"],
]) verifiedTexts[`step-input.${key}`] = { equivalent: `StepInput.texts.${field}`, status: "ok",
  proof: "tests/step-input.spec.ts: StepInput matches native localized step buttons, validation and focus messages" }
for (const [key, field] of [["FORM_ACCESSIBLE_NAME", "formName"], ["FORM_GROUP_ACCESSIBLE_NAME", "groupName"]]) {
  verifiedTexts[`form.${key}`] = {
    equivalent: `Form.texts.${field}`,
    status: "ok",
    proof: "tests/form.spec.ts: localized fallback names match UI5 and text overrides win",
  }
}
for (const key of ["NUMBERINPUT_DEC_ICON_TITLE", "NUMBERINPUT_INC_ICON_TITLE"]) {
  verifiedTexts[`numeric-input.${key}`] = {
    equivalent: "NumericInputTemplate guards both buttons with private _showStepButtons, which only StepInput enables.",
    proof: "NumericInput.js initializes _showStepButtons to false; StepInputTemplate.js explicitly enables it.",
    status: "ok",
  }
}

verify("DynamicDateRange", "accessibleNameRef", "aria-labelledby or aria-label reaches the textbox",
  "tests/dynamic-date-range.spec.ts: DynamicDateRange resolves the field name at the native input")
for (const [key, equivalent] of [
  ["DYNAMIC_DATE_RANGE_SELECTED_TEXT", "selected"],
  ["DYNAMIC_DATE_RANGE_EMPTY_SELECTED_TEXT", "emptySelection"],
  ["DYNAMIC_DATE_RANGE_NAVIGATION_ICON_TOOLTIP", "back"],
  ["DYNAMIC_DATE_RANGE_POPOVER_ACCESSIBLE_NAME", "popoverName"],
]) verifiedTexts[`dynamic-date-range.${key}`] = { equivalent: `DynamicDateRange.texts.${equivalent}`, status: "ok",
  proof: "tests/dynamic-date-range.spec.ts: DynamicDateRange field and picker expose their translated names and value summary" }
for (const [key, equivalent] of [
  ["CANCEL", "cancel"], ["CLEAR", "clear"], ["SEARCH", "search"], ["SELECT", "select"],
  ["SELECTED", "selected"], ["SELECTED_ITEMS", "selectedItems"], ["BUTTON_ARIA_TYPE_EMPHASIZED", "confirmDescription"], ["LIST_ITEM_ACTIVE", "itemActive"],
]) verifiedTexts[`select-dialog.${key}`] = { equivalent: `SelectDialog.texts.${equivalent}`, status: "ok",
  proof: "tests/select-dialog.spec.ts: SelectDialog retains filtered multi-selection, announces the count, clears and cancels" }
verifiedTexts["splitter-layout.PRESS_ARROW_KEYS_TO_MOVE"] = { equivalent: "SplitterLayout.texts.keyboardHint", status: "ok",
  proof: "tests/splitter-layout.spec.ts: SplitterLayout keyboard bounds and steps" }
for (const [key, equivalent] of [
  ["INPUT_AVALIABLE_VALUES", "popupLabel"], ["INPUT_SUGGESTIONS", "description"],
  ["INPUT_SUGGESTIONS_TITLE", "title"], ["INPUT_SUGGESTIONS_ONE_HIT", "oneHit"],
  ["INPUT_SUGGESTIONS_MORE_HITS", "moreHits"], ["INPUT_SUGGESTIONS_NO_HIT", "noHit"],
  ["INPUT_SUGGESTIONS_EXPANDED", "expanded"], ["INPUT_SUGGESTIONS_COLLAPSED", "collapsed"],
  ["INPUT_SUGGESTIONS_OK_BUTTON", "ok"], ["INPUT_SUGGESTIONS_CANCEL_BUTTON", "cancel"],
  ["LIST_ITEM_POSITION", "position"], ["LIST_ITEM_GROUP_HEADER", "groupHeader"],
  ["VALUE_STATE_LINK", "stateLink"], ["VALUE_STATE_LINK_MAC", "stateLinkMac"],
  ["VALUE_STATE_LINKS", "stateLinks"], ["VALUE_STATE_LINKS_MAC", "stateLinksMac"],
  ["VALUE_STATE_TYPE_ERROR", "negativeType"], ["VALUE_STATE_TYPE_WARNING", "criticalType"],
  ["VALUE_STATE_TYPE_SUCCESS", "positiveType"], ["VALUE_STATE_TYPE_INFORMATION", "informationType"],
]) verifiedTexts[`input.${key}`] = { equivalent: `Input.texts.${equivalent}`, proof: inputSuggestionsProof, status: "ok" }

for (const [key, equivalent] of [
  ["NAVIGATION_MENU_POPOVER_HIDDEN_TEXT", "menuLabel"], ["LIST_ITEM_ACTIVE", "active"],
]) verifiedTexts[`navigation-menu.${key}`] = { equivalent: `NavigationMenu.texts.${equivalent}`, proof: h10Proof, status: "ok" }
for (const [key, equivalent] of [
  ["ICON_NAV_BACK", "back"], ["MENU_BACK_BUTTON_ARIA_LABEL", "back"],
  ["MENU_CANCEL_BUTTON_TEXT", "cancel"], ["RESPONSIVE_POPOVER_CLOSE_DIALOG_BUTTON", "close"],
  ["DIALOG_HEADER_ARIA_LABEL", "header"], ["DIALOG_CONTENT_ARIA_LABEL", "content"], ["DIALOG_FOOTER_ARIA_LABEL", "footer"],
]) verifiedTexts[`navigation-menu.${key}`] = { equivalent: `NavigationMenu.texts.${equivalent}`, proof: "tests/navigation-menu.spec.ts: names the dialog actions and can return from a submenu", status: "ok" }
verifiedTexts["navigation-menu.NAVIGATION_MENU_SELECTABLE_ITEM_HIDDEN_TEXT"] = {
  equivalent: "NavigationMenuItem.js only adds this text to the associated selectable SideNavigation row. Raw standalone NavigationMenu has no associated item.",
  status: "ok",
  proof: "NavigationMenuItem.js _accInfo requires associatedItem.isSelectable, only set by SideNavigationPopoverTemplate.js.",
}

const h13Proof = "tests/user-settings-dialog.spec.ts: names, navigates and announces the user settings"
verify("UserSettingsItem", "accessibleName", "A supplementary name on the owned ListItemStandard", h13Proof)
for (const [key, equivalent] of [
  ["USER_SETTINGS_DIALOG_ACCESSIBLE_NAME", "name"], ["USER_SETTINGS_LIST_ARIA_ROLE_DESC", "itemRole"],
  ["USER_SETTINGS_DIALOG_CLOSE_BUTTON_TEXT", "close"], ["USER_SETTINGS_DIALOG_SAVE_BUTTON_TEXT", "save"],
  ["USER_SETTINGS_DIALOG_CANCEL_BUTTON_TEXT", "cancel"], ["USER_SETTINGS_DIALOG_NO_SEARCH_RESULTS_TEXT", "noResults"],
  ["USER_SETTINGS_DIALOG_SEARCH_NO_RESULTS", "noResultsAnnouncement"],
  ["USER_SETTINGS_DIALOG_SEARCH_ONE_RESULT", "oneResult"], ["USER_SETTINGS_DIALOG_SEARCH_MORE_RESULTS", "manyResults"],
  ["USER_SETTINGS_ACCOUNT_EDIT_AVATAR_TXT", "UserSettingsAccountView.texts.edit"],
  ["USER_SETTINGS_ACCOUNT_MANAGE_ACCOUNT_BUTTON_TXT", "UserSettingsAccountView.texts.manage"],
]) verifiedTexts[`user-settings-dialog.${key}`] = { equivalent: equivalent.includes(".") ? equivalent : `UserSettingsDialog.texts.${equivalent}`, status: "ok", proof: h13Proof }
for (const [key, equivalent] of [
  ["USER_SETTINGS_NOTIFICATIONS_LIST_LABEL", "list"],
  ["USER_SETTINGS_NOTIFICATIONS_PREFERENCES_LIST_LABEL", "preferences"],
]) verifiedTexts[`user-settings-dialog.${key}`] = {
  equivalent: `UserSettingsNotificationsView.texts.${equivalent}`, status: "ok",
  proof: "tests/user-settings-dialog.spec.ts: matches native notification list names",
}

const h12Proof = "tests/action-sheet.spec.ts: compares WCR phone labels and action positions"
for (const [key, equivalent] of [
  ["AVAILABLE_ACTIONS", "availableActions"], ["CANCEL", "cancel"], ["X_OF_Y", "itemPosition"],
]) verifiedTexts[`action-sheet.${key}`] = { equivalent: `ActionSheet.texts.${equivalent}`, status: "ok", proof: h12Proof }

const h17Proof = "tests/message-view-button.spec.ts and a11y-tree-wcr.spec.ts: paired names, descriptions, tooltips and localized counts"
for (const [key, equivalent] of [
  ["ERROR", "error"], ["ERROR_TYPE", "errorType"], ["WARNING", "warning"], ["WARNING_TYPE", "warningType"],
  ["SUCCESS", "success"], ["SUCCESS_TYPE", "successType"], ["INFORMATION", "information"], ["INFORMATION_TYPE", "informationType"],
]) verifiedTexts[`message-view-button.${key}`] = { equivalent: `MessageViewButton.texts.${equivalent}`, status: "ok", proof: h17Proof }

const h11Proof = "tests/analytical-card-header.spec.ts: localizes KPI values and preserves overridable SAP phrases"
for (const [key, equivalent] of [
  ["ARIA_DESC_CARD_HEADER", "header"], ["NUMERICCONTENT_DEVIATION_UP", "up"], ["NUMERICCONTENT_DEVIATION_DOWN", "down"],
  ["SEMANTIC_COLOR_NEUTRAL", "neutral"], ["SEMANTIC_COLOR_GOOD", "positive"],
  ["SEMANTIC_COLOR_CRITICAL", "critical"], ["SEMANTIC_COLOR_ERROR", "negative"],
]) verifiedTexts[`analytical-card-header.${key}`] = { equivalent: `AnalyticalCardHeader.texts.${equivalent}`, status: "ok", proof: h11Proof }

const p3bTableRowProof = "tests/table.spec.ts: grouped row and cell focus names match UI5 in German, Simplified Chinese and Arabic; selected rows, header controls, actions and pop-in get their native focus names"
const p3bTablePopinProof = "tests/table.spec.ts: responsive pop-in focus names its native header and content in LTR and RTL"
const p3bListFocusProof = "tests/list.spec.ts: List custom focus description matches UI5 content and controls and clears on blur"
const p3bListWidgetProof = "tests/list.spec.ts: List custom widget metadata matches UI5 in German, Simplified Chinese and Arabic"
const p3bTableSpecialProof = "tests/table.spec.ts: empty cell, navigation details, overflow and clear-all keep native accessibility text"
for (const [key, field, proof] of [
  ["LABEL_COLON", "texts.colon", "tests/table.spec.ts: popin moves low-importance columns into the row as label: value; paired table-popin visuals"],
  ["TABLE_ROW_OVERFLOW_BUTTON", "texts.moreActions", p3bTableSpecialProof],
  ["TABLE_COLUMNHEADER_CLEARALL_DESCRIPTION", "texts.clearAllDescription", p3bTableSpecialProof],
  ["ACC_STATE_DISABLED", "texts.disabled", p3bTableSpecialProof],
  ["TABLE_ROW_NAVIGABLE", "texts.rowNavigable", p3bTableSpecialProof],
  ["TABLE_NO_DATA", "noDataText or texts.noData", "tests/table.spec.ts: table no data row; paired table-no-data fixture"],
  ["TABLE_GROUP_ROW", "texts.groupRow", p3bTableRowProof],
  ["TABLE_MORE", "growingText or texts.more", "tests/table.spec.ts: growing button loads more rows and focuses the first new one"],
  ["TABLE_MORE_DESCRIPTION", "texts.moreDescription", "tests/table.spec.ts: growing button loads more rows; paired table-growing description"],
  ["TABLE_COLUMN_HEADER_ROW", "texts.columnHeaderRow", p3bTableRowProof],
  ["TABLE_SELECTION", "texts.selection", p3bTableRowProof],
  ["TABLE_ROW_POPIN", "texts.rowPopin", "tests/table.spec.ts: popin moves low-importance columns into the row; paired table-popin header"],
  ["TABLE_ROW_ACTIONS", "texts.rowActions", "tests/table.spec.ts: row press and row actions; paired table-actions header"],
  ["TABLE_NAVIGATION", "texts.navigation", p3bTableRowProof],
  ["TABLE_ROW_SELECTOR", "texts.rowSelector", "tests/table.spec.ts: grid semantics and clicks on selection controls"],
  ["TABLE_DESELECT_ALL_ROWS", "texts.deselectAll", "tests/table.spec.ts: clicks on selection controls; paired table-multi-all selected tooltip"],
  ["TABLE_SELECT_ALL_ROWS", "texts.selectAll", "tests/table.spec.ts: clicks on selection controls; paired table-multi tooltip"],
  ["TABLE_COLUMNHEADER_SELECTALL_DESCRIPTION", "texts.selectAllDescription", p3bTableRowProof],
  ["TABLE_ROW_INDEX", "texts.rowIndex", p3bTableRowProof],
  ["TABLE_ROW_SELECTED", "texts.rowSelected", p3bTableRowProof],
  ["TABLE_ROW_ACTIVE", "texts.rowActive", p3bTableRowProof],
  ["TABLE_ROW_NAVIGATED", "texts.rowNavigated", p3bTableRowProof],
]) verifiedTexts[`table.${key}`] = { equivalent: `Table.${field}`, proof, status: "ok" }
for (const [key, field, proof] of [
  ["LIST_ROLE_LISTBOX_GROUP_DESCRIPTION", "listboxGroupDescription", "grouped listbox summarizes its groups and names its native options"],
  ["ARIA_LABEL_LIST_SELECTABLE", "selectable", "List single-start selection control keeps its UI5 role, state, label and keyboard activation; paired list-mode-single-start"],
  ["ARIA_LABEL_LIST_DELETABLE", "deletable", "delete mode removes items; paired list-mode-delete"],
  ["LOAD_MORE_TEXT", "loadMore", "growing button may be activated with Enter; paired list-growing"],
  ["DELETE", "delete", "delete mode Delete key and button remove items; paired list-mode-delete"],
]) verifiedTexts[`list.${key}`] = { equivalent: `List.texts.${field}`, status: "ok", proof: `tests/list.spec.ts: ${proof}` }
for (const [key, field] of [
  ["UPLOADCOLLECTION_NO_DATA_TEXT", "noDataText"],
  ["UPLOADCOLLECTION_NO_DATA_DESCRIPTION", "noDataDescription"],
]) verifiedTexts[`upload-collection.${key}`] = { equivalent: `UploadCollection.${field}`, status: "ok",
  proof: "tests/upload-collection.spec.ts: empty file list retains native focus target; paired empty-state title and description" }
for (const [key, field] of [
  ["UPLOADCOLLECTIONITEM_UPLOADING_STATE", "stateTexts.uploading"],
  ["UPLOADCOLLECTIONITEM_ERROR_STATE", "stateTexts.error"],
  ["UPLOADCOLLECTIONITEM_READY_STATE", "stateTexts.ready"],
  ["UPLOADCOLLECTIONITEM_RETRY_BUTTON_TEXT", "retryText or texts.retry"],
  ["UPLOADCOLLECTIONITEM_TERMINATE_BUTTON_TEXT", "terminateText or texts.terminate"],
]) verifiedTexts[`upload-collection.${key}`] = { equivalent: `UploadCollectionItem.${field}`, status: "ok",
  proof: "tests/upload-collection.spec.ts: states, progress and buttons per state; paired ready, uploading and error trees" }
for (const [key, equivalent] of [
  ["UPLOADCOLLECTION_DRAG_FILE_INDICATOR", "dragText"], ["UPLOADCOLLECTION_DROP_FILE_INDICATOR", "dropText"],
]) verifiedTexts[`upload-collection.${key}`] = { equivalent: `UploadCollection.${equivalent}`, status: "ok",
  proof: "tests/upload-collection.spec.ts: drag and drop overlays keep their native messages in English, German, Simplified Chinese and Arabic" }
for (const [key, equivalent] of [
  ["ACC_STATE_EMPTY", "empty"], ["ACC_STATE_REQUIRED", "required"], ["ACC_STATE_DISABLED", "disabled"], ["ACC_STATE_READONLY", "readonly"],
]) verifiedTexts[`list,table.${key}`] = { equivalent: `List.texts.${equivalent} and Table.texts.customAnnouncement.${equivalent}; pinned base-package English fallback`,
  status: "ok", proof: key === "ACC_STATE_EMPTY" ? p3bTableSpecialProof : p3bListWidgetProof }
verifiedTexts["upload-collection.UPLOADCOLLECTION_ARIA_ROLE_DESCRIPTION"] = { equivalent: "UploadCollection.roleDescription", status: "ok",
  proof: "tests/upload-collection.spec.ts: compares the role description against native UI5 in German, Simplified Chinese and Arabic" }
for (const [key, concept] of [
  ["UPLOADCOLLECTIONITEM_EDIT_BUTTON_TEXT", "Edit is available only for type=Detail"],
  ["UPLOADCOLLECTIONITEM_RENAMEBUTTON_TEXT", "Rename is visible only in the native inline editor"],
  ["UPLOADCOLLECTIONITEM_CANCELBUTTON_TEXT", "Cancel belongs only to the native inline editor; Delete has a different key"],
]) verifiedTexts[`upload-collection.${key}`] = { equivalent: concept, status: "ok",
  proof: "UploadCollectionItem.js:showEditButton and UploadCollectionItemTemplate.js; tests/upload-collection.spec.ts exercises the native Edit → Cancel distinction and verifies that the port supplies only the Delete action" }

const rows = [], sourceFiles = new Map()
for (const [member, equivalent] of [
  ["accessibleName", "aria-label overrides the generated count and severity name on the native button"],
  ["accessibleNameRef", "aria-labelledby resolves an external name on the native button"],
  ["accessibleDescription", "aria-description overrides the tooltip-derived description on the native button"],
  ["accessibleRole", "the native button retains its button role even with hostile styling props"],
  ["accessibilityAttributes", "aria-keyshortcuts and the Popover trigger's expanded, hasPopup and controls reach the native button"],
]) rows.push({ component: "MessageViewButton", owner: "message-view-button", member, equivalent, status: "ok",
  proof: "tests/message-view-button.spec.ts and a11y-tree-customizations.spec.ts: named native button and controlled popup roles, relations and focus",
  source: "node_modules/@ui5/webcomponents/dist/ButtonTemplate.js",
})
for (const pkg of packages) {
  const manifestPath = `node_modules/${pkg}/dist/custom-elements.json`
  const manifest = JSON.parse(read(manifestPath))
  for (const module of manifest.modules) for (const declaration of module.declarations ?? []) {
    if (declaration.kind !== "class") continue
    const owner = sourceOwner(declaration.name)
    if (!owner) continue
    const file = `node_modules/${pkg}/${module.path}`
    sourceFiles.set(file, owner)
    const template = file.replace(/\.js$/, "Template.js")
    try { read(template); sourceFiles.set(template, owner) } catch {}
    for (const member of declaration.members ?? []) {
      if (!member.name.startsWith("accessib") || member.privacy === "private" || member.privacy === "protected") continue
      const source = read(`registry/ui/${owner}.tsx`)
      const native = { accessibleName: "aria-label", accessibleNameRef: "aria-labelledby", accessibleDescription: "aria-description", accessibleDescriptionRef: "aria-describedby", accessibleRole: "role" }[member.name]
      const declared = new RegExp(`\\b${member.name}\\??\\s*:`).test(source)
      const equivalent = declared ? `${member.name} (owning-element verification pending)` : native ? `${native} passthrough candidate (owning-element verification pending)` : `${member.name}: explicit mapping required`
      const checked = verified[`${declaration.name}.${member.name}`]
      rows.push({ component: declaration.name, owner, member: member.name, equivalent: checked?.equivalent ?? equivalent, status: checked?.status ?? "gap", proof: checked?.proof, source: `${file}`, description: member.description ?? "" })
    }
  }
}
// Helpers contain real focus-time accessibilityInfo channels even when no announce() call exists.
for (const [file, owner] of [
  ["node_modules/@ui5/webcomponents/dist/TableCustomAnnouncement.js", "table"],
  ["node_modules/@ui5/webcomponents/dist/CustomAnnouncement.js", "list,table"],
  ["node_modules/@ui5/webcomponents/dist/ListItemBase.js", "list"],
  ["node_modules/@ui5/webcomponents-react/dist/components/SelectDialog/index.js", "select-dialog"],
  ["node_modules/@ui5/webcomponents-react/dist/components/AnalyticalCardHeader/index.js", "analytical-card-header"],
  ["node_modules/@ui5/webcomponents-react/dist/components/ActionSheet/index.js", "action-sheet"],
  ["node_modules/@ui5/webcomponents-react/dist/components/MessageViewButton/index.js", "message-view-button"],
  ["node_modules/@ui5/webcomponents-react/dist/components/Splitter/index.js", "splitter-layout"],
  ["node_modules/@ui5/webcomponents/dist/features/InputSuggestions.js", "input"],
]) sourceFiles.set(file, owner)
// OpenUI5 1.154 Input renderer and the approved tabular examples own the
// accessibility counterpart while Web Components InputTableSuggest is newer than the lock.
for (const [member, equivalent, proof] of [
  ["accessibleName", "aria-label on the owned text input", "keeps native name, description and owned semantics in styled fixtures"],
  ["accessibleNameRef", "aria-labelledby on the owned text input", "combines descriptions and navigates validation links"],
  ["accessibleDescription", "aria-description plus a referenced copy on the owned text input", "combines descriptions and navigates validation links"],
  ["accessibleDescriptionRef", "aria-describedby merges consumer IDs, state, link shortcut and suggestion hint", "combines descriptions and navigates validation links"],
]) rows.push({ component: "InputTableSuggest", owner: "input-table-suggest", member, equivalent,
  status: "ok", source: "node_modules/@openui5/sap.m/src/sap/m/InputRenderer.js",
  proof: `tests/input-table-suggest.spec.ts: Input Table Suggest ${proof}` })

const textRows = [], announcements = []
for (const [file, owner] of sourceFiles) {
  const source = read(file), lines = source.split("\n")
  const keys = new Set([...source.matchAll(/getText\(\s*([A-Z][A-Z\d_]+)/g)].map((match) => match[1]))
  const usesStateTextMap = owner === "analytical-card-header" || owner === "message-view-button"
  if (usesStateTextMap) {
    // WCR renders state-map lookups through getText instead of direct key arguments.
    for (const key of Object.keys(verifiedTexts).filter(key => key.startsWith(`${owner}.`))) keys.add(key.split(".")[1])
  }
  for (const key of keys) {
    const directLine = lines.findIndex((value) => value.includes(`getText(${key}`))
    const line = (directLine < 0 && usesStateTextMap
      ? lines.findIndex(value => owner === "analytical-card-header"
        ? value.startsWith("const ") && value.includes(key)
        : new RegExp(`^\\s*(?:i18nLabel|tooltip): ${key}\\b`).test(value))
      : directLine) + 1
    textRows.push({ owner, key, source: `${file}:${line}`, status: "gap", equivalent: "Exact overridable text and behavior assertion require verification", ...verifiedTexts[`${owner}.${key}`] })
  }
  if (file.endsWith("/Select.js")) {
    const dialogFile = "node_modules/@ui5/webcomponents/dist/Dialog.js"
    const dialogLines = read(dialogFile).split("\n")
    for (const [key, field] of [
      ["DIALOG_HEADER_ARIA_LABEL", "phoneHeaderRegion"],
      ["DIALOG_CONTENT_ARIA_LABEL", "phoneContentRegion"],
      ["DIALOG_FOOTER_ARIA_LABEL", "phoneFooterRegion"],
    ]) {
      const line = dialogLines.findIndex(value => value.includes(`getText(${key})`)) + 1
      if (!line) throw new Error(`Select's phone region key ${key} is missing from Dialog.js`)
      textRows.push({ owner, key, source: `${dialogFile}:${line}`, status: "ok",
        equivalent: `Select.texts.${field} names the corresponding phone dialog region`,
        proof: "tests/select.spec.ts: Select phone localizes its dialog regions and controls" })
    }
  }
  if (file.endsWith("/DatePicker.js")) {
    const inputFile = "node_modules/@ui5/webcomponents/dist/Input.js"
    const inputLines = read(inputFile).split("\n")
    for (const [key, field] of [
      ["VALUE_STATE_TYPE_ERROR", "negativeType"], ["VALUE_STATE_TYPE_WARNING", "criticalType"],
      ["VALUE_STATE_TYPE_SUCCESS", "positiveType"], ["VALUE_STATE_TYPE_INFORMATION", "informationType"],
    ]) {
      const line = inputLines.findIndex(value => value.includes(`getText(${key})`)) + 1
      if (!line) throw new Error(`DatePicker's inherited description key ${key} is missing from Input.js`)
      textRows.push({ owner, key, source: `${inputFile}:${line}`, status: "ok",
        equivalent: `DatePicker.texts.${field} and the closed field message on the input description`,
        proof: field === "positiveType" ? "tests/date-picker.spec.ts: DatePicker localizes the success description and retains consumer references"
          : "tests/date-picker.spec.ts: DatePicker localizes the state-type descriptions in de-DE, zh-CN and ar-EG" })
    }
    const dialogFile = "node_modules/@ui5/webcomponents/dist/Dialog.js"
    const dialogLines = read(dialogFile).split("\n")
    for (const [key, field] of [
      ["DIALOG_HEADER_ARIA_LABEL", "phoneHeaderRegion"],
      ["DIALOG_CONTENT_ARIA_LABEL", "phoneContentRegion"],
      ["DIALOG_FOOTER_ARIA_LABEL", "phoneFooterRegion"],
    ]) {
      const line = dialogLines.findIndex(value => value.includes(`getText(${key})`)) + 1
      if (!line) throw new Error(`DatePicker's phone region key ${key} is missing from Dialog.js`)
      textRows.push({ owner, key, source: `${dialogFile}:${line}`, status: "ok",
        equivalent: `DatePicker.texts.${field} names an owned phone dialog region`,
        proof: "tests/date-picker.spec.ts: DatePicker phone names its actual dialog regions and uses the supplied region labels" })
    }
  }
  for (let index = 0; index < lines.length; index++) if (/\bannounce\(|\bapplyCustomAnnouncement\(|\bgetCustomAnnouncement\(/.test(lines[index])) {
    announcements.push({ owner, source: `${file}:${index + 1}`, native: lines[index].trim(), status: owner === "segmented-button" ? "fixed in E4" : "gap", ...(owner === "segmented-button" ? { equivalent: "assertive alert span in the nearest modal ancestor or document.body", proof: "tests/segmented-button.spec.ts: selection announces assertively and deselection does not announce" } : {}) })
    const row = announcements.at(-1)
    if (file.endsWith("/DayPicker.js") && lines[index].includes("announce(DayPicker")) {
      Object.assign(row, {
        status: "fixed in E4",
        equivalent: "Calendar owned assertive alert: Single/Range activations and toggled-on Multiple days; silent range extensions/week/deselection"
          + ". DatePicker retains the desktop alert after close and publishes to the phone alert before close.",
        proof: "tests/calendar.spec.ts: Calendar [ltr/rtl] [single/range/multiple] selection announces with native conditions and assertive politeness"
          + "; tests/date-picker.spec.ts: desktop announces selection after closing and phone publishes before removing the modal live region",
      })
    }
    if (file.endsWith("/ComboBox.js") && (lines[index].includes("announce(`${groupHeaderText}") || lines[index].includes("announce(`${currentItemAdditionalText}"))) Object.assign(row, { status: "fixed in E4", equivalent: "ComboBox owned polite alert: group header or additionalText plus displayed non-group position while open; additionalText alone while closed", proof: "tests/combobox.spec.ts: ComboBox [ltr/rtl] keyboard announcements use displayed rows, group headers and additional text" })
    if (file.endsWith("/List.js") && lines[index].includes("announce(selectedText")) Object.assign(row, { status: "fixed in E4", equivalent: "List/Tree owned polite alerts in the nearest modal ancestor or document.body (Tree inherits this native List selection channel)", proof: "tests/list.spec.ts: List selection changes announce politely with the same selected/not-selected text; tests/tree.spec.ts: Tree [RTL] custom content cannot replace owned role, states, ids or tab stops; Tree text overrides keep selection descriptions and polite announcements connected" })
    if (file.endsWith("/Select.js") && lines[index].includes("announce(text")) Object.assign(row, { status: "fixed in E4", equivalent: "Select's owned polite alert announces selected text; open state adds the same position text", proof: "tests/select.spec.ts: Select group summary and selection announcements preserve UI5 text and politeness" })
    if (owner === "user-settings-dialog" && lines[index].includes("announce(this._searchResultsText")) Object.assign(row, {
      status: "ok", equivalent: "Polite live region names the current result count after search input", proof: h13Proof })
    if (owner === "select-dialog" && lines[index].includes("announce(i18nBundle.getText(SELECTED_ITEMS")) Object.assign(row, {
      status: "ok", equivalent: "SelectDialog's polite live region reports the number of selected items",
      proof: "tests/select-dialog.spec.ts: SelectDialog retains filtered multi-selection, announces the count, clears and cancels" })
    if (file.endsWith("/ListItemCustom.js")) Object.assign(row, { status: "ok", equivalent: "ListItemCustom updates the owned focus name and restores the normal name on blur", proof: p3bListFocusProof })
    if (file.endsWith("/CustomAnnouncement.js")) Object.assign(row, { status: "ok",
      equivalent: "Both owners use the shared custom-content traversal, retaining native nested widget announcement metadata",
      proof: `${p3bListWidgetProof}; ${p3bTableRowProof}` })
    if (file.endsWith("/TableCustomAnnouncement.js")) {
      const popin = /getCustomAnnouncement\(popinCell/.test(row.native) || row.native.includes("applyCustomAnnouncement(cell, descriptions)")
      Object.assign(row, { status: "ok", equivalent: "Table sets a connected focus name on the owning row or cell and removes it on blur",
        proof: popin ? p3bTablePopinProof : p3bTableRowProof })
    }
  }
}
for (const [key, file] of [
  ["ICON_NAV_BACK", "webcomponents-icons/dist/v4/nav-back.js"],
  ["DIALOG_HEADER_ARIA_LABEL", "webcomponents/dist/Dialog.js"],
  ["DIALOG_CONTENT_ARIA_LABEL", "webcomponents/dist/Dialog.js"],
  ["DIALOG_FOOTER_ARIA_LABEL", "webcomponents/dist/Dialog.js"],
]) {
  const source = `node_modules/@ui5/${file}`
  const line = read(source).split("\n").findIndex((value) => value.includes(`getText(${key}`) || value.includes(`accData = ${key}`)) + 1
  textRows.push({ owner: "navigation-menu", key, source: `${source}:${line}`, ...verifiedTexts[`navigation-menu.${key}`] })
}
// Use exported component signatures, not broad implementation-line regexes.
for (const [member, equivalent, file] of h1Members) {
  rows.push({ component: "AnalyticalTable", owner: "analytical-table", member, equivalent, status: "ok", proof: h1Proof, source: `${h1Source}/${file}` })
}
for (const [key, field, file] of h1Texts) {
  textRows.push({ owner: "analytical-table", key, equivalent: `AnalyticalTable.texts.${field}`, status: "ok", source: `${h1Source}/${file}` })
}

const h15Source = "node_modules/@ui5/webcomponents-react/dist/components"
const h15Proof = "tests/message-item.spec.ts: MessageItem exposes the row name, severity, detail hint, and count"
rows.push({ component: "MessageItem", owner: "message-item", member: "accessibleName", equivalent: "aria-label on the owned ListItemCustom row",
  status: "ok", proof: h15Proof, source: `${h15Source}/MessageItem/index.d.ts` })
for (const [key, field, file] of [
  ["COUNTER", "counter", "MessageItem/index.js"], ["HAS_DETAILS", "hasDetails", "MessageItem/index.js"],
  ["ERROR", "error", "MessageView/utils.js"], ["WARNING", "warning", "MessageView/utils.js"], ["SUCCESS", "success", "MessageView/utils.js"],
  ["INFORMATION", null, "MessageView/utils.js"],
]) textRows.push({ owner: "message-item", key: `wcr:${key}`, status: "ok", source: `${h15Source}/${file}`,
  equivalent: field ? `MessageItem.texts.${field}` : "MessageItem/index.js renders Information and None as decorative icons", proof: h15Proof })

const h16Source = `${h15Source}/MessageView`
const h16Proof = "tests/message-view.spec.ts: MessageView localizes filter labels, no data, Back and details announcement"
for (const [member, equivalent, proof] of [
  ["SegmentedButton.accessibleName", "MessageView.texts.messageTypes names the owned listbox", h16Proof],
  ["SegmentedButtonItem.accessibleName", "Localized count and severity label name each owned option", h16Proof],
  ["Button.accessibleName", "MessageView.texts.back names the owned Back button", h16Proof],
  ["groupItems", "ListItemGroup owns the named group relation to its items", "tests/message-view.spec.ts: MessageView paired pixels, axe and trees"],
]) rows.push({ component: "MessageView", owner: "message-view", member, equivalent, status: "ok", source: `${h16Source}/index.js`, proof })
for (const [key, field, file] of [
  ["ALL", "all", "index.js"], ["LIST_NO_DATA", "noData", "index.js"], ["MESSAGE_TYPES", "messageTypes", "index.js"],
  ["NAVIGATE_BACK", "back", "index.js"], ["MESSAGE_DETAILS", "messageDetails", "index.js"],
  ["ERROR", "error", "utils.js"], ["WARNING", "warning", "utils.js"], ["SUCCESS", "success", "utils.js"], ["INFORMATION", "information", "utils.js"],
]) textRows.push({ owner: "message-view", key: `wcr:${key}`, status: "ok", source: `${h16Source}/${file}`,
  equivalent: `MessageView.texts.${field}`, proof: h16Proof })
announcements.push({ owner: "message-view", source: `${h16Source}/index.js:132`, native: "announce(i18nBundle.getText(MESSAGE_DETAILS), 'Polite')",
  status: "ok", equivalent: "Polite details alert in the nearest native dialog or dialog-role host, falling back to document.body",
  proof: "tests/message-view.spec.ts: MessageView announces details inside the native, dialog and alertdialog modal accessibility trees" })

for (const [key, field, source] of [
  ["wcr:SORT_ASCENDING", "sortAscending", `${h1Source}/defaults/Column/ColumnHeaderModal.js`],
  ["wcr:SORT_DESCENDING", "sortDescending", `${h1Source}/defaults/Column/ColumnHeaderModal.js`],
  ["wcr:CLEAR_SORTING", "clearSorting", `${h1Source}/defaults/Column/ColumnHeaderModal.js`],
  ["wcr:FILTER", "filter", `${h1Source}/defaults/Column/ColumnHeaderModal.js`],
  ["wcr:FILTERED", "filtered", `${h1Source}/hooks/useA11y.js`],
  ["LIST_ITEM_ACTIVE", "menuItemActive", "node_modules/@ui5/webcomponents/dist/ListItemBase.js"],
  ["INPUT_CLEAR_ICON_ACC_NAME", "clearFilter", "node_modules/@ui5/webcomponents/dist/Input.js"],
]) textRows.push({ owner: "analytical-table", key, equivalent: `AnalyticalTable.texts.${field}`, status: "ok", source })

const h4Proof = "tests/analytical-table.spec.ts: paired tree rows expose their hierarchy and disclosure names; tree rows keep owned hierarchy, row details and selection; select all, shift range, partial and single selection retain distinct modes"
for (const [file, texts] of [
  ["defaults/Column/Expandable.js", [["EXPAND_NODE", "expandNode"], ["COLLAPSE_NODE", "collapseNode"]]],
  ["hooks/useA11y.js", [["SELECTION_COLUMN", "selectionColumn"], ["HIGHLIGHT_COLUMN", "highlightColumn"], ["NAVIGATION_COLUMN", "navigationColumn"]]],
  ["hooks/useRowSelectionColumn.js", [["SELECT_ALL", "selectAllLabel"], ["DESELECT_ALL", "deselectAllLabel"]]],
  ["hooks/useToggleRowExpand.js", [["ROW_EXPANDED", "rowExpanded"], ["ROW_COLLAPSED", "rowCollapsed"]]],
  ["hooks/useSelectionChangeCallback.js", [
    ["ROW_SELECTED", "rowSelected"], ["ROW_DESELECTED", "rowDeselected"],
    ["ROW_SELECTED_MULTI", "rowSelectedMulti"], ["ROW_DESELECTED_MULTI", "rowDeselectedMulti"],
    ["ROW_SELECTED_MULTI_FILTERED", "rowSelectedFiltered"], ["ROW_DESELECTED_MULTI_FILTERED", "rowDeselectedFiltered"],
    ["ALL_ROWS_SELECTED", "allRowsSelected"], ["ALL_ROWS_DESELECTED", "allRowsDeselected"],
    ["ALL_ROWS_SELECTED_FILTERED", "visibleRowsSelected"], ["ALL_ROWS_DESELECTED_FILTERED", "visibleRowsDeselected"],
  ]],
]) {
  for (const [key, field] of texts) {
    textRows.push({ owner: "analytical-table", key: `wcr:${key}`, equivalent: `AnalyticalTable.texts.${field}`,
      status: "ok", proof: h4Proof, source: `${h1Source}/${file}` })
  }
}

// The allowed consumer spec owns the exact runtime proof map and source-backed
// nonfunctional classifications; unknown public points stay gap.
const consumerSpec = read("tests/a11y-tree-customizations.spec.ts")
const inlineMap = (name) => {
  const match = new RegExp(`const ${name} = (\\{[\\s\\S]*?\\n\\}) as const`).exec(consumerSpec)
  if (!match) throw new Error(`Missing inline customization inventory ${name}`)
  return JSON.parse(match[1].replace(/,(\s*})$/, "$1"))
}
const customizationProofs = inlineMap("customizationProofs"), nonFunctional = inlineMap("nonFunctionalCustomizations"), excludedCustomizations = inlineMap("excludedCustomizationPoints")
const configuration = ts.readConfigFile("tsconfig.json", ts.sys.readFile)
const parsed = ts.parseJsonConfigFileContent(configuration.config, ts.sys, ".")
const program = ts.createProgram(parsed.fileNames, parsed.options), checker = program.getTypeChecker()
const custom = []
for (const file of program.getSourceFiles().filter((source) => /registry\/ui\/[^/]+\.tsx$/.test(source.fileName))) {
  const module = checker.getSymbolAtLocation(file)
  if (!module) continue
  for (const symbol of checker.getExportsOfModule(module)) {
    if (!/^[A-Z]/.test(symbol.name) || /Context$|StateProvider$/.test(symbol.name)) continue
    const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0]
    const parameter = declaration && checker.getTypeOfSymbolAtLocation(symbol, declaration).getCallSignatures()[0]?.parameters[0]
    if (!parameter) continue
    const type = checker.getTypeOfSymbolAtLocation(parameter, parameter.valueDeclaration ?? declaration)
    for (const property of type.getProperties()) {
      const native = property.valueDeclaration ?? declaration
      const propType = checker.typeToString(checker.getTypeOfSymbolAtLocation(property, native))
      if (/^on[A-Z]/.test(property.name) || !(/ReactNode|ReactElement|ComponentType/.test(propType) || /^(className|.*ClassName|asChild)$/.test(property.name))) continue
      const point = `${symbol.name}.${property.name}`, proof = customizationProofs[point], reason = nonFunctional[point] ?? excludedCustomizations[point]
      const owner = path.basename(file.fileName, ".tsx")
      custom.push({ owner, point, source: `registry/ui/${owner}.tsx`, declaration: `${point}: ${propType}`, status: reason ? "ok" : proof ? "fixed in E4" : "gap", functional: !reason, proof: reason ?? (proof ? `tests/a11y-tree-customizations.spec.ts: ${proof}` : undefined) })
    }
  }
}
for (const point of ["DataTable.columns.header", "DataTable.columns.cell", "FilterDefinition.render"]) {
  const owner = point.startsWith("DataTable") ? "data-table" : "adapt-filters-dialog", proof = customizationProofs[point]
  custom.push({ owner, point, source: `registry/ui/${owner}.tsx`, declaration: point, status: proof ? "fixed in E4" : "gap", functional: true, proof: proof && `tests/a11y-tree-customizations.spec.ts: ${proof}` })
}

custom.push({
  owner: "analytical-table", point: "AnalyticalTable.columns.Filter", source: "registry/ui/analytical-table.tsx",
  declaration: "AnalyticalTable.columns.Filter", status: "ok", functional: true,
  proof: "tests/analytical-table.spec.ts: controlled sorting and the custom Filter renderer keep the owned menu and header",
})

custom.push({
  owner: "analytical-table", point: "AnalyticalTable.columns.PopInHeader", source: "registry/ui/analytical-table.tsx",
  declaration: "AnalyticalTable.columns.PopInHeader", status: "ok", functional: true,
  proof: "tests/a11y-tree-customizations.spec.ts: AnalyticalTable protects custom cell semantics and preserves native grid naming",
})

custom.push({
  owner: "select-dialog", point: "SelectDialog.getItemProps", source: "registry/ui/select-dialog.tsx",
  declaration: "SelectDialog.getItemProps", status: "ok", functional: true,
  proof: "tests/select-dialog.spec.ts: SelectDialog custom content keeps selection and keyboard ownership (ltr/rtl)",
})

for (const [key, property, proof] of [
  ["INPUT_SUGGESTIONS", "description"], ["INPUT_AVALIABLE_VALUES", "popupLabel"],
  ["INPUT_SUGGESTIONS_ONE_HIT", "oneHit"], ["INPUT_SUGGESTIONS_MORE_HITS", "moreHits"], ["INPUT_SUGGESTIONS_NO_HIT", "noHit"],
  ["INPUT_SUGGESTIONS_EXPANDED", "expanded"], ["INPUT_SUGGESTIONS_COLLAPSED", "collapsed"],
  ["TABLE_ROW_POSITION", "position"], ["TABLE_ROW_SELECTED", "selected"],
  ["TABLE_ROLE_DESCRIPTION", "tableRole"], ["TABLE_COLUMNHEADER_POPIN", "popin"], ["TABLE_POPIN_LABEL_COLON", "colon"],
  ["INPUT_SUGGESTIONS_TITLE", "title"], ["INPUT_SUGGESTIONS_OK_BUTTON", "ok"], ["INPUT_SUGGESTIONS_CANCEL_BUTTON", "cancel"],
  ["DIALOG_HEADER_ARIA_LABEL", "headerRegion", "phone controls hit on first touch"],
  ["DIALOG_CONTENT_ARIA_LABEL", "contentRegion", "phone controls hit on first touch"],
  ["DIALOG_FOOTER_ARIA_LABEL", "footerRegion", "phone controls hit on first touch"],
  ["BUTTON_ARIA_TYPE_EMPHASIZED", "defaultAction", "phone controls hit on first touch"],
  ["VALUE_STATE_TYPE_ERROR", "negativeType", "describes its negative value state"],
  ["VALUE_STATE_TYPE_WARNING", "criticalType", "describes its critical value state"],
  ["VALUE_STATE_TYPE_SUCCESS", "positiveType", "describes its positive value state"],
  ["VALUE_STATE_TYPE_INFORMATION", "informationType", "describes its information value state"],
  ["VALUE_STATE_LINK", "stateLink", "combines descriptions and navigates validation links on Win32"],
  ["VALUE_STATE_LINKS", "stateLinks", "combines descriptions and navigates validation links on Win32"],
  ["VALUE_STATE_LINK_MAC", "stateLinkMac", "combines descriptions and navigates validation links on MacIntel"],
  ["VALUE_STATE_LINKS_MAC", "stateLinksMac", "combines descriptions and navigates validation links on MacIntel"],
]) textRows.push({ owner: "input-table-suggest", key, status: "ok", equivalent: `InputTableSuggest.texts.${property}`,
  source: ["tableRole", "popin", "colon"].includes(property)
    ? "node_modules/@openui5/sap.m/src/sap/m/messagebundle.properties"
    : "node_modules/@ui5/webcomponents/dist/generated/assets/i18n/messagebundle_en.json",
  proof: `tests/input-table-suggest.spec.ts: Input Table Suggest ${proof ?? "localizes suggestion names and results"}` })
announcements.push({
  owner: "input-table-suggest", source: "node_modules/@openui5/sap.m/src/sap/m/Input.js",
  native: "Input._applySuggestionAcc and suggestion navigation",
  status: "ok", equivalent: "polite count, popup state and active row cells with position and selection",
  proof: "tests/input-table-suggest.spec.ts: Input Table Suggest ltr/rtl previews a row, restores typed text, then commits the second same-name ID",
})

const live = owners.flatMap((file) => read(`registry/ui/${file}`).split("\n").flatMap((line, index) =>
  /aria-live=|role="(?:status|alert)"|\bannounce\(/.test(line)
    ? [{ owner: file.replace(/\.tsx$/, ""), source: `registry/ui/${file}:${index + 1}`, channel: line.trim() }] : []))
const markdown = (value) => String(value).replace(/\|/g, "\\|").replace(/\s+/g, " ").trim()
const table = (headers, items) => `| ${headers.join(" | ")} |\n| ${headers.map(() => "---").join(" | ")} |\n${items.map((item) => `| ${item.map(markdown).join(" | ")} |`).join("\n")}\n`
for (const row of announcements) { row.parityOwner = [...new Set(row.owner.split(",").map(componentOwner))].join(","); row.inventoryStatus = ["ok", "fixed in E4"].includes(row.status) ? "ok" : `owner: ${row.parityOwner}` }
const counts = {}
for (const [category, items] of Object.entries({ accessibleMembers: rows, texts: textRows, announcements, customizations: custom })) for (const row of items) for (const owner of row.owner.split(",")) {
  const count = counts[owner] ??= { accessibleMembers: 0, texts: 0, announcements: 0, customizations: 0, gap: 0, unverified: 0 }
  if (!["ok", "fixed in E4"].includes(row.status)) { count[category]++; count.gap++; if (!row.proof) count.unverified++ }
}
const report = { counts, pinned: { webcomponents: JSON.parse(read("node_modules/@ui5/webcomponents/package.json")).version, fiori: JSON.parse(read("node_modules/@ui5/webcomponents-fiori/package.json")).version }, accessibleMembers: rows, texts: textRows, announcements, customizations: custom, liveRegions: live }
const output = process.argv.includes("--json") ? JSON.stringify(report, null, 2) : `# Accessibility audit — E4 retained-source inventory\n\nGenerated by \`node scripts/a11y-audit.mjs\` from pinned UI5 ${report.pinned.webcomponents}/${report.pinned.fiori}. E4 establishes the infrastructure and ratchets; remaining unverified member/text/channel rows belong to P1–P6. The named E4 repairs and functional customization points carry concrete proofs. A native passthrough candidate is not proof of correct placement, dynamic behavior or fixture coverage. Unverified rows below deliberately remain \`gap\` until individually verified; this generator never promotes a regex match to \`ok\`.\n\n## Accessible members (${rows.length})\n\n${table(["UI5 component.member", "Our equivalent", "Status", "Owning source", "Proof"], rows.map((row) => [`${row.component}.${row.member}`, `registry/ui/${row.owner}.tsx: ${row.equivalent}`, row.status, row.source, row.proof ?? "Unverified"]))}\n## Referenced UI5 i18n text keys (includes accessibility and visible strings) (${textRows.length})\n\n${table(["Owner", "UI5 key", "Equivalent / verification", "Status", "Source"], textRows.map((row) => [row.owner, row.key, row.equivalent, row.status, row.source]))}\n## Native announcement and focus-description channels (${announcements.length})\n\n${table(["Owner", "Native call", "Our equivalent", "Status", "Source", "Proof"], announcements.map((row) => [row.owner, row.native, row.equivalent ?? "Unverified", row.inventoryStatus, row.source, row.proof ?? "Unverified"]))}\n## React live regions (${live.length})\n\n${table(["Owner", "Current channel", "Source"], live.map((row) => [row.owner, row.channel, row.source]))}\n## Customization declarations (${custom.length})\n\nExported signatures are reconciled with the allowed consumer spec. Functional points carry an actual consumer proof; ignored inherited children/host flags and documented implementation helpers are explicitly identified by their owning source.\n\n${table(["Owner", "Declaration", "Status", "Source", "Proof / source classification"], custom.map((row) => [row.owner, row.declaration, row.status, row.source, row.proof ?? "Unverified"]))}\n`
if (process.argv.includes("--check-baseline")) {
  const baseline = JSON.parse(read("tests/a11y-audit-baseline.json"))
  const failures = []
  for (const [component, values] of Object.entries(counts)) for (const [channel, count] of Object.entries(values)) if (count > (baseline.components[component]?.[channel] ?? 0)) failures.push(`${component}.${channel}: ${count} > ${baseline.components[component]?.[channel] ?? 0}`)
  if (failures.length) throw new Error(`Accessibility audit ratchet increased:\n${failures.join("\n")}`)
  console.log("Accessibility audit ratchet: 0 increased counts")
} else if (process.argv.includes("--write-baseline")) {
  const file = "tests/a11y-audit-baseline.json"
  try { read(file); throw new Error("Audit baseline already exists; initial creation is E4-only") } catch (error) { if (error.code !== "ENOENT") throw error }
  writeFileSync(file, JSON.stringify({ version: 1, components: counts }, null, 2) + "\n")
  console.log(JSON.stringify(counts, null, 2))
} else if (process.argv.includes("--json")) process.stdout.write(output + "\n")
else { writeFileSync("docs/plan/a11y-audit.md", output); console.log(`${rows.length} accessible members, ${textRows.length} text keys, ${announcements.length} native channels, ${live.length} React live regions, ${custom.length} customization declarations; unverified rows remain gap`) }
