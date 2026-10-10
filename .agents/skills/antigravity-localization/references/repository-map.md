# Antigravity 汉化仓库地图

本文件记录易随实现演进的代码分布和契约。根 `AGENTS.md` 只保留全仓稳定规则；具体任务先由 `SKILL.md` 路由，再按需读取本文件或升级清单。

## 入口与唯一真相源

| 路径 | 职责 | 修改时的最低验证 |
|---|---|---|
| `localization_engine.js` | 2.x CLI、隔离模式检查、安装/还原/回滚事务；被 require 时不执行 CLI，帮助和未知参数在安装目录探测前结束；1.x 目录明确拒绝 | 语法、全量测试、JSON 解析；生命周期改动再做目标平台 Candidate/真实验收 |
| `lib/dictionary.js` / `lib/composite-errors.js` | 词典加载与主进程/渲染层共用错误翻译 | 有序有效词典、技术标识与未知回退 |
| `lib/runtime-labels.js` | 主进程/渲染层共同序列化的数量、活动和已知工具模板；显式单复数与时态词形 | 数字、词边界、重复数量、变量原样保持和全部入口 |
| `lib/runtime-audit.js` / `lib/audit.js` | 默认关闭的本地漏译收集；官方 ASAR、递归 bundle/缓存目录和运行时 JSON 的候选审计、基线对比 | 开关、禁区/敏感标识、上限、真实生成脚本、混排复核、ASAR sidecar 完整性 |
| `lib/renderer.js` / `lib/renderer/*.js` | `renderer.js` 按显式清单组装浏览器源码并生成一个自包含 IIFE；动态规则实现位于分片文件 | 生成产物语法、DOM 行为、优先级与单一监听器 |
| `lib/injections.js` / `lib/constants.js` / `lib/wsl-splash.js` | 八个常驻 ASAR 注入面、条件面 `dist/provisionSplash.js`、清理函数、标记与必需目标 | 插入点、幂等与 ASAR 产物 |
| `lib/io.js` / `lib/processes.js` | 命令参数、文件重试、进程识别与安装目录探测 | 失败路径、隔离副本不终止进程 |
| `lib/integrity.js` / `lib/title-prompt.js` | ASAR/EXE 完整性与签名、平台会话标题补丁（Windows EXE / macOS 重签）及官方备份 | 平台生命周期与恢复哈希 |
| `dicts/*.json` | 23 个按文件名顺序加载的静态词典文件；`common.01-*` 至 `common.11-*` 和 `page_settings.01-*` 至 `page_settings.08-*` 为连续语义分片 | JSON 解析、分片完整性、对应词条回归、全量测试 |
| `tests/*.test.js` / `tests/helpers/` | 按领域分组的回归与共享 DOM 夹具，直接调用模块 API | `node --test` |
| `双击安装中文汉化.*` / `双击卸载还原官方英文.*` | 用户可见入口与参数转发 | 对应平台脚本解析、编码和真实入口验证 |
| `README*.md` | 用户安装、还原和版本说明 | 与当前受支持版本和脚本行为核对 |
| `.agents/skills/antigravity-localization/` | AI 任务路由、升级清单和本仓库地图 | Skill 校验、链接和重复规则检查 |

官方未汉化安装包及实际 UI 始终是版本事实来源。仓库中的备份、临时目录、旧标签和截图只能提供辅助证据。

## 核心引擎职责

- `lib/dictionary.js` 的 `loadDictionaryFromDir()` / `loadDictionary()`：按文件名排序加载 JSON，按原有规范化规则合并，后加载的同键译文覆盖前者。canonical `loadDictionary()` 要求 23 个清单文件全部存在；缺片或旧 `common.json`、`page_settings.json` 与新分片共存时失败闭锁。通用 `loadDictionaryFromDir()` 仍可用于任意测试目录。目录缺失、空目录、文件不可读或 JSON 非对象时也失败闭锁。词典路径相对模块定位，不依赖当前工作目录。
- `lib/renderer.js` 的 `generateJs()`：按显式清单读取 `lib/renderer/*.js`，统一换行并注入词典和共享错误函数，生成一个共同作用域的浏览器 IIFE。清单只负责源码拼接顺序；源码文件不单独 require，也不分别注册监听器，交付时必须保留完整 `lib/` 目录。
- `lib/injections.js` 的 `clean*()` / `inject2xBundles()`：移除旧标记并幂等重建；只处理解包目录，返回结果由安装事务入口决定是否继续打包。目标文件或稳定插入点改变时停止 Candidate，不降级成“成功但少一块”。
- `lib/processes.js` 的 `closeAntigravityProcesses()`：仅用于真实安装/还原，按参数数组查询和终止目标进程，并在写文件前复核退出结果。macOS 必须排除 `Antigravity IDE` 和 `Antigravity Tools`。
- `install20()` / `restore20()` / `rollbackFailed20()`：统一维护备份、ASAR、Windows `ElectronAsar`、macOS 重签名和平台会话标题补丁的事务边界。
- 不再提供 1.x 安装／还原入口。安装要求存在 `app.asar`；使用 `--huifu` 时，主 ASAR 缺失但有有效官方 `app.asar.bak` 仍可进入 2.x 还原事务，否则在结束进程或写文件前拒绝。

## 渲染规则导航

`lib/renderer.js` 中的清单保存组装顺序；`translate-node.js` 与 `attributes.js` 保存各自原有匹配优先级。新增规则先找对应职责，不按页面新增独立观察器。

| 浏览器源文件 | 职责 |
|---|---|
| `bootstrap.js` | 词典映射、已翻译节点记录、浏览器通知动态管道、基础规范化与漏译调试入口 |
| `time.js` / `task-status.js` | 时长与定时器、任务/子智能体状态、键值状态和进度比例 |
| `text-context.js` / `settings.js` | 拆分文本与选择器上下文、设置覆盖说明、删除项目确认 |
| `task-activity.js` / `labels.js` | 相邻节点判断、任务活动与思考时长、数量/动作/快捷键标签 |
| `dynamic-quota-settings.js` | 配额刷新、会话更新和权限设置等动态句式 |
| `dynamic-counts-time.js` | 数量、时长、进度和状态键值等动态句式 |
| `dynamic-activity-errors.js` | 活动动词、操作详情和错误动态句式。活动动词规则只覆盖短活动行；详情未命中词典的长英文句必须原样回退，避免中英混排。错误前缀同族（`Failed to …` / `Attachment error:` / `MCP error:`）应成组维护 |
| `dynamic-announcements.js` | 服务端动态下发通知、模型弃用/下线公告、新特性与订阅计划开放等动态句式 |
| `guards.js` | 用户内容、代码、路径、资源名和 Shadow DOM 禁区 |
| `attributes.js` | 属性文案、快捷选择器元素与白名单；tooltip 文本和按钮 input 标签，保留 tooltip ID/定位/事件数据及普通 input value |
| `translate-node.js` | DOM 遍历与有序文本匹配链，避免分组时重排规则 |
| `observer.js` | 统一 MutationObserver、Shadow DOM 接入和启动时机；回调内过滤属性名，覆盖自定义 tooltip 文本后缀 |

`lib/renderer/translate-node.js` 的 `translateDynamicText()` 按 `announcement → quota → count → runtime-labels → activity-error` 顺序调用动态规则；`runtime-labels` 同时序列化到原生通知与对话框，属性未命中时也复用动态管道。`lib/renderer.js` 的清单只负责源码拼接顺序。规则返回 `null` 表示未命中；非 `null` 即表示已命中，即使结果与原文相同。调用方必须按 `!== null` 判断匹配，不能用 `!== originalVal` 把“原文也算命中”的结果误判为未命中。新增动态规则应归入对应职责，不重复实现整套规则清单。

本轮将原 `common.json` 和 `page_settings.json` 保留为有效词典顺序的 11+8 个连续语义分片，连同其他 4 个词典文件共 23 个 JSON。它们是连续语义块，不是纯页面隔离；文件改名、词条归类和废弃清理需要单独核对有效键值与顺序，不能因同名或未搜索到原文直接删除，跨领域残余应保留，不得为分类重排词条。

发布或复制源码时必须保留完整 `lib/`、`lib/renderer/` 和 `dicts/` 目录，不能只带 `localization_engine.js` 或漏掉动态分组/词典分片；canonical 加载器会对缺片和旧整文件共存 fail closed。

## 回归测试导航

| 文件 | 关注点 |
|---|---|
| `tests/conversation-status.test.js` | 会话状态、进度、时长和数量等动态文案 |
| `tests/runtime-counterexamples.test.js` | 运行时反例：数量/词形、拆分后缀、已有 ShadowRoot 遍历与观察、文本/属性/浏览器及原生通知、当前前端工具模板 |
| `tests/dictionaries-settings.test.js` | 设置、配额、插件、登录和版本新增词条 |
| `tests/dictionary-order.test.js` | 词典分片顺序、规范化覆盖和 canonical 缺片/旧容器拒绝 |
| `tests/renderer-rule-order.test.js` | 生成浏览器脚本的规则优先级、动态分组顺序和原文命中语义 |
| `tests/renderer-safety.test.js` | 用户内容、代码、路径、Shadow DOM 和属性翻译的安全边界 |
| `tests/installer-governance.test.js` | 词典完整性、注入面、隔离副本、平台完整性和备份约束 |
| `tests/native-context-menu.test.js` | 原生右键菜单复用词典、递归标签、动作保持、未知回退与幂等/插入点拒绝 |
| `tests/native-dialogs-216.test.js` | 官方严格模式下通知继承、异步/同步对话框及 BrowserWindow 重载、未知文本原样回退与主进程收集 |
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

会话标题、子智能体角色名与工具摘要补丁属于平台条件面：Windows 修改 `language_server.exe`，macOS 修改 `language_server` 后必须 ad-hoc 重签该二进制（保留 `allow-jit`），再重签外层 `.app`。`lib/title-prompt.js` 逐一匹配旧文本模板、可选附件/图片模板、`Role` 参数说明、通用工具摘要说明及命令专用 `toolSummary` 参数说明；当前 2.22.0 五处运行时目标均独立唯一。命令摘要说明还出现在转义的 Go 类型符号中，因此以完整未转义字段标签定位实际参数说明，保留类型符号。`Role` 是可见角色名称，`TypeName` 和内部 `Name` 仍是调用标识，不修改。每份模板独立等长替换，重复或未知同族模板拒绝修改。Windows 重装可升级部分模板补丁，但补全后必须与官方备份生成的完整补丁逐字节一致。默认哈希策略为**安装时自举**：体积与全部已知英文模板结构门禁通过后写入 `.bak` + `.meta.json` 锁定本机官方哈希；内置 SHA-256 白名单保留作审计与 `--strict-language-server-hash` 强制模式。已本地化无备份或备份/meta 不一致时 fail closed。安装顺序为「显示文案提示词补丁 → 外层重签」。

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
