# Antigravity 2.x 简体中文汉化补丁

面向 Windows 与 macOS 的 Antigravity 2.x 社区简体中文汉化项目。项目通过修改本机安装目录中的 Electron `app.asar` 注入翻译能力，不分发 Google 官方程序、修改后的应用包或可执行文件。

> [!IMPORTANT]
> 本项目是非官方社区补丁，与 Google 没有隶属或背书关系。汉化只处理用户界面文案，用户消息、代码、终端输出和技术标识默认保持原样。

## 当前版本（v2.36.0）

支持 Antigravity 2.36.0 的 macOS arm64 和 Windows x64，两端使用同一份 Native 前端规则，各自绑定官方语言服务。覆盖最大化侧面板的浮动输入框、插件禁用提示、云自动化授权、模型说明与更新提示。包内按条件显示的动态、聊天及凭据入口也纳入了源码审计。[macOS 验收记录](docs/work/upgrade-2.36.0-macos-2026-11-28.md) · [Windows 验收记录](docs/work/upgrade-2.36.0-windows-2026-11-28.md)

## v2.35.2 发布记录

v2.35.2 支持 Antigravity 2.35.2 的 macOS arm64 与 Windows x64 Native 注入，并补齐账号验证页和 Ultra 套餐说明。[2.35.2 适配与验收记录](docs/work/upgrade-2.35.2-2026-11-27.md)

| 项目 | 状态 |
|---|---|
| 发布标签 | `v2.35.2` |
| 适配目标版本 | Windows x64 2.35.2、macOS arm64 2.35.2，保留较早构建的既有支持 |
| 安装与还原 | 两端共用 Native 前端规则，各自校验官方语言服务。Windows 更新应用 ASAR 的完整性哈希并保留同一资源中的第二条官方记录 |
| 发布分支 | `main`；`dev` 保留开发提交 |
| 本轮验证 | Mac 和 Parallels Windows 的隔离副本均通过 Native 冷启动、重装和还原。账号验证与 Ultra 套餐说明通过官方源码的受控验证 |
| 发布语言 | 简体中文 |
| 支持平台 | Windows、macOS |
| 运行要求 | Node.js；解包/打包 ASAR 为内置纯 Node 实现，无需联网。Windows 完整性写入优先使用仓库内 `vendor/resedit`，缺失时才回退 npm 安装 |
| 静态词典（当前源码） | 24 个有序 JSON 文件 |
| 自动回归 | `node --test`，可通过 `AG_FRONTEND_2352_SOURCE` 指定 2.35.2 官方内嵌前端，并使用对应的平台官方二进制夹具 |

本项目以当前官方版本、真实安装包和实际界面为准，不用词典总数代替真实覆盖率，也不承诺每个实验功能、低频错误或延迟加载界面绝对没有英文残留。

2.35.2 本地 Hub 使用 Native 前端。交付失败时及 SSH、WSL 远程 Hub 可能显示官方英文，独立 SSH 对话框仍通过专用源码注入汉化。

## v2.35.1 发布记录

v2.35.1 适配收件箱、内联权限卡片、听写语言多选、编排器模型选择、插件权限、自定义智能体和相关提示，并适配语言服务的四处提示词等长补丁。[2.35.1 适配与验收记录](docs/work/upgrade-2.35.1-2026-11-25.md)

## v2.34.0 发布记录（上一版）

v2.34.0 适配新版侧边栏、输入框、权限卡片、登录页和 macOS 桌面控制浮层。[2.34.0 适配与分平台验收](docs/work/upgrade-2.34.0-2026-11-22.md)

## v2.32.1 适配状态

Windows 最新适配与独立证据见 [2.32.1 接续记录](docs/work/upgrade-2.32.1-windows-2026-11-15.md)。Mac 仍为已验证的 2.32.0，不宣称 Mac 2.32.1 已支持。

- 依据官方包迁移 Native 规则，保留搜索、设置、快捷键、反馈及模型的原始身份和回调；同步订阅、计划任务、目录/工作区标题及关闭辅助标签修正。
- 新增 SSH 断线页、认证提示及连接诊断的条件注入，保留密码、主机、错误码、CSP 和原始挑战消息。没有实际连接的远程功能仍列为未测。
- 核验并绑定 macOS 语言服务，保留四段等长提示词补丁及官方备份；五份支持版本的 Native 清单均重新核验 helper/output 哈希，冻结的 Windows 内嵌组件补丁未改。
- 完整验证与实际 UI 范围见 [macOS 2.32.0 适配记录](docs/work/upgrade-2.32.0-2026-11-15.md)、[Windows 2.32.1 适配记录](docs/work/upgrade-2.32.1-windows-2026-11-15.md)和[关闭辅助标签复验记录](docs/work/close-label-2026-11-15.md)。

## v2.31.2 适配状态

- **Windows Native 加载前汉化**：2.31.2 与 2.31.0 的官方前端 bundle 字节一致，两版使用相同的替换规则。2.31.2 已加入运行时白名单，实际冷启动已确认加载中文前端并停用汉化 DOM 监视。
- **语言服务与完整性同步**：绑定 2.31.2 官方语言服务白名单（SHA-256: `e40f0447...`）与 CodeView RSDS 构建指纹，完成 ASAR 完整性同步验证。
- **模型提示与计划任务**：补齐 Gemini 4 Hydrogen 订阅资格提示、新建计划任务表单、本地运行说明、模型档位和时间选择器。模型名、模型 ID、时间值和时区保持原样。

## v2.31.0 适配状态

- **适配 Antigravity 2.31.0 Windows Native 加载前汉化**：生成针对 2.31.0 官方前端 bundle（`00c7aa77...`）的 3096 条 Native 规则清单（`lib/frontend-rules-2310.json`），实现零延迟、零闪烁与长会话零 DOM 监视开销。
- **全面解决最新 UI 漏译**：
  - **模型选择器气泡**：拦截 `s1`（`tagDescription`、`tagTitle`）与 `gnc`（`modelWarning`）裸传出口并接入 Native 调度，补齐 `Gemini 4 Carbon` 家族订阅及可用性文案；
  - **Git 筛选栏**：补齐 `No Results`（无结果）汉化；
  - **会话卡片**：补齐 `Outside of Project`（项目外部）汉化；
  - **定时任务触发器**：补齐 `Custom…`（自定义…）与 `Every weekday`（每个工作日）汉化；
  - **插件市场货架解锁**：补齐 Gmail、Arize AX、Granola、invideo、Neo4j、Spacefast 6 款新插件信息，消除防御性回退，解锁 `More Plugins` 货架整组汉化。
- **会话标题提示词升级**：适配官方合并后的 624 字节单模板，保持等长替换与缩写规则一致。
- **471 项单元测试与隔离演练全绿**：全量单元测试 100% 通过；在隔离 Candidate 目录下完成初始安装、重复安装幂等性及官方还原比对（三件核心文件字节级完全一致）。

## v2.29.0 适配状态

- **确立“优先走 Native，DOM 做跨版本临时兜底”的双轨协同架构**：日常与生产环境采用 Native 加载前注入（AST 偏移替换 + 运行时 Helper + 内嵌词典），长历史会话中零运行时 DOM 监视开销，彻底杜绝重绘闪烁与前端卡顿崩溃。
- **通用组件渲染出口接入调度**：彻底根治后端 gRPC/WebSocket 动态推送文案（在 JS 源码中无字面量），在 Section 概览通用渲染器（`nzc`）与活动消息卡片渲染器（`__agActivity2290Raw`）统一接入 `__agFrontendText2290` 调度，完美汉化 `Skills Used`（已使用技能）、`Message from Parent Agent`（来自主智能体的消息）、`Message from Subagent`（来自子智能体的消息）及其悬浮 Tooltip。
- **项目选择器远程菜单汉化**：完整适配项目选择器下拉菜单及远程项目弹层，覆盖 `Remote`（远程）、`New Remote Project`（新建远程项目）、`GitHub Repositories`（GitHub 仓库）、`Connect GitHub`（连接 GitHub）、`Loading Repositories…`（正在加载仓库…）、`Remote Projects`（远程项目）与搜索占位符 `Search Remote…`（搜索远程…），并优化未匹配提示为“未找到 [项目类型]”。
- **全链路语音聊天（Voice Chat）控制栏汉化**：覆盖麦克风与 AI 语音静音按钮及其快捷键悬浮提示（`麦克风静音 (\M)`、`静音 Antigravity (\⇧M)`）、展开/最小化、正在聆听与结束对话。
- **Windows 与 macOS 双平台安装管线严密守卫**：
  - 测定并锁定 Windows `language_server.exe` 内嵌压缩扇区 0 字节剩余物理极限（3,302,512 字节），严格冻结底层物理基准，所有 UI 规则统一维护在外层 Native 规则清单，杜绝扇区溢出；
  - 完善 macOS 2.29.0 原生前端挂载与 Mach-O 二进制重签名流程，保证已签名应用的稳定启动与安全更新。
- **460 项自动化回归测试 100% 通过**：涵盖静态词典、动态组合、双轨一致性、极端边界与端到端真实业务流。

## v2.28.2 适配状态

开发分支新增 Windows 工具卡片适配。对已核实的 2.28.2 x64 语言服务，安装时翻译前端组件的动作、状态和提示，区分同名的命令、文件及工具输出。未匹配的其他 Windows 版本沿用 DOM 翻译。范围和验证方法见[工具卡片适配记录](docs/tool-card-2282-coverage.md)。

- 适配 2.28.2 模型用量浮层：补齐 `Usage`（用量）大标题、`5h limit` 与动态 `Nh limit`（N 小时限额）、`N% left`（剩余 N%）动态进度与时间重置规则。
- 补齐个性化市场（Marketplace）全套分类与第三方热门插件说明：覆盖设计、效率、云托管、开发者工具与商业五大分类，完整汉化 Canva、Figma、Notion、Linear、Dropbox、Vercel、Netlify、Railway、Auth0、Databricks、Stripe 等 26 个主流插件的完整与截断介绍文案及免责声明。
- 深度挖掘本地 V8 运行时缓存与前端包：补齐工作区向导与状态（`Workspace Creation`、`Workspace CL Status`）、技能路径拆分描述及插件加载失败提示。
- 补齐认证方式（`Basic auth`）及 Google Chat 外部集成配置（`Setup Jetski Chat`）。
- 245 项自动化回归测试全部通过。

## v2.28.0 适配状态（历史）

- 适配 2.28.0 工作区与环境切换器：将 `Local Checkout` 优雅本地化为“本地工作区”，与“新建工作树”和“新建工作区”对仗工整。
- 补齐常规设置中的“内置浏览器”（Built-in Browser）选项、链接打开方式说明、侧边栏预览及浏览器子智能体文案。
- 补齐快捷键面板完整交互：搜索框占位符、`Reopen Closed Tab`、会话上移/下移、增删改重置快捷键及浏览器保留按键提示。
- 补齐辅助面板与概览分栏：全功能搜索占位符（支持 commands）、后台命令（Background Commands）及其折叠/展开操作、会话截图与网站信息按钮。
- 挖掘并补齐 2.28.0 新增特性：Live Chat 实时语音通话全套文案（音色、音量、进行状态）、内置浏览器网站安全证书详情与检验、远程智能体数据清理与二次确认弹窗、动态上传与 20MB 文件大小限制。
- 241 项自动化回归测试全部通过。

## v2.26.0 适配状态（历史）

- 适配 2.26.0 新引入模型选择器：通过 DOM 上下文区分按钮动作 `+ 新建` 与模型/徽章胶囊 `新`，消除语义生硬。
- 补齐 Gemini 4 Argon 每周限额、剩余配额、Pro/Ultra 订阅赠送池提示，以及超高（Extra）、最高（Max）推理档位与二级上下文窗口子菜单文案。
- 补齐动态快捷键规则（如 `Select model with <shortcut>`）与 `Child Subagents (<count>)` 标题分片汉化。
- 补齐截图中露点的“提供反馈”（Give Feedback）、轨迹 ID 提示步骤及多处界面动作标签；移除伪阳性控制台词条与冗余重复键。
- 238 项自动化回归测试全部通过。

## v2.25.0 适配状态（历史）

- 核验 macOS 2.25.0 官方包、Google 签名及八个必需注入面；同步版本号和官方 `@connectrpc/connect-node` 依赖版本元数据。
- 补齐通知声音、概览、MCP 菜单、插件市场、长上下文、模型公告和快捷键文案；新增插件包标题、令牌显隐、浏览器日志说明与内容搜索标签。
- 修复按钮/链接内拆分工具活动的中英混排，未知描述完整回退；删除确认保留回车键帽。
- 修复用户消息旁复制、撤销按钮的无障碍标签，仅处理官方控件的精确词条，继续保护消息正文、代码、输入区和显式禁译区。
- macOS 隔离安装、重复安装、官方还原、签名失败回滚及本机安装/还原/重装已通过。UI 为定向抽检，Windows、本轮新任务全流程和实际系统通知仍未验收。
- 详细证据与范围见 [2.25.0 适配记录](docs/work/upgrade-2.25.0-2026-10-21.md)。

## v2.24.0 适配状态（历史）

- 适配 Antigravity 2.24.0 官方版本（核验 Windows 与 macOS 官方包，元数据与必需注入面兼容）。
- 补齐 2.24.0 新增文案与界面漏译：补齐“排序项目”“排序工作区”“自动置顶”、Gemini 4 Argon 公告、`Full View`（完整视图）、`Drag to select a region to comment`（拖拽以选择要评论的区域）及报告发送动作等。
- 加固工具活动行反混排铁律门禁：严格禁止输出“中文动词 + 英文 details”的半截混排，对未汉化的任意未知英文短语保持英文原样回退；通过前置模式扩展支持高频通用活动整句纯中文翻译，保留合法命令与搜索 Query Payload。
- 修复任务与子智能体卡片状态（`Running`）与时间戳（如 `Updated 18:43`）错分导致的状态漏译。
- 全仓 229 项回归测试全部通过。`v2.24.0` 注释标签指向 `main` 发布合并提交，开发提交保留在 `dev`。
- 详细证据见 [2.24.0 适配记录](docs/work/upgrade-2.24.0-2026-10-16.md)。

## v2.23.1 适配状态

- 适配 Antigravity 2.23.1 界面。
- 补齐插件列表空状态（`No plugins available`）、全局跨维度搜索占位符（`Search tabs, files, plugins, subagents, artifacts, tasks...`）、辅助面板分栏管理（`Customize Sections`）。
- 细化文件查看器 Payload 边界判定，允许非代码行操作控件（如空状态居中按钮 `Open File`）正常翻译，同时严格保护代码行内容。
- 扩充动态快捷键解析动作列表，支持新建标签页按钮及快捷键（`New Tab ⌘T` / `(Ctrl+T)`）。
- 全仓 218 项回归测试全部通过。`v2.23.1` 注释标签指向 `main` 发布合并提交，开发提交保留在 `dev`。

## v2.23.0 适配状态

- 核验 macOS arm64 与 Windows x64 官方 2.23.0 安装包。两平台官方未汉化 `app.asar` 哈希一致（`4e990936…`），与 2.22.0 相比仅版本元数据变化，八个必需注入面及 Windows 条件面 `provisionSplash.js` 保持一致。
- 语言服务只保留附件版标题模板；门禁兼容已知标题模板中的至少一种，同时继续拒绝重复或未知同族模板。默认安装在官方结构门禁通过后通过 `.bak` 与 `.meta.json` 自举锁定本机 SHA-256，不要求每版新增内置哈希。macOS（`c1dd0c99…`）与 Windows（`ecc463b4…`）哈希条目用于可选的 `--strict-language-server-hash` 模式。
- 补齐权限预设、侧栏排序与已读菜单、评论和子智能体控件文案。文件查看器以官方控件结构区分 UI 和正文，保留文件内容、用户评论、命令与角色名原始空白，评论编辑器复用正常翻译管道。
- 全仓 217 项子测试回归、两平台严格哈希隔离安装、重复安装幂等、完整性回读、官方文件哈希还原及模拟签名失败回滚通过。macOS 与 Windows 本机均已升级为 2.23.0 汉化版；macOS 完成真实还原与最终重装，设置、权限菜单、两题问卷、工具活动和文件内容保护部分 UI 复验通过；Windows 完成真实安装、二次重装与侧栏排序/已读菜单用户确认。系统通知及低频错误未验证。
- 详细证据见 [2.23.0 本地适配记录](docs/work/upgrade-2.23.0-2026-10-13.md)。`v2.23.0` 注释标签指向 `main` 的发布合并提交，开发提交保留在 `dev`。

## v2.22.0 适配状态

- 核验 Windows 官方 2.22.0 安装包，并补入语言服务严格哈希白名单；官方应用 bundle 与 2.21.1 一致，现有八个必需注入面、WSL 条件 splash 和 `getPathForFile` 接口保持有效。
- 新版本重载后生成约 7.6 MB 的主前端缓存；对照基线补充 44 条固定文案，以及附件数量和“全部发送”两类动态文案，覆盖排队消息、评论/差异面板、系统提示和个性化标签；未知重试格式保持原文回退。
- 149 项回归、最终副本重复安装字节一致、完整性独立回读、官方还原和失败回滚均通过。缓存候选中的技术标识、日志和动态片段不等同于漏译数。
- 本机完整备份后升级为 2.22.0；真实汉化安装、官方三类文件完整哈希还原通过，最终补译已重装并验证实际 ASAR 包含当前完整生成脚本。用户确认窗口正常、设置可打开、重载后界面正常；最终补译重启后的主窗口和进程响应已核对，新增文案逐项 UI 抽检及稳定冷启动测试未完成，macOS 2.22.0 未验收。
- 详细证据见 [2.22.0 验收记录](docs/work/upgrade-2.22.0-2026-10-10.md)。开发提交保留在 `dev`，`v2.22.0` 注释标签指向 `main` 的发布合并提交；发行页和附件由维护者另行发布。

## v2.21.1 适配状态

- 核验 Windows 官方 2.21.1 安装包，补入语言服务严格哈希白名单；现有八个必需注入面、WSL 条件 splash 和 `getPathForFile` 接口保持有效。
- 修复实际出现的“跨会话搜索”公告中英混排；拆分句子仅在该公告的状态区域内汉化，保留图标和用户内容边界。
- 2026-10-09 补齐 `5m ago` 同组相对时间、让智能体创建插件按钮和 MCP 删除确认正文；确认正文保留服务器名称及加粗节点。这批增量通过 147 项回归，尚未重新安装汉化与实际 UI 复验。
- 隔离安装、幂等、失败回滚、真实安装与官方还原哈希通过，最终重装汉化。实际 UI 确认应用版本 2.21.1，抽检公告、设置、个性化及原生文件菜单；官方还原版和汉化版均出现启动加载失败，重载后恢复，稳定冷启动未通过。
- 详细证据和未测试项见 [2.21.1 验收记录](docs/work/upgrade-2.21.1-2026-10-08.md)。`v2.21.1` 注释标签指向 `main` 的发布合并提交，开发提交保留在 `dev`。

## v2.21.0 历史适配状态

- 补齐设置、个性化市场、内置技能说明、自动化弹窗和反馈页等 113 条固定文案；数量按钮及项目、插件操作属性采用窄范围规则，保留名称与标识。
- 使用新版本实际 V8 缓存验证离线审计，修复二进制噪声拼接、设置索引误收集与 `Prototype` 自然语言误排除。实际生成脚本逐条验证文本、属性和禁译输入；候选统计不代表界面覆盖率。
- macOS 完成隔离安装、真实安装、官方还原、重装和界面抽检。官方版本隐藏开发者工具入口，真实控制台导出未操作成功；导出接口与报告输入路径通过生成脚本回归。
- 本轮证据与未测试项见 [升级验收记录](docs/work/upgrade-2.21.0-2026-10-07.md)。开发提交保留在 `dev`，`v2.21.0` 注释标签指向 `main` 的发布合并提交。

## v2.19.1 历史对齐状态

- **官方包证据**：Windows 官方安装包 `Antigravity-x64(2.19.1).exe`；未汉化 `app.asar` 与官方 `language_server.exe`。当时官方 `package.json` version 为 `2.19.1`。
- **注入面契约**：`dist/main.js`、`preload.js`、`menu.js`、`tray.js`（兼容 2.19 的 `createTray(actions, onClick)` 托盘单击重新激活）、`updater.js`、`loadingOverlay.js`、`ideInstall/wizardHtml.js` 与条件面 `provisionSplash.js` 均完整适配。
- **PDF 与 Mermaid 视图补译**：
  - PDF 评论、导航与工具栏：`Write a comment...`、`Previous Page`、`Next Page`、`Open Search`、`Fit to Width` / `Fit to Page`、`Toggle Thumbnails`、`Enable Text Selection` 等；
  - Mermaid 灯箱工具栏：`Zoom out (-)`、`Reset zoom (0)`、`Zoom in (+)`、`Download SVG`、`Close (Esc)` 等；
  - 动态与复合错误：覆盖 `Unable to load PDF: ...`、`Failed to fetch PDF: ...`、`Failed to render Mermaid diagram: ...` 等前缀。
- **2.19 会话与设置补译**：
  - 会话操作菜单：`Undo To Here`、`Move to New Group`、`Remove from Group`、`Pin This Conversation`、`Unpin This Conversation`、`Rename This Conversation`、`Copy Conversation ID`、`Copy Trajectory ID`；
  - 权限预设：`Turbo` / `Vetted (Preview)` / `Auto (Preview)` 及其描述文案（`Run all commands without restrictions.` 等）；
  - 计划任务与自动化：弹窗表单、提示词输入框、空状态提示与多节点拆分（`All ... run as Flash.`）自然中文化；
  - 修复过度贪婪的活动动词前缀匹配，杜绝长句中英混排。
- **Windows 安装验证**：支持 Windows 2.19.1 真实安装、ASAR 注入、ElectronAsar 完整性同步及会话标题语言服务等长补丁。

## v2.18.1 对齐状态（历史）

- **官方包证据**：Windows 官方安装包 `Antigravity-x64(2.18.1).exe`（SHA-256 `0c591d59…`）；未汉化 `app.asar` SHA-256 `3c03ce35…`；官方 `language_server.exe` SHA-256 `1ed84e6a…`（163,640,320 字节）。`package.json` version `2.18.1`。
- **注入面契约**：`dist/main.js`、`preload.js`、`menu.js`、`tray.js`、`updater.js`、`loadingOverlay.js`、`ideInstall/wizardHtml.js` 与条件面 `provisionSplash.js` 均存在。
- **加载页形态**：2.18 起启动层为纯 logo 动画、无英文文案；注入在识别到该形态时跳过文本替换，旧版 `Loading Antigravity` 形态仍会翻译，未知形态继续 fail closed。
- **会话标题语言服务**：内置白名单新增官方 Windows 2.18.1 `language_server.exe` 哈希（`1ed84e6a…`）；英文标题提示词唯一命中，等长补丁沿用。
- **2.18 界面补译**：
  - 个性化 Token 用量区 2.18 新句式（`Other Customizations`、`large rules are demoted to path pointers...`）；
  - 插件市场 `Gemini API` 描述（含截断 `real-...` 与完整句）；
  - 显示选项 `Archived Only`；
  - 设置「计划审查策略」说明句在无空格拆分节点下的补译（pill 间距在 CSS）。
- **Windows 安装验证**：官方 2.18.1 安装后完成汉化部署，ElectronAsar 完整性同步、官方备份与标题补丁已核对。

## v2.17.0 对齐状态（历史）

- **官方包证据**：Windows 官方安装包 `Antigravity-x64(2.17.0).exe`（SHA-256 `aba1ae5c…`）；未汉化 `app.asar` SHA-256 `85c97057…`；官方 `language_server.exe` SHA-256 `a2d7b87f…`（162,706,944 字节）。`package.json` version `2.17.0`。
- **注入面契约**：`dist/main.js`、`preload.js`、`menu.js`、`tray.js`、`updater.js`、`loadingOverlay.js`、`ideInstall/wizardHtml.js` 与条件面 `provisionSplash.js` 均存在；2.17.0 仍保留 WSL 异步菜单与 splash 路径。
- **WSL 对话框正文补译**：补齐 `WSL distro not found`、`Antigravity opened on Windows instead.`，以及 Windows 文件系统访问警告长句；动态规则覆盖发行版已卸载、发行版不匹配、无法在 WSL 打开路径、安装服务失败（保留发行版名、路径与错误原文）。
- **2.16/2.17 界面补译**：媒体右键 `Save Video` / `Save Image` / `Copy Image`，命令面板 `Toggle Between Light/Dark Themes`，设置 `Plan Review Policy` / `Narrow conversation width`。
- **会话标题语言服务**：内置白名单新增官方 Windows 2.17.0 `language_server.exe` 哈希（`a2d7b87f…`）；英文标题提示词唯一命中，等长补丁逻辑沿用，哈希自举仍为默认回退。
- **Windows 安装验证**：官方 2.17.0 安装后完成汉化部署，ElectronAsar 完整性同步、官方备份哈希与冷启动存活均已核对；会话标题提示词等长替换成功。
- **拆分文本与加载时序**：覆盖 `See all (N)`、`Type / and select plan...` 等拆分节点；并在主进程对 `https://127.0.0.1:*` 先探测 TLS 再 `loadURL`，绕过官方启动竞态（非文案翻译，卸载即恢复）。
- **分流边界**：请勿用「按进程 DIRECT」处理本机回环问题，否则 Google 登录/更新等外网流量会被直连掐断。

## v2.16.0 对齐状态（历史）

- **官方包证据**：macOS 官方应用 `2.16.0`（`CFBundleShortVersionString=2.16.0`），未汉化 `app.asar` SHA-256 `053e8dce84698f8dc295ba7caa9d1e3879e49da3f63a9b54159eef43d607e24e`。
- **注入面扩展**：在原有 `dist/main.js`、`preload.js`、`menu.js`、`tray.js`、`updater.js`、`loadingOverlay.js`、`ideInstall/wizardHtml.js` 基础上，新增 WSL 独立 splash（`lib/wsl-splash.js` / `provisionSplash` 路径）条件注入面，并覆盖 Dock 菜单与异步插入的 WSL 菜单项；菜单映射支持热升级。
- **原生菜单补齐**：覆盖 `编辑 > 替换` / `编辑 > 语音` 下的 Show Substitutions、Smart Quotes、Smart Dashes、Text Replacement、Start Speaking、Stop Speaking。
- **2.16.0 漏点补译**：补齐反馈类别 `Remote Control Issue`、消息工具条 `Undo to this point`、`Conversation Log`、权限预设说明、`Open Terminal`、`Display`、`Turbo` 等截图与抽检漏点；WSL 异常标题（`Cannot open folder`、`Folder is on the Windows filesystem`、`WSL setup failed`）进入主进程对话框词典。
- **会话标题语言服务**：内置白名单仍锁定至 2.15.1；2.16.0 走默认哈希自举（结构门禁通过后写入 `language_server.bak` + `language_server.meta.json`），企业/不可信源可用 `--strict-language-server-hash` 强制仅接受内置哈希。macOS 补丁后仍须重签该二进制与外层 `.app`。
- **审计流程**：升级前仅清理可自动重建的 V8 `Code Cache`，不清理登录态与用户数据；差集同时比对 exact 键与 `lowerMap`，并排除设置搜索倒排索引等伪阳性（见项目 Skill 升级清单与 `docs/work/2.16.0-ui-coverage-audit.md`）。
- **证据边界**：macOS 已做部分真实 UI 验收与安装观察；Windows WSL 条件路径主要为静态确认。全量前端漏译仍以运行态界面为准，不能由静态检查或旧缓存替代。

## v2.15.1 对齐状态（历史）

- **官方包证据**：Windows 官方安装包（ProductVersion 2.15.1，`package.json` version `2.15.1`）；macOS 官方包 `Antigravity(2.15.1).dmg`。
- **注入面契约**：`dist/main.js`、`preload.js`、`menu.js`、`tray.js`、`updater.js`、`loadingOverlay.js`、`ideInstall/wizardHtml.js` 均完整存在且通过注入实测。
- **Windows 会话标题语言服务锁定**：支持官方 Windows 2.15.0/2.15.1 `language_server.exe` 哈希锁定（`3f1d5996...` / `fd406880...`）；标题提示词原文唯一命中，等长补丁逻辑沿用。
- **macOS 会话标题语言服务锁定**：支持官方 macOS 2.15.0/2.15.1 `language_server` 哈希锁定（`bc21e4e2...` / `46a296d0...`，来自对应官方 DMG）；英文标题提示词唯一命中，补丁后仍 ad-hoc 重签。
- **2.15.x UI 定向补译**：补齐企业账号登录按钮（`Use business account`）、账号年龄与资格限制界面（`Sorry, this account is ineligible...`）以及通知偏好气泡（`Notification Preferences` / `Open Preferences`）；覆盖计划任务频率下拉（Hourly/Weekly 等）、外观 Contrast/Strong、Show Less/Show More、CitC/ABFS/Cog 工作区与更新状态；计划任务底部 Flash 说明支持模型名变体与混排还原。
- **审计流程**：升级前仅清理可自动重建的 V8 `Code Cache`，不清理登录态与用户数据（见项目 Skill 升级清单）。
- **证据边界**：本轮已覆盖 Windows 与 macOS 官方 2.15.1 语言服务哈希，以及 Windows 本机安装/还原与定向 UI 抽检。全量前端漏译仍以运行态界面为准，不能由静态哈希检查替代。

## v2.14.0 对齐状态（历史）

- **会话分组与组织管理**：全面适配 2.14.0 新增的会话分组功能，覆盖新建、移动、重命名、删除及侧边栏工作区/项目组织视图。
- **全局权限体系重构**：对齐 2.14.0 将 General Permissions 重构为 Global Permissions 及其继承规则说明。
- **排队消息操作与无障碍支持**：覆盖排队消息屏幕朗读公告、立即发送/编辑/删除操作按钮与状态反馈。
- **附加提问交互增强**：覆盖附加提问最小化收起、工具栏计数徽标、分页导航与错误状态。
- **模型配额紧凑倒计时**：支持 `<1m`、`2d 3h` 等新型紧凑倒计时时间跨度。
- **企业许可证页面与应用内预览**：补齐 Gemini Enterprise 许可证选择空状态及应用内 iframe 预览工具栏。
- **Windows 会话标题语言服务锁定**：支持官方 Windows 2.14.0 `language_server.exe` 哈希锁定（`d2e5f722...`），保持会话标题生成提示词自动跟随用户语言。
- **平台完整性与双向还原**：Windows 与 macOS 继续维持强校验安全边界，包括 ASAR 解包重包、完整性资源同步、macOS Ad-hoc 重签名、失败自动回滚及一键无损官方还原。

## 汉化范围

### 渲染层界面

- 普通文本节点以及异步插入的 DOM。
- `title`、`placeholder`、`aria-label` 等可见属性。
- Shadow DOM、React 异步界面、弹窗、下拉菜单、悬浮提示和右键菜单。
- 欢迎与登录引导、侧边栏、项目与工作区、会话、设置、权限、插件、智能体、MCP、知识库、计划任务、配额和模型选择。
- 数量、时间、文件大小、Token、单复数、快捷键和动态状态等不能只靠固定词典处理的组合文案。

### 错误与通知

- 浏览器侧 `window.Notification`。
- Electron 主进程通知和原生对话框。
- 网络、权限、认证、超时、配置、文件不存在、截断、启动和未知错误。
- MCP 方法名、服务名、错误码和后端错误链只翻译自然语言部分，技术信息保持原样。

### 不加载主翻译脚本的独立界面

- Electron 应用菜单 `menu.js`。
- 托盘菜单与动态智能体数量 `tray.js`。
- 更新菜单和无更新提示 `updater.js`。
- 启动加载层 `loadingOverlay.js`。
- IDE 安装向导 `ideInstall/wizardHtml.js`。

## 隔离与防误翻译

汉化引擎的目标是翻译产品界面，不改写用户内容和开发内容。

以下区域默认不翻译正文：

- 用户消息容器 `data-testid="user-input-step"`；其中官方复制/撤销按钮只翻译已知 `aria-label`，不处理正文或任意按钮属性。
- 带有 `data-ag-localization-skip` 的元素及其所有后代。
- `script`、`style`、`code`、`pre`、`input`、`textarea`、`svg`、`canvas` 等代码或输入区域。
- `contenteditable` 编辑区。
- Monaco 编辑器、终端、输出窗口、调试控制台、代码视图和交付件内容区等已知容器。

边界检查会沿父级和 Shadow DOM host 回溯；MutationObserver 再次处理同一节点时也遵守相同规则。少数明确属于界面控件的文本采用窄范围例外，例如代码样式容器中的“再显示 N 项”，不会因此放开整块代码内容。

动态规则同样遵循以下原则：

- 只匹配已知完整句型或稳定前缀，不做常见短词的模糊全局替换。
- 保留路径、版本号、模型名、服务名、方法名、错误码、数字和实际单位值。
- 未知形态原样回退，不阻断 Antigravity 原有功能。

## 工作原理与安全边界

安装流程会定位 Antigravity 的 `resources/app.asar`，从官方备份重新生成汉化包，并定向修改渲染层和独立 Electron 界面。Windows 2.10.0 至 2.17.0 的已验证版本会对匹配内置白名单哈希的 `language_server.exe` 执行等长标题提示词补丁；macOS 2.13.0 至 2.15.1 已验证版本会对匹配内置白名单哈希的 `language_server` 执行同样的等长补丁。未入白名单的新版本默认走官方结构门禁 + 哈希自举。macOS 补丁后须 ad-hoc 重签该二进制与外层 `.app`。

### 通用保护

1. 安装前关闭目标 Antigravity 进程，避免资源文件被占用。
2. 首次安装创建官方备份；备份无效、为空、版本不匹配或已含汉化标记时拒绝继续。
3. 每次重新安装都会先清理旧注入块，保证同一标记和 helper 只保留一份。
4. 解包、重包、完整性同步或签名失败时返回失败；关键阶段失败会尝试恢复官方文件。
5. 卸载时直接使用官方备份还原，而不是反向猜测或修改已汉化文件。

### macOS

- 更新 `Info.plist` 中的 `ElectronAsarIntegrity`。
- 移除可能阻止运行的下载隔离属性。
- 对应用执行 Ad-hoc 深度重签名，并运行 `codesign --verify --deep --strict`。
- 对匹配已验证官方哈希的 `language_server` 做等长标题提示词补丁，保留 `language_server.bak`，补丁后 ad-hoc 重签该二进制（保留 `allow-jit`），再重签外层 `.app`。
- `language_server` 默认**哈希自举**：官方结构门禁（体积 > 1MB、英文标题提示词唯一、未本地化）通过时，首次安装写入 `language_server.bak` 与 `language_server.meta.json` 锁定本机官方哈希；内置白名单仍可用于审计。企业/不可信源可用 `--strict-language-server-hash` 强制仅接受内置哈希。
- 任一完整性或签名步骤失败都会明确报错，不把警告当作安装成功。

### Windows

- 同时保留 `app.asar.bak`、官方 `Antigravity.exe.bak` 和被修改时的官方 `language_server.exe.bak`。
- 修改 ASAR 后同步并回读 `Antigravity.exe` 内的 `ElectronAsar` 完整性资源。
- 修改可执行文件资源后，Google 官方 Authenticode 签名会失效；普通环境可继续使用，强制签名环境需要管理员使用自己的证书重新签名。
- `language_server.exe` 在文件哈希命中已验证的 2.10.0、2.11.0、2.12.0、2.12.2、2.13.0、2.14.0、2.15.0、2.15.1 或 2.17.0 内置白名单，或通过官方结构门禁并完成哈希自举时修改；补丁前后文件大小保持不变。
- 卸载时直接恢复两份官方 EXE 备份；`Antigravity.exe` 成功恢复后才能恢复官方签名状态。

## 安装

### 1. 获取源码

从仓库页面下载 ZIP 并解压，或使用 Git 克隆本仓库。请勿直接在压缩包预览窗口内运行脚本。

### 2. 完全退出 Antigravity

保存正在进行的工作并退出 Antigravity。安装脚本也会尝试结束目标进程，但不应依赖脚本替代正常保存。

### 3. 运行一键脚本

- Windows：双击 `双击安装中文汉化.bat`；权限不足时使用“以管理员身份运行”。
- macOS：双击 `双击安装中文汉化.command`。

也可以在终端中直接指定安装目录：

```bash
node localization_engine.js --install-dir /Applications/Antigravity.app
```

查看命令帮助而不探测安装目录或执行安装：

```bash
node localization_engine.js --help
```

未知参数或 `--install-dir` 缺少有效路径时，入口会在探测安装目录前失败；`--help`/`-h` 只显示用法，不执行安装。仅支持包含 `app.asar` 的 2.x 安装目录；1.x 目录会明确拒绝。

安装成功后重新启动 Antigravity。

真实安装成功后，脚本最后会询问“是否关闭自动更新”：默认选择“是”，直接回车或 10 秒无输入后，将用户配置中的 `autoCheckForUpdates` 设为字符串 `"false"`；输入 `n` 回车则保留当前配置。只关闭官方自动检查开关，手动检查/更新仍按官方逻辑工作，也可在应用设置中重新开启。脚本不修改底层更新器，不拦截更新请求。

配置位于当前用户的标准目录：Windows 为 `%APPDATA%\Antigravity\app_storage.json`，macOS 为 `~/Library/Application Support/Antigravity/app_storage.json`。仅修改上述开关并保留其他字段；写入失败会明确报告，已完成的汉化仍保留，请在应用设置中手动关闭。自定义用户数据目录需在应用中自行设置。

自动化安装可用 `--disable-auto-updates` 在成功后直接关闭，或用 `--keep-auto-updates` 保留当前配置，均跳过等待。隔离副本安装、安装失败和卸载还原不会询问或修改真实用户配置；还原也不会重置用户此前选择的自动更新偏好。

## 还原官方英文

先完全退出 Antigravity，然后运行：

- Windows：`双击卸载还原官方英文.bat`
- macOS：`双击卸载还原官方英文.command`

或在终端中执行：

```bash
node localization_engine.js --huifu --install-dir /Applications/Antigravity.app
```

还原依赖安装时保存的官方备份。不要手工用其他版本的 `app.asar`、`Antigravity.exe` 或 `language_server` 冒充备份。

## 验证口径

项目把验证结果分成不同层级：

| 证据 | 可以证明 | 不能证明 |
|---|---|---|
| JSON、语法和自动测试 | 词典有效，已覆盖规则通过回归 | 实际安装包结构没有变化 |
| ASAR 解包、重包和标记检查 | 注入产物可生成且可读取 | 所有界面均已显示中文 |
| 冷启动和进程存活 | 应用没有立即崩溃 | 隐藏菜单与低频错误均已覆盖 |
| 定向 UI 检查 | 被操作的路径显示正确 | 整个产品不存在任何漏译 |
| 安装与还原哈希循环 | 当前平台可恢复 | 另一操作系统同样通过 |

发布前的基础门禁为：

```bash
node --check localization_engine.js
node --test
git diff --check
```

并使用 Node.js 解析全部 `dicts/*.json`。Windows 和 macOS 的运行验证互不替代。

每次升级还须按 [会话过程与通知动态验收清单](.agents/skills/antigravity-localization/references/dynamic-acceptance.md) 检查状态切换、异步界面和两类通知，保存新旧模板差异及实际 UI 证据。开发时可运行 `node --test tests/dynamic-acceptance.test.js` 定向回归；它已纳入全量测试，不能替代真实通知和会话操作验收。

本轮 2.13.0 深度审计与落地报告见 [docs/work/audit-2.13.0-third-party.md](docs/work/audit-2.13.0-third-party.md) 与 [docs/work/audit-2.13.0-round2.md](docs/work/audit-2.13.0-round2.md)。`scratch/` 存放临时验证产物，不属于运行时输入或发布源码，发布源码不应包含它们。

## 项目结构

```text
dicts/                                  24 个有序分片组成的简体中文词典
localization_engine.js                  安装与还原入口、事务调度
lib/                                   词典、原生注入与平台实现
lib/renderer/                          按职责拆分的浏览器翻译源码
tests/*.test.js                         词典、动态翻译和安装安全回归
tests/helpers/                         共享 DOM 与翻译测试夹具
双击安装中文汉化.bat / .command          Windows / macOS 安装入口
双击卸载还原官方英文.bat / .command      Windows / macOS 还原入口
```

测试按职责分组，具体文件导航见[仓库地图](.agents/skills/antigravity-localization/references/repository-map.md)。

运行时或发布源码时请保留仓库中的完整 `lib/` 和 `dicts/` 目录，不要只复制 `localization_engine.js`，也不要漏掉 `lib/renderer/` 下的动态规则文件或任一词典分片。浏览器源码会在安装时组装成一份自包含脚本，应用端不需要加载这些仓库模块。`loadDictionary()` 会按文件名顺序检查并加载当前 24 个 canonical 词典文件；缺少任一文件，或旧的 `common.json`、`page_settings.json` 与新分片共存，都会拒绝加载。更新源码时应整体替换 `lib/`、`dicts/`，避免新旧词典容器混用。

词典模块：

- `common.01-*.json` 至 `common.11-*.json`：按原始顺序连续拆分的通用界面、状态、错误和动态功能文案，依次覆盖任务状态、智能体进度、会话操作、编辑器与工具、执行检查点、诊断与错误、账户与认证、项目与调度、浏览器与会话、访问与通知、应用生命周期。
- `common.12-transitional-notices.json`：模型上线/弃用、套餐变更和页面过渡公告的固定文案；动态模板复用现有公告模块，维护边界与来源索引见[公告维护](.agents/skills/antigravity-localization/references/repository-map.md#产品公告维护)。
- `menu_nav.json`：应用菜单与导航。
- `page_agents.json`：智能体相关界面。
- `page_mcp_knowledge.json`：MCP 与知识库。
- `page_settings.01-*.json` 至 `page_settings.08-*.json`：按原始顺序连续拆分的设置、权限、浏览器、插件和配额文案，依次覆盖智能体/模型/编辑器、配额与定制、安全与自动化、高级与浏览器、队列/权限/外观、应用/浏览器访问、快捷键与模型、插件与远程控制。
- `page_workspaces.json`：项目、工作区和会话历史。

两组原有分片以数字前缀保持加载顺序；文件名用于导航，不是严格的页面边界。这些是连续语义块，允许保留跨领域残余。本次仅将 10 条明确的产品公告集中到 `common.12-transitional-notices.json`，保留原译文和其他词条相对顺序；公告分片仍合并到同一词典，不能当作独立翻译作用域。完整文件名清单和缺片保护由 `lib/dictionary.js` 维护。

## 反馈漏译或改进译文

提交问题时最好同时提供：

- Antigravity 版本与操作系统。
- 英文原文或清晰截图。
- 出现位置和触发步骤。
- 这是普通界面、悬浮提示、通知、错误还是用户内容。

稳定完整文案应放入最合适的词典；带数量、时间、路径、大小或错误码的文案通常需要窄范围动态规则。修改后应运行自动测试并在真实界面复核，不能仅凭词典中存在某个英文键就判定已经覆盖。

开发者可按[升级清单中的运行时收集步骤](.agents/skills/antigravity-localization/references/upgrade-checklist.md#运行时漏译收集)临时启用本地漏译记录，默认关闭，导出带文本来源的 JSON。`node lib/audit.js <导出.json、官方 ASAR 或 bundle/缓存目录> --json --output <报告.json>` 可检查真实生成脚本的匹配结果；加 `--baseline <旧报告.json>` 对比新增、消失及待复核候选。工具统计不是全产品 UI 覆盖率，具体参数见 `node lib/audit.js --help`。

## 常见问题

### 提示缺少 Node.js、npm 或 ASAR 工具

安装脚本需要 Node.js。ASAR 解包/打包已内置，离线环境可直接安装。若 Windows 完整性写入回退到 npm 安装 `resedit` 失败，请确认仓库内 `vendor/node_modules/resedit` 与 `pe-library` 完整，或在有网环境预先安装 Node.js LTS 后重试。

### macOS 提示脚本无法打开或没有执行权限

可以在终端进入项目目录后执行：

```bash
chmod +x *.command
```

如果系统仍拦截脚本，请在“系统设置 → 隐私与安全性”中确认操作。汉化后的应用会改为 Ad-hoc 签名，这是修改本机应用资源后的预期结果。

### 官方更新后汉化消失

官方更新通常会替换 `app.asar`。请先确认 Antigravity 已更新到本项目支持的版本，再重新运行安装脚本。若安装器报告备份无效或缺少官方备份，请停止操作，不要手工复制旧版本文件覆盖新版本。

### 为什么还有少量英文

可能是官方新增文案、实验功能、动态拼接、低频错误或界面结构变化。请提供版本、截图和复现路径；项目会优先根据当前官方包和真实 UI 修复，而不是导入未经验证的大词典。

## 致谢

感谢所有提供版本信息、真实界面截图、Windows/macOS 测试和翻译反馈的贡献者。
