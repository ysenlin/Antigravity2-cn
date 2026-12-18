# Antigravity 汉化仓库地图

本文件记录易随实现演进的代码分布和契约。根 `AGENTS.md` 只保留全仓稳定规则；具体任务先由 `SKILL.md` 路由，再按需读取本文件或升级清单。

## 2.41.1 至 2.42.0 消息表与显示入口

- 2.42.0 使用 `frontend-rules-2420.json`，本地 HTTP 入口为 `/main.js?v=99440909`，简中表哈希以 `969918f8` 开头。语言偏好和消息表初始化分布在两个代码段。插件更新、记忆活动、云端文件说明等仍有独立渲染路径。新增剪贴板授权弹窗位于 `dist/webviewBrowser.js`，仅翻译提示与按钮，保留来源及默认阻止行为。回归见 `tests/native-2420.test.js`、`tests/native-2411.test.js` 和 `tests/asar-2411.test.js`。

- 双平台分别锁定官方语言服务，2.41.2 的内嵌 `main.js`（`2247c7df...`）与 `i18n/zh-CN.json`（`a4351234...`）与 2.41.1 逐字节一致，直接复用 `frontend-rules-2411.json`。入口为本地 HTTP 的 `/main.js?v=2247c7df`。交付脚本、语言表和运行窗口的 Native 标记分别验证，不能只检查安装日志。
- `lib/tool-card-archive.js` 仅读取 ZIP。安装时由 `lib/frontend-assets.js` 将官方 `i18n/zh-CN.json` 传给 `lib/frontend-source-2290.js`。按对应版本规则清单的哈希及 ID 覆盖消息，保留官方初始化、替换和复数格式化函数。规则中的目录标记必须恰好出现一次。
- `i18n.overrides` 维护该版消息修订，`i18n.preserved` 记录保留原文的 ID。无消息 ID 的普通显示文本和动态字段继续使用词典及 Native helper。插件普通卡片、插件包成员、精选卡片、远程连接器、分类名称与说明分别验收，保留用户内容和搜索原值。
- `lib/remote-ssh.js` 负责 `dist/remote/signInCallback.js` 独立回调页与远程窗口错误。共享窗口按钮由 `lib/injections.js` 校验和替换。回归见 `tests/asar-2411.test.js`、`tests/native-2411.test.js`、`tests/upgrade-regression.test.js`。

## 入口与唯一真相源

| 路径 | 职责 | 修改时的最低验证 |
|---|---|---|
| `localization_engine.js` | 2.x CLI、隔离模式检查、安装/还原/回滚事务；被 require 时不执行 CLI，帮助和未知参数在安装目录探测前结束；1.x 目录明确拒绝 | 语法、全量测试、JSON 解析；生命周期改动再做目标平台 Candidate/真实验收 |
| `lib/dictionary.js` / `lib/composite-errors.js` | 词典加载与主进程/渲染层共用错误翻译 | 有序有效词典、技术标识与未知回退 |
| `lib/runtime-labels.js` | 主进程/渲染层共同序列化的数量、活动和已知工具模板；显式单复数与时态词形 | 数字、词边界、重复数量、变量原样保持和全部入口 |
| `lib/static-ui-labels.js` | 有字段归属、词义不同于通用动作的静态短词，如模型徽标 New/Notice；原生和 DOM 回退读取同表 | 不改变通用字典，不碰模型名；未知字段值原样 |
| `lib/runtime-audit.js` / `lib/audit.js` | 默认关闭的本地漏译收集；官方 ASAR、递归 bundle/缓存目录和运行时 JSON 的候选审计、基线对比 | 开关、禁区/敏感标识、上限、真实生成脚本、混排复核、ASAR sidecar 完整性 |
| `lib/renderer.js` / `lib/renderer/*.js` | `renderer.js` 按显式清单组装浏览器源码并生成一个自包含 IIFE；动态规则实现位于分片文件 | 生成产物语法、DOM 行为、优先级与单一监听器 |
| `lib/frontend-assets.js` / `lib/frontend-delivery.js` | Windows 2.29.0 / 2.29.1 / 2.31.0 / 2.31.2 / 2.32.0 / 2.32.1 / 2.32.2 / 2.33.0 / 2.34.0 / 2.35.1 / 2.35.2 / 2.36.0 / 2.37.0 / 2.38.0 / 2.39.0 / 2.40.0 / 2.40.1 / 2.41.1 / 2.41.2 / 2.42.0 与 macOS 2.29.0 / 2.29.1 / 2.31.2 / 2.32.0 / 2.33.0 / 2.34.0 / 2.35.1 / 2.35.2 / 2.36.0 / 2.37.0 / 2.38.0 / 2.39.0 / 2.40.0 / 2.40.1 / 2.41.1 / 2.41.2 / 2.42.0 的安装期中文源码生成、ASAR 条件插入点和仅主窗口精确脚本请求的交付。版本适配须同时验证安装端 owner 哈希和运行端 manifest 版本 | 源码/owner 哈希、Hub 主 frame 与 initiator、一次性路由、异步协议注册、超时/重启/退出、幂等还原和真实 Electron |
| `lib/desktop-hud.js` | macOS 2.33.0、2.34.0 独立桌面控制浮层，翻译 `dist/computer/hud{,State,Agents}.js` 的显示字段（2.35.1 起改由原生 Swift `agy-desktop-helper` 承担，ASAR 内已移除该三文件） | 动态状态与数量、原始应用名、停止/继续的消息和令牌、重复注入与锚点漂移 |
| `lib/frontend-source-2290.js` / `lib/frontend-rules-*.json` / `lib/frontend-text.js` | 各受支持官方前端的精确位置变换及已确认 UI 点的纯文本规则；按输入哈希选择清单，不扫描 DOM，不包装全局 React 工厂 | input/helper/output 三哈希、原 token、顺序/不重叠、词法边界和标识绑定、未知回退、技术/用户内容不改、真实消费者与实际 UI |
| `lib/injections.js` / `lib/constants.js` / `lib/wsl-splash.js` | 八个常驻 ASAR 注入面、条件面 `dist/provisionSplash.js`、清理函数、标记与必需目标 | 插入点、幂等与 ASAR 产物 |
| `lib/remote-ssh.js` | 2.32.0 新增的 SSH 条件注入面：独立断线页、认证提示、连接及主机校验错误；通过 `injections.js` 接入安装事务 | 官方锚点唯一、幂等、缺面拒绝、HTML 转义/CSP/主机与密码原值、原生对话框透传边界 |
| `lib/io.js` / `lib/processes.js` | 命令参数、文件重试、进程识别与安装目录探测 | 失败路径、隔离副本不终止进程 |
| `lib/auto-update-settings.js` | 真实安装成功后最后提示是否关闭官方自动更新配置，10 秒无输入默认关闭；仅更新当前用户标准目录中的 `app_storage.json`，保留手动更新及其他设置 | Y/n/超时、成功后顺序、隔离/还原/失败无写入、JSON 拒绝及原子替换失败保持原文件；`tests/auto-update-settings.test.js` |
| `lib/integrity.js` / `lib/title-prompt.js` | ASAR/EXE 完整性与签名、平台会话标题补丁（Windows EXE / macOS 重签）及官方备份 | 平台生命周期与恢复哈希 |
| `dicts/*.json` | 25 个按文件名顺序加载的静态词典文件；原有 `common.01-*` 至 `common.11-*` 和 `page_settings.01-*` 至 `page_settings.09-*` 为连续语义分片，`common.12-transitional-notices.json` 集中产品公告固定文案 | JSON 解析、分片完整性、对应词条回归、全量测试 |
| `tests/*.test.js` / `tests/helpers/` | 按领域分组的回归与共享 DOM 夹具，直接调用模块 API | `node --test` |
| `双击安装中文汉化.*` / `双击卸载还原官方英文.*` | 用户可见入口与参数转发 | 对应平台脚本解析、编码和真实入口验证 |
| `README*.md` | 用户安装、还原和版本说明 | 与当前受支持版本和脚本行为核对 |
| `.agents/skills/antigravity-localization/` | AI 任务路由、升级清单和本仓库地图 | Skill 校验、链接和重复规则检查 |

官方未汉化安装包及实际 UI 始终是版本事实来源。仓库中的备份、临时目录、旧标签和截图只能提供辅助证据。

## 核心引擎职责

Windows 2.28.2 与 2.29.0 的会话工具卡片由语言服务经本地 HTTPS 提供。安装阶段，`lib/tool-card-archive.js` 校验完整官方 EXE 及内嵌 `main.js` 两个哈希，`lib/tool-card-source.js` 维护共同精确替换校验器和原 2.28.2 规则。2.29.0 的常用工具和原始载荷边界在 `lib/tool-card-source-2290.js`，耗时、过程汇总和已采样任务完成通知在 `lib/tool-card-headers-2290.js`；后者复用已有时间函数和活动词源。补丁复用 `lib/title-prompt.js` 的备份与还原事务，保持 ZIP 成员偏移和 EXE 长度，回读 CRC 与内容。其他 Windows 版本沿用 DOM 翻译。升级时须由签名安装包复核来源，重新盘点实际调用与旁路，验证作用域、压缩预算及完整应用实际解析的脚本哈希。

2.29.0 的语言服务内嵌补丁仍是上述有界组件集合；额外显示迁移由 `frontend-source-2290` 在安装期生成完整 ASAR 前端。成功交付且文档标记匹配时，preload 不启动汉化 DOM 观察器、启动扫描定时器或 Shadow 包装，漏接的 UI 必须补实际源消费者；未知构建或交付失败沿用兼容 DOM。不能套用 2.28.2 的已交付前端升级白名单。实际状态枚举为数字，显示词表按显式状态名查询；命令退出状态仅转换已采样的独立末尾标题部分。组件只处理显示，历史元数据不写回。证据见 [2.29.0 适配记录](../../../../docs/work/upgrade-2.29.0-2026-11-04.md)。

固定译词归 `dicts`，字段语境专用短词归 `static-ui-labels`；配置对象、间接变量和接口返回的固定 UI 仍须接到实际显示点，不因数据来自接口而启动 DOM。测试执行转换后的消费者；词典、另一同名 literal 或未被调用的 provider 命中不能替代真实读者。含变量的已知句族才进入窄纯文本解析器，未知整句保留。

选项显示汉化须同时核对事件身份：使用 label 反查 key 的组件必须处理译名与自定义原名碰撞，selected 与 resolver 使用同一策略；不改全局选项组件、持久化键或自定义名称。整段替换还须回归所有兄弟分支，不能覆盖既有翻译；项目 noun 的完整已知短语和用户 override 分别验证。

| 工具卡片现象 | 首查位置与边界 |
|---|---|
| 固定动作、数量或浏览器操作漏译 | `lib/tool-card-source.js` 汇集替换规则，固定文案和浏览器动作分别见 `lib/tool-card-fixed.js`、`lib/tool-card-browser.js`，按工具和字段查询的词条见 `lib/tool-card-labels.js`。按钮、详情和页脚有的绕过公共标题组件，见[该版调用清单](../../../../docs/tool-card-2282-coverage.md)。 |
| 实时或历史通用卡片的前缀与系统通知漏译 | `lib/tool-card-labels.js` 作为唯一真相源，统一维护通用工具标签、系统通知与消息头，同时供给 `lib/tool-card-payloads.js`（语言服务内嵌前端）与 `lib/runtime-labels.js` / `dicts/*.json`（DOM 兜底），由 `tests/tool-card-payloads.test.js` 跨层一致性测试锁定。 |
| 同一短语在标题中应译，出现在命令或文件名中却被改写 | 追踪载荷叶节点及其属性。`lib/renderer/attributes.js` 分别检查 `data-ag-tool-card-raw-title` 和 `data-ag-tool-card-raw-label`。保护范围限定在原字段，相邻按钮仍可翻译。 |

- `lib/dictionary.js` 的 `loadDictionaryFromDir()` / `loadDictionary()`：按文件名排序加载 JSON，按原有规范化规则合并，后加载的同键译文覆盖前者。canonical `loadDictionary()` 要求 25 个清单文件全部存在；缺片或旧 `common.json`、`page_settings.json` 与新分片共存时失败闭锁。通用 `loadDictionaryFromDir()` 仍可用于任意测试目录。目录缺失、空目录、文件不可读或 JSON 非对象时也失败闭锁。词典路径相对模块定位，不依赖当前工作目录。
- `lib/renderer.js` 的 `generateJs()`：按显式清单读取 `lib/renderer/*.js`，统一换行并注入词典和共享错误函数，生成一个共同作用域的浏览器 IIFE。清单只负责源码拼接顺序；源码文件不单独 require，也不分别注册监听器，交付时必须保留完整 `lib/` 目录。
- `lib/injections.js` 的 `clean*()` / `inject2xBundles()`：移除旧标记并幂等重建；只处理解包目录，返回结果由安装事务入口决定是否继续打包。目标文件或稳定插入点改变时停止 Candidate，不降级成“成功但少一块”。
- Electron 主进程的 `Notification` 是不可配置的只读导出，不能通过 `Object.defineProperty(electron, 'Notification', ...)` 替换。原生通知在 `Notification.prototype.show()` 调用原生方法前翻译可写的 `title/body`，保留构造器、静态 API、实例、事件及其他属性；退出确认等对话框继续复用 `dialog` 方法包装器。初始化失败输出明确错误，不能用空 `catch` 隐藏并跳过后续包装。回归必须模拟真实只读导出，并验证退出弹窗的父窗口、按钮顺序与 `defaultId/cancelId` 保持。
- `lib/processes.js` 的 `closeAntigravityProcesses()`：仅用于真实安装/还原，按参数数组查询和终止目标进程，并在写文件前复核退出结果。macOS 必须排除 `Antigravity IDE` 和 `Antigravity Tools`。
- `install20()` / `restore20()` / `rollbackFailed20()`：统一维护备份、ASAR、Windows `ElectronAsar`、macOS 重签名和平台会话标题补丁的事务边界。
- 首次目标写入及进程停止前调用只读 `preflightAsarBackup()`、`preflightWindowsExecutable()` 和 `preflightConversationTitlePrompt()`。安装检查 ASAR 版本配对、语言服务官方结构/哈希、备份/meta 及当前文件补全兼容性；macOS 用临时副本重签后逐字节比对，不能仅凭提示词已汉化判断整个二进制兼容。注入成功后先锁定官方语言服务备份，再打包 ASAR。还原也先检查全部恢复输入；运行时部分还原失败仍尝试同步完整性和签名、保留 ASAR 备份并返回失败。回归见 `module-boundaries` 的不变快照与部分还原失败场景。
- 语言服务还原清理失败须保持可重试：元数据删除失败而备份已删除时，重新保留已验证的官方备份并回读；旧版本遗留的单独 meta 仅在当前完整官方字节、结构/严格哈希与 meta 锁一致时允许还原收尾，安装仍拒绝未配对的 meta。损坏/不匹配元数据不得忽略或直接清理。回归见 `installer-governance` 的清理失败→完整还原→重新安装及孤立 meta 反证。
- 不再提供 1.x 安装／还原入口。安装要求存在 `app.asar`；使用 `--huifu` 时，主 ASAR 缺失但有有效官方 `app.asar.bak` 仍可进入 2.x 还原事务，否则在结束进程或写文件前拒绝。

## 渲染规则导航

`lib/renderer.js` 中的清单保存组装顺序；`translate-node.js` 与 `attributes.js` 保存各自原有匹配优先级。新增规则先找对应职责，不按页面新增独立观察器。

| 浏览器源文件 | 职责 |
|---|---|
| `bootstrap.js` | 词典映射、已翻译节点记录、浏览器通知动态管道、基础规范化与漏译调试入口 |
| `time.js` / `task-status.js` | 时长与定时器、任务/子智能体状态、键值状态和进度比例 |
| `text-context.js` / `settings.js` | 拆分文本与选择器上下文、设置覆盖说明、删除项目确认 |
| `task-activity.js` / `labels.js` | 工具摘要完整/拆分标签、节点复用与未知恢复、相邻节点判断、任务活动与思考时长、数量/动作/快捷键标签 |
| `dynamic-quota-settings.js` | 配额刷新、会话更新、权限设置、自动化凭据时长与云端插件搜索空状态；已知插件添加状态和插件包批量操作结果保留名称、数量及原始空白 |
| `dynamic-counts-time.js` | 数量、时长、进度和状态键值等动态句式；插件批量添加按钮同时处理完整标签和拆分数量的延迟插入 |
| `dynamic-activity-errors.js` | 活动动词、操作详情和错误动态句式。活动详情复用 `labels.js` 的明确命令/路径/标识边界；未知短句和长句均整句回退，不能按小写或词数放行。错误前缀同族（`Failed to …` / `Attachment error:` / `MCP error:`）应成组维护 |
| `dynamic-announcements.js` | 服务端动态下发通知、模型弃用/下线公告、新特性与订阅计划开放等动态句式 |
| `guards.js` | 用户内容、代码、路径、资源名、纯文本文件查看器和 Shadow DOM 禁区；精确输入节点的双模式 skip 判断仅在同步批次缓存，fastpick 先排除非目标前缀后完整匹配，不缓存依赖文本的 blocked 例外 |
| `attributes.js` | 属性文案、快捷选择器元素与白名单；tooltip 文本和按钮 input 标签，保留 tooltip ID/定位/事件数据及普通 input value |
| `translate-node.js` | DOM 遍历与有序文本匹配链，避免分组时重排规则 |
| `observer.js` | 统一 MutationObserver、Shadow DOM 接入和启动时机；同批按 `translateNode` 实际到达节点去重，回调内过滤属性名，覆盖自定义 tooltip 文本后缀 |

`lib/renderer/translate-node.js` 的 `translateDynamicText()` 按 `announcement → quota → count → runtime-labels → activity-error` 顺序调用动态规则；`runtime-labels` 同时序列化到原生通知与对话框，属性未命中时也复用动态管道。`lib/renderer.js` 的清单只负责源码拼接顺序。规则返回 `null` 表示未命中；非 `null` 即表示已命中，即使结果与原文相同。调用方必须按 `!== null` 判断匹配，不能用 `!== originalVal` 把“原文也算命中”的结果误判为未命中。新增动态规则应归入对应职责，不重复实现整套规则清单。

`withLocalizationTraversalBatch()` 为一次同步观察回调或启动遍历建立实际访问 WeakSet，并复用 `withLocalizationGuardCache()`；嵌套复用，`finally` 丢弃。不可按父子包含关系直接删除后代事件：被 CODE/PRE 等祖先提前裁剪的后代仍可能有独立控件例外。不可跨批缓存节点保护结果，也不可将父节点的 blocked 布尔用于不同十二层相对深度的子节点。回归见 `renderer-guard-performance` 与 `renderer-mutation-performance`，性能证据见 [2.29.0 适配记录](../../../../docs/work/upgrade-2.29.0-2026-11-04.md)。

已核验 2.29.0 安装时另生成 `dist/ag-cn/{main.js,manifest.json,delivery.js}`。`main.js` 在 ready 中等待交付器初始化，`customScheme.js` 复用原单次 scheme 注册数组，`utils.js` 在官方 Hub WebContents 登记后注册同一内容对象。只有该 Hub 主 frame、当前本地语言服务进程与文件哈希、完整精确 `/main.js` GET/script 请求符合时才使用一次性 `ag-cn` 路由；其他网络不重发，第三方 session 不注册。原内嵌组件补丁和时间/计数 helper 保持不变。

`generateJs(nativeFrontendId)` 等到 DOMContentLoaded，只有文档带有成功执行中文源码后设置的精确 `data-ag-cn-native-frontend` 标记时，才不创建汉化 MutationObserver、五个启动定时器和 attachShadow 包装；浏览器通知翻译保留。未知/失败标记继续原完整 DOM 路径。不能只在回调里跳过已汉化节点来代替停止观察，也不能以该标记声称宿主自身不存在 MutationObserver。修改字典或序列化 helper 后需要重新核验/冻结 native manifest 的 helper/output 哈希，不能绕过失配继续安装。

### 架构演化准则（2.26.0+ 至 2.29.0 反思）
- **优先走 Native 前端注入，DOM 监视器仅作跨版本临时兜底**：
  - 会话历史增长时，DOM 监视器全量遍历会带来不可承受的渲染卡顿和白屏闪烁；2.29.0 引入 Native 注入（AST 规则 + helper + 编译期内嵌词典）彻底解决了长会话性能负担。
  - **DOM 监视器下线防回退准则**：DOM 监视器下线暴露出的所有动态文案（斜杠命令描述、子智能体事件流、状态通知、时间戳），必须在 Native 前端注入侧（`lib/frontend-text.js` 的 `__agFrontendText2290` 内部）全量对齐与实现，坚决杜绝 Native 模式与 DOM 模式“两张皮”，确保两轨语义 100% 趋同。
  - **二进制内嵌物理扇区与外层 Native 规则边界**：
    - Windows `language_server.exe` 内嵌 ZIP 压缩扇区物理预算（`main.dataEnd - main.dataStart = 3,302,512 字节`）已达极限（剩余 0 字节）。**严禁修改 `lib/tool-card-headers-2290.js`**，防止超出扇区预算触发预检失败崩溃；
    - 旧版本语言服务的内嵌前端保持冻结。按官方 `main.js` 哈希选择对应的 `lib/frontend-rules-*.json`，只改 Electron 外层 Native 规则与词典 Helper。
  - **后端动态推送数据在 JS 源码中无字面量，必须接入渲染出口调度**：
    - 如 `Skills Used`（概览/侧边栏 Section 标题）与 `Message from Parent Agent`（活动卡片与悬浮气泡）等均由后端 gRPC/WebSocket 数据包动态推送到前端，在 JS 源码中不存在静态字面量；
    - 必须在通用渲染出口（Section 通用渲染器 `nzc`、消息活动通用渲染器 `__agActivity2290Raw` 等）统一接入 `__agFrontendText(...)` 调度，严禁直接裸传或因 `data-ag-localization-skip` 形成两轨双漏的死角。
  - **折叠箭头严禁混入普通英文字母**：折叠箭头必须严格限定为 Unicode 专用符号集（`[>›˅∨\^▼▶▸▾⌄]`），严禁将小写英文字母 `v` 作为箭头简单加入全局正则，防止截断角色名或任务名末尾合法单词。

动态边界回归由 `tests/dynamic-boundaries.test.js` 维护：

- 规范化文本用于识别和词典查找；命令、路径、名称和错误详情从原文提取，保留连续空格、引号及大小写。未识别输入返回未经规范化的原文；共享错误函数的原生通知路径也须验证。
- `time.js` 的 `translateTimeSpan()` 仅在整个时长可解析时返回译文，否则返回 `null`。调用方必须保留整句，不能拼接 `null` 或残余英文；配额复合提示须逐句全部识别后才输出，句号匹配不得切断小数。
- 项目删除与已存在提示的分段规则返回 `null` 表示不属于该上下文；名称节点返回原文表示终止匹配。测试包含命中词典的项目名、完整句、逐节点中间状态及重复观察。
- 任务完成目标解析统一位于 `task-status.js` 的 `translateTaskCompletion()`，供正文与属性调用；浏览器通知复用动态管道。计划任务模型、按钮数量和快捷键仅接受已知结构，未知追加说明保留原文。
- 工具摘要由 `labels.js` 的 `translateToolActivityDescription()` 共用于正文、属性和浏览器通知；完整固定文案归入 `common.04-editor-tools.json`。`Run/Search` 等活动及完成态不能因短句、箭头或句末状态就只替换动词；只有已知完整摘要、已知名词或明确命令/查询标识可译，其余整句回退。`task-activity.js` 保留拆分节点的原文与显示值，描述单独更新为未知值时恢复原前缀；不改图标，不跨越相邻按钮或内容禁区，不重复写入相同值。匹配时可规范化，命令/查询的实际参数必须从原文提取，回归见 `runtime-counterexamples`。
- 插件 `Add/Adding.../Added + 名称` 仅在现有 `Install + 名称` 词条确认目标后翻译状态，原样保留名称。批量添加/移除成功与失败使用当前前端的完整数量模板；译后属性重复观察不得再替换名称。截图活动、未知短句、拆分节点恢复、插件状态及批量结果回归见 `tests/activity-plugin-2240.test.js`。
- 带快捷键的发送、继续、取消、评论、添加终端与排队标签，以及键位在前的三类队列提示，统一复用 `labels.js` 的 `isKeyboardShortcut()`。只识别完整按键组合（回车符号、命名键、修饰键及成对括号），保留原始符号、大小写和空白；数量后缀仅用于 `Skills Used`，不能把普通说明当作快捷键。`KBD` 键帽属于保护区，防止 `Tab` 被设置词条替换。`tests/shortcut-labels.test.js` 验证实际生成脚本的正文/属性、portal/Shadow DOM、拆分键帽、节点复用及反例；截图像素不作为 Unicode 码点的证据。
- 纯文本文件查看器以普通 DIV 展示文件内容，不能只依赖 PRE/CODE 或编辑器类名。`guards.js` 的 `isFileViewerPayload()` 识别英文及已翻译的 File Viewer/Virtual File Viewer 标签，并穿过 Shadow DOM；默认保护查看器正文和属性，以官方 `comment-box`、`comment-card`、行内评论、选择浮层和折叠按钮的结构标识区分 UI 控件。控件复用正常正文/属性翻译管道；`comment-card-text` 和 contenteditable 后代始终保护用户内容，编辑器自身的 placeholder/aria-label 仍可翻译。显式禁译、资源名和用户消息边界优先，不用按钮文字白名单识别控件。回归见 `renderer-safety`，实机证据见 2.23.0 验收记录。
- 同一按钮/链接内的拆分活动仍须合并判断，跨控件保持隔离；带键帽的删除/确认动作先由已有快捷键识别，不能通过跳过所有按钮来避免冲突。回归见 `tests/ui-2250.test.js`。
- 用户消息保持默认禁译；仅在不存在其他禁译边界时遍历以发现官方操作按钮。`data-no-scroll-jump="true"` 加 `copy-user-message-*`，或 `revert-button` 加 `undo-tooltip-*`，共同识别控件；只翻译词典精确命中的 `aria-label`，不改正文、任意属性或 tooltip ID。Shadow DOM 后续属性更新也受同一边界约束，回归见 `tests/ui-2250.test.js`。
- 插件市场完整描述与已知截断描述分别使用精确词条；禁止只匹配前缀便输出固定旧能力列表。

原 `common.json` 和 `page_settings.json` 拆为 11+9 个连续语义分片，连同其他 4 个词典和新增公告分片，共 25 个 JSON。它们不是纯页面隔离；`page_settings.09-service-messages.json` 收录服务端下发的套餐、账号验证和访问权限文案。2.37.0 至 2.40.1 使用旧版清单生成 Native helper 时排除此分片，保持已锁定的脚本哈希。文件改名、词条归类和废弃清理需要单独核对有效键值与顺序，不能因同名或未搜索到原文直接删除，其他跨领域残余应保留，不得顺手重排。

发布或复制源码时必须保留完整 `lib/`、`lib/renderer/` 和 `dicts/` 目录，不能只带 `localization_engine.js` 或漏掉动态分组/词典分片；canonical 加载器会对缺片和旧整文件共存 fail closed。

## 产品公告维护

公告是独立维护类别，但继续复用同一词典和翻译管道，不增加监听器、云端抓取、远程执行或按日期自动删除机制。

| 内容 | 唯一维护位置 |
|---|---|
| 已观察到的完整固定标题、正文及需要精确译文的公告实例 | `dicts/common.12-transitional-notices.json` |
| 含模型、日期、计划等变量的已知句式 | `lib/renderer/dynamic-announcements.js`；保留变量和未知输入回退，静态精确匹配优先 |
| 2.29.0 模型徽标中的公告说明 | `lib/frontend-text.js` 的 `announcement` 入口先精确匹配公告分片，再调用既有公告解析器，由 `frontend-rules-2290.json` 接到实际徽标消费者；未知说明原样保留，不使用通用短词翻译。回归见 `tests/frontend-sidebar-tooltips-2290.test.js` |
| 会话搜索/历史过渡提示的图标拆分文本 | `lib/renderer/text-context.js` 的 `translateConversationSearchNoticeFragment()`；旧结构限定 `role=status` 和已知标题，新组合结构要求完整已知公告上下文，覆盖图标两侧合并句段及独立句点，不把碎片放入全局词典 |
| 公告回归与分片冲突门禁 | `tests/announcements.test.js`；旧版搜索公告的安全边界仍由 `tests/renderer-safety.test.js` 覆盖 |

维护记录（2026-10-11）：

| 公告族 | 来源与当前处理 |
|---|---|
| Gemini 3.6 Flash 上线/体验说明、3.6 与 3.7 Flash 弃用 | 从 `common.10-access-notifications.json` 迁入 4 条，保留原译文；已有动态规则继续服务后续同句式公告 |
| 新模型上线标题、GPT-OSS 移除、Sonnet 5.5 与第三方模型套餐变更 | 从 `page_settings.07-shortcuts-models.json` 迁入 6 条，保留原译文；公告样例和变量回归集中到 `tests/announcements.test.js` |
| `This page is going away soon` | 用户提供的会话历史页面截图；新增标题并兼容原搜索公告碎片。是否由云端下发未独立确认，按界面过渡公告归类 |
| Google3 项目弃用与 CitC 工作区引导 | 既有 `page_workspaces.json` 公告及回归用例；原位纠正 `being deprecated` 的进行时译文，避免静态词条覆盖动态修复 |

迁入条目的依据是既有词典与公告回归样例，归类不表示这些公告当前仍在线。本次没有重新抓取云端公告。`Notice`、`Leaving Soon`、`Dismiss announcement`、`Limited time` 等通用标签、模型选择器提示及会话运行状态保留原位。

新增公告先记录真实原文、来源/观察版本和关联测试，再判断固定文案或变量模板；不要按未来日期或猜测的模型名批量制造词条。新分片禁止与其他词典发生规范化或大小写冲突，迁移还须对照原有效词典确认未改变译文。公告名称中的“临时”不是删除许可：只有官方包与运行路径均证实废弃，且仍支持的版本没有引用时，才清理专属条目及规则；可复用句式和共用标签继续保留。不要整文件删除，必需分片缺失会阻止安装。

动态规则的变量边界：

- 日期只解析已知的英文完整月份 `Month D, YYYY`，覆盖十二个月并校验日数和闰年；不使用宽松 `Date.parse`，不猜测相对日期、时区或其他日期格式。不支持或无效的日期使整句原样保留。
- 模型按已知名称结构识别（Gemini、Claude/Opus/Sonnet/Haiku、GPT-OSS 及 `Model <标识>` 形式）；付费套餐目前识别 Pro、Ultra、Enterprise。只有列表中每项均通过识别，才翻译 `and`、`&` 和逗号分隔，保留名称大小写及标识字符；未知名称保留整句，不按英文词串随意拆分。
- `being deprecated` 译为“正在弃用”，`has/have been deprecated` 译为“已被弃用”。替代引导仅接受已知模型或 CitC 工作区目标，不再只翻译 `Select`/`Use` 而留下英文后半句。
- 上线与下线组合公告必须两句都可完整翻译；任一句的主体、日期或说明未知，整个组合公告原样回退。命中已知公告家族但变量不支持时，返回原文作为终止匹配；正文和属性入口保留输入空白，禁止继续进入其他部分匹配规则。
- 新模型命名或套餐出现时，先取得原文和上下文，再补识别范围及完整生成脚本回归；测试中的未来版本/日期只是变量反例，不是产品可用性声明。

定向验证：`node --test tests/announcements.test.js tests/dictionary-order.test.js tests/renderer-safety.test.js tests/renderer-rule-order.test.js`。生成脚本测试覆盖新旧标题、正文/属性/浏览器通知、日期与标识边界、整句回退、图标节点保留、异步插入、重复处理和用户内容禁区；它不替代安装后的实际 UI 验收。

## 回归测试导航

| 文件 | 关注点 |
|---|---|
| `tests/conversation-status.test.js` | 会话状态、进度、时长和数量等动态文案 |
| `tests/dynamic-acceptance.test.js` | 固定过程场景：节点复用、异步/portal/新 ShadowRoot、拆分计时、未知恢复、禁区及连续浏览器/原生通知；升级执行与证据见 [动态验收清单](dynamic-acceptance.md) |
| `tests/runtime-counterexamples.test.js` | 运行时反例：数量/词形、拆分后缀、已有 ShadowRoot 遍历与观察、文本/属性/浏览器及原生通知、当前前端工具模板 |
| `tests/dynamic-boundaries.test.js` | 动态参数和名称保护、完整时长/配额解析、未知整句回退、插件描述及多入口一致性 |
| `tests/dictionaries-settings.test.js` | 设置、配额、插件、登录和版本新增词条 |
| `tests/announcements.test.js` | 云端/过渡公告、变量句式、分片冲突、图标拆分和异步/重复处理 |
| `tests/dictionary-order.test.js` | 词典分片顺序、规范化覆盖和 canonical 缺片/旧容器拒绝 |
| `tests/renderer-rule-order.test.js` | 生成浏览器脚本的规则优先级、动态分组顺序和原文命中语义 |
| `tests/renderer-safety.test.js` | 用户内容、代码、路径、Shadow DOM 和属性翻译的安全边界 |
| `tests/shortcut-labels.test.js` | 快捷键符号/文字/修饰键矩阵、队列提示完整边界、键帽保护、异步/拆分/属性与未知回退 |
| `tests/installer-governance.test.js` | 词典完整性、注入面、隔离副本、平台完整性和备份约束 |
| `tests/native-context-menu.test.js` | 原生右键菜单复用词典、递归标签、动作保持、未知回退与幂等/插入点拒绝 |
| `tests/native-dialogs-216.test.js` | 官方只读导出与严格模式下的通知显示钩子、退出确认及异步/同步对话框、BrowserWindow 重载、未知文本原样回退与初始化错误日志 |
| `tests/runtime-audit.test.js` / `tests/audit-tool.test.js` | 默认关闭、来源/禁区分类、敏感标识和容量；动态 tooltip 更新、运行时 JSON 闭环、长句/混排、递归/ASAR 和基线 CLI |
| `tests/module-boundaries.test.js` | 模块导入/CWD、CLI 前置拒绝、源码缺失和事务失败边界 |
| `tests/helpers/localization-fixtures.js` | 共享生成脚本、DOM、通知和安装器夹具 |

## 文档与证据记录

- [2.12.2 模块拆分验证记录](../../../../docs/refactor-2.12.2-validation.md)：当前轮次的验证结论与证据边界，不表示发布完成。
- [2026-08-24 历史记录](../../../../docs/work/daily_summary.md)：其中的文件名、词典数量和测试数不属于当前契约。

## 2.x 注入面契约

当前受支持的 2.x ASAR 必须包含以下文件；任一缺失都视为版本结构变化，停止安装并进入升级审计：

| 注入面 | 覆盖内容 | 契约 |
|---|---|---|
| `dist/main.js` | 主进程通知、对话框和单实例逻辑 | 必需；锁定目标必须唯一处于官方或已补丁状态 |
| `dist/preload.js` | 渲染层词典与动态规则 | 必需；注入标记必须单一且可清理 |
| `dist/ipcHandlers.js` | `window:show-context-menu` 原生右键菜单 | 必需；唯一 `buildContextMenuTemplate(items, onSelect)` 中的两处标签接入同一静态词典；递归子菜单自然复用，保留 ID、回调、状态、快捷键和未知标签 |
| `dist/menu.js` | 原生应用菜单 | 必需；菜单插入点必须命中 |
| `dist/tray.js` | 托盘菜单和运行数量 | 必需；静态与动态目标都必须命中或已是幂等结果 |
| `dist/updater.js` | 更新菜单及通知 | 必需；`updateActions` 插入点必须命中 |
| `dist/loadingOverlay.js` | 加载覆盖层 | 必需；原文或已汉化结果必须可识别 |
| `dist/ideInstall/wizardHtml.js` | 不加载主 preload 的独立向导 | 必需；关键语言和标题必须验证 |
| `dist/provisionSplash.js` | Windows WSL 首次配置独立 splash | 条件面：检测到 WSL 结构时必需；标题与 `setStatus` 状态经 `lib/wsl-splash.js` 幂等注入，发行版名保留 |
| `dist/remote/` 的 SSH 显示模块 | 断线独立 HTML、认证窗口及 preload、主进程连接错误、麦克风与 SSH 配置确认弹窗 | 条件面：官方主入口引用 SSH 或存在 remote 目录时检查完整模块集合；逐条精确锚点注入，不修改主机身份、密码、CSP、导航 token 与连接行为 |
| `dist/webviewPopupSecurity.js`、`dist/deviceChooser.js`、`dist/webauthn.js`、`dist/cablev2.js` | 内置浏览器连接安全信息、WebHID/WebUSB/串口设备选择、Passkey 账号与二维码弹窗 | 条件面：文件存在时由 `lib/injections.js` 按唯一锚点幂等注入，锚点漂移时 fail closed；保留证书字段、设备 ID、`origin` 与 `rpId` 原值 |

SSH 远程 Hub 使用主机专属 Electron partition 和自身网络监听，WSL 以独立启动器运行语言服务。本地 Native delivery 的交付范围仅含默认分区内、由本机匹配语言服务提供的 Hub。Windows x64 和 macOS arm64 在 2.33.0、2.34.0、2.35.1、2.35.2 各自版本的官方内嵌前端字节一致，分别共用 `frontend-rules-2330.json`、`frontend-rules-2340.json`、`frontend-rules-2351.json`、`frontend-rules-2352.json`，安装和还原预检分别绑定各自的官方语言服务哈希。其 preload 不生成 DOM 扫描和监视器，Native 交付失败、SSH 或 WSL Hub 仍可加载官方前端，独立 SSH 页面继续通过专用源码注入汉化。较早版本沿用原有 DOM 兼容策略。远程实际连接与 UI 需单独验收。

2.36.0 的 Windows x64 与 macOS arm64 各自绑定官方语言服务并共用 `frontend-rules-2360.json`。2.37.0 的 Windows x64 与 macOS arm64 同样各自绑定官方语言服务并共用 `frontend-rules-2370.json`（含 `tests/native-2370.test.js` 跨版本防回退门禁）。2.38.0 的 Windows x64 与 macOS arm64 同样各自绑定官方语言服务并共用 `frontend-rules-2380.json`（含 `tests/native-2380.test.js` 与 `tests/frontend-2380.test.js` 跨版本防回退与新功能门禁）；ASAR 在原有基础上新增 `dist/tray.js` 的 Computer Use 托盘分组（`withSection`）拦截及条件面 `dist/computer/computerTray.js` 原生通知注入，语言服务新增第 8 条并列子智能体 `Role` 提示词模板（`SUBAGENT_SIBLING_ROLE_DESCRIPTION`）。2.39.0 的 Windows x64 与 macOS arm64 同样各自绑定官方语言服务并共用 `frontend-rules-2390.json`（含 `tests/native-2390.test.js` 与 `tests/frontend-2390.test.js` 跨版本防回退、枚举宿主 `M.CortexStepStatus`/`I.SlashCommandType` 及新功能门禁）；`dist/tray.js` 将运行数量抽离为 `formatRunningAgentsLabel(count)`，`lib/injections.js` 同步兼容新旧两种托盘数量形态；Windows 2.39.0 安装包与应用 EXE 的 Google LLC Authenticode 签名均为 `Valid`。2.40.0 的 Windows x64 与 macOS arm64 同样各自绑定官方语言服务并共用 `frontend-rules-2400.json`（含 `tests/native-2400.test.js` 与 `tests/frontend-2400.test.js` 跨版本防回退、枚举宿主迁移 `L.CortexStepStatus`/`H.SlashCommandType` 及新功能门禁）；`dist/languageServer.js` 将本地 Hub 前端从 `https://127.0.0.1:<port>` 迁移至 `http://127.0.0.1:<port>`（保留临时 HTTPS 端口仅供主进程 CUA），`lib/frontend-delivery.js` 同步支持 `http:` 与 `https:` 本地回环 `/main.js` 交付；ASAR 将加载页与 SSH 断线页的窗口控制按钮抽离至共享模块 `dist/customWindowControls.js`（`WINDOW_CONTROL_LABELS`），`lib/injections.js` 同步幂等汉化；`dist/remote/disconnectedPage.js` 将正文按钮表更名为 `BODY_BUTTON_LABELS`，`dist/remote/remoteManager.js` 移除 `restartSheet` 弹窗改为直接重启旧服务器并新增 `SERVER_TOO_OLD` 提示，`lib/remote-ssh.js` 兼容新旧形态。2.40.1 仅在 Go 后端修复问题并将 `app.asar` 中 `package.json` 版本号更新为 `2.40.1`，其 Windows x64 与 macOS arm64 内嵌 `main.js` 与 2.40.0 逐字节一致（`a6b3efbc...`），直接复用 `frontend-rules-2400.json`，安装/还原预检分别绑定 2.40.1 双平台官方语言服务 SHA-256。Windows 官方安装包与其中的应用 EXE 分别采集 Authenticode 状态，2.36.0 / 2.37.0 的应用 EXE 以官方包内的 `NotSigned` 为基线，2.38.0 / 2.39.0 应用 EXE 恢复 Google LLC 有效签名（`Valid`），还原后恢复为 `Valid`。

会话标题、子智能体角色名、工具摘要、实时焦点（`update_focus`）、步骤标题（`update_steps`）与浏览器浮层意图（`intention`）补丁属于平台条件面：Windows 修改 `language_server.exe`，macOS 修改 `language_server` 后必须 ad-hoc 重签该二进制（保留 `allow-jit`），再重签外层 `.app`。`lib/title-prompt.js` 逐一匹配旧文本模板、附件/图片模板、`Role` 参数说明、2.38.0+ 新增并列子智能体 `Role` 参数说明（`SUBAGENT_SIBLING_ROLE_DESCRIPTION`）、通用工具摘要说明、命令专用 `toolSummary` 参数说明，以及 2.36.0+ 新增的 `update_focus`、`update_steps` 运行时 struct tag 与浏览器浮层 `intention` 说明（共 8 处运行态目标）。标题必须至少存在一种已知模板，每种最多一份，所有标题生成器前缀必须对应已知模板；2.22.0 五处运行时目标均独立唯一，macOS/Windows 2.23.0 移除旧文本标题模板，余下四处独立唯一。旧模板继续保留用于此前版本兼容。此前版本的命令摘要说明还出现在转义的 Go 类型符号中，因此以完整未转义字段标签定位实际参数说明，保留类型符号；2.35.1 起 `run_command` 改用动态 schema，无 `COMMAND_TOOL_SUMMARY_FIELD` 字面量而以独立唯一存在的 `COMMAND_TOOL_SUMMARY_DESCRIPTION` 精确命中（仅在字段前缀为 0 份时允许）。`Role` 是可见角色名称，`TypeName` 和内部 `Name` 仍是调用标识，不修改。每份模板独立等长替换，重复或未知同族模板拒绝修改。Windows 重装可升级部分模板补丁，但补全后必须与官方备份生成的完整补丁逐字节一致。默认哈希策略为**安装时自举**：体积与全部已知英文模板结构门禁通过后写入 `.bak` + `.meta.json` 锁定本机官方哈希；内置 SHA-256 白名单保留作审计与 `--strict-language-server-hash` 强制模式。已本地化无备份或备份/meta 不一致时 fail closed。安装顺序为「显示文案提示词补丁 → 外层重签」。

## 运行态与隔离副本

- 真实安装或还原会影响本机应用文件并可能结束 Antigravity 进程，必须由当前请求明确授权。
- 临时复制、离线打包和 Candidate 验证使用 `--install-dir <副本目录> --isolated-copy`。副本的 `resources` 目录还必须由调用者创建空标记文件 `.antigravity-localization-isolated-copy`；缺少手动路径或标记时拒绝运行。
- 隔离模式在安装、失败回滚和还原全过程都跳过进程终止。它只能证明副本生命周期和产物，不能替代本机真实安装、启动、UI、签名或还原验收。
- 任何脚本不得通过进程名模糊匹配结束 `Antigravity IDE`、`Antigravity Tools` 或当前汉化脚本自身。

## 改动路由

| 任务 | 首选位置 |
|---|---|
| 稳定完整可见文案 | 最贴近页面的 `dicts/*.json` + 定向测试 |
| 含变量或未知回退 | `lib/renderer/` 对应窄规则与匹配入口 + 生成脚本测试 |
| 主进程/浏览器共用错误链 | `lib/composite-errors.js` + 两类通知测试 |
| 原生菜单、托盘、通知、向导 | `lib/injections.js` 对应 bundle 注入段 + 插入点与幂等测试 |
| 安装、备份、签名、完整性、回滚 | `localization_engine.js` 事务与对应平台模块 + 失败路径测试 + 平台证据 |
| 版本结构变化 | 更新本地图和 `upgrade-checklist.md`，再更新实现 |
| 全仓授权或发布边界变化 | 根 `AGENTS.md` |

## 何时再增加下层 AGENTS.md

只有出现独立子系统才下沉，例如平台目录拥有独立入口和验证命令、生成代码目录需要特殊只读规则，或某子目录有不同的安全/发布责任。下层文件只声明作用域差异、权威入口和局部门禁；仍由根规则提供授权、证据与 Git 边界。普通 `dicts/` 分类和单个测试目录不满足下沉条件。
