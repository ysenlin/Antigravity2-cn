# Antigravity 版本升级与遗漏审计清单

## 1. 权威输入

- 官方新版本号和安装目录。
- 未汉化的官方 `resources/app.asar`；Windows 同时记录官方 `Antigravity.exe` 和被补丁覆盖的 `language_server.exe`。
- 上一发布标签和当前 `dev`，只用于差异比较，不能替代官方新包。
- Chromium/Electron 运行时 V8 代码缓存（Windows: `%APPDATA%\Antigravity\Code Cache\js\`，macOS: `~/Library/Application Support/Antigravity/Code Cache/js/`）：Antigravity 前端 React UI 由语言服务动态加载并生成 V8 缓存，可直接从中提取全量可见英文词条，比纯人工截图更全面。优先取体积最大的若干缓存（常 >7MB）并按修改时间核对是否落在当前版本窗口；缓存可能滞后大版本，需与官方包交叉验证。
- **审计前缓存刷新（可自动重建缓存）**：在确认 `Antigravity` / `language_server` 等目标进程已退出后，只删除可自动重建的代码缓存目录内容，例如 Windows `%APPDATA%\Antigravity\Code Cache\js\` 与 `Code Cache\wasm\`、macOS 对应 `Code Cache/`。**禁止**清理 `Local Storage`、`Session Storage`、`Preferences`、`User`、`Network`、`Dictionaries`、`app_storage.json`、业务数据库与备份。清理后启动目标官方/已汉化版本，主动打开待审计界面（设置二级页、下拉菜单、计划任务、项目菜单等），等待语言服务生成新的大体积缓存分卷后再做差集。小体积新缓存（<100KB）通常只表示刚启动，不能当作全量前端文案证据。
- 官方 `app.asar.bak`（已汉化安装时）是未汉化主进程基线；`language_server` 体积大但 UI 英文多不以普通字面量存放，**不要**把对它的全文 grep 当作前端词条权威源。
- 用户截图、实际操作路径、错误原文和触发条件。

先记录文件大小、SHA-256、平台和签名状态。官方更新可能覆盖或删除旧 `*.bak`，因此在修改前确认备份内容与版本，不自动信任文件名。

来源预检与安装调用必须顺序执行并检查真实退出码；前一步失败即停止后续安装，不能以独立命令串接绕过拒绝。测试日志截取也须保留测试退出码，不能让 `tail` 的成功掩盖失败。安装器在进程停止、备份创建和目标写入前核验全部官方备份、ASAR 版本及语言服务兼容性；不合格输入须以目标文件/完整性/备份的前后快照证明无变化。

自动更新偏好是实际汉化成功后的最后一步：确认 Y/n、默认关闭和 10 秒超时，再只修改官方 `app_storage.json` 的 `autoCheckForUpdates` 字符串字段，不注入更新器拦截。隔离副本、失败路径及还原不得写真实用户配置。配置失败单独报告，保留已完成的汉化和原配置；未知/损坏 JSON 不得覆盖。Windows 与 macOS 的标准用户目录及手动更新路径分别验证。

官方 ASAR 解包到仓库外的临时目录；官方依赖可能自带 `*.test.js`，即使放入被 Git 忽略的 `scratch/` 也会被 `node --test` 自动发现。代码缓存初次加载可能只有键和元数据；必要时在实际界面重新加载，再确认已生成大体积有效载荷。

为每项结论标记来源，禁止混用：

| 来源 | 可作为官方基线 | 可修改 | 典型用途 |
|---|---|---|---|
| 当前版本官方未汉化安装包 | 是 | 否，只读提取 | 结构、原文、哈希、签名基线 |
| V8 代码缓存 (`Code Cache/js/`) | 是 | 否，只读提取 | 前端 React UI 全量可见文案、条件菜单及属性提取 |
| 带标记的隔离副本 | 否 | 是 | Candidate 打包、失败回滚、还原演练 |
| 本机真实安装目录 | 仅在修改前核验为官方状态时 | 需明确运行态授权 | 启动、UI、签名、真实还原验收 |
| 旧标签、旧备份、截图 | 否 | 不适用 | 差异线索和历史回溯 |

## 2. 版本差异分类

对 ASAR 文件清单和相关 bundle 做差异，形成以下清单：

| 分类 | 动作 |
|---|---|
| 新增功能或新可见文案 | 加入词典或新动态规则，并测试 |
| 原文修改 | 用新版本真实原文替换旧键，检查旧键是否仍可达 |
| 文件或模块移动 | 更新注入目标和存在性检查 |
| 动态生成 | 找模板和变量边界，不枚举运行结果 |
| 已废弃 | 证明在新包和运行路径中均消失后移除 |
| 技术文本 | 保留错误码、方法、路径、模型名、服务名和协议值 |

先按 [repository-map.md](repository-map.md) 的 2.x 注入面契约检查 `dist/main.js`、`dist/preload.js`、`dist/ipcHandlers.js`、`dist/menu.js`、`dist/tray.js`、`dist/updater.js`、`dist/loadingOverlay.js`、`dist/ideInstall/wizardHtml.js`，再从文件差异追踪新增 bundle。当前必需目标或稳定插入点消失时 Candidate 必须失败；只有先更新契约并给出平台证据，才能把新面标记为条件面或降级面。

## 3. 漏译覆盖面

### 前端 React Bundle 全量扫描流程（V8 Code Cache 审计）

当进行大版本更新或全面排查 UI 漏译时，优先使用此方法定位所有可能遗漏的可见字符串：
1. 定位 `Code Cache/js/` 中体积最大的前端主 bundle 缓存文件（通常 > 7MB），并同步扫描体积 > 1MB 的扩展 chunk 分卷缓存；
2. 使用 `node lib/audit.js <缓存或解包 bundle 目录> --json --output <报告.json>` 提取可打印候选；目录递归扫描，不跟随内部符号链接。工具保留最长 4096 字符的候选，不能再用 80/120 字符截断完整错误或公告。它是启发式提取器，不能替代 AST 或实际 UI；
3. 工具在单个离线 VM 中运行 `generateJs()` 的真实文本和属性管道，覆盖 exact、`lowerMap` 和动态规则，不依赖测试目录。`covered` 要求两个通道均命中且未发现普通英文残余；任一通道漏译或含英文残余即列入 `partial`，两个通道均未命中为 `missing`。`partial`、`missing` 和运行时 `blocked` 都需人工复核。技术标识排除也只是辅助判断，统计不等于 UI 覆盖率。随后按业务关键词（瞬间状态、菜单动作、用户错误、设置说明）排序并滤掉主题色、CSS、框架错误、许可证与二进制截断尾；
4. 聚焦关键交互锚点上下文：
   - 上下文操作菜单（`onClick`、`handle*`、`splitscreen`、`bug_report`、`proceedPlanArtifact`）；
   - 悬浮提示与无障碍属性（`title`、`placeholder`、`aria-label`、`tooltip`）；
   - 切换状态反义词（如 `Pin` 对偶的 `Unpin`、`Archive` 对偶的 `Unarchive`、`Split` 对偶的 `Remove From Split`）；
   - 附件类型标签、表单占位符与反馈弹窗多选标签。

### 跨版本防回退脚本门禁

仅在**版本升级适配开始与收尾**各运行一次 `.agents/skills/antigravity-localization/scripts/check-upgrade-regression.js`（不放入日常 `node --test` 常驻耗时路径）：

- **适配开始时（迁移诊断）**：对比旧版规则清单与新版官方语言服务/前端 `main.js`，打印“新版源码已消失的旧规则（疑似改写法）”与“新版出现次数增多但规则未同步增加的词条（疑似新增渲染组件）”：
  ```powershell
  node .agents/skills/antigravity-localization/scripts/check-upgrade-regression.js --phase start --old-rules lib/frontend-rules-<旧版>.json --new <新版language_server或main.js> [--old <旧版language_server或main.js>] [--new-rules lib/frontend-rules-<新版>.json]
  ```
- **适配收尾时（残余对比验收）**：在剥离注入 helper 头部后，对比旧版与新版 `patch` 产物的残余英文次数。有 `--old` 时只要新版残余大于旧版即报错（退出码 1）；无 `--old` 时报告旧规则数量减少且仍留有未包裹残余的词条：
  ```powershell
  node .agents/skills/antigravity-localization/scripts/check-upgrade-regression.js --phase end --old-rules lib/frontend-rules-<旧版>.json --new-rules lib/frontend-rules-<新版>.json --new <新版language_server或main.js> [--old <旧版language_server或main.js>]
  ```
- **官方语言表与消息调用（2.41.1 起）**
  - 优先传入两版官方语言服务，脚本自动读取内嵌目录。使用解包后的脚本时，新版同时传入 `--new-locale-en <en.json> --new-locale-zh <zh-CN.json>`，旧版使用语言表时再传 `--old-locale-zh <旧版 zh-CN.json>`。使用 `--json` 保存完整报告，`--top` 仅供预览。
  - 开始时沿 `locale.moved` 从消失片段追到消息 ID 和消费者。剩余片段逐项检查模板改写、共享函数、后端数据和第二个显示入口。迁移前后的规则数量不能用来计算覆盖率。
  - 收尾时检查键集合、直接调用、原译与覆盖译文的占位符元数据及 ICU 分支。给同文、无汉字和需要修订的消息分类。补译未译 ICU 复数词条时须与官方 `zh-CN.json` 同域术语保持一致（如 LLM 上下文用量保留 `token`/`tokens`，不译作认证语境的“令牌”）。保留无豁免的原始结果；有理由保留的协议值、遥测键等按本次版本逐处核对后才能通过 `--allow` 重跑，不跨版套用名单。
  - 小版本升级若 `main.js` 与 `i18n/zh-CN.json` 哈希与上一版逐字节一致，可直接复用规则清单；但仍须绑定新双平台语言服务 SHA-256（Windows `RSDS` Build ID 必须从 PE Debug Directory CodeView 记录精确读取，不可盲取全文首个 `RSDS`），并扫描 `app.asar` 全量 `dialog`/`Menu`/`data:text/html` 入口核对新增原生弹窗。
  - 以 `AG_DARWIN_2411_BINARY`、`AG_WINDOWS_2411_BINARY`（或对应新版本变量 `AG_DARWIN_2412_BINARY` / `AG_WINDOWS_2412_BINARY`、`AG_DARWIN_2420_BINARY` / `AG_WINDOWS_2420_BINARY`）指向原版二进制，`AG_ASAR_2411_DIST` 指向解包后的 `dist`，执行回归。检查真实窗口 `lang`、Native 标记、带查询参数的脚本、重复调用同一格式化函数的各个显示入口。插件市场逐一展开分类和“查看更多”，独立检查普通卡片、精选卡片、远程连接器，并用名称相同的自定义项作反例。
- **跨版本规则迁移必查项**：
  1. **Proto 枚举宿主名漂移**：如 `I.SlashCommandType` → `H.SlashCommandType`、`M.CortexStepStatus` → `L.CortexStepStatus`。当 hook 规则的 `after` 引用了不在 `before` 中的单字母枚举宿主时，骨架自动重映射无法感知，必须专门检索新版宿主名并写入 `tests/native-<ver>.test.js` 反向断言（禁止残留旧宿主名）。
  2. **同名 `telemetryKey` 隔离保护**：部分设置控件存在 `label` 与 `telemetryKey` 同文（如 `label:"Enable AI credit overages",telemetryKey:"Enable AI credit overages"`），严禁纯字符串盲替，必须锚定完整属性上下文仅译 `label`、保留 `telemetryKey` 原值。
  3. **三元表达式真分支冒号邻接防漏**：脚本自动排除 `next === ':'`（用于跳过对象键）时，会把 `cond ? "Unmute Tab" : "Mute Tab"` 等三元真分支一并跳过；新增词条需对照三元表达式单独核查补规则。
  4. **共享模块抽离复核**：官方把原有页面的内联文案抽离至共享模块（如 2.40.0 将 `loadingOverlay.js` 与 `disconnectedPage.js` 的窗口按钮抽离至 `dist/customWindowControls.js`）时，原文件可能降级为无文案形态并跳过替换，必须结合 `diff -rq` 检查新增/修改的共享模块并补齐幂等注入。
  5. **ASAR 宿主传输协议与入口脚本 URL 复核**：每次升级必须对比 `dist/languageServer.js` 的监听协议与 `getLsBaseUrl()`（如 2.40.0 将本地 Hub 从 `https://127.0.0.1:<port>` 迁移至 `http://127.0.0.1:<port>`），同时核查内嵌 `index.html` 的 `<script src="/main.js...">` 是否携带版本查询参数（如 `agy 1.5.30` 引入 `/main.js?v=<8位hex>`），确保 `lib/frontend-delivery.js` 的 `onBeforeRequest` 过滤器和 `eligible()` 校验同步放行，否则 Native 交付将静默绕过。
  6. **同名多消费点穷举**：修复任意截图漏译时，必须在 `main.js` 中穷举该英文标签的全部 UI 消费变量（如侧边栏 `pb` 与 `vb`、侧面板 `plusMenuEntry` 与 `paneTitle`），不以找到第一处匹配为终点。
  7. **自由标识符漂移安全门禁（防 `ReferenceError` 白屏）**：跨版本迁移复合表达式规则时，模板插值内与三元表达式真分支（`?X:` 紧邻冒号）极易因重映射遗漏导致 `after` 残留上一版本的混淆变量名（如 2.40.0 曾出现 MCP 工具卡片 `?D:` 与运行计数 `C&&E`），触发渲染即抛 `ReferenceError` 导致整页白屏；必须通过自由标识符漂移静态门禁核验 `after` 中不含未在 `before` 或外层作用域声明的自由变量。

### 自动化审计与基线

审计可直接输入 `app.asar`，逐条读取源码并检查条目范围；有 unpacked 源码时必须提供完整 sidecar。备份使用 `--unpacked <官方 app.asar.unpacked 目录>` 显式指定，工具按 header 的大小及可用 SHA-256 校验，不自动混用备份与当前 sidecar。文件缺失或校验失败必须报错。缓存/源码候选仍需核实可见上下文；二进制资源与动态语言服务 UI 不属于 ASAR 源码审计的完整覆盖范围。

每版基线保存在本地忽略目录 `scratch/audit-baselines/`，记录版本、来源范围和原包哈希；下一轮用 `--baseline <上一报告.json> --output <新报告.json>` 输出 `added`、`removed`、`uncovered`。消失项仅表示本次输入不含该候选，不能据此删除词条。`--missing-only` 输出未覆盖、混排和禁区候选，不打印覆盖率估算。报告中不得混入凭据或用户数据。

选入人工复核的候选须保留已处理/排除/待确认及理由，未核实上下文不得默认为排除。真实 UI 按入口→展开→输入→取消/完成检查完整交互，包括二级菜单与完成后的数量标签；生成脚本覆盖不替代实际交互。

### 菜单逐层验收

- 按实际操作逐层展开。分别核对父级入口、子菜单触发项与标题、搜索占位符、正常结果、空搜索结果和无数据状态。悬浮提示、可见文案及无障碍标签各自追到最终消费者。条件入口按当前可用配置实测，其余分支标明源码回归或未测。
- 同一界面有项目、工作区、本机或远程变体时，用官方前端确认各自的显示出口。只翻译最终显示值，保留搜索输入、资源名、设置注册键及回调。至少检查一个正常匹配和一个无匹配搜索。
- 双平台验收先对比官方嵌入前端的输入 SHA-256。输入相同时，使用同一规则、词典和输出标记。每个平台分别核对运行窗口的 Native 标记与本机 manifest，以及语言服务和应用完整性。相同版本号或相同词典只能确认版本或词源。

### 运行时漏译收集

- 默认关闭，仅内存保留，最多 1000 条；没有自动写文件或发送数据。用户消息、显式禁译区和资源名仍直接跳过；URL、路径、邮箱及搜索分词不会记录。过滤不是敏感数据检测器，导出前仍须核对内容。
- 在目标渲染上下文的开发者工具执行 `window.__setLocalizationAuditEnabled(true)`，重现界面，再执行 `copy(window.__dumpMissingTranslations())`。结果包含文本、来源、类别及次数；关闭 `window.__setLocalizationAuditEnabled(false)` 会清空记录。
- 如需调查禁区误伤，用 `window.__setLocalizationAuditEnabled(true, { includeBlocked: true })`；只记录原有遍历到的禁区文字/属性，不扫描代码标签正文，不放宽翻译边界。
- 主进程仅在启动时显式设置 `ANTIGRAVITY_LOCALIZATION_DEBUG=1` 后收集，通过该进程调试上下文的 `globalThis.__agLocalizationAudit.dump()` 导出；文本、属性和浏览器通知的渲染记录与主进程通知/对话框记录分别采集。
- 将渲染导出 JSON 或主进程 dump 的 JSON 保存到本地后，直接传给 `lib/audit.js`。工具识别结构化项目，不把来源等元数据当候选；禁区项目保持 `blocked`，不能因为脱离上下文后可翻译就算已覆盖。`runtime.truncated=true` 表示清单不完整。

### 伪阳性与永久排除清单（高危过滤器，严禁汉化）

从 V8 Cache 或 AST 提取出的纯英文常常包含内部机制字符串，以下模式属于**明确禁止汉化**的伪阳性，必须直接排除：

1. **设置面板搜索倒排索引分词序列（致命高危）**：
   - **特征**：分号 `;` 分隔的关键词长串（如 `Permissions;Appearance;Notifications;...`），或空格分隔的同类分词序列（如 `Permissions Appearance Notifications Models Customizations Browser`），以及带页面前缀的变体（`General;Appearance;...;Developer`）。
   - **危害**：这是前端设置搜索框底层算法直接比对的倒排分词表。一旦汉化为中文，用户在设置搜索栏中输入任何英文关键词（如 `telemetry`、`appearance`）将无法检索到对应设置项。
   - **规则**：**严禁放入字典，严禁正则替换**。审计过滤器应把「`;`≥2 且各段均为短标识」或「多词 Title Case 且对应设置分区名」的串直接排除。
2. **内核与编辑器内部控制台报错/调试日志（Console Logs）**：
   - **特征**：Monaco Editor 内部选区日志（如 `[Selection] Selection has collapsed to...`）、Language Server 协议通信跟踪日志（如 `[Language Server] trace:...`）等。
   - **危害**：此类日志仅向开发者工具 DevTools Console 输出，不属于终端用户可见的 UI 界面，汉化反而会破坏排障指引。
3. **语法残片、JSX/TS 编译中间产物与未闭合模板**：
   - **特征**：含有未闭合括号、语法模板片段的文本，如 `return (${...})`、`import { ... }`、对象析构残片。
4. **底层技术枚举、协议路径与机器标识**：
   - **特征**：`tools/list`、`agent_state`、`MCP`、`git status`、`http://` 或内部 IPC 事件名。
5. **首尾空格加载器截断陷阱（Trim 陷阱）**：
   - **特征**：原文首尾依赖空格，如 `"Sign in to use "`。
   - **陷阱**：`localization_engine.js` 在加载静态字典时会调用 `normalizeText`（即 `.trim()`）。若将带空格短语存为静态键，运行时加载后会被截断为 `"Sign in to use"`，导致无法匹配原含空格的真实 DOM 文本。
   - **规则**：首尾依赖空格的文案不得作为静态字典键，必须收敛为带边界的动态正则或独立节点规则。

### 渲染层

- 文本节点和后续异步插入的节点。
- `title`、`placeholder`、`aria-label`、`aria-description`、`aria-placeholder`、`aria-roledescription`、`alt`，以及 `data-tooltip` 与 content/text/title/caption/message/自定义 label 后缀等文本属性。tooltip 的 ID、定位、事件与其他机器数据不翻译。
- button/submit/reset input 的 value；普通文本输入 value 保留。
- React portal、弹窗、下拉菜单、右键菜单、悬浮提示、Shadow DOM。
- 空状态、加载状态、禁用状态、截断提示、配额、归档、工作树和插件页面。
- 数量、时间、文件大小、快捷键以及单复数变体。

### 错误与通知

- 正常错误、超时、权限、认证、配置、文件不存在、网络失败和未知错误回退。
- MCP 服务名、`tools/list` 等方法、`CONFIGURATION_ERROR` 等代码和 Rust/后端错误链。
- 浏览器 `window.Notification` 与 Electron 主进程 `Notification` 都要验证。
- 调试信息、重试、忽略、设置入口和帮助链接的标题、正文、按钮。

### 非主 preload 界面

- Electron 原生应用菜单及快捷键助记符。
- `dist/ipcHandlers.js` 的原生右键菜单（`window:show-context-menu`）：叶项和递归子菜单标签须使用现有词典，菜单 ID、选择回调、勾选/禁用状态和快捷键须保持原样。
- 托盘菜单和动态运行数量。
- 更新检查菜单和无更新通知。
- 加载覆盖层。
- IDE 安装向导等独立窗口。
- 编译进 `language_server` 的会话标题生成提示词与子智能体 `Role` 参数说明及其请求语言约束（Windows 为 `.exe`，macOS 为无后缀二进制并需重签）。核对前端实际显示字段，保留 `TypeName`、内部 `Name` 等调用标识。

## 4. 动态翻译约束

每次版本适配必须执行 [会话过程与通知的动态验收](dynamic-acceptance.md)：复用固定场景、当前版本模板差异和逐平台 UI 记录。自动回归纳入现有 `node --test`；记录模板、场景触发与判定标准只在该清单维护。云端公告在同版本内变化时也复核相关场景。

动态规则必须满足：

1. **匹配完整、窄范围句型**，而不是常见短词。
2. **保留变量原文和大小写**：路径、版本号、服务名、方法名、错误码、数字和单位值。
3. **动态错误前缀家族收敛规范（Prefix Pattern Consistency）**：
   - 诸如 `Failed to <action>: <reason>`、`Attachment error: <msg>`、`Error loading <file>: <msg>`、`Cannot <action>...` 等模式；
   - **坚决禁止**切断半句写入静态字典（例如把 `"Failed to "` 翻译为 `"无法 "`，极易造成断句不自然、破坏英文错误描述，且对不带冒号的同词产生误伤）；
   - **标准做法**：统一收敛在 `lib/renderer/dynamic-activity-errors.js`（或对应职责的 `lib/renderer/*.js` 分片）中，采用正则捕获组提取动作与动态原因（例如 `/(?:Failed to|Could not) open (.+?): (.+)/i` -> `'无法打开 $1：$2'`），严格保留技术名、路径、文件扩展名和变量大小写。同族前缀（`Failed to read file` / `Failed to stat file` / `Attachment error:` / `MCP error:`）应成组补齐并各自带回归测试，避免修一条漏一条。
   - **句尾锚定陷阱**：若真实 DOM 文本节点在前缀后还拼接按钮/链接文案（例如 `... To log in, click here` 整节点），仅匹配「以 `click ` 结尾」的规则会漏译。前缀规则要么按已观测的完整节点写，要么在确认后续为独立节点后再用前缀形态；改完必须用 `translateTextNode` 实测完整句，不能只测理想前缀。
4. **单复数与三元模板插值复合处理**：
   - 动态文本中常有 `1 conversation` 与 `all ${count} conversations`、`1 file changed` 与 `${n} files changed`；
   - 动态规则必须同时覆盖单数与复数（例如 `/(?:all\s+)?(\d+)\s+conversations?/i`），输出自然的中文表达（如 `全部 $1 个会话` / `$1 个会话`）。
5. **未知形态原样回退**，不抛异常、不阻断业务。
6. **同一转换在文本节点、属性和通知中保持一致**。
7. **重复安装只保留一套注入标记**，不重复声明 helper。
8. **活动动词规则不得吞长英文句**：`Running|Checking|Creating|...` + 任意详情 的活动行规则只应覆盖短活动文案（如 `Running tests`）。若详情未命中词典且是多词英文错误/说明句，应保持原文，避免出现 `正在运行 this command outside the sandbox` 这类中英混排。收窄时优先「详情为空或命中 map/lowerMap 才改写」，并补「长英文句保持原样」回归。
9. **禁止中英混排译文**：静态词典值与动态输出都不得保留无必要的英文尾巴（如 `自定义 (Custom)`、`All 计划任务s run as Flash.`）。`longEntries` 子串替换必须做词边界，避免只替换单数短语后残留复数 `s`；出现混排时先写失败回归，再收窄规则或改为整句重组。

测试实际由 `generateJs()` 生成的 preload 脚本，而不只复制一份测试版算法。每个新规则至少包含一个真实失败样例、一个边界变体、技术标识保持断言和未知输入回退断言。

## 5. Windows 安装与还原

Windows 2.29.0 加载前交付还须单独验证：`frontend-assets` 从已核验官方 owner 及既有组件补丁产物生成 ASAR 内中文源码，input/helper/output/最终带标记 asset 哈希绑定一致；原 `language_server` ZIP 压缩预算和时间/计数 helper 不变。三个新增 host 锚点（main ready、customScheme 的原注册数组、utils 的 Hub 登记）必须唯一，协议查询兼容实际 Electron 的 Promise/布尔返回并等待完成。只拦已登记主 frame 的精确 GET/script `/main.js`，绑定当前 LS 子进程/port/文件身份及 initiator；不接管全部 HTTPS，不为第三方 session 注册，不放宽 CSP。

用实际 Electron 检查跨 scheme 成功交付和标记后 DOM 引擎不启动；源码/owner 失配、过期或重放路由、进程重启、丢失标记时保留官方加载与 DOM 兼容。分别证明未创建汉化 observer/timer/shadow hook、通知仍可用和历史正文未改；不能用源码字符串检查代替实际加载、只用 fake API 证明运行时契约或把宿主自身观察器算成汉化观察器。字典/helper 变化必须重新冻结 manifest 哈希；候选和实装仍完整执行幂等、失败回滚、三件官方还原哈希和同组历史对照。

Windows x64 和 macOS arm64 的 2.33.0、2.34.0 使用仅 Native 的策略。安装与还原预检必须分别核对本平台该版官方语言服务 SHA-256。Native 交付失败仍加载官方脚本，应用及 SSH、WSL 窗口的 preload 均不启动 DOM 汉化监视。验证正常交付与 owner 失配两种路径均无汉化 observer、扫描定时器和 Shadow hook，并保留通知及独立 SSH 页汉化。macOS 单独验证桌面控制浮层的状态、数量和停止及继续授权标签，保留消息、令牌与应用名称。2.34.0 应区分用户接管、停止任务及重新允许控制。Windows 须对照官方 ELECTRONASAR 资源的全部记录，只有应用 ASAR 记录的哈希随打包更新。

工具卡片前端升级时，从同一份已验证签名的 Windows 安装包提取三件官方文件。核对语言服务与其内嵌 `main.js` 的完整哈希。核验变换前后脚本语法、已知锚点唯一、其他 ZIP 成员不变、压缩后仍能留在原空间。用完整隔离应用验证冷启动、刷新、新建窗口实际解析的脚本，再验证旧版仅提示词补丁升级、重复安装、失败回滚和原件还原。未绑定的新版本走 DOM 回退。Windows 卡片补丁只写入该平台已绑定的语言服务。

同一官方版本再次更新卡片补丁时，还要从已交付的上一版卡片前端升级。用旧版实物确认解压后 `main.js` 的 SHA-256，再核对与该官方构建绑定的历史前端白名单。当前 `lib/tool-card-archive.js` 的 `PREVIOUS_TOOL_CARD_FRONTEND_HASHES` 仅适用于 2.28.2；2.29.0 尚无已交付的历史组件补丁，不能继承该清单。官方备份仍独立校验。用同一旧补丁另造一份 ZIP 或外层字节被改动的反例，确认安装器拒绝覆盖。合法旧版升级后，核对重复安装的三件文件哈希一致，卸载后三者恢复官方哈希。正式安装后按[真实会话回归](dynamic-acceptance.md#工具卡片的真实会话回归)核对实际加载。

先区分两类执行：

- 隔离 Candidate：复制完整安装目录，在副本的 `resources` 中创建空文件 `.antigravity-localization-isolated-copy`，再运行 `node localization_engine.js --install-dir <副本目录> --isolated-copy`。该模式禁止自动探测真实安装目录，并在安装、回滚、还原全程跳过进程终止。
- 真实安装/还原：只有当前请求明确授权修改本机应用和结束进程时执行。脚本必须先查询精确目标，终止后复核；无法查询、无法终止或仍有目标进程时停止写文件。

隔离 Candidate 的成功只证明副本产物与生命周期，不代表真实应用启动、UI、Windows 签名或系统资源写入已验收。

安装前：

- 确认写权限并关闭真正的 Antigravity 目标进程。
- `app.asar.bak` 必须可读、非空且不含汉化标记。
- `Antigravity.exe.bak` 必须是合理大小且以 `MZ` 开头。
- 修改标题提示词时，`language_server.exe.bak` 必须匹配已验证官方 SHA-256，每份已知英文模板独立唯一命中且替换保持等长；检查是否新增附件/图片等同族模板，不能只统计旧文本模板。
- 子智能体 `Role` 说明沿用同一唯一命中、等长替换和备份门禁；只补显示名语言要求，不改 JSON 字段、校验规则或调用名称。已有显示名不会因此自动重命名，新建子智能体需实际验收。
- 工具摘要同时检查通用说明和命令专用 `toolSummary` 参数说明；后者必须由实际字段标签定位，不能替换 Go 类型符号中的相同英文。只补摘要语言要求，保留命令、参数、调用标识和权限规则。未知任务名称完整回退，不逐词替换首动词或尾名词。
- 当前 ASAR 或语言服务已注入，但任一所需官方备份缺失时，拒绝继续。

安装后：

- ASAR 可读，注入开始/结束标记各一份。
- EXE 内 `ElectronAsar` 资源与新 ASAR 完整性完全一致，并回读验证。
- 每份已知标题模板旧值消失、新值独立唯一命中，`language_server.exe` 文件大小不变；未知同族模板必须拒绝修改。Windows 的旧单模板补丁只有补全后逐字节匹配官方备份生成的完整补丁才可升级。
- 修改 EXE 会破坏原厂 Authenticode；报告这一事实，不误报签名保持有效。
- 打包、完整性写入或后续阶段抛异常时，自动恢复官方 ASAR/EXE，并保留无法安全删除的备份。

还原后：

- `app.asar`、`Antigravity.exe` 与被修改的 `language_server.exe` 哈希恢复到安装前官方值。
- 官方 EXE 签名状态恢复。
- 备份仅在完整还原成功后删除；部分成功必须报失败并可重试。

Windows 子进程调用使用参数数组，避免通过 `cmd.exe` 拼接带空格、中文、`&`、`^`、`%` 或括号的路径。批处理入口保持 UTF-8 代码页。

## 6. 平台证据矩阵

| 能力 | Windows | macOS |
|---|---|---|
| 运行进程识别 | 精确镜像名 `Antigravity.exe`，终止后复核 | 精确 `.app/Contents/` 命令行，排除 IDE/Tools，终止后复核 |
| ASAR 完整性 | 更新并回读 `Antigravity.exe` 的 `ElectronAsar` 资源 | 不使用 Windows 资源流程 |
| 应用签名 | 修改 EXE 后原厂 Authenticode 失效；还原官方 EXE 才恢复 | 修改后 ad-hoc 重签并执行严格校验 |
| 会话标题提示词 | 官方哈希锁定、逐模板唯一命中、等长替换和官方备份 | 官方哈希锁定、逐模板唯一命中、等长替换；补丁后重签 `language_server` 并再重签 `.app` |
| 完成证据 | Candidate + Windows 真实安装/启动/UI/还原 | Candidate + macOS 真实安装/启动/UI/还原 |

一个平台的绿灯不能替代另一平台。只做单平台任务时明确把另一平台列为未测试，不扩大战线。

## 7. 证据层级

| 证据 | 能证明 | 不能证明 |
|---|---|---|
| JSON/语法/单元测试 | 字典有效、规则和静态门禁通过 | 实际 bundle 插入点存在 |
| ASAR 解包重包与标记检查 | 注入产物可生成、可读取 | 每个界面实际显示中文 |
| 启动存活冒烟 | 应用未立即崩溃 | 低频错误和隐藏菜单已覆盖 |
| 定向 UI 操作或截图 | 被操作路径显示正确 | 全产品无遗漏 |
| 安装→启动→还原哈希循环 | 本机生命周期和可恢复性 | 另一平台或企业签名策略可用 |

最终报告分别列出已观察、由静态证据推断和未测试项。

## 8. 发布门禁

1. 保持工作先在 `dev` 完成；不要在验证前移动 `main`。
2. `node --check localization_engine.js`。
3. 用 Node 解析全部 `dicts/*.json`。
4. `node --test`，确认输出无失败。
5. `git diff --check`；只暂存预期文件。
6. 完成目标平台所需的真实安装、启动、UI 和还原证据；附 [动态验收记录](dynamic-acceptance.md#5-验收记录与结论)，明确会话过程、浏览器通知、原生通知与公告的已测和未测范围，不能仅以源码回归通过宣称动态 UI 已验收。
7. `git fetch --prune --no-tags origin` 后确认远端分支未发生意外移动；标签使用 `git ls-remote` 单独读取，避免本地历史标签冲突污染检查。
8. 用户明确授权发布后，在 `dev` 提交改动，再用 `--no-ff` 合并到 `main` 生成发布提交，将注释标签创建或迁移到该提交并原子推送。迁移已有标签必须锁定远端旧标签对象并使用 lease 保护。
9. 独立核对 `origin/main` 与 `git rev-parse --verify '<tag>^{}'` 相同，`origin/dev` 是其祖先但不是同一提交，两者树对象一致，且标签提交不被 `dev` 包含。

禁止自动上传安装附件或创建发行页，除非用户另外明确要求。

## 9. 跨智能体协同审计与反写复核机制

当由外部独立审计智能体（如 mimo）提供多轮漏译报告、由当前执行智能体（antigravity）研判落地时，必须遵循以下闭环契约：

1. **分批清单输入（审计方）**：
   - 审计方基于 V8 Code Cache 提取、AST 分析或 UI 交互探索，输出分批次审查文档（如 `docs/work/audit-*.md`），列出疑似漏译英文、所处上下文及推荐处理方式。
2. **严格分类研判（执行方）**：
   - 执行方结合真实 bundle 代码与实际交互上下文，按以下标准分类：
     * **[建议补充 - 静态]**：稳定可见的独立文案，归入当前词典中最贴合的语义分片；产品公告按[仓库地图的公告维护约定](repository-map.md#产品公告维护)归类；
     * **[建议补充 - 动态]**：含变量、路径、动态数量或前缀的复合文案，在 `lib/renderer/dynamic-activity-errors.js` 等对应分片编写窄范围正则与动态生成逻辑；
     * **[判定排除 - 伪阳性]**：命中高危过滤器（如倒排索引分词、内部 Console 错误、语法模板碎片、首尾空格陷阱），坚决排除。
3. **技术理由反写（复审闭环）**：
   - 执行方在实施落地后，**必须将“不建议补充/判定排除项及其技术依据”明确反写回审计报告文档**中；
   - 为审计方提供透明的对账依据，确保下一轮复审时双方上下文对齐，避免在同一批伪阳性上产生重复纠缠或无效扫描。
4. **自动化回归固化**：
   - 所有新增动态规则必须在 `tests/` 对应测试用例中增加断言（至少覆盖基础句型、变体及未知形态安全回退）；
   - 执行 `node --test` 确保全部用例 100% 通过。
5. **残余复核必须走生成脚本，而不是只 grep 字典**（审计方第二/三轮门禁）：
   - 对执行方声称已覆盖的 FORCE 清单，用 `tests/helpers/localization-fixtures.js` 的 `translateTextNode` / `translateAttribute` 实跑 `generateJs()` 产物；
   - 必须翻译项：输出含中文且不再是原文；禁止翻译项（倒排索引、Monaco 调试、路径、用户内容）：输出与原文一致；
   - 仅在字典里看到同名键、或 `lowerMap` 能对上，**不能**代替该实测；实测通过后再进入真实安装。
6. **真实安装后的只读核验**（获得运行态授权并完成安装时）：
   - `app.asar` 内 START/END 标记各一份；抽查本轮新增中文词条字节确实入包；
   - `app.asar.bak` 仍无汉化标记；
   - 主进程启动时间 **晚于** ASAR 写入时间，避免用旧内存进程做 UI 验收；
   - macOS 会话标题补丁必须在等长替换后重签 `language_server`，再重签外层 `.app`；漏签记为未完成，不得记为可选。
7. **双向真实安装验收**：
   - 在获得运行态授权后执行本地真实汉化安装与应用启动，对新增的上下文菜单、弹窗和错误提示进行实际 UI 冒烟抽检。

## 10. 跨项目（`antigravity2-cn` 与 `Antigravity-IDE-cn`）趋同观察与合并预案

`Antigravity 2.x`（本仓）与 `Antigravity IDE 2.6+`（兄弟仓 `D:\project\Antigravity-IDE-cn`）在底层已共用 `~/.gemini/antigravity/conversations/*.db`、`brain/`、Go 语言服务二进制提示词模板（`language_server.exe` vs `~/.gemini/bin/agy.exe` 的 4 条等长提示词）以及回环 HTTP `/main.js` React 前端组件。每次版本升级时必须执行以下**趋同度观察**：

1. **升级时必查的趋同指标**：
   - **Go 二进制提示词同源性**：核对新版 `language_server` 与 `agy.exe` 的 4 条提示词（会话标题 ①、子智能体 `Role` ②、通用 `toolSummary` ③、`run_command` 摘要 ④）是否保持字节级一致；任一端新增/变更模板时须双向同步 `lib/title-prompt.js` 与 `title_prompt_patch.js`。
   - **回环前端 `/main.js` 同构度**：对比 `language_server.exe` 内嵌 ZIP 中的 `main.js` 与 `agy.exe --hub` 提供的 `/main.js`（`agy_hub_web`）的组件结构与词条重合率。
   - **官方 i18n 迁移**：Desktop 2.41.1 已采用 `chrome.i18n.getMessage` 和内嵌语言表。邻居项目只作对照，以当前 Desktop 官方包的 ID、消息、占位符和最终调用点为准，详见[跨版本防回退脚本门禁](#跨版本防回退脚本门禁)。
   - **工具卡片与状态词源共享率**：核对 `lib/tool-card-labels.js` 的通用工具前缀、系统通知、消息头与错误模板在两端 Webview 中的复用比例。
   - **宿主专属边界占比**：评估纯 Electron 壳（`app.asar` + `ElectronAsar` PE 资源）与 VS Code 壳（`resources/app` NLS + `product.json` checksums + `hub_loader.js`）的差异是否进一步收敛为薄适配层。
2. **启动合并的触发条件与 Git 双分支 / 双工作树（Dual-Branch & Dual-Worktree）演进方案**：
   - **触发条件**：当两边在后续版本升级观察中确认 `/main.js` 前端规则、Agent 词典和 Go 二进制补丁重合度稳定超过 80%，且无需重复维护两套独立规则表时，即可启动合并。
   - **第一步（Git 双分支 + `git worktree` 双工作树并行对齐）**：
     - 建立双开发分支（如 `dev-desktop-2x` 与 `dev-ide-vscode` 或统一仓下的 `host/desktop` 与 `host/ide`），通过 `git worktree add` 挂载双工作树并行检出；
     - 在不打断各自现有安装入口与回归门禁的前提下，先将共享层抽离为同构目录（`core/dicts`、`core/labels`、`core/go-binary-patcher`、`core/renderer`）。
   - **第二步（趋同合流为 `core/ + hosts/` 架构）**：
     - 将公共词源、AST/源码重写器与 Go 提示词补丁合流至主干 `core/` 单一真相源；
     - 保留 `hosts/desktop-2x/`（负责 `app.asar`、`ElectronAsar`、内嵌 ZIP 预算重打包）与 `hosts/ide-vscode/`（负责 VS Code NLS、`product.json`、`hub_loader` 与外部 `agy.exe` 事务）两个薄宿主驱动层，实现“改一处词源、跑一次门禁、同时产出两端补丁”。

## 11. 治理回注

当版本升级或事故暴露新事实时，按根 `AGENTS.md` 的更新机制选择唯一落点：全仓授权边界写根规则，任务路由写 `SKILL.md`，代码位置与注入面写仓库地图，本版本流程写本清单，可执行不变量写测试。提交前检查这些层之间是否重复、冲突或存在失效链接；不要把一次性排障记录永久固化成多份规则。
