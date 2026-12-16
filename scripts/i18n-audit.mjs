// Audit the installed pinned sources, including fixture-registered items and rendered subcomponents.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, resolve, relative } from 'node:path'
import { createHash } from 'node:crypto'
import ts from 'typescript'
const packages = ['webcomponents', 'webcomponents-fiori']
const defaults = {}, sourceHashes = {}, definitionSources = {}, componentSources = {}
const defaultTables = {}, definitionTables = {}, componentDomains = {}
export const auditEvidencePath = '.integration/E5-evidence/fourth-20261118/audit.json'
const referenceCache = new Map()
for (const pkg of [...packages, 'webcomponents-icons']) {
  const domain = `@ui5/${pkg}`
  const table = defaultTables[domain] = {}, definitions = definitionTables[domain] = {}
  const file = `node_modules/@ui5/${pkg}/dist/generated/i18n/i18n-defaults.js`
  const text = readFileSync(file, 'utf8')
  sourceHashes[file] = createHash('sha256').update(text).digest('hex')
  for (const match of text.matchAll(/const (\w+) = \{ key: "([^"]+)", defaultText: ("(?:[^"\\]|\\.)*") \}/g)) { table[match[2]] = defaults[match[2]] = JSON.parse(match[3]); definitions[match[2]] = definitionSources[match[2]] = `${file}:${text.slice(0, match.index).split('\n').length} (English definition)` }
  // A small number of pinned native getters use getText("KEY") instead of an imported constant.
  const bundleFile = `node_modules/@ui5/${pkg}/dist/generated/assets/i18n/messagebundle_en.json`
  const bundleText = readFileSync(bundleFile, 'utf8'), bundle = JSON.parse(bundleText)
  sourceHashes[bundleFile] = createHash('sha256').update(bundleText).digest('hex')
  for (const [key, value] of Object.entries(bundle)) { table[key] ??= value; defaults[key] ??= value; definitions[key] ??= `${bundleFile}:${bundleText.slice(0, bundleText.indexOf(JSON.stringify(key) + ':')).split('\n').length} (English definition)`; definitionSources[key] ??= definitions[key] }
}
const wcr = 'node_modules/@ui5/webcomponents-react/dist'
const wcrDefinitions = `${wcr}/i18n/i18n-defaults.js`
const wcrDefaultsSource = readFileSync(wcrDefinitions, 'utf8')
sourceHashes[wcrDefinitions] = createHash('sha256').update(wcrDefaultsSource).digest('hex')
const wcrEnglish = {}
for (const match of wcrDefaultsSource.matchAll(/const (\w+) = \{\s*key: "([^"]+)",\s*defaultText: ("(?:[^"\\]|\\.)*")\s*\}/g)) {
  const key = `wcr:${match[2]}`
  const english = defaults[key] = JSON.parse(match[3])
  const englishSource = `${wcrDefinitions}:${wcrDefaultsSource.slice(0, match.index).split('\n').length} (English definition)`
  wcrEnglish[match[1]] = { key, english, englishSource }
}

export function properties(text) {
  const table = {}
  // Java resource properties: continuation lines, Unicode, newline and escaped separators.
  const lines = text.replace(/\\\r?\n\s*/g, '').split(/\r?\n/)
  for (const line of lines) {
    const m = line.match(/^([^#!\s][^=]*)=(.*)$/)
    if (m) table[m[1]] = m[2].replace(/\\u([a-f0-9]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t').replace(/\\([=:!# \\])/g, '$1')
  }
  return table
}
const openBundles = {}
// ObjectStatus consumes these shared keys from OpenUI5. Their raw pack entries
// remain available to the Web Components ports and existing text providers.
export const objectStatusOpenUi5Keys = {
  LABEL_COLON: 'sap.m',
  VALUE_STATE_ERROR: 'sap.ui.core',
  VALUE_STATE_INFORMATION: 'sap.ui.core',
  VALUE_STATE_SUCCESS: 'sap.ui.core',
  VALUE_STATE_WARNING: 'sap.ui.core',
}
for (const pkg of ['sap.m', 'sap.ui.mdc', 'sap.ui.core', 'sap.ui.layout', 'sap.ui.fl']) {
  const file = `node_modules/@openui5/${pkg}/src/${pkg.replaceAll('.', '/')}/messagebundle.properties`
  const text = readFileSync(file, 'utf8')
  sourceHashes[file] = createHash('sha256').update(text).digest('hex')
  openBundles[pkg] = properties(text)
  defaultTables[`@openui5/${pkg}`] = openBundles[pkg]
  const definitions = definitionTables[`@openui5/${pkg}`] = {}
  Object.assign(defaults, openBundles[pkg])
  for (const [index, line] of text.split(/\r?\n/).entries()) { const key = line.match(/^([^#!\s][^=]*)=/)?.[1]; if (key) definitions[key] = definitionSources[key] = `${file}:${index + 1} (library definition; channel still needs review)` }
}
const objectStatusEnglishPath = 'node_modules/@openui5/sap.m/src/sap/m/messagebundle_en.properties'
const objectStatusEnglishSource = readFileSync(objectStatusEnglishPath, 'utf8')
const objectStatusEnglish = properties(objectStatusEnglishSource)
sourceHashes[objectStatusEnglishPath] = createHash('sha256').update(objectStatusEnglishSource).digest('hex')
// Source references do not prove render reachability. In particular accessibilityInfo
// types can be consumed by CustomAnnouncement.getCustomAnnouncement in ListItemCustom
// and Table; they must not be globally erased as unused metadata.
function keyReferences(file, text = readFileSync(file, 'utf8')) {
  if (referenceCache.has(file)) return referenceCache.get(file)
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
  const refs = Object.create(null)
  function visit(node) {
    if ((ts.isIdentifier(node) || ts.isStringLiteral(node)) && Object.hasOwn(defaults, node.text)) {
      let imported = false, owner = 'native key expression'
      for (let parent = node.parent; parent; parent = parent.parent) {
        if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)) { imported = true; break }
        if (ts.isMethodDeclaration(parent) || ts.isGetAccessorDeclaration(parent) || ts.isFunctionDeclaration(parent)) { owner = parent.name?.getText(source) ?? owner; break }
        if (ts.isFunctionExpression(parent) && ts.isBinaryExpression(parent.parent)) { owner = parent.parent.left.getText(source); break }
      }
      if (!imported) { const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1; (refs[node.text] ??= new Set()).add(`${file}:${line} (${owner})`) }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  referenceCache.set(file, refs)
  return refs
}
const scan = (file, seen = new Set(), followImports = true) => {
  if (!existsSync(file) || seen.has(resolve(file))) return []
  seen.add(resolve(file))
  const text = readFileSync(file, 'utf8')
  sourceHashes[relative(process.cwd(), file)] = createHash('sha256').update(text).digest('hex')
  keyReferences(relative(process.cwd(), file), text)
  const keys = [...text.matchAll(/import\s*\{([^}]+)\}\s*from\s*["'].*?generated\/i18n\/i18n-defaults\.js["']/g)].flatMap(m => m[1].split(',').map(k => k.trim()).filter(Boolean))
  keys.push(...[...text.matchAll(/\.getText\("([^"]+)"/g)].map(match => match[1]).filter(key => key in defaults))
  if (followImports) for (const m of text.matchAll(/from\s*["'](\.\/[^"']+\.js)["']/g)) {
    const next = resolve(dirname(file), m[1])
    // Function-only i18n helpers are behavior owners too. CustomAnnouncement.js
    // is invoked by ListItemCustom._onfocusin and TableCustomAnnouncement; skipping
    // it merely because it has no class would omit real announced ACC_STATE_* keys.
    if (existsSync(next)) { const nextText = readFileSync(next, 'utf8'); if (/Template\.js$/.test(next) || /class.*extends /.test(nextText) || (nextText.includes('generated/i18n/i18n-defaults.js') && nextText.includes('.getText('))) keys.push(...scan(next, seen)) }
  }
  return [...new Set(keys)].sort()
}
const aliases = { checkbox: 'CheckBox', combobox: 'ComboBox', 'multi-combobox': 'MultiComboBox', 'data-table': 'Table', textarea: 'TextArea', tabs: 'TabContainer', 'radio-group': 'RadioButton', 'picker-field': 'Input' }
const nativeKeys = name => {
  const native = aliases[name] ?? name.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join('')
  const sources = packages.flatMap(pkg => existsSync(`node_modules/@ui5/${pkg}/dist/${native}.js`) ? [`node_modules/@ui5/${pkg}/dist/${native}.js`] : [])
  if (name === 'dynamic-date-range') {
    const options = 'node_modules/@ui5/webcomponents/dist/dynamic-date-range-options'
    sources.push(...readdirSync(options).filter(file => file.endsWith('.js')).map(file => `${options}/${file}`))
  }
  if (name === 'illustrated-message') sources.push(...readdirSync('node_modules/@ui5/webcomponents-fiori/dist/illustrations').filter(file => file.endsWith('.js')).map(file => `node_modules/@ui5/webcomponents-fiori/dist/illustrations/${file}`))
  // Public subcomponents owned by the same registry item; fixture wrapper imports are not audit roots.
  const children = { card: ['CardHeader'], calendar: ['CalendarLegend', 'CalendarLegendItem'], table: ['TableHeaderRow','TableHeaderCell','TableHeaderCellActionAI','TableRow','TableCell','TableGroupRow','TableSelectionMulti','TableSelectionSingle','TableGrowing','TableRowAction','TableRowActionNavigation'], list: ['ListItemStandard','ListItemCustom','ListItemGroup'], tree: ['TreeItem'], 'notification-list': ['NotificationListItem','NotificationListGroupItem'], 'upload-collection': ['UploadCollectionItem'], timeline: ['TimelineItem'], tabs: ['Tab','TabSeparator'], menu: ['MenuItem','MenuItemGroup'], 'navigation-menu': ['NavigationMenuItem','Menu','MenuItem','ListItem','ResponsivePopover'], tokenizer: ['Token'] }
  for (const child of children[name] ?? []) for (const pkg of packages) if (existsSync(`node_modules/@ui5/${pkg}/dist/${child}.js`)) sources.push(`node_modules/@ui5/${pkg}/dist/${child}.js`)
  const seen = new Set()
  if (name === 'input-table-suggest') {
    // InputTableSuggest itself first landed after 2.28.1. Record the pinned
    // Input/Text Table channels it reuses and the tabular-only native sources.
    for (const file of ['sap/m/Input', 'sap/m/SuggestionsPopover', 'sap/m/inputUtils/SuggestionsPopoverDialogMixin', 'sap/m/TableRenderer', 'sap/m/ColumnListItemRenderer']) {
      const path = `node_modules/@openui5/sap.m/src/${file}.js`
      const source = readFileSync(path, 'utf8')
      keyReferences(path, source)
      sourceHashes[path] = createHash('sha256').update(source).digest('hex')
      seen.add(resolve(path))
    }
    sources.push('node_modules/@ui5/webcomponents/dist/features/InputSuggestions.js')
  }
  if (name === 'input') for (const file of ['features/InputSuggestions', 'SuggestionItem', 'SuggestionItemGroup']) {
    sources.push(`node_modules/@ui5/webcomponents/dist/${file}.js`)
  }
  if (name === 'user-settings-dialog') {
    sources.push(...['UserSettingsAccountView', 'UserSettingsNotificationsView', 'UserSettingsNotificationsViewItem', 'UserSettingsNotificationsViewGroup']
      .map(component => `node_modules/@ui5/webcomponents-fiori/dist/${component}.js`))
  }
  // NavigationMenu's direct inherited text owners are listed above. Their
  // unrelated popup, selection and end-content implementations have separate inventories.
  const keys = sources.flatMap(file => scan(file, seen, !['navigation-menu', 'input-table-suggest'].includes(name)))
  if (name === 'input-table-suggest') keys.push(
    'INPUT_SUGGESTIONS_SHOW_ALL', 'INPUT_SUGGESTIONS_ONE_HIT_WITH_GROUP', 'INPUT_SUGGESTIONS_ONE_HIT_WITH_GROUPS',
    'INPUT_SUGGESTIONS_MORE_HITS_WITH_GROUP', 'INPUT_SUGGESTIONS_MORE_HITS_WITH_GROUPS',
    'VALUE_STATE_ERROR', 'VALUE_STATE_WARNING', 'VALUE_STATE_SUCCESS', 'VALUE_STATE_INFORMATION',
  )
  if (name === 'upload-collection') {
    // UploadCollectionItemTemplate consumes the inherited ListItem.deleteText.
    const listItem = 'node_modules/@ui5/webcomponents/dist/ListItem.js'
    scan(listItem, seen, false)
    keys.push('DELETE', 'LIST_ITEM_ACTIVE')
  }
  if (name === 'navigation-menu') {
    // MenuItemTemplate uses the Back icon's localized accessible name in the phone dialog.
    keys.push(...scan('node_modules/@ui5/webcomponents-icons/dist/v4/nav-back.js', seen, false))
    keys.push('DIALOG_HEADER_ARIA_LABEL', 'DIALOG_CONTENT_ARIA_LABEL', 'DIALOG_FOOTER_ARIA_LABEL')
    scan('node_modules/@ui5/webcomponents/dist/Dialog.js', seen, false)
  }
  const related = {
    'variant-management': ['sap.m/src/sap/m/VariantManagement.js'],
    'filter-bar': ['sap.ui.mdc/src/sap/ui/mdc/FilterBar.js', 'sap.ui.mdc/src/sap/ui/mdc/filterbar/FilterBarBase.js'],
    'value-help-dialog': ['sap.ui.mdc/src/sap/ui/mdc/valuehelp/Dialog.js', 'sap.ui.mdc/src/sap/ui/mdc/valuehelp/content/Conditions.js', 'sap.ui.mdc/src/sap/ui/mdc/valuehelp/content/MTable.js', 'sap.ui.mdc/src/sap/ui/mdc/valuehelp/base/FilterableListContent.js'],
  }
  for (const entry of related[name] ?? []) { const file = `node_modules/@openui5/${entry}`; if (existsSync(file)) { const text = readFileSync(file, 'utf8'); keyReferences(file, text); sourceHashes[file] = createHash('sha256').update(text).digest('hex'); seen.add(resolve(file)) } }
  if (name === 'variant-management') keys.push(...Object.keys(openBundles['sap.m']).filter(k => k.startsWith('VARIANT_MANAGEMENT_')))
  if (name === 'filter-bar' || name === 'adapt-filters-dialog') keys.push(...Object.keys(openBundles['sap.ui.mdc']).filter(k => /^(filterbar|adaptFiltersPanel|p13nDialog)\./.test(k)))
  if (name === 'adapt-filters-dialog') keys.push(...Object.keys(openBundles['sap.m']).filter(k => /^p13n\./.test(k)))
  if (name === 'value-help-dialog') keys.push(...Object.keys(openBundles['sap.ui.mdc']).filter(k => /^valuehelp\./.test(k)))
  // These controls have no Web Component: inspect their owning OpenUI5 JS/renderer, not a guessed key family.
  const openControls = { 'object-number': 'ObjectNumber', 'object-status': 'ObjectStatus', 'object-identifier': 'ObjectIdentifier' }
  if (openControls[name]) {
    for (const suffix of ['', 'Renderer']) {
      const file = `node_modules/@openui5/sap.m/src/sap/m/${openControls[name]}${suffix}.js`
      const source = readFileSync(file, 'utf8')
      sourceHashes[file] = createHash('sha256').update(source).digest('hex')
      keyReferences(file, source); seen.add(resolve(file))
      keys.push(...[...source.matchAll(/getText\("([^"]+)"\)/g)].map(match => match[1]))
    }
    if (name === 'object-number') keys.push(...Object.keys(openBundles['sap.m']).filter(key => key.startsWith('OBJECTNUMBER_ARIA_VALUE_STATE_')))
    if (name === 'object-status') {
      for (const file of ['ValueStateSupport', 'IndicationColorSupport']) {
        const path = `node_modules/@openui5/sap.ui.core/src/sap/ui/core/${file}.js`
        const source = readFileSync(path, 'utf8')
        sourceHashes[path] = createHash('sha256').update(source).digest('hex')
        keyReferences(path, source); seen.add(resolve(path))
        keys.push(...[...source.matchAll(/getText\("([^"]+)"\)/g)].map(match => match[1]))
      }
    }
  }
  componentSources[name] = [...seen].map(file => relative(process.cwd(), file))
  componentDomains[name] = [...new Set(componentSources[name].map(sourceDomain))]
  if (name === 'adapt-filters-dialog') componentDomains[name].push('@openui5/sap.ui.mdc', '@openui5/sap.m')
  return [...new Set(keys)].sort()
}
function sourceDomain(file) { return file.match(/node_modules\/(@(?:ui5|openui5)\/[^/]+)/)?.[1] }
function englishDefinition(component, key, references, property) {
  if (component === 'object-status' && key === 'OBJECT_STATUS_ICON') {
    const line = objectStatusEnglishSource.split('\n').findIndex(value => value.startsWith(`${key}=`)) + 1
    return { source: 'openui5', english: objectStatusEnglish[key], englishSource: `${objectStatusEnglishPath}:${line} (English definition)` }
  }
  // Select/ComboBox own WC LIST_ITEM_POSITION ("List item {0} of {1}");
  // sap.m's identically named key has a different contract ("{0} of {1}").
  // Resolve the bundle from the native consuming counterpart, never the merged key table.
  const owner = property.match(/(?:^|delegated )([^ :]+):/)?.[1]
  const domains = [...references.map(sourceDomain), ...(componentDomains[component] ?? []), ...(componentDomains[owner] ?? []), ...Object.keys(defaultTables)]
  const domain = domains.find(domain => domain && Object.hasOwn(defaultTables[domain], key))
  const source = domain?.startsWith('@openui5/') ? 'openui5' : domain === '@ui5/webcomponents-fiori' ? 'ui5-fiori' : 'ui5'
  return { source, english: defaultTables[domain]?.[key] ?? '', englishSource: definitionTables[domain]?.[key] }
}
const shipped = readdirSync('registry/ui').filter(file => file.endsWith('.tsx')).map(file => file.slice(0, -4)).sort()
const resolutions = {}
for (const name of shipped) {
  const file = `registry/ui/${name}.tsx`, source = readFileSync(file, 'utf8')
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const rows = {}
  const contextualRows = new Set()
  const usedMappings = new Set()
  const translatedOutputs = new Map()
  // A returned text hook (Input.useValueStateTexts) still owns a map when its caller consumes the translated output.
  const hookMappings = new Map()
  function findHooks(node) {
    if (ts.isFunctionDeclaration(node) && node.name && node.body) {
      function body(part) {
        if (ts.isReturnStatement(part) && part.expression && ts.isCallExpression(part.expression) && part.expression.expression.getText(sf) === 'useFioriTexts') {
          hookMappings.set(node.name.text, part.expression.arguments[1]?.getText(sf))
        }
        ts.forEachChild(part, body)
      }
      body(node.body)
    }
    ts.forEachChild(node, findHooks)
  }
  findHooks(sf)
  function findOwners(node) {
    if (ts.isVariableDeclaration(node) && node.initializer && ts.isCallExpression(node.initializer)) {
      const call = node.initializer, callee = call.expression.getText(sf)
      const mapping = callee === 'useFioriTexts' ? call.arguments[1]?.getText(sf) : hookMappings.get(callee)
      if (mapping) { usedMappings.add(mapping); translatedOutputs.set(mapping, node.name.getText(sf)) }
    }
    if (ts.isCallExpression(node) && /^(t|translate)$/.test(node.expression.getText(sf))) {
      for (const match of (node.arguments[0]?.getText(sf) ?? '').matchAll(/\b(\w+Keys)\b/g)) usedMappings.add(match[1])
    }
    ts.forEachChild(node, findOwners)
  }
  findOwners(sf)
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(sf) === 't' && !source.includes('const t = (key: TextKey')) {
      // Conditional singular/plural keys still pass to the actual provider translator.
      function keyArgument(argument) {
        if (!argument) return
        if (ts.isStringLiteral(argument) && argument.text in defaults) {
          rows[argument.text] = `${name}: owning t() text expression`
          contextualRows.delete(argument.text)
        }
        else if (ts.isConditionalExpression(argument)) { keyArgument(argument.whenTrue); keyArgument(argument.whenFalse) }
        else if (ts.isParenthesizedExpression(argument)) keyArgument(argument.expression)
      }
      keyArgument(node.arguments[0])
    }
    if (ts.isVariableDeclaration(node) && usedMappings.has(node.name.getText(sf))) {
      const init = node.initializer && (ts.isAsExpression(node.initializer) ? node.initializer.expression : node.initializer)
      function object(n, path = []) {
        if (!n || !ts.isObjectLiteralExpression(n)) return
        for (const prop of n.properties) if (ts.isPropertyAssignment(prop)) {
          const p = [...path, prop.name.getText(sf).replace(/^['"]|['"]$/g, '')]
          const value = prop.initializer
          const aliased = name === 'object-status' && ts.isCallExpression(value) && value.expression.getText(sf) === 'openUi5Text'
          const keyNode = aliased ? value.arguments[0] : value
          if (keyNode && ts.isStringLiteral(keyNode)) {
            // Registering an unused map is not a text owner. Require use of the translated output.
            const output = translatedOutputs.get(node.name.getText(sf))
            // List hands this resolved table to its owned item controls through ListCoreContext.
            const usedOutput = !output || source.includes(`${output}.${p[0]}`) || source.includes(`${output}[`)
            const listItemContext = name === 'list' && source.includes(`core.texts = ${output}`)
              && !new RegExp(`\\b${output}\\.${p[0]}\\b`).test(source)
            if (aliased && !Object.hasOwn(objectStatusOpenUi5Keys, keyNode.text)) throw new Error(`No pinned OpenUI5 pack source for ObjectStatus ${keyNode.text}`)
            if (usedOutput || listItemContext) rows[keyNode.text] = `${name}: texts/labels.${p.join('.')}${aliased ? ` (openui5:${keyNode.text})` : ''}`
            if (listItemContext) contextualRows.add(keyNode.text)
          } else object(value, p)
        }
      }
      object(init)
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  resolutions[name] = { source, rows, contextualRows, imports: [...source.matchAll(/from "@\/components\/ui\/([^"/]+)"/g)].map(m => m[1]) }
}
// The pinned CustomAnnouncement helper takes these keys from the base bundle,
// which has no localized entries for them. The React helpers match the English
// native fallback and expose each value as an explicit component text.
const customAnnouncementFallback = {
  ACC_STATE_DISABLED: 'disabled',
  ACC_STATE_EMPTY: 'empty',
  ACC_STATE_MULTIPLE_CONTROLS: 'multipleControls',
  ACC_STATE_READONLY: 'readonly',
  ACC_STATE_REQUIRED: 'required',
  ACC_STATE_SINGLE_CONTROL: 'singleControl',
}
function resolveKey(name, key, seen = new Set()) {
  if (seen.has(name)) return undefined
  seen.add(name)
  // Button's badge keys are consumed only when an action supplies the badge slot.
  // A dependency on Button alone does not prove the equivalent native slot is ported.
  if (seen.size > 1 && name === 'button' && /^BUTTON_BADGE_(?:ONE_ITEM|MANY_ITEMS)$/.test(key)) return undefined
  const owner = resolutions[name]
  if (!owner) return undefined
  // An import of List is insufficient to establish that a consumer reaches
  // the item-context selection controls or custom-content announcements.
  if (seen.size > 1 && owner.contextualRows.has(key)) return undefined
  // The new texts are enabled by the Input suggestion slot, which other callers do not mount.
  // Standalone checkbox validity is only reached by a required form control.
  if (name === 'checkbox' && seen.size > 1 && key === 'FORM_CHECKABLE_REQUIRED') return undefined
  if (name === 'input' && seen.size > 1 && !['VALUE_STATE_ERROR', 'VALUE_STATE_WARNING', 'VALUE_STATE_SUCCESS', 'VALUE_STATE_INFORMATION'].includes(key)) return undefined
  // ColorPickerTemplate uses noneditable sliders, and its React port imports
  // only Slider's pointer helpers. The editable input owns this error type.
  if (name === 'slider' && seen.size > 1 && key === 'VALUE_STATE_TYPE_ERROR') return undefined
  // Other pickers import DatePicker's state and date utilities without rendering its field.
  if (name === 'date-picker' && seen.size > 1 && /^(?:VALUE_STATE_TYPE_|DIALOG_(?:HEADER|CONTENT|FOOTER)_ARIA_LABEL$)/.test(key)) return undefined
  if (Object.hasOwn(customAnnouncementFallback, key) && (seen.size === 1 || name === 'table' && [...seen][0] === 'data-table')) {
    const field = customAnnouncementFallback[key]
    if (name === 'list' && owner.source.includes('getCustomAnnouncement(event.currentTarget, listTexts')) return `List.texts.${field}; CustomAnnouncement.js base-bundle fallback`
    if (name === 'table' && owner.source.includes('getCustomAnnouncement(node, texts.customAnnouncement')) {
      const tableField = owner.rows[key] ? `${owner.rows[key]}; ` : ''
      return `${tableField}Table.texts.customAnnouncement.${field}; CustomAnnouncement.js base-bundle fallback`
    }
  }
  if (owner.rows[key]) return owner.rows[key]
  // DateTimePicker renders both Calendar and TimePicker. Their native DayPicker
  // and SegmentedButton each consume LIST_ITEM_SELECTED; implementing one must
  // not hide the other outstanding announced channel under a shared key.
  if (name === 'date-time-picker' && key === 'LIST_ITEM_SELECTED' && (!resolveKey('calendar', key, new Set(seen)) || !resolveKey('time-picker', key, new Set(seen)))) return undefined
  for (const next of owner.imports) { const result = resolveKey(next, key, seen); if (result) return `delegated ${result}` }
}
const nativeByComponent = Object.fromEntries(shipped.map(component => [component, nativeKeys(component)]))
const triage = new Map()
const categories = { 'Needs owner review': 'owner-review', 'Unresolved delegation': 'delegation', 'Custom-content announcement prerequisite': 'custom-content', 'Confirmed absent feature': 'absent-feature', 'Native guarded channel': 'guarded-channel' }
// Migrate retained author triage once; thereafter the committed audit is its owning
// source, so fresh clones preserve every category without private evidence files.
const retainedTriage = '.integration/E5-evidence/GAP-TRIAGE.md'
if (existsSync(retainedTriage)) for (const line of readFileSync(retainedTriage, 'utf8').split('\n')) {
  const cells = line.split(/(?<!\\)\|/).map(cell => cell.trim())
  if (categories[cells[3]]) triage.set(`${cells[1]}/${cells[2]}`, { triage: categories[cells[3]], triageNote: cells[4] })
}
if (existsSync('docs/plan/i18n-audit.md')) {
  let component
  for (const line of readFileSync('docs/plan/i18n-audit.md', 'utf8').split('\n')) {
    if (line.startsWith('## ')) component = line.slice(3)
    const cells = line.split(/(?<!\\)\|/).map(cell => cell.trim())
    if (component && cells[4] === 'gap' && Object.values(categories).includes(cells[5])) triage.set(`${component}/${cells[1]}`, { triage: cells[5], triageNote: cells[6] })
  }
}
for (const name of ["date-range-picker", "date-time-picker"]) {
  triage.set(`${name}/INPUT_CLEAR_ICON_ACC_NAME`, {
    triage: "absent-feature",
    triageNote: "DatePickerInputTemplate.js forwards the optional DatePicker.showClearIcon property. Petalo does not expose a clearing action on this picker.",
  })
}
for (const key of ['EMPTY_INDICATOR', 'EMPTY_INDICATOR_TEXT']) {
  triage.set(`object-status/${key}`, {
    triage: 'absent-feature',
    triageNote: 'ObjectStatusRenderer.renderEmptyIndicator uses the optional ObjectStatus.emptyIndicatorMode property. Petalo exposes no empty indicator mode.',
  })
}
for (let color = 11; color <= 20; color++) {
  triage.set(`object-status/INDICATION_STATE_INDICATION${color}`, {
    triage: 'absent-feature',
    triageNote: 'ObjectStatus._getStateText delegates to IndicationColorSupport.getAdditionalText. Petalo exposes indication colors 1 through 10.',
  })
}
// Wave P's Calendar pilot is P2a. Its owner-table cell ends in an explanatory
// parenthesis; keep that note out of the final component's public name.
const ownerByComponent = Object.fromEntries([...readFileSync('docs/plan/README.md', 'utf8').matchAll(/^\| (P(?:1[b-i]|2a2?|3b|[1-6])) \| ([^|]+) \|$/gm)].flatMap(match => match[2].replace(/\s+\([^)]*\)\s*$/, '').split(',').map(component => [component.trim(), match[1]])))
// Icon has no i18n rows and is omitted from the wave-P table; keep the shared
// display primitive's zero-count inventory under P5 rather than inventing gaps.
ownerByComponent.icon = 'P5'

// Audit WCR's package-owned text imports from each component and its internal
// hooks/renderers. Shared Web Component keys continue to use their own domain.
const wcrComponents = {
  'action-sheet': ['ActionSheet', 'H12'],
  'analytical-card-header': ['AnalyticalCardHeader', 'H11'],
  'analytical-table': ['AnalyticalTable', 'H1'],
  'message-box': ['MessageBox', 'H7'],
  'message-item': ['MessageItem', 'H15'],
  'message-view': ['MessageView', 'H16'],
  'message-view-button': ['MessageViewButton', 'H17'],
  'select-dialog': ['SelectDialog', 'H9'],
  'splitter-layout': ['SplitterLayout', 'H9'],
}

function wcrRows(component, name) {
  // SplitterLayout delegates the separator and its keyboard hint to Splitter.
  const directories = (component === 'splitter-layout' ? [name, 'Splitter'] : [name]).map(part => `${wcr}/components/${part}`)
  const files = directories.flatMap(directory => readdirSync(directory, { recursive: true })
    .filter(file => file.endsWith('.js')).map(file => `${directory}/${file}`)).sort()
  if (component === 'message-item') files.push(`${wcr}/components/MessageView/utils.js`)
  const imports = new Map()
  for (const path of files) {
    const text = readFileSync(path, 'utf8')
    const declaration = /import\s*\{([^}]+)\}\s*from\s*['"](\.[^'"]*\/i18n\/i18n-defaults\.js)['"]/g
    for (const match of text.matchAll(declaration)) {
      if (resolve(dirname(path), match[2]) !== resolve(wcrDefinitions)) continue
      sourceHashes[path] = createHash('sha256').update(text).digest('hex')
      const line = text.slice(0, match.index).split('\n').length
      for (const symbol of match[1].split(',').map(entry => entry.trim().split(/\s+as\s+/)[0])) {
        if (!wcrEnglish[symbol]) throw new Error(`Missing WCR English definition for ${symbol} in ${path}`)
        if (!imports.has(symbol)) imports.set(symbol, [])
        imports.get(symbol).push(`${path}:${line} (WCR key import)`)
      }
    }
  }
  const rows = [...imports].sort(([a], [b]) => a.localeCompare(b)).map(([symbol, nativeReferences]) => {
    const definition = wcrEnglish[symbol]
    const property = resolveKey(component, definition.key) ?? resolveKey(component, `wcr:${definition.key}`)
    const reason = unreachable[`${component}/${definition.key}`]
    const status = property ? 'ok' : reason ? 'not rendered' : shipped.includes(component) ? 'gap' : 'reference only'
    return {
      ...definition, source: 'wcr', nativeReferences, status,
      property: property ?? reason ?? (status === 'gap' ? 'No implemented provider/override text owner' : 'Port pending'),
    }
  })
  if (component === 'message-view-button') {
    for (const [path, keys, reason] of [
      ['webcomponents/dist/Button.js', ['BUTTON_ARIA_TYPE_ACCEPT', 'BUTTON_ARIA_TYPE_REJECT', 'BUTTON_ARIA_TYPE_EMPHASIZED', 'BUTTON_ARIA_TYPE_ATTENTION'], 'MessageViewButton/index.js uses Default Button. Its WCR CSS supplies the severity, so Button.js:hasButtonType is false.'],
      ['webcomponents/dist/Button.js', ['BUTTON_ROLE_DESCRIPTION', 'LINK_ROLE_DESCRIPTION'], 'Button.js:effectiveAccRoleTranslation is accessibilityInfo metadata. ButtonTemplate.js renders the native button role without that metadata.'],
      ['webcomponents/dist/Button.js', ['BUTTON_BADGE_ONE_ITEM', 'BUTTON_BADGE_MANY_ITEMS'], 'MessageViewButton/index.js renders the counter as plain button content. Button.js:effectiveBadgeDescriptionText therefore has no badge to describe.'],
      ['webcomponents/dist/BusyIndicator.js', ['BUSY_INDICATOR_TITLE'], 'The footer trigger has no loading indicator. ButtonTemplate.js mounts BusyIndicator only on a loading Button.'],
      ['webcomponents/dist/Icon.js', ['ICON_ARIA_TYPE_IMAGE', 'ICON_ARIA_TYPE_INTERACTIVE'], 'ButtonTemplate.js renders the severity icon in Decorative mode. Icon.js:_getAriaTypeDescription does not provide text for that mode.'],
      ['webcomponents-icons/dist/v5/error.js', ['ICON_ERROR'], 'ButtonTemplate.js uses Decorative Icon mode, and MessageViewButton/index.js supplies an explicit tooltip so the icon’s label cannot become the Button.js:getDefaultTooltip result.'],
    ]) for (const key of keys) {
      const source = `node_modules/@ui5/${path}`
      const nativeReferences = [...(keyReferences(source)[key] ?? [])]
      rows.push({ key, ...englishDefinition(component, key, nativeReferences, ''), nativeReferences, status: 'not rendered', property: reason })
    }
    return rows.sort((a, b) => a.key.localeCompare(b.key))
  }
  if (component !== 'message-box' && component !== 'action-sheet') return rows
  if (component === 'action-sheet') {
    // ResponsivePopoverTemplate delegates the phone regions to Dialog. The
    // default Decline is suppressed by WCR's phone CSS; Cancel is a Reject button.
    for (const [key, native, hidden] of [
      ['DIALOG_HEADER_ARIA_LABEL', 'Dialog'],
      ['DIALOG_CONTENT_ARIA_LABEL', 'Dialog'],
      ['DIALOG_FOOTER_ARIA_LABEL', 'Dialog'],
      ['BUTTON_ARIA_TYPE_REJECT', 'Button'],
      ['RESPONSIVE_POPOVER_CLOSE_DIALOG_BUTTON', 'ResponsivePopover', true],
    ]) {
      const source = `node_modules/@ui5/webcomponents/dist/${native}.js`
      const nativeReferences = [...(keyReferences(source)[key] ?? [])]
      const property = resolveKey(component, key)
      rows.push({ key, ...englishDefinition(component, key, nativeReferences, property ?? ''), nativeReferences,
        status: hidden ? 'not rendered' : property ? 'ok' : 'gap',
        property: hidden ? 'ActionSheet/index.js hides the ResponsivePopover header close button on phones.' : property ?? 'No implemented text owner' })
    }
    return rows.sort((a, b) => a.key.localeCompare(b.key))
  }
  // MessageBox delegates the region labels and the emphasized action description
  // to the UI5 Dialog and Button it composes. Retain their Web Component domain.
  for (const [key, native] of [
    ['DIALOG_HEADER_ARIA_LABEL', 'Dialog'], ['DIALOG_CONTENT_ARIA_LABEL', 'Dialog'],
    ['DIALOG_FOOTER_ARIA_LABEL', 'Dialog'], ['BUTTON_ARIA_TYPE_EMPHASIZED', 'Button'],
  ]) {
    const source = `node_modules/@ui5/webcomponents/dist/${native}.js`
    const nativeReferences = [...(keyReferences(source)[key] ?? [])]
    const property = resolveKey(component, key)
    rows.push({ key, ...englishDefinition(component, key, nativeReferences, property ?? ''), nativeReferences,
      status: property ? 'ok' : 'gap', property: property ?? 'No implemented text owner' })
  }
  return rows.sort((a, b) => a.key.localeCompare(b.key))
}


function selectDialogDelegateRows() {
  // SelectDialog/index.js supplies the slots and design that activate these
  // Web Component channels. Keep their UI5 domain in the WCR owner's inventory.
  return Object.entries({
    BUTTON_ARIA_TYPE_EMPHASIZED: 'Button.js:372',
    DIALOG_CONTENT_ARIA_LABEL: 'Dialog.js:335',
    DIALOG_FOOTER_ARIA_LABEL: 'Dialog.js:338',
    DIALOG_HEADER_ARIA_LABEL: 'Dialog.js:332',
    INPUT_CLEAR_ICON_ACC_NAME: 'Input.js:1157',
    LIST_ITEM_ACTIVE: 'ListItem.js:320',
  }).map(([key, path]) => {
    const nativeReferences = [`node_modules/@ui5/webcomponents/dist/${path}`]
    const property = resolveKey('select-dialog', key)
    return {
      key, ...englishDefinition('select-dialog', key, nativeReferences, property ?? ''),
      nativeReferences, property: property ?? 'No implemented provider/override text owner', status: property ? 'ok' : 'gap',
    }
  })
}

function messageItemDelegateRows() {
  // MessageItem composes a custom List row with at most one title link.
  return [
    ['LIST_ITEM_ACTIVE', 'ListItem', 'List.texts.active'],
    ['LISTITEMCUSTOM_TYPE_TEXT', 'ListItemCustom', 'List.texts.customItem'],
    ['ACC_STATE_SINGLE_CONTROL', 'CustomAnnouncement', 'List.texts.singleControl'],
    ['LIST_ROLE_DESCRIPTION', 'List', 'List.texts.listDescription'],
    ['LABEL_COLON', 'Label', 'LabelTemplate requires showColon. MessageItem uses plain subtitle text.', false],
    ['ICON_ARIA_TYPE_IMAGE', 'Icon', 'MessageItem sets IconMode.Decorative for severity and navigation.', false],
    ['ICON_ARIA_TYPE_INTERACTIVE', 'Icon', 'MessageItem sets IconMode.Decorative for severity and navigation.', false],
    ['LINK_SUBTLE', 'Link', 'MessageItem uses the default title-link design.', false],
    ['LINK_EMPHASIZED', 'Link', 'MessageItem uses the default title-link design.', false],
  ].map(([key, native, property, rendered = true]) => {
    const source = `node_modules/@ui5/webcomponents/dist/${native}.js`
    const nativeReferences = [...(keyReferences(source)[key] ?? [])]
    return { key, ...englishDefinition('message-item', key, nativeReferences, property), nativeReferences,
      property, status: rendered ? 'ok' : 'not rendered' }
  })
}

function messageViewDelegateRows() {
  // MessageView/index.js: list and filter primitives retain their own i18n channels.
  return [
    ['LIST_ITEM_SELECTED', 'SegmentedButton', 'SegmentedButton.texts.selected'],
    ['SEGMENTEDBUTTON_ARIA_DESCRIBEDBY', 'SegmentedButtonItem', 'SegmentedButtonItem.texts.itemDescription'],
    ['LIST_ROLE_DESCRIPTION', 'List', 'List.texts.listDescription'],
    ['LIST_ROLE_LIST_GROUP_DESCRIPTION', 'List', 'List.texts.groupDescription'],
    ['GROUP_HEADER_TEXT', 'ListItemGroupHeader', 'List.texts.groupHeader'],
    ['LIST_ROLE_LISTBOX_GROUP_DESCRIPTION', 'List', 'MessageView renders a native list without selection mode.', false],
    ['ICON_ARIA_TYPE_IMAGE', 'Icon', 'MessageView and its Back and filter controls use decorative icons.', false],
    ['ICON_ARIA_TYPE_INTERACTIVE', 'Icon', 'MessageView and its Back and filter controls use decorative icons.', false],
  ].map(([key, native, property, rendered = true]) => {
    const source = `node_modules/@ui5/webcomponents/dist/${native}.js`
    const nativeReferences = [...(keyReferences(source)[key] ?? [])]
    return { key, ...englishDefinition('message-view', key, nativeReferences, property), nativeReferences,
      property, status: rendered ? 'ok' : 'not rendered' }
  })
}

// Keep scanned keys visible when the pinned component's template cannot reach them.
const unreachable = {}
function unrendered(component, keys, reason) {
  for (const key of keys) unreachable[`${component}/${key}`] = reason
}
unrendered('message-item', ['wcr:INFORMATION'],
  'MessageItem/index.js leaves the Information and None icons decorative. MessageView/utils.js defines their label for MessageView filters.')
for (const [component, reason] of [
  ['button-badge', 'ButtonBadgeTemplate hides the Tag state icon.'],
  ['split-button', 'SplitButtonTemplate only renders decorative Button icons.'],
  ['numeric-input', 'NumericInputTemplate hides private step icons; InputPopoverTemplate uses a decorative state icon.'],
  ['step-input', 'NumericInputTemplate renders plain step icons; InputPopoverTemplate uses a decorative state icon. Icon.js:_getAriaTypeDescription supplies metadata, not a DOM name.'],
  ['calendar', 'CalendarHeaderTemplate.js renders both arrows in Icon.js default Decorative mode. Icon.js:_getAriaTypeDescription reaches these keys only in Image or Interactive mode.'],
]) unrendered(component, ['ICON_ARIA_TYPE_IMAGE', 'ICON_ARIA_TYPE_INTERACTIVE'], reason)
unrendered('checkbox', ['CHECKBOX_CHECKED', 'CHECKBOX_NOT_CHECKED', 'CHECKBOX_ARIA_TYPE'],
  'CheckBox.js/accessibilityInfo supplies metadata to UI5 CustomAnnouncement. Standalone CheckBoxTemplate.js exposes the role and checked state directly; Petalo List and Table own translated composite announcements.')
unrendered('checkbox', ['ICON_ARIA_TYPE_IMAGE', 'ICON_ARIA_TYPE_INTERACTIVE'],
  'CheckBoxTemplate.js renders its mark with aria-hidden. Icon.js/_getAriaTypeDescription supplies metadata outside that decorative channel.')
unrendered('switch', ['ICON_ARIA_TYPE_IMAGE', 'ICON_ARIA_TYPE_INTERACTIVE'],
  'SwitchTemplate.js creates track icons in the default Decorative mode. Icon.js/_getAriaTypeDescription uses these keys for Image and Interactive modes.')
unrendered('checkbox', ['LABEL_COLON'],
  'CheckBoxTemplate.js supplies text and required to its Label without showColon. Label.js defaults showColon to false.')
unrendered('radio-group', ['LABEL_COLON'],
  'RadioButtonTemplate.js supplies text to its Label without showColon. Label.js defaults showColon to false.')
unrendered('date-picker', ['ICON_ARIA_TYPE_IMAGE'],
  'DatePicker.js:_iconMode uses Decorative on desktop and Interactive on touch. DatePickerPopoverTemplate.js renders a decorative value-state icon.')
unrendered('date-picker', ['ICON_ARIA_TYPE_INTERACTIVE'],
  'Icon.js:_getAriaTypeDescription supplies accessibilityInfo.type. DatePickerInputTemplate.js renders the touch Icon directly, and IconTemplate.js exposes button role and open/close name without that metadata.')
unrendered('date-picker', ['BUSY_INDICATOR_TITLE', 'BUTTON_BADGE_ONE_ITEM', 'BUTTON_BADGE_MANY_ITEMS'],
  'DatePickerPopoverTemplate.js:defaultFooter creates a plain Transparent Cancel button. ButtonTemplate.js only renders BusyIndicator when loading and a badge when shouldRenderBadge.')
unrendered('date-picker', ['BUTTON_ROLE_DESCRIPTION', 'LINK_ROLE_DESCRIPTION'],
  'Button.js:effectiveAccRoleTranslation supplies accessibilityInfo.type. DatePickerPopoverTemplate.js renders its Cancel button directly, and ButtonTemplate.js renders its native role without that metadata.')
unrendered('date-picker', ['DIALOG_FULLSCREEN_MAXIMIZE', 'DIALOG_FULLSCREEN_RESTORE'],
  'ResponsivePopoverTemplate.js stretches the phone Dialog without enabling showFullscreenButton. Dialog.js:onBeforeRendering guards the fullscreen control with that property and !onPhone.')
unrendered('date-picker', ['LABEL_COLON'],
  'DatePickerInputTemplate.js renders DateTimeInput. DatePicker.js reads text from associated consumer labels, and Label.js owns the optional colon.')
unrendered('date-picker', ['POPOVER_ARIA_DESCRIBEDBY_RESIZABLE', 'POPOVER_HANDLE_ARIA_ROLEDESCRIPTION',
  'POPOVER_RESIZE_HANDLE_ARIA_LABEL', 'POPOVER_RESIZE_HANDLE_TOOLTIP'],
  'DatePickerPopoverTemplate.js leaves the ResponsivePopover resizable property disabled. Popover.js:_showResizeHandle gates the resize controls.')
unrendered('date-picker', ['VALUE_STATE_LINK', 'VALUE_STATE_LINKS', 'VALUE_STATE_LINKS_MAC', 'VALUE_STATE_LINK_MAC'],
  'DatePickerInputTemplate.js forwards a slot element to DateTimeInput. DateTimeInput.js:ariaValueStateHiddenText flattens its assigned text, but Input.js:linksInAriaValueStateHiddenText queries only that slot element’s DOM children. The native link probe found zero link shortcuts.')
unrendered('date-picker', ['VALUE_STATE_SUCCESS'],
  'DatePicker.hasValueStateText and Input.hasValueStateMessage exclude the default Positive message. DateTimeInput.ariaValueStateHiddenText retains VALUE_STATE_TYPE_SUCCESS.')
unrendered('date-picker', ['INPUT_AVALIABLE_VALUES', 'INPUT_SUGGESTIONS', 'INPUT_SUGGESTIONS_COLLAPSED',
  'INPUT_SUGGESTIONS_EXPANDED', 'INPUT_SUGGESTIONS_MORE_HITS', 'INPUT_SUGGESTIONS_NO_HIT', 'INPUT_SUGGESTIONS_OK_BUTTON',
  'INPUT_SUGGESTIONS_ONE_HIT', 'INPUT_SUGGESTIONS_TITLE'],
  'DatePickerInputTemplate.js never enables Input suggestions on DateTimeInput. Input.js:showSuggestions defaults to false.')
unrendered('date-range-picker', ['TIMEPICKER_CANCEL_BUTTON'],
  'DateRangePickerTemplate.js supplies its phone footer with DateRangePicker.js:_cancelButtonText. DatePicker.js:showFooter suppresses the footer on desktop.')
unrendered('date-range-picker', ['BUSY_INDICATOR_TITLE', 'BUTTON_BADGE_ONE_ITEM', 'BUTTON_BADGE_MANY_ITEMS'],
  'DateRangePickerTemplate.js:footer creates non-loading OK and Cancel buttons without a badge. ButtonTemplate.js gates the BusyIndicator and badge on those channels.')
unrendered('date-range-picker', ['BUTTON_ROLE_DESCRIPTION', 'LINK_ROLE_DESCRIPTION'],
  'Button.js:effectiveAccRoleTranslation supplies accessibilityInfo.type. DateRangePickerTemplate.js:footer renders its buttons directly with no role override.')
unrendered('date-range-picker', ['DIALOG_FULLSCREEN_MAXIMIZE', 'DIALOG_FULLSCREEN_RESTORE'],
  'ResponsivePopoverTemplate.js stretches the phone Dialog without enabling showFullscreenButton.')
unrendered('date-range-picker', ['ICON_ARIA_TYPE_IMAGE', 'ICON_ARIA_TYPE_INTERACTIVE'],
  'DateRangePickerTemplate.js uses DatePickerInputTemplate.js with a decorative desktop icon and a named touch button. Icon.js:_getAriaTypeDescription provides metadata outside the direct rendered icon role.')
unrendered('date-range-picker', ['INPUT_AVALIABLE_VALUES', 'INPUT_SUGGESTIONS', 'INPUT_SUGGESTIONS_COLLAPSED',
  'INPUT_SUGGESTIONS_EXPANDED', 'INPUT_SUGGESTIONS_MORE_HITS', 'INPUT_SUGGESTIONS_NO_HIT', 'INPUT_SUGGESTIONS_OK_BUTTON',
  'INPUT_SUGGESTIONS_ONE_HIT', 'INPUT_SUGGESTIONS_TITLE'],
  'DateRangePickerTemplate.js delegates to DatePickerInputTemplate.js without enabling Input suggestions on DateTimeInput.')
unrendered('date-range-picker', ['LABEL_COLON'],
  'DatePickerInputTemplate.js renders DateTimeInput and reads a consumer label only for its text. Label.js owns the optional colon.')
unrendered('date-range-picker', ['POPOVER_ARIA_DESCRIBEDBY_RESIZABLE', 'POPOVER_HANDLE_ARIA_ROLEDESCRIPTION',
  'POPOVER_RESIZE_HANDLE_ARIA_LABEL', 'POPOVER_RESIZE_HANDLE_TOOLTIP'],
  'DateRangePickerTemplate.js uses DatePickerPopoverTemplate.js without enabling the popover resize handle.')
unrendered('date-range-picker', ['VALUE_STATE_LINK', 'VALUE_STATE_LINKS', 'VALUE_STATE_LINKS_MAC', 'VALUE_STATE_LINK_MAC'],
  'DatePickerInputTemplate.js forwards the slot to DateTimeInput. Input.js:linksInAriaValueStateHiddenText queries the slot element DOM children, which excludes its assigned value-state links.')
unrendered('date-time-picker', ['BUSY_INDICATOR_TITLE', 'BUTTON_BADGE_ONE_ITEM', 'BUTTON_BADGE_MANY_ITEMS'],
  'DateTimePickerTemplate.js:footer creates non-loading OK and Cancel buttons without a badge. ButtonTemplate.js gates the BusyIndicator and badge on those channels.')
unrendered('date-time-picker', ['BUTTON_ROLE_DESCRIPTION', 'LINK_ROLE_DESCRIPTION'],
  'Button.js:effectiveAccRoleTranslation supplies accessibilityInfo.type. DateTimePickerTemplate.js:footer renders its buttons directly with no role override.')
unrendered('date-time-picker', ['DIALOG_FULLSCREEN_MAXIMIZE', 'DIALOG_FULLSCREEN_RESTORE'],
  'ResponsivePopoverTemplate.js stretches the phone Dialog without enabling showFullscreenButton.')
unrendered('date-time-picker', ['ICON_ARIA_TYPE_IMAGE', 'ICON_ARIA_TYPE_INTERACTIVE'],
  'DateTimePickerTemplate.js uses DatePickerInputTemplate.js with a decorative desktop icon and a named touch button. Icon.js:_getAriaTypeDescription provides metadata outside the direct rendered icon role.')
unrendered('date-time-picker', ['INPUT_AVALIABLE_VALUES', 'INPUT_SUGGESTIONS', 'INPUT_SUGGESTIONS_COLLAPSED',
  'INPUT_SUGGESTIONS_EXPANDED', 'INPUT_SUGGESTIONS_MORE_HITS', 'INPUT_SUGGESTIONS_NO_HIT', 'INPUT_SUGGESTIONS_OK_BUTTON',
  'INPUT_SUGGESTIONS_ONE_HIT', 'INPUT_SUGGESTIONS_TITLE'],
  'DateTimePickerTemplate.js delegates to DatePickerInputTemplate.js without enabling Input suggestions on DateTimeInput.')
unrendered('date-time-picker', ['LABEL_COLON'],
  'DatePickerInputTemplate.js renders DateTimeInput and reads a consumer label only for its text. Label.js owns the optional colon.')
unrendered('date-time-picker', ['POPOVER_ARIA_DESCRIBEDBY_RESIZABLE', 'POPOVER_HANDLE_ARIA_ROLEDESCRIPTION',
  'POPOVER_RESIZE_HANDLE_ARIA_LABEL', 'POPOVER_RESIZE_HANDLE_TOOLTIP'],
  'DateTimePickerTemplate.js uses DatePickerPopoverTemplate.js without enabling the popover resize handle.')
unrendered('date-time-picker', ['VALUE_STATE_LINK', 'VALUE_STATE_LINKS', 'VALUE_STATE_LINKS_MAC', 'VALUE_STATE_LINK_MAC'],
  'DatePickerInputTemplate.js forwards the slot to DateTimeInput. Input.js:linksInAriaValueStateHiddenText queries the slot element DOM children, which excludes its assigned value-state links.')
unrendered('navigation-menu', ['NAVIGATION_MENU_SELECTABLE_ITEM_HIDDEN_TEXT'],
  'NavigationMenuItem.js only assigns this text when an associated SideNavigation item is selectable. The standalone menu has no associated item or duplicated selectable parent.')
unrendered('navigation-menu', ['MENU_POPOVER_ACCESSIBLE_NAME', 'MENU_ITEM_END_CONTENT_ACCESSIBLE_NAME'],
  'NavigationMenuTemplate.js uses the Fiori dialog name and NavigationMenuItemTemplate.js replaces the inherited end-content slot with a tag and indicator.')
unrendered('navigation-menu', ['MENU_ITEM_LOADING'],
  'The standalone destination item has no loading prop or asynchronously loaded submenu in the H10 card.')
unrendered('navigation-menu', ['DELETE', 'ARIA_LABEL_LIST_ITEM_CHECKBOX', 'ARIA_LABEL_LIST_ITEM_RADIO_BUTTON', 'LIST_ITEM_SELECTED', 'LIST_ITEM_NOT_SELECTED'],
  'NavigationMenuTemplate.js and MenuItemTemplate.js use List selectionMode=None. Standalone destination rows do not render List selection controls or descriptions.')
unrendered('input-table-suggest', ['INPUT_SUGGESTIONS_SHOW_ALL', 'INPUT_SUGGESTIONS_ONE_HIT_WITH_GROUP',
  'INPUT_SUGGESTIONS_ONE_HIT_WITH_GROUPS', 'INPUT_SUGGESTIONS_MORE_HITS_WITH_GROUP', 'INPUT_SUGGESTIONS_MORE_HITS_WITH_GROUPS'],
  'Input._addShowMoreButton is disabled by both approved samples. Input._applySuggestionAcc group branches are inactive for ungrouped table rows.')
unrendered('input-table-suggest', ['LIST_ITEM_GROUP_HEADER', 'LIST_ROLE_LISTBOX_GROUP_DESCRIPTION', 'GROUP_HEADER_TEXT',
  'ARIA_LABEL_LIST_SELECTABLE', 'LIST_ITEM_POSITION'],
  'InputSuggestions renders these only for the list implementation. Tabular suggestions announce a table row, its cells and its position.')
unrendered('input', ['POPOVER_ARIA_DESCRIBEDBY_RESIZABLE', 'POPOVER_HANDLE_ARIA_ROLEDESCRIPTION',
  'POPOVER_RESIZE_HANDLE_ARIA_LABEL', 'POPOVER_RESIZE_HANDLE_TOOLTIP'],
  'InputSuggestionsTemplate and InputPopoverTemplate leave their Popup resize handles disabled.')
unrendered('input', ['ICON_ARIA_TYPE_IMAGE', 'ICON_ARIA_TYPE_INTERACTIVE'],
  'InputPopoverTemplate uses a decorative state icon. Consumer-provided Input icons own their own accessible names.')
unrendered('button-badge', ['TAG_ERROR', 'TAG_INFORMATION', 'TAG_ROLE_DESCRIPTION', 'TAG_SUCCESS'], 'ButtonBadgeTemplate only renders a noninteractive Critical Tag.')
unrendered('split-button', ['BUSY_INDICATOR_TITLE', 'BUTTON_ROLE_DESCRIPTION', 'LINK_ROLE_DESCRIPTION', 'LABEL_COLON', 'BUTTON_BADGE_ONE_ITEM', 'BUTTON_BADGE_MANY_ITEMS'],
  'SplitButtonTemplate renders plain inner buttons without loading, badge, associated label or CustomAnnouncement metadata.')
unrendered('numeric-input', ['VALUE_STATE_SUCCESS'], 'Input.hasValueStateMessage excludes Positive from the default message; the VALUE_STATE_TYPE_SUCCESS description remains.')
unrendered('numeric-input', ['NUMBERINPUT_DEC_ICON_TITLE', 'NUMBERINPUT_INC_ICON_TITLE'], 'NumericInputTemplate guards these titles with private _showStepButtons; StepInput enables that flag and owns the visible controls.')
for (const component of ['numeric-input', 'step-input']) {
  unrendered(component, [
    'INPUT_AVALIABLE_VALUES', 'INPUT_CLEAR_ICON_ACC_NAME', 'INPUT_SUGGESTIONS', 'INPUT_SUGGESTIONS_CANCEL_BUTTON',
    'INPUT_SUGGESTIONS_COLLAPSED', 'INPUT_SUGGESTIONS_EXPANDED', 'INPUT_SUGGESTIONS_MORE_HITS', 'INPUT_SUGGESTIONS_NO_HIT',
    'INPUT_SUGGESTIONS_OK_BUTTON', 'INPUT_SUGGESTIONS_ONE_HIT', 'INPUT_SUGGESTIONS_TITLE',
  ], 'NumericInputTemplate does not enable clear or suggestion features on its inner Input.')
  unrendered(component, ['POPOVER_ARIA_DESCRIBEDBY_RESIZABLE', 'POPOVER_HANDLE_ARIA_ROLEDESCRIPTION', 'POPOVER_RESIZE_HANDLE_ARIA_LABEL', 'POPOVER_RESIZE_HANDLE_TOOLTIP'],
    'InputPopoverTemplate does not make the NumericInput value-state popover resizable.')
  unrendered(component, ['VALUE_STATE_LINK', 'VALUE_STATE_LINKS', 'VALUE_STATE_LINKS_MAC', 'VALUE_STATE_LINK_MAC'],
    'NumericInputTemplate forwards a slot element to the inner Input; Input.valueStateLinks inspects element children, not assigned nodes of that slot.')
}

unrendered('rating-indicator', ['ICON_ARIA_TYPE_IMAGE', 'ICON_ARIA_TYPE_INTERACTIVE'],
  'RatingIndicatorTemplate places every star icon in its aria-hidden list. The slider supplies the accessible rating.')
unrendered('slider', ['ICON_ARIA_TYPE_IMAGE', 'ICON_ARIA_TYPE_INTERACTIVE'],
  'SliderHandleTemplate and InputPopoverTemplate render decorative directional and value-state icons.')
unrendered('slider', ['INPUT_AVALIABLE_VALUES', 'INPUT_CLEAR_ICON_ACC_NAME', 'INPUT_SUGGESTIONS', 'INPUT_SUGGESTIONS_CANCEL_BUTTON',
  'INPUT_SUGGESTIONS_COLLAPSED', 'INPUT_SUGGESTIONS_EXPANDED', 'INPUT_SUGGESTIONS_MORE_HITS', 'INPUT_SUGGESTIONS_NO_HIT',
  'INPUT_SUGGESTIONS_OK_BUTTON', 'INPUT_SUGGESTIONS_ONE_HIT', 'INPUT_SUGGESTIONS_TITLE'],
  'SliderTooltipTemplate fixes its inner Input to Number and enables neither clear nor suggestions.')
unrendered('slider', ['POPOVER_ARIA_DESCRIBEDBY_RESIZABLE', 'POPOVER_HANDLE_ARIA_ROLEDESCRIPTION',
  'POPOVER_RESIZE_HANDLE_ARIA_LABEL', 'POPOVER_RESIZE_HANDLE_TOOLTIP'],
  'SliderTooltipTemplate has no resize handle, and InputPopoverTemplate does not enable resizing.')
unrendered('slider', ['VALUE_STATE_LINK', 'VALUE_STATE_LINKS', 'VALUE_STATE_LINKS_MAC', 'VALUE_STATE_LINK_MAC'],
  'SliderTooltipTemplate supplies no custom value-state message or link children to its inner Input.')
unrendered('slider', ['VALUE_STATE_TYPE_INFORMATION', 'VALUE_STATE_TYPE_SUCCESS', 'VALUE_STATE_TYPE_WARNING'],
  'Slider._onTooltipChange and RangeSlider._onTooltipChange produce only Negative or None.')
for (const [card, keys] of [
  ['H3 grouping and aggregates', ['GROUP', 'GROUPED', 'UNGROUP']],
  ['H5 overlay', ['INVALID_TABLE']],
]) unrendered('analytical-table', keys.map(key => `wcr:${key}`), `Native channel activates with ${card}.`)

unrendered('dynamic-date-range', ['ACC_STATE_DISABLED', 'ACC_STATE_EMPTY', 'ACC_STATE_MULTIPLE_CONTROLS', 'ACC_STATE_READONLY',
  'ACC_STATE_REQUIRED', 'ACC_STATE_SINGLE_CONTROL', 'LISTITEMCUSTOM_TYPE_TEXT'],
  'DynamicDateRangePopoverTemplate renders only ListItemStandard and never uses the CustomAnnouncement path.')
unrendered('dynamic-date-range', ['ARIA_LABEL_LIST_ITEM_CHECKBOX', 'ARIA_LABEL_LIST_ITEM_RADIO_BUTTON', 'CHECKBOX_ARIA_TYPE',
  'CHECKBOX_CHECKED', 'CHECKBOX_NOT_CHECKED', 'FORM_CHECKABLE_REQUIRED', 'FORM_SELECTABLE_REQUIRED2'],
  'DynamicDateRangePopoverTemplate renders List(selectionMode=Single), which never creates selection controls.')
unrendered('dynamic-date-range', ['BUTTON_BADGE_ONE_ITEM', 'BUTTON_BADGE_MANY_ITEMS', 'BUTTON_ROLE_DESCRIPTION', 'LINK_ROLE_DESCRIPTION'],
  'DynamicDateRangePopoverTemplate and its built-in editors never set badge or accessibleRole on Button.')
unrendered('dynamic-date-range', ['DIALOG_HEADER_ARIA_LABEL', 'DIALOG_FULLSCREEN_MAXIMIZE', 'DIALOG_FULLSCREEN_RESTORE'],
  'DynamicDateRangePopoverTemplate sets _hideHeader on ResponsivePopover and never enables fullscreen actions on its phone Dialog.')
unrendered('dynamic-date-range', ['ICON_ARIA_TYPE_IMAGE'],
  'DynamicDateRangeInputTemplate uses Decorative and Interactive icon modes only.')
unrendered('dynamic-date-range', ['INPUT_CLEAR_ICON_ACC_NAME', 'INPUT_AVALIABLE_VALUES', 'INPUT_SUGGESTIONS', 'INPUT_SUGGESTIONS_COLLAPSED',
  'INPUT_SUGGESTIONS_EXPANDED', 'INPUT_SUGGESTIONS_MORE_HITS', 'INPUT_SUGGESTIONS_NO_HIT', 'INPUT_SUGGESTIONS_OK_BUTTON', 'INPUT_SUGGESTIONS_ONE_HIT'],
  'DynamicDateRangeInputTemplate and the built-in editors never enable Input suggestions or the clear icon.')
unrendered('dynamic-date-range', ['POPOVER_ARIA_DESCRIBEDBY_RESIZABLE', 'POPOVER_HANDLE_ARIA_ROLEDESCRIPTION',
  'POPOVER_RESIZE_HANDLE_ARIA_LABEL', 'POPOVER_RESIZE_HANDLE_TOOLTIP'],
  'DynamicDateRangePopoverTemplate and the built-in editors never make their popovers resizable.')
unrendered('dynamic-date-range', ['VALUE_STATE_LINK', 'VALUE_STATE_LINKS', 'VALUE_STATE_LINKS_MAC', 'VALUE_STATE_LINK_MAC', 'VALUE_STATE_TYPE_SUCCESS'],
  'DynamicDateRangeInputTemplate and the built-in editors provide no value state link or positive value state.')
unrendered('select', ['ACC_STATE_DISABLED', 'ACC_STATE_EMPTY', 'ACC_STATE_MULTIPLE_CONTROLS', 'ACC_STATE_READONLY',
  'ACC_STATE_REQUIRED', 'ACC_STATE_SINGLE_CONTROL', 'LISTITEMCUSTOM_TYPE_TEXT', 'BUTTON_ROLE_DESCRIPTION', 'LINK_ROLE_DESCRIPTION',
  'CHECKBOX_ARIA_TYPE', 'CHECKBOX_CHECKED', 'CHECKBOX_NOT_CHECKED', 'ICON_ARIA_TYPE_IMAGE', 'ICON_ARIA_TYPE_INTERACTIVE'],
  'OptionTemplate uses ListItemBaseTemplate with the option role, text slots and decorative icons. SelectPopoverTemplate uses a plain transparent Cancel Button and never invokes ListItemCustom/CustomAnnouncement.')
unrendered('select', ['ARIA_LABEL_LIST_DELETABLE', 'ARIA_LABEL_LIST_ITEM_CHECKBOX', 'ARIA_LABEL_LIST_ITEM_RADIO_BUTTON',
  'ARIA_LABEL_LIST_MULTISELECTABLE', 'ARIA_LABEL_LIST_SELECTABLE', 'DELETE', 'FORM_CHECKABLE_REQUIRED', 'FORM_SELECTABLE_REQUIRED2',
  'LIST_ITEM_ACTIVE', 'LIST_ITEM_NOT_SELECTED', 'LIST_ITEM_SELECTED'],
  'SelectPopoverTemplate uses a mode-free List of Options, so the List never renders selection, activation or delete controls. Select.js owns selected state and announces through LIST_ITEM_POSITION.')
unrendered('select', ['BUSY_INDICATOR_TITLE', 'LOAD_MORE_TEXT'],
  'SelectPopoverTemplate never sets busy or growing on its internal List.')
unrendered('select', ['BUTTON_BADGE_MANY_ITEMS', 'BUTTON_BADGE_ONE_ITEM'],
  'SelectPopoverTemplate renders only the transparent Cancel Button, without a badge.')
unrendered('select', ['DIALOG_FULLSCREEN_MAXIMIZE', 'DIALOG_FULLSCREEN_RESTORE', 'POPOVER_ARIA_DESCRIBEDBY_RESIZABLE',
  'POPOVER_HANDLE_ARIA_ROLEDESCRIPTION', 'POPOVER_RESIZE_HANDLE_ARIA_LABEL', 'POPOVER_RESIZE_HANDLE_TOOLTIP'],
  'SelectPopoverTemplate does not enable resize or fullscreen on either popup.')
unrendered('select', ['GROUP_HEADER_TEXT', 'LIST_ROLE_DESCRIPTION', 'LIST_ROLE_LISTBOX_GROUP_DESCRIPTION', 'LIST_ROLE_LIST_GROUP_DESCRIPTION'],
  'SelectPopoverTemplate sets accessibleRole ListBox. Native Select.js counts only OptionGroup, while List.js only computes its own group descriptions for ListItemGroup. OptionGroupTemplate exposes LIST_ITEM_GROUP_HEADER.')
unrendered('select', ['LABEL_COLON'],
  'SelectTemplate renders the selected text or an external caller label slot. It does not render the showColon Label child.')
for (const [component, reason] of [
  ['list', 'ListItemTemplate.js uses icon-only Detail and Delete buttons without a badge.'],
  ['tree', 'TreeItemBaseTemplate.js uses an icon-only toggle and ListItemTemplate.js selection actions without a badge.'],
  ['table', 'TableRowActionBaseTemplate.js creates icon actions without the Button badge feature.'],
]) unrendered(component, ['BUTTON_BADGE_ONE_ITEM', 'BUTTON_BADGE_MANY_ITEMS'], reason)
for (const component of ['list', 'tree', 'table']) {
  unrendered(component, ['FORM_CHECKABLE_REQUIRED', 'FORM_SELECTABLE_REQUIRED2'],
    'ListItemTemplate.js and TableSelectionMulti/Single render internal selectors without the CheckBox or RadioButton required property.')
}
for (const component of ['list', 'tree']) {
  unrendered(component, ['LABEL_COLON', 'VALUE_STATE_ERROR', 'VALUE_STATE_WARNING', 'VALUE_STATE_SUCCESS', 'VALUE_STATE_INFORMATION'],
    'ListItemTemplate.js does not render a showColon Label or set any valueState on its selection controls.')
}
unrendered('tree', [
  ...Object.keys(customAnnouncementFallback), 'LISTITEMCUSTOM_TYPE_TEXT', 'BUTTON_ROLE_DESCRIPTION', 'LINK_ROLE_DESCRIPTION',
  'CHECKBOX_ARIA_TYPE', 'CHECKBOX_CHECKED', 'CHECKBOX_NOT_CHECKED', 'ICON_ARIA_TYPE_IMAGE', 'ICON_ARIA_TYPE_INTERACTIVE',
], 'TreeItemCustom.js extends TreeItemBase and uses its own slot name logic. It never invokes ListItemCustom.js:_onfocusin or CustomAnnouncement.')
unrendered('upload-collection', ['UPLOADCOLLECTIONITEM_EDIT_BUTTON_TEXT', 'UPLOADCOLLECTIONITEM_RENAMEBUTTON_TEXT', 'UPLOADCOLLECTIONITEM_CANCELBUTTON_TEXT'],
  'UploadCollectionItemTemplate.js uses UploadCollectionItem.showEditButton when the inherited type is Detail, then renders Rename/Cancel while editing. Petalo does not expose type=Detail or inline renaming.')

for (const component of shipped) if (!ownerByComponent[component] && !wcrComponents[component]) throw new Error(`Missing owning card for ${component}`)
const audit = shipped.filter(component => !wcrComponents[component]).map(component => ({ component, owner: ownerByComponent[component], rows: [...new Set([...nativeByComponent[component], ...Object.keys(resolutions[component].rows).filter(key => key in defaults)])].sort().map(key => {
  const inactive = unreachable[`${component}/${key}`]
  const implementation = !inactive && resolveKey(component, key)
  const property = inactive || implementation || 'No implemented provider/override text owner'
  const status = inactive ? 'not rendered' : implementation ? 'fixed in E5' : 'gap'
  const nativeReferences = [...new Set(componentSources[component].flatMap(file => [...(referenceCache.get(file)?.[key] ?? [])]))].sort()
  const definition = englishDefinition(component, key, nativeReferences, property)
  if (!nativeReferences.length && definition.englishSource) nativeReferences.push(definition.englishSource)
  const packAlias = component === 'object-status' && Object.hasOwn(objectStatusOpenUi5Keys, key) && implementation?.endsWith(`(openui5:${key})`)
  return { key, ...definition, property, status, ...(packAlias ? { packAlias: `openui5:${key}` } : {}), ...(status === 'gap' ? triage.get(`${component}/${key}`) ?? { triage: 'owner-review', triageNote: 'Newly inventoried native channel requires owning P-card review.' } : {}), nativeReferences }
}) }))
for (const [component, [native, owner]] of Object.entries(wcrComponents)) {
  const rows = wcrRows(component, native)
  if (component === 'message-item' && shipped.includes(component)) rows.push(...messageItemDelegateRows())
  if (component === 'message-view' && shipped.includes(component)) rows.push(...messageViewDelegateRows())
  if (component === 'select-dialog' && shipped.includes(component)) rows.push(...selectDialogDelegateRows())
  audit.push({ component, owner, reference: 'wcr', rows })
}
audit.sort((a, b) => a.component.localeCompare(b.component))
const escape = s => String(s).replaceAll('|', '\\|').replaceAll('\n', '<br>')
const all = audit.flatMap(group => group.rows), keys = [...new Set(all.map(row => row.key))].sort()
const markdown = '# UI5 localization audit\n\nGenerated by `node scripts/i18n-audit.mjs` from installed UI5 Web Components 2.28.1, UI5 Web Components for React 2.28.2 and OpenUI5 1.154.0. Every native imported key is retained, including rendered subcomponents, function-only announcement helpers and the OpenUI5 library key families required by E5. `gap` means no actual translated render/announcement owner exists; it is never counted as fixed by an unused prop.\n\nThe 2026-11-17 E5 scope creates the ratchet in `tests/i18n-audit-baseline.json`; remaining gaps belong to the owners in the Backlog. P2a owns Calendar and DatePicker. P2a2 owns DateRangePicker and DateTimePicker. TimePicker and PickerField remain P2. Native source references identify key expressions, not automatic proof of render reachability. Library-definition-only rows still need owning-channel review. `accessibilityInfo.type` is metadata at its direct owner but CustomAnnouncement consumes it in custom List/Table content, so there is no global metadata exclusion. Retained triage categories and notes are carried forward below; they never waive a gap. Full source references, owning English definitions and hashes are preserved in `' + auditEvidencePath + '`. English defaults resolve from the native consuming counterpart, including identically named WC and OpenUI5 keys. WCR keys are namespaced as `wcr:<KEY>`. H cards own the WCR inventory, where `reference only` means the translation is available in the pack and the component port is pending.\n\nPinned-source drift: StepInput delegates to NumericInput in 2.28.1 and uses `NUMBERINPUT_*`, rather than the card example’s earlier `STEPINPUT_*`. Icon has no i18n rows; its zero-count shared display inventory is assigned to P5.\n\n' + audit.map(group => `## ${group.component}\n\nOwner: ${group.owner}\n\n| SAP key | English text | React property / owner | Status | Triage | Triage note | Native source / channel | Source |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n` + group.rows.map(row => `| ${escape(row.key)} | ${escape(row.english)} | ${escape(row.property)} | ${row.status} | ${row.triage ?? ''} | ${escape(row.triageNote ?? '')} | ${escape(row.nativeReferences.slice(0, 3).join('; '))}${row.nativeReferences.length > 3 ? `; +${row.nativeReferences.length - 3} more in audit.json` : ''} | ${row.source} |`).join('\n') + '\n').join('\n')
writeFileSync('docs/plan/i18n-audit.md', markdown)
mkdirSync(dirname(auditEvidencePath), { recursive: true })
writeFileSync(auditEvidencePath, JSON.stringify({ audit, keys, sourceHashes }, null, 2) + '\n')
if (process.argv.includes('--write-baseline')) {
  if (audit.some(group => !group.owner)) throw new Error('Every baseline component needs its owning P card')
  writeFileSync('tests/i18n-audit-baseline.json', JSON.stringify(Object.fromEntries(audit.filter(group => group.reference !== 'wcr' || shipped.includes(group.component)).map(group => [group.component, { owner: group.owner, gapCount: group.rows.filter(row => row.status === 'gap').length, okKeys: group.rows.filter(row => row.status === 'ok' || row.status === 'fixed in E5').map(row => row.key) }])), null, 2) + '\n')
}
console.log(process.argv.includes('--json') ? JSON.stringify({ audit, keys, sourceHashes }) : `i18n audit: ${audit.length} components, ${keys.length} unique keys, ${all.length} rows, ${all.filter(row => row.status === 'gap').length} gaps`)
export { audit, keys, defaults }
