# P6f · 七个 Floorplan 的 SAP Fiori 对照与本地复验

事项 27，含样例 25 和 26。作者工作树为 `/Users/qiang/orca/workspaces/Shadcn-Fiori/floorplan-sap-parity`，起始基线为本地 `main` 的 `2cd907b6`，候选分支为 `codex/P6f`。事项 27 在这个基线没有对应的仓库卡，本工作树新增 P6f，供独立复验。验证期间本地 main 前进到 `9dfabff7`，作者分支已同步该基线，两笔新增提交改动 NavigationMenu 的测试及卡片。交付的是本地候选，合入、CI 和发布归后续流程。

## 入口和环境

`/#/floorplans` 实际列出以下七条详情链接。每条详情的 `Open full page` 打开 `/block.html?name=<同一标识>`，保留主题、密度、方向和语言参数；Registry `public/r/<同一标识>.json` 分发该 block。Docs 行来自 `registry/block-items`，独立页从 `registry/blocks` 加载相同默认导出。组件详情 `/#/object-page` 和 `/#/flexible-column-layout` 分别是 Object Page 和 Master-Detail 的基础组件；单列、双列、三列是 Master-Detail 的状态。Launchpad 复用 App Shell，仍是独立安装入口。

本地打开 [Docs Floorplans](http://127.0.0.1:4567/#/floorplans)。4567 使用作者工作树内封存的静态构建，服务停止后可运行 `python3 -m http.server 4567 --bind 127.0.0.1 --directory .integration/floorplan-parity/candidate-site` 恢复。之前的 4493 用户预览保持原状。浏览器为无头 Chromium，设备缩放 1。逐页前后用 1472 × 900 的 Docs 外窗打开真实 iframe，实际内页宽度桌面 1070px、手机 390px。点击 Open full page 后测 1697、390、320px，List Report 加测独立 1279、1280px。基础截图为 Morning Horizon、Compact、en-US、LTR，另捕获 390px Evening Horizon、Cozy、ar-EG、RTL。前态的 iframe/独立页面 URL 已带语言，DOM 仍使用默认 `en`；候选将语言传递给该页的 locale provider 并标记 `html[lang]`。业务样例文本仍由使用方维护。

## 设计审阅后的对象页章节导航

用户选择「保留可见章节，其余放进更多菜单」。在 `4b87059b` 的作者分支上修订，纳入 `fff93ec9` 的本地 main。复用 Tabs 的 `startAndEnd` 实际宽度测量并保留当前章节。首尾溢出按钮分别报告隐藏章节数量，点选或键盘激活菜单项后，目标成为可见的当前锚点并滚入视野，键盘焦点回到该锚点。Esc 回到发起按钮。宽度增加使按钮消失时，关闭菜单并把焦点放回当前锚点。Tabs 的两处共享修复分别处理超长标题旁边的空 `+0` 和调整宽度后消失的焦点目标。

- 旧候选在实测 390px iframe 无可见 `Page Sections` tab，240px 独立页无当前锚点。新增断言对旧静态构建实测 2 失败，保留 `anchor-overflow-baseline.log` 和原始三栏对照。修订候选在真实 iframe 与通过 `Open full page` 打开的独立页测量 390 → 1070 → 390px。390px 原 Sales Order 三个章节占约 321px，全部可见。仅在无头浏览器加载的生产 JS 响应中替换 `titleText`，以便同一页面和组件接收更长的英语及阿语输入。英语长 Notes 时可见两节及 `+1`，阿语长标题时可见一节及 `+2`，RTL 溢出按钮在左，方向键按视觉顺序移动，菜单项保留完整标题。放宽后全部可见，缩回后重新计算并保持选中。几何、焦点、滚动值和截图位于 `.integration/floorplan-parity/anchor-overflow/`。
- SAPUI5 1.154.0 的 `ObjectPageOnJSON` 在 390px 的实拍为 `IconTabHeader` / `StartAndEnd`，两节及右侧 `+1`。`ObjectPageLayoutABHelper._getAnchorBar` 和 `_applyAriaAttributes` 分别提供溢出策略及导航地标。现场实测了 Enter 打开、Esc 回到按钮、选 Employment 后高亮切换和溢出移至起始侧。SAP 样例菜单另含可见父项及其子章节，本轮菜单按用户决定只包含被收起的同级章节，借用现有 Tabs 的对话框、列表和焦点模式。锚点模式保留所有命名章节区域，用 `aria-selected` 表示当前锚点；`tabs` 模式仍只显示当前章节并保持既有 `aria-controls` 关系。见 `sap-selection.log` 和 `sap-390*.png`。 [SAPUI5 实际样例](https://ui5.sap.com/1.154.0/#/entity/sap.uxap.ObjectPageLayout/sample/sap.uxap.sample.ObjectPageOnJSON) · [1.154.0 锚点源码](https://ui5.sap.com/1.154.0/resources/sap/uxap/ObjectPageLayoutABHelper-dbg.js)
- 保留事项 26 的短渐隐及页签阴影。实际 1070px iframe 测得对象摘要无阴影、两侧渐隐均绘制，页签的 `box-shadow` 非空。事项 25 的 Share 在 1070px iframe 和独立页 1279、1280、1697px 仍在标题动作区，x 坐标分别为 1006、1215、1216、1617px，y 坐标均为 11px，四档均用 Enter 打开、Esc 回焦。见 `header-fades-and-shadow.png` 和 `measurements.json`。
- 4567 的既有静态服务继续使用 `.integration/floorplan-parity/candidate-site`，原下拉构建归档至 `candidate-site-pre-anchor`。以下入口均可从 [Floorplans](http://127.0.0.1:4567/#/floorplans) 访问。4493 复查 HTTP 200。

### 本轮验证

- 产品和测试提交 `66ac1c13`。Node 24.14.1、pnpm 10.26.2。冻结安装、generate、typecheck、Registry build、生产与 Storybook 静态构建通过。4567 产物的校验值见 `anchor-overflow/site-sha256.txt`。
- 冻结静态构建的 Main 范围连跑两次，310 通过、0 失败、0 不稳定、0 跳过。覆盖七页、DynamicPage、Docs 显示、F6、Tabs 及其另两处直接消费方 UserSettingsDialog 和 ValueHelpDialog。单测和浏览器复验均保持无头。Tabs 的四主题 × 两密度及 RTL 锁定 Web Components 像素比较共 18 通过，两轮均未修改像素阈值。Tabs 的 LTR 无障碍树 1 通过，对象页与 UserSettingsDialog 定制语义 4 通过。日志 `anchor-overflow/frozen-scoped-main.log`、`scoped-main.log`、`tabs-a11y-ltr.log`、`consumer-a11y.log`。
- 首次范围测试与 4571 的测试站点产物写入短暂重叠，旧 HTML 请求的散列资源返回 404，未加载的 App Shell 和 Docs 共 5 项失败。冻结产物后原用例复跑通过，断言和超时设置无改动。`test-results/summary-2026-12-11T05-25-39-731Z-62487.log` 和 `anchor-overflow/test-http.log` 保留原始记录。单独按 Tabs 过滤的 UI5 树没有 RTL 样本，该矩阵留在完整 Main，RTL 锚点键盘另外具备 4567 和范围测试证据。
- Smoke Main 13、Storybook 35 均通过。完整 Storybook 运行 1 轮，4935 通过、0 失败、0 不稳定、0 跳过。另用冻结 Registry 在新消费项目完成 96 个组件、7 个模板的安装、类型检查、构建和无头渲染。4567 七页桌面 iframe 1070px、手机 iframe 与独立页 390px 均打开成功，实测 URL 见 `anchor-overflow/seven-routes.log`。`anchor-overflow/smoke.log`、`full-storybook.log`、`install.log`，完整 Storybook 原始日志 `test-results/summary-2026-12-11T05-27-46-752Z-63628.log`。
- `test:changed --repeat-each=2` 识别到候选原有的共享改动，按项目流程改走明确范围与完整套件。作者在 backlog 打勾，`plan-check` 返回两条归档错误，分别对应当前 open 目录中的 P6f 卡和返回记录，待协调者审阅后随整合执行 `--fix`。`anchor-overflow/changed.log`、`plan-check.log` 和 `scope.log`。本轮完整 Main 0 次，按分工交协调者独立运行。CI 推送 0 次。

### 独立复验返回的多行菜单项修复

独立复验在 `17d0db16` 的实际 390px 预览中发现，Compact 英文和阿语双行标题被键盘焦点线压住，英文四行首尾均被裁掉。独立输入保存在 `review-P6f-floorplan-parity/.integration/review-P6f/`，包含 `anchor-measurements.json`、`long-ltr-menu-row-zoom.png`、`wrapped-rtl-compact-full-390-menu-row-zoom.png` 和 `three-lines-full-390-menu-row-zoom.png`。作者复测使用 4591、4592 的独立静态站及本树产物，保留该复验目录。

- `registry/styles/components/tabs.css` 负责 Tabs 溢出行。将锁定 Web Components 的 `TabInOverflow.css.js` 固定行高作为最小高度，按现有焦点内缩与描边 token 给内容留空间，行高随实际行数增长。焦点线仍由现有 `ListItemCustom` 画出。`tests/tabs.spec.ts` 增加 Compact / Cozy 的英阿双行、英文四行焦点线与裁切边界回归。原业务标题与 Object Page 按空间溢出策略沿用。
- 对旧静态产物，持久回归 2 通过、4 失败。390px Morning Horizon 实测在两个入口都重现 Compact 英文和阿语双行的 33px 行高及文字框与焦点线 −4px 重叠，修后增至 41px。Compact 英文四行由 33px 增至 73px，首尾同色笔画像素从 0 恢复为 328、53，四行笔画均位于焦点线上下描边内侧。两个入口的 Compact / Cozy 单行截图与修前逐像素一致。Morning Horizon 英文与 Evening Horizon 阿语的 Cozy 双行均保持 49px、4px 几何余量和原截图。保留键盘打开、Esc 回焦、选中回焦及定位章节的浏览器断言。
- 本轮证据在 `.integration/floorplan-parity/menu-wrap/`。`before/`、`after/` 保存两个入口的原尺寸截图、放大图及 `measurements.json`，`pixels.json` 逐行记录笔画与焦点线的像素行，`pixels.log` 记录比较。`live/` 是刷新 4567 后的读回。原 4567 构建保留在 `candidate-site-17d0db16`，4493 原预览保留。
- 冻结安装、generate、typecheck、Registry build 和独立静态构建通过。Tabs、ObjectPage、Object Page Floorplan、UserSettingsDialog 和 ValueHelpDialog 两轮共 128 项通过，锁定 Web Components 的 Tabs 四主题 × 两密度及 RTL 像素比较 9 项通过，0 失败、0 不稳定、0 跳过。见 `shared-main.log`、`tabs-visual-frozen.log` 和 `site-sha256.txt`。
- Tabs、ObjectPage、UserSettingsDialog 和 ValueHelpDialog 的相关 Storybook 一轮 178 项通过。Smoke Main 13、Storybook 35 项通过，均为 0 失败、0 不稳定、0 跳过。见 `storybook.log` 和 `smoke.log`。`plan-check.log` 仅有此前作者勾选后待归档卡和返回记录的两条错误。此次修订完整 Main 与完整 Storybook 各 0 次，正式验收与完整 Main 由原复验者执行，CI 推送 0 次。

### 独立复验返回的组件文档导航命名

- `e7add4ae` 的 `/#/object-page` 外层目录导航名为 `Page sections`，机器人示例章节导航使用默认 `Page Sections`。既有 `tests/a11y.spec.ts` 在 Morning Horizon 和 High Contrast Black 各产生一个 `landmark-unique` 失败，合计 0 通过、2 失败。日志 `test-results/summary-2026-12-11T06-13-31-558Z-90393.log`。
- `docs/src/demos/object-page.tsx` 的 Robot Arm Series 9 示例传入 `anchorBarLabel="Robot Arm Series 9 sections"`，与本示例现有 `header`、`details` 名称一致。`tests/object-page.spec.ts` 核对外层目录与内层导航各自的名字，保留章节选中、滚动、键盘及 tabs 模式断言。共享 ObjectPage、Registry 两个对应入口的输出以及 `tests/a11y.spec.ts` 的断言保持原样。
- 作者证据位于 `.integration/floorplan-parity/docs-section-label/`。`before/`、`after/`、`live/` 分别保存 4611 旧静态构建、4612 修后构建、4567 刷新后的两主题实拍及 `accessible-names.json`。浏览器检查目录 Example 链接、示例键盘选中 Assembly Options 并滚动，以及 tabs 模式。由七页索引进入 Object Page，检查 390px iframe 与独立页的三节和默认 `Page Sections`，并实测独立页缩到 240px 后菜单的 Esc 回焦、选中 Notes 与章节滚入视野。
- 冻结安装、generate、typecheck、Registry build 和生产构建通过。原两项 axe 检查与 Floorplans 同两主题检查合计 4 通过、0 失败、0 不稳定、0 跳过。ObjectPage、Object Page Floorplan 与 Docs 显示选项连跑两次共 32 通过、0 失败、0 不稳定、0 跳过。见 `axe-after.log`、`behaviour.log`。4567 上一版归档于 `candidate-site-e7add4ae`，新构建校验值见 `site-sha256.txt`。4493 原预览仍返回 200。`plan-check` 记录仍待复验通过后归档的两条错误。本轮完整 Main 与 Storybook 各 0 次，正式完整 Main 由独立复验者运行，CI 推送 0 次。

## 分页结果

### App Shell · `app-shell`

- 实测 ShellBar 顶部、独立应用区、搜索、通知及产品菜单。桌面及 iframe 用 Enter 打开产品和账户菜单，Esc 后焦点分别回到产品与头像触发器。300px 下 Notifications 从带计数的 More 进入，Esc 回到 More。通知计数和即时弹层交替沿用原行为。
- 带受控导航槽的消费方原先在 390px 仍使用 256px 的常驻栏，正文只剩 134px。桌面保留嵌入栏及图标折叠。小页和实际手机使用整宽覆层，在导航内选择路由或按 Esc 后关闭，键盘回到 ShellBar 菜单按钮。原有静态槽仍由调用方负责。对应的唯一现有 block 消费方 Launchpad 的前后结果见下一节。
- SAP 将 Shell Bar 定义为全局头部，品牌、产品内容和集成随应用变化。Side Navigation 允许嵌入和覆层，Size S 和手机覆盖内容区。锁定参考为 Web Components 2.28.1 的 `ShellBarTemplate.js`、`ShellBar.js`（`updateBreakpoint` 一带）、`NavigationLayout.js`（`_isSmallScreen`、`_handleItemClick`）和对应 Horizon 样式。 [Shell Bar 1.154](https://www.sap.com/design-system/fiori-design-web/v1-154/ui-elements/shell-bar/usage?view=full) · [Side Navigation 1.154](https://www.sap.com/design-system/fiori-design-web/v1-154/ui-elements/side-navigation/usage?view=full) · [SAPUI5 Shell Bar with Menu Button](https://ui5.sap.com/1.154.0/#/entity/sap.f.ShellBar/sample/sap.f.sample.ShellBarWithMenuButton)

### Empty States · `empty-states`

- 逐一检查 No Data、No Search Results、No Filter Results、Unable to Load、Page Not Found、Success 和内联空态。Scene、Dialog、Spot、Dot 是多种容器的示例。测试切换尺寸、Retry 计数和 Clear Filters，补上 Clear Search 的键盘动作和状态公告。在展示多种独立样例的单页中，清除与重试保留示例卡片以便反复操作。Create Item、Go to Home、View Tasks 需要消费应用提供目标。
- 320px LTR 文档滚动宽度 408 → 320px，390px RTL 408 → 390px。首屏标题和卡片约束于容器，能触达全部尺寸选项。图库的英文尺寸标签在最窄视口可截断。`before/empty-states-320.png`、`final/empty-states-320.png` 和 `before|final/measurements.json`。
- Illustrated Message 的文字、插图、可选恢复动作与可用空间共同决定展示。此项是模式图库；Demo Kit 在页面内演示可选 CTA，锁定 Web Components 源码 `IllustratedMessage.js` 的 `illustrationDesign` 和 `IllustratedMessageTemplate.js` 负责尺寸和插槽。 [Illustrated Message 1.154](https://www.sap.com/design-system/fiori-design-web/v1-154/ui-elements/illustrated-message/usage?view=full) · [SAPUI5 Illustrated Message in Page](https://ui5.sap.com/1.154.0/#/entity/sap.m.IllustratedMessage/sample/sap.m.sample.IllustratedMessageInPage)

### Launchpad · `launchpad`

- 原 Home 只显示占位说明。候选用三枚可启动的业务应用磁贴构成一个 Home 区域。键盘启动 Products 后显示目标标题并移动焦点，侧栏保持相同选中项。实测 Customers、Active customers、Products、Sales orders、Home 切换，桌面导航可折叠，短窗能从 More Items 选中 Sales orders。
- 390px 侧栏默认隐藏，正文宽度 134 → 390px；展开导航为整宽覆层，选择 Home 后关闭并回焦。320px 的两个首行磁贴实际各 140 × 140px，LTR 起点 x=16/164，RTL x=164/16。`after/launchpad-320-ltr.png`、`after/launchpad-320-rtl.png`、`phone-launchpad.log`。
- SAP Launchpad Home Page 要求有应用入口且窄屏至少并排两块。此例用一个应用组，侧栏演示产品内路由；SAP Spaces、My Home、用户配置和企业目录属于 Launchpad 服务实现。可运行对照为 GenericTile 的 Launch Tile；1.154.0 `sap/m/GenericTileRenderer.js` 和 base `GenericTile.less` 的 `OneByOne`、`sapMTileSmallPhone` 及 Horizon tile token 提供几何。 [Launchpad 1.154](https://www.sap.com/design-system/fiori-design-web/v1-154/foundations/integration-and-services/sap-fiori-launchpad/launchpad?view=full) · [Home Page 1.154](https://www.sap.com/design-system/fiori-design-web/v1-154/foundations/integration-and-services/sap-fiori-launchpad/home-page?view=full) · [Spaces 1.154](https://www.sap.com/design-system/fiori-design-web/v1-154/foundations/integration-and-services/sap-fiori-launchpad/sap-fiori-launchpad-spaces?view=full) · [SAPUI5 Generic Tile as Launch Tile](https://ui5.sap.com/1.154.0/#/entity/sap.m.GenericTile/sample/sap.m.sample.GenericTileAsLaunchTile)

### List Report · `list-report`

- 事项 25 把 Share 从布局导航槽移回页面级工具栏。实际 iframe 1070px，按钮坐标 (32, 11) → (1006, 11)，Standard 标题 y=42 → 10px。独立 1279px 按钮 x=32 → 1215，1280px x=1216、1697px x=1617，两侧同属标题行。Share 用 ActionSheet，Enter 打开，Esc 关闭并回焦。示例提供 Send Email，交给本机邮件处理程序。另测原生 UI5 2.28.1 和 Petalo 的真正布局 Close 动作，1279px 都在上行，1280px 都与全局动作同一行。见 `references/navigation-breakpoint.png` 和 `navigation-breakpoint.log`。
- 手动模式进入后 Go 得到初始焦点。未执行的 Coffee 只改草稿，表仍是 12 条，折叠摘要从错误的 “1 filter active” 改为 “No filters active”。Go 后才显示已应用摘要。折叠状态保留视图选择器。搜索覆盖表列，Office-Guru 匹配 2 条商品。复验空结果、滚动吸顶/折叠、筛选、保存视图、行选中及审批底部操作。
- 官方标题、筛选、表操作和最终动作归属来自 List Report 1.154 Usage。真正导航动作的位置由 Web Components 2.28.1 `DynamicPageTitle.js` 的 `handleResize`、`prepareLayoutActions` 及 `DynamicPageTitleTemplate.js` 的 `navigationBar` 插槽控制。 [List Report 1.154](https://www.sap.com/design-system/fiori-design-web/v1-154/page-types/floorplans/list-report-floorplan-sap-fiori-element/usage?view=full) · [Dynamic Page 1.154](https://www.sap.com/design-system/fiori-design-web/v1-154/page-types/page-layouts/dynamic-page-layout/usage?view=full) · [SAPUI5 FilterBar in DynamicPage with a Table](https://ui5.sap.com/1.154.0/#/entity/sap.ui.comp.filterbar.FilterBar/sample/sap.ui.comp.sample.filterbar.DynamicPageListReport)

### Master-Detail / Flexible Column Layout · `master-detail`

- 操作产品搜索、空结果、选中产品、打开销售订单、两列/三列切换、展开/退出全屏及关闭。1472px 外窗的 1070px iframe 可见三列状态；900px 可见后两列；500px 单列。保留官方 Size S 对第二/三列显示 Close 且无 Enter Full Screen 的规则。
- 390px 的同一 SAPUI5 1.154.0 路由样例通过键盘打开详情后焦点落在 BODY，关闭后回到来源 TR。Petalo 前态这两步均落到 BODY。确证的偏差是关闭后的焦点丢失，候选将其恢复到对应产品或订单 LI。候选打开详情时主动聚焦 H2，属于待审阅的焦点选择，与本次 SAP 实拍的进入结果不同。单列详情/全屏时外壳标题改为当前页面，双列和三列显示应用名。见 `extra-before.log`、`extra-after.log`、`sap-phone.log` 和主测试。
- SAPUI5 1.154.0 `FlexibleColumnLayout-dbg.js` 的 `autoFocus`、`_restoreFocusToColumn`、`_resizeColumns` 提供焦点依据；Web Components 2.28.1 `FlexibleColumnLayout.js`、模板及主题样式负责分栏、调整器和分隔线。 [Flexible Column Layout 1.154](https://www.sap.com/design-system/fiori-design-web/v1-154/page-types/page-layouts/flexible-column-layout/usage?view=full) · [SAPUI5 Flexible Column Layout with Routing](https://ui5.sap.com/1.154.0/#/entity/sap.f.FlexibleColumnLayout/sample/sap.f.sample.FlexibleColumnLayoutWithOneColumnStart)

### Object Page · `object-page-floorplan`

- 事项 26 保留折叠与固定按钮两侧短渐隐，移除的是对象摘要下边缘整条 1px 内阴影。色值抽样 1070px iframe 的 (268,249) 与 1697px 独立页的 (424,249)，均由 RGB(217,217,217) 变为 RGB(255,255,255)，上下相邻像素仍为白色。对象页签下的阴影保持可见，独立 DynamicPage 页头阴影仍由锁定 Web Components CSS 控制。
- 核对展开、固定、解除固定、折叠和重新展开，Items 锚点、滚动更新、编辑/保存/取消。另修复窄标题栏的动作裁切。390px 旧 RTL 中 Copy 左界是 −31.95px，LTR 右界是 421.95px。现在 Edit 留在标题栏，Copy 和 Delete 从可键盘打开的 Additional Options 进入。见 `title-actions-before.log` 和 `title-actions-after.log`。
- 设计审阅前，390px 用指南正文及旧版 `sap.uxap.AnchorBar._applyHierarchicalSelectMode` 的下拉路径。原候选 390px RTL iframe 验证过选中 Items、滚动和回焦。当前 SAPUI5 1.154.0 ObjectPageOnJSON 在 Pixel 5 仿真下实测 `Device.system.phone=true`、`getUseIconTabBar()=false`、`getShowAnchorBar()=true`，`_anchorBar` 为 `sap.m.IconTabHeader`。此次审阅选定其可见锚点和按空间溢出的行为。原候选与 SAP 的截图、版式与记录均保留。 [SAP 1.154 指南](https://www.sap.com/design-system/fiori-design-web/v1-154/page-types/floorplans/object-page/usage?view=full#anchor-bar-navigation) · [当前锚点实现](https://ui5.sap.com/1.154.0/resources/sap/uxap/ObjectPageLayoutABHelper-dbg.js) · [旧版 AnchorBar](https://ui5.sap.com/1.154.0/resources/sap/uxap/AnchorBar-dbg.js)
- 阴影的贴合参照为 WCR 2.28.2 `ObjectPageHeader.module.css.js`、`ObjectPageAnchorBar.module.css.js` 与 `ObjectPage.module.css.js` 的 `tabContainerPlaceholder`。手机截图见 `references/object-anchor-phone-sap-390.png` 和 `before|after/object-page-mobile-anchor.png`。业务标题、状态、金额和表格不与 SAP 样例数据绑定。 [SAPUI5 Object Page on JSON](https://ui5.sap.com/1.154.0/#/entity/sap.uxap.ObjectPageLayout/sample/sap.uxap.sample.ObjectPageOnJSON)

### Wizard Page · `wizard-page`

- 复验首字段 focus、必填步骤、前进、返回、价格错误、Review、按段 Edit、Submit 和 Cancel。采用官方滚动式 anchor 版本。下一步仅在本步有效时显示，并用 Emphasized Button。复核页 Edit 原来让输入焦点落到 BODY；候选恢复到对应步骤的首个可编辑控件。德语 `12,50` 原先判无效，候选能进 Review 并保留 `12,50 EUR`。英文 `1299.00 EUR` 维持原有无分组格式。
- SAP 标准向导的业务步骤和数据与本例相近，仍分别管理自己的表单与提交。步进按钮由 SAPUI5 1.154.0 `WizardStep-dbg.js` 的 `_createNextButton`、`setButtonVisibility` 控制，复核回跳比对 `Wizard.goToStep`。底部放置 Previous/Next 的 tabs 版本是另一种布局。价格错误由现有输入 value state 演示；本地样例没有服务器提交错误或跨步骤消息聚合。 [Wizard Floorplan 1.154](https://www.sap.com/design-system/fiori-design-web/v1-154/ui-elements/wizard/usage?view=full) · [SAPUI5 Wizard standard use case](https://ui5.sap.com/1.154.0/#/entity/sap.m.Wizard/sample/sap.m.sample.Wizard)

## 可访问性

窄屏 Object Page 的 Storybook 实测暴露两个旧地标问题。沿用 S4 交接方案，在 Object Page 与 List Report 的 main 内将标题区域标记为 region，保留展开/折叠状态名称。给对象页表单单独命名 General Information Form，保留 General Information 章节。移除两个 block 的精确 Storybook 例外，S4 回归仍会注入多余的 banner 或重名区域并要求识别为错误。 [S4 交接补丁](../../handoff/S4-a11y-candidates/0006-floorplan-landmark-composition.patch)

## 证据范围

旧主站入口有 HTTP 403。上述八个组件/布局的 v1.154 `/usage?view=full` 正文和 Launchpad Home 版本页可读取，保存于本工作树的 `.integration/floorplan-parity/references`。同目录保留 SAPUI5 Demo Kit 1.154.0 真实示例 iframe 截图，`live-sap.log` 记录每个 iframe 的运行版本和尺寸。List Report 的 Demo Kit 可运行样例见 `list-report-demo-kit.log`，实测版本 1.154.0、1120 × 764px。SAP Fiori elements Development Portal 的 Simple List Report 路由加载了外壳，探针未拿到其内页，不能据此声称已实测该 OData V4 样例。SAPUI5 的业务样例与 Web Components/WCR 的视觉规范各自用于相应行为。没有匹配业务数据和状态的七张官方整页基准图，无法给七个完整 block 声称统一的整页 2% 像素门槛。组件已有的锁定参考像素门槛沿用。

原始截图和测量在作者工作树的 `.integration/floorplan-parity/{before,final}`。附加窄屏证据在 `after`，同级 `visual-comparison.png` 是四组摘录，具体像素依据为原始 PNG。设计审阅索引 `.integration/floorplan-parity/design-review/README.md` 指向七张修复前与官方样例的配对图，并包含 390px Object Page 三栏对照、SAP FCL 键盘截图和官方 Launchpad Home Page 的 L/XL 与 S 原图。用户首次巡检的文件保留在原处。测试服务使用独立端口，4493 原预览复查仍返回 HTTP 200。候选未推送或合入 main，也未部署、发布或开 PR。

## 设计审阅前的验证日志

- 候选产品代码至 `04d1f22d`。环境为 Node 24.14.1、pnpm 10.26.2。冻结安装、generate、typecheck、Registry build 和生产构建通过。`verified-generate.log`、`verified-typecheck.log`、`verified-registry.log`、`candidate-site-build.log`。
- 最终静态 Main 相关范围连跑两次，216 通过、0 失败、0 不稳定、0 跳过，包含七个模板、ObjectPage、DynamicPage、Docs 显示设置和完整 F6 用例。无重试。`test-results/summary-2026-12-11T04-40-46-357Z-41545.log`。
- 完整 Main 跑过一轮，使用 `818610f6` 的预览构建。2421 通过、2 失败、1 不稳定、0 跳过。两次失败是 Launchpad 旧用例在新增磁贴后仍断言跳过首页，改为检验 ShellBar → SideNavigation → 磁贴及反向顺序，单独两次 4/4 通过，随后纳入 216 项范围检查。AnalyticalTable 的 HCB LTR WCR 参照页一次等待 `data-ready` 超时，自动重试通过，单独两次 2/2 通过。该用例及参考页源码未动。记录保留实际统计，最终候选的完整 Main 留在独立复验与整合阶段。`test-results/summary-2026-12-11T04-11-51-314Z-25643.log`、`f6-candidate.log`、`analytical-recheck.log`。
- 同步 main 后单跑 H10d 改动覆盖的两条 NavigationMenu 几何用例，LTR/RTL 2/2 通过、无重试。`main-sync-navigation.log`。
- 最新 smoke 通过。Main 13 通过、Storybook 35 通过，均 0 失败、0 不稳定、0 跳过。`verified-smoke.log`。
- 相关 Storybook 94 通过、0 失败、0 不稳定、0 跳过，包含各 Floorplan、窄屏 Object Page 的主题/axe 核对和 S4 地标反例。`test-results/summary-2026-12-11T04-43-52-637Z-43400.log`。
- 从候选本地 Registry 安装到新的 React + Vite + Tailwind 应用，96 项组件依赖由初始化安装，7 个 block 单独安装。消费端 typecheck、构建和 7 页无头渲染通过。`verified-install.log`。
- 最终完整 Storybook 4932 通过、0 失败、0 不稳定、0 跳过。`test-results/summary-2026-12-11T04-44-34-662Z-44143.log`。
- CI 推送 0 次。完整 Main 和 Storybook 各结束 1 轮，另外各有 2 轮早期快照中断记录。一次开发预览回归的 3 个超时附有热刷新证据，正式相关范围改用静态构建。仓库计划检查为 0 错误。P6f 保持开放，等设计审阅与独立复验。

## 变更范围

七项模板都在 `registry/blocks/` 的同名文件修改。共享实现为 `registry/ui/object-page.tsx`、`registry/styles/components/object-page.css` 与 `docs/src/block-main.tsx`。同步 ObjectPage 与四项模板的 Registry 元数据和生成的 Floorplans 用法。更新 `docs/stories/floorplans/` 中的 Launchpad 说明和 Object Page 窄屏故事、相关页面和组件测试、F6 用例，以及 `tests-storybook/known-issues.ts` 和 `tests-storybook/s4-regressions.spec.ts` 的地标断言。

## 独立复验与归档

最终独立复验输入为 `d72ba7eea17381f701286e03fa7511aabc638e56`，工作树 `/Users/qiang/orca/workspaces/Shadcn-Fiori/review-P6f-floorplan-parity`。冻结安装、generate、typecheck、Registry 和生产构建通过。七页均实测 Docs 的 1070px 桌面与 390px 手机 iframe，以及 Open full page 的桌面和手机，含手机 Evening Horizon Cozy RTL 截图。两入口的章节名称、选中和回焦通过。Compact 英文及阿语双行 41px、英文四行 73px，各行可见笔画均在键盘焦点框内。单行及 Cozy 双行与首轮逐像素一致。四档 Share、Object Page 短渐隐和页签阴影、Master-Detail 键盘回原行均通过。逐页报告与原图在复验树 `.integration/review-P6f-d72ba7ee/REPORT.md` 同级目录。4567 的 Docs 首页与本次独立构建哈希一致，4493 原预览仍在线。

| 冻结版本 | 独立完整 Main | 结果 |
| --- | --- | --- |
| `17d0db16` | 2428 项 | 2426 通过，2 失败，0 不稳定，0 跳过。两项均为 Docs `object-page` 的 `landmark-unique`。 |
| `e7add4ae` | 2434 项 | 2432 通过，2 失败，0 不稳定，0 跳过。多行菜单修复实测通过，同名地标仍复现。 |
| `d72ba7ee` | 2434 项 | 2433 一次通过，0 最终失败，1 不稳定，0 跳过。原 Morning Horizon 与 HCB 地标用例均通过。 |

在 `d72ba7ee` 独立静态站上，原地标 axe 定向 2 项全过。P6f 七页、F6、Docs 显示、Object Page、DynamicPage、Tabs、UserSettingsDialog、ValueHelpDialog 的无重试范围两轮 322 项全过，0 失败、0 不稳定、0 跳过。独立的新消费项目经实际 Registry 安装 96 个组件、七个模板，完成类型检查、构建和无头渲染。作者的完整 Storybook 4935 项属于 `17d0db16`，作者的受影响 Storybook 178 项与 Smoke Main 13、Storybook 35 项属于 `e7add4ae`。这些记录与本次独立运行分开保留。独立完整 Storybook 与 CI 各 0 轮。

另留一个 Slider/RangeSlider 范围的原生对照问题。`tests/i18n.spec.ts:580` 中 `/ui5.html?only=slider-editable-range` 按 F2 后，原生 `Current Value` 输入的焦点在 5 秒内未就位，完整 Main 自动重试通过。同一最终 SHA 单 worker 无重试定向三轮，2 通过、1 次同端点失败。三个冻结版的原生入口及其直接加载资源哈希一致。涉及的 fixture、Slider、i18n 用例和 lockfile 在 P6f 没有改动，归属 Slider/RangeSlider 的 P1f 范围。首轮、定向日志及快照见 `.integration/review-P6f-d72ba7ee/{main-full.log,focused-range.log,focused-range-artifacts/}`。本地 P6f 归档依据七页交互、两条地标、零失败零不稳定的 P6f 范围验证及独立消费安装。
