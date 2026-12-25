# Antigravity 2.x 简体中文汉化补丁

面向 Windows 与 macOS 的 Antigravity 2.x 社区简体中文补充补丁。自 2.41+ 官方内置 `i18n/zh-CN.json` 后，本项目确立为**纯 Native 加载前注入、以官方中文为底、只做高价值增量补充**的单轨架构——彻底移除生产环境 DOM 监视兜底层，通过离线修补本机 `app.asar` 与 `language_server`（仅 8 处等长提示词替换，内嵌 ZIP 逐字节不变），提供零闪烁、零运行时 DOM 扫描开销的简体中文体验。本项目不分发 Google 官方程序、修改后的应用包或可执行文件。

> [!IMPORTANT]
> 本项目是非官方社区补丁，与 Google 没有隶属或背书关系。汉化只覆盖用户界面可见文案与模型显示提示词，严禁改写用户消息、代码、终端输出、命令参数、协议载荷与技术标识。
>
> **语言边界说明**：自 `2.43.1`（`dev` 预演；已发布标签 `v2.43.1` 仍为锁定简体中文模式）起，补丁已交还官方语言开关与消息表加载，仅在请求 `i18n/zh-CN.json` 时返回修订表；切换至 `en`/`ja` 或灰度关闭时，官方消息表会恢复对应语言。本补丁定位为**纯简体中文补充包**，未进官方消息表的硬编码简中规则（如用量窗口 `每周限额`、斜杠命令描述）与原生外壳在非中文下仍保持简体中文，不会随语言切换自动退回其他语言；如需完整非中文界面，请执行[一键还原官方英文](#一键还原官方英文)。

## 官方已有自带中文，我们解决了什么？

Antigravity 2.41+ 官方客户端本身已内置 7,577 条 `i18n/zh-CN.json` 消息，但原版中文仍存在**AI 生成英文过程标题、高频功能未进消息表、部分术语机翻及原生外壳仍为英文**等明显缺口。本项目只补官方没有或不够好的部分：

| 维度 | 官方原版（2.43.1）现状 | 本补丁解决的问题 |
|---|---|---|
| **AI 运行态显示文案（`language_server` 8 处）** | 独立会话标题生成器固定要求英文（3–5 words）；工具摘要、步骤清单、实时焦点、子智能体角色名默认按英文 schema 示例输出 | 对 `language_server` 执行 **8 处严格等长提示词替换**（会话标题、子智能体与并列子智能体 `Role`、通用/命令 `toolSummary`、`update_focus`、`update_steps`、浏览器浮层 `intention`），开箱原生输出中文且保留全部调用标识 |
| **官方 `i18n/zh-CN.json` 术语修订** | 部分高频术语不一致或机翻（如 `Skills`、`Hooks`、LLM `tokens` 译名混乱、部分复数句式生硬） | 遵循**以官方为主、持续退还**策略，覆写项已从 2.41.1 的 613 条收敛至 **160 / 7,577 条**，保留占位符与 ICU 结构校验，官方改准的条目随版本持续退还 |
| **未进消息表的前端硬编码与后端动态推送** | 用量弹窗（`Gemini Models`、`Weekly limit`、`5h limit`、`Resets in ...`）、斜杠命令描述（`goal`/`compact`/`schedule`/`browser`/`plan`/`grill-me`/`teamwork`）、插件市场 148 项卡片与 9 个分类、会话过程动词（`Ran`、`Created`）、3 处 `wB` 紧凑时间、`manage_task(list)` 的 `0/1/N task(s)` 及失败命令卡片尾部的 `· Exited with code N` 仍为英文 | 通过安装期 Native 规则清单与共享 `__agFrontendText` helper 在加载前一次性完成精确替换，并按工具与动作严格收窄展示出口（例如仅对 `manage_task(Action:"list")` 与 `run_command` 展示分支生效） |
| **Electron 主进程原生外壳与边缘弹窗** | 系统顶部菜单、托盘菜单与桌面控制分组、原生右键菜单、更新器、加载层按钮、独立 IDE 安装向导、WSL 启动页、SSH 远程页面、内置浏览器剪贴板/安全/设备/Passkey 弹窗与系统通知均不经过前端 `i18n` | 逐面精确锚点注入并共享静态词典与复合错误链，保留菜单 ID、快捷键、回调、证书信息与安全默认拒绝行为 |
| **性能与产物瘦身** | 社区常见的运行时 DOM 翻译会在长会话中反复扫描 DOM，造成闪烁与卡顿 | 生产环境彻底移除 `MutationObserver`、`guards.js`、`translateNode` 遍历层与 `preload` 重复词典物化（`generateJs()` 注入片段从 981,535 B 精简至 **568,129 B，约 -42.1%**），仅保留轻量 `window.Notification` 翻译管道 |

## 我们明确不碰什么（边界与隔离原则）

克制是本补丁能长期稳定跟进官方升级的前提。以下三大类内容**明确不碰、绝不越界**：

### 1. 不接管官方语言开关与多语言加载（自 `2.43.1` `dev` 起）
- **交还全部官方语言入口**：不再隐藏「设置 → 外观 → 语言」（`y6e`）、设置搜索语言项（`showLanguage`）与自动切换还原按钮（`auto-locale-butter-bar-revert`）。
- **不劫持官方实验与存储状态机**：不再强锁 `v7e` 的 `setEnabled` 回调，完整保留官方 `p6e(...)` 的 `enabled`、`storageService` 与 `autoSwitchMode` 初始化流程。
- **仅对 `zh-CN` 覆写消息表**：条件 `fetchFn` 仅拦截 `i18n/zh-CN.json` 返回内嵌修订表；请求 `en.json`、`ja.json` 等任何其他语言一律透传原生 `fetch`。
- **不扩展为多语言工程**：本补丁明确保持纯简体中文补充定位，不为其他语言维护反向回退分支（非中文下硬编码补充与原生外壳仍为简体中文）。

### 2. 不碰用户数据、代码、命令、输出与协议载荷
- **用户内容与编辑区**：不改写用户消息正文（`data-testid="user-input-step"`）、代码块、Monaco 编辑器、纯文本文件查看器正文、交付件内容、`contenteditable` 输入区以及带 `data-ag-localization-skip` 标记的区域。
- **终端与命令原值**：不改写命令文本、参数空格、终端 `stdout`/`stderr`（如 `EXPECTED_FAIL`、`RECOVERED`）、文件路径、URL 与模型原名。
- **业务与协议字段**：严禁改写发往模型/MCP 的协议载荷（如 `value:"Continue"`）、遥测键 `telemetryKey`、通知去重 `tag`、设置搜索倒排索引、问卷提交原值、权限弹窗 `origin`/默认拒绝行为、`fQd` 的 `rawTarget` 及原始 `stepRenderInfo` 对象。
- **非目标工具卡片与内嵌归档**：工具卡片标题补丁严格限定在 `XQd` 的 `manage_task(Action:"list")` 与 `run_command` 展示出口，不全局替换 `wB` 或 `task`，不触碰 `send_message`、`list_directory`、`read_file`、`manage_task(status)` 等非目标工具；`language_server` 内嵌 ZIP 归档严格保持逐字节只读。

### 3. 不做危险注入与黑盒兜底
- **零额外攻击面**：不开启 `--remote-debugging-port` CDP 调试端口、不常驻后台 Sidecar 守护进程、不轮询私有 RPC、不联网请求远端词典。
- **不保留虚幻的 DOM 兜底**：生产环境已彻底移除 DOM 观察器；未登记适配的新/旧版本在安装预检（停进程、写备份之前）直接 **fail-closed 拒绝安装**，不静默降级、不生成残缺补丁。

## 界面效果展示

### 1. 主会话与侧边栏概览（多智能体与实时状态）

![Antigravity 主会话与侧边栏概览中文界面](docs/images/ui-main-overview.jpg)

> 主会话区与右侧概览面板全中文实机效果：包含中文会话标题、工作耗时、步骤清单、实时焦点状态（`正在读取 ... 42 秒 >`）、输入框与模型档位，以及右侧概览面板中的搜索框、快捷入口、子智能体中文角色名、后台任务中文摘要、已修改文件与上传文件分组；代码块、文件名与技术标识保持原样。

### 2. 模型选择器、插件市场与欢迎引导

| 模型选择器与推理档位 | 插件市场（Marketplace）货架 |
|---|---|
| ![模型选择器与推理档位中文界面](docs/images/ui-model-selector.png) | ![插件市场货架中文界面](docs/images/ui-marketplace.png) |
| 覆盖模型推理档位（中/高）、`编排器`、`新` / `即将下线` / `提示` 徽标及 `查看用量`，模型原名保持不变 | 覆盖插件分类标题、货架说明与第三方插件中文介绍，插件与产品专有名词保持不变 |

<details>
<summary>展开深色模式欢迎与登录引导页实机截图</summary>

![Antigravity 欢迎与登录引导中文界面](docs/images/ui-welcome-signin.jpg)

> 覆盖首次启动欢迎页、Google 登录、企业账号入口与登录帮助提示。

</details>

## 当前适配版本（2.43.1）

| 项目 | 说明 |
|---|---|
| 当前适配版本 | **Antigravity 2.43.1**（macOS arm64、Windows x64） |
| 汉化架构 | 纯 Native 加载前注入：安装期只读读取 `language_server` 自带的 `i18n/zh-CN.json` 与 `main.js`，应用 `lib/frontend-rules-2431.json` 规则与 160 条修订后通过本地回环交付；生产环境零 DOM 观察器，未适配版本预检直接拒绝 |
| 语言服务提示词补丁 | 双平台各自绑定官方 `language_server` SHA-256 与 Windows `RSDS` 指纹，覆盖 **8 处等长提示词模板**，内嵌 ZIP 逐字节不变 |
| 分支基线区分 | **发布标签 `v2.43.1`（`main`）**：873 条规则（含语言入口隐藏与中文锁定）；**`dev` 单轨预演基线**：874 条规则（交还全部官方语言入口/状态机、仅对 `zh-CN` 覆写消息表；补齐 3 处 `wB` 紧凑时间与 2 处 `XQd` 工具卡片窄范围展示出口；移除生产 DOM 兜底并将 `generateJs()` 注入片段减重 42.1%） |
| 运行要求 | Node.js；ASAR 解包/打包为内置纯 Node 实现，无需联网。Windows 完整性写入优先使用仓库内 `vendor/node_modules/resedit` |
| 发布语言 | 简体中文（25 个有序静态词典分片 `dicts/*.json`，零重复键） |

> 本项目以当前官方版本、真实安装包和实际界面为准，不用词典总数代替真实覆盖率，也不承诺每个实验功能、低频错误或延迟加载界面绝对没有英文残留。维护按个人节奏跟进官方新版本；官方升级尚未适配时请先一键还原或等待新版本适配，欢迎提交漏译截图或 PR。

## 快速安装

### 1. 获取源码

从仓库页面下载 ZIP 并解压，或使用 Git 克隆本仓库。请勿直接在压缩包预览窗口内运行脚本。

### 2. 完全退出 Antigravity

保存正在进行的工作并退出 Antigravity。安装脚本也会尝试结束目标进程，但不应依赖脚本替代正常保存。

### 3. 运行一键脚本

- **Windows**：双击 `双击安装中文汉化.bat`；权限不足时使用“以管理员身份运行”。
- **macOS**：双击 `双击安装中文汉化.command`（如提示无执行权限，可先在终端运行 `chmod +x *.command`）。

也可以在终端中直接指定安装目录或查看命令帮助：

```bash
node localization_engine.js --install-dir /Applications/Antigravity.app
node localization_engine.js --help
```

- 仅支持已登记白名单的 2.x 安装目录；1.x 目录、未适配版本、未知参数或缺少有效路径都会在停进程与写备份前直接拒绝。
- 真实安装成功后，脚本最后会询问“是否关闭自动更新”（默认“是”，回车或 10 秒超时后仅将标准目录 `app_storage.json` 中的 `autoCheckForUpdates` 设为 `"false"`，保留手动更新；输入 `n` 保持不变）。自动化场景可用 `--disable-auto-updates` 或 `--keep-auto-updates`。
- 安装完成后重新启动 Antigravity 即可生效。

## 一键还原官方英文

先完全退出 Antigravity，然后运行：

- **Windows**：双击 `双击卸载还原官方英文.bat`
- **macOS**：双击 `双击卸载还原官方英文.command`

或在终端中执行：

```bash
node localization_engine.js --huifu --install-dir /Applications/Antigravity.app
```

还原依赖安装时保存的官方备份（`app.asar.bak`、`Antigravity.exe.bak`、`language_server*.bak`）。请勿手工用其他版本文件冒充备份。

## 工作原理与安全边界

1. **通用事务保护**：安装预检先核验词典、版本白名单、官方备份与语言服务结构门禁，再关闭目标 Antigravity 进程；备份缺失、无效、版本不匹配或已汉化时 fail closed；重复安装先清理旧标记保持幂等；任一关键阶段失败自动回滚；卸载直接恢复官方备份。
2. **macOS**：同步更新 `Info.plist` 中的 `ElectronAsarIntegrity`，移除下载隔离属性；`language_server` 补丁后先保留 `allow-jit` 权限 ad-hoc 重签该二进制，再对外层 `.app` 执行深度重签与 `codesign --verify --deep --strict`。
3. **Windows**：保留 `app.asar.bak`、`Antigravity.exe.bak` 与 `language_server.exe.bak` 三类官方备份；打包 ASAR 后同步并回读 `Antigravity.exe` 的 `ElectronAsar` PE 资源（修改资源会使 Google 原厂 Authenticode 签名失效，还原官方 EXE 后恢复）。
4. **语言服务哈希策略**：默认在通过官方结构门禁（体积 > 1MB、全部已知模板唯一且未本地化）后写入 `.bak` + `.meta.json` 自举锁定本机哈希；可使用 `--strict-language-server-hash` 强制仅接受内置官方 SHA-256 白名单。

## 验证口径与项目结构

| 证据层级 | 可以证明 | 不能证明 |
|---|---|---|
| JSON、语法与 `node --test` | 词典有效、规则/版本门禁与生产 `preload` 瘦身契约通过 | 实际安装包结构无变化 |
| 官方二进制离线回放 | 提示词补丁、条件 `fetchFn` 多语言切换、组件展示边界与 `outputSha256` 匹配 | 每个界面在运行态均无英文 |
| 隔离副本安装/重装/还原循环 | 生命周期、重签/完整性与官方恢复可靠 | 另一操作系统或实机冷启动通过 |
| 实机冷启动与定向 UI 截图 | 被操作路径显示正确、无明显崩溃 | 全产品所有低频路径零遗漏 |

发布前基础门禁：

```bash
node --check localization_engine.js
node --test
git diff --check
```

```text
dicts/                                  25 个有序分片组成的简体中文静态词典
localization_engine.js                  唯一 2.x CLI 入口与安装/还原事务调度
lib/                                    词典、Native 规则清单、原生注入与平台实现
lib/renderer/                           按职责拆分的共享动态翻译与通知模块源码
tests/*.test.js                         词典、动态规则、跨版本防回退与安装安全回归
docs/images/                            README 实机界面截图说明文件
docs/work/                              版本适配、路线收敛与验收记录
双击安装中文汉化.bat / .command          Windows / macOS 一键安装入口
双击卸载还原官方英文.bat / .command      Windows / macOS 一键还原入口
```

> 发布或复制源码时必须保留完整的 `lib/`、`lib/renderer/` 与 `dicts/` 目录；详细模块职责与注入面契约见 [仓库地图](.agents/skills/antigravity-localization/references/repository-map.md)，后续演进路线见 [2.43.1 之后路线收敛记录](docs/work/roadmap-post-2.43.1-2026-12-25.md)。

## 历史版本记录

- **v2.43.1（`main` 发布版 / `dev` 单轨预演）**：双平台官方哈希适配与 `v7e` 状态机对齐；`dev` 进一步交还官方语言开关/入口（仅对 `zh-CN` 覆写消息表）、移除生产 DOM 兜底并减重 `preload` 注入片段 42.1%，补齐 3 处 `wB` 紧凑时间及 `manage_task(list)` / `run_command` 窄范围展示出口。[2.43.1 适配记录](docs/work/upgrade-2.43.1-2026-12-24.md) · [路线收敛记录](docs/work/roadmap-post-2.43.1-2026-12-25.md)
- **v2.42.0 / v2.43.0**：持续退还官方已补译准确的 `i18n/zh-CN.json` 覆盖项（613 → 160 条），补齐 Gemini Hydrogen 模型说明、模型档位英文后缀识别与后端动态推送出口。[2.43.0 记录](docs/work/upgrade-2.43.0-2026-12-23.md)
- **v2.41.1 / v2.41.2**：切换至官方内置 `i18n/zh-CN.json` 消息表 + 外层 Native 规则架构，补齐定时计划/后台定时器/倒计时/推迟提醒 24 小时制中文显示、边缘原生安全/设备/Passkey 弹窗，并统一 LLM 上下文 `tokens` 术语。[2.41.1 迁移与验收记录](docs/work/upgrade-2.41.1-2026-12-16.md)
- **v2.38.0 – v2.40.1**：适配本地 HTTP 回环 `/main.js?v=...` 交付、共享窗口控制模块、Computer Use 托盘分组与第 8 处并列子智能体 `Role` 提示词，补齐分叉会话、行内评论、问卷快捷键提示与插件市场全量卡片。
- **v2.37.0**：双平台 Native 注入，完整迁移 2.36.0 规则并修复工具卡片 `Explored + ran command` 与 `Started N subagents` 回归，补齐实时思考、话题链接、插件主题应用与 `loadingOverlay.js` 窗口按钮，新增 7 处语言服务提示词与跨版本防回退门禁。
- **v2.36.0**：支持 macOS arm64 / Windows x64 Native 注入，覆盖浮动输入框、插件禁用提示、云自动化授权、模型说明与更新提示。[macOS 验收记录](docs/work/upgrade-2.36.0-macos-2026-11-28.md) · [Windows 验收记录](docs/work/upgrade-2.36.0-windows-2026-11-28.md)
- **v2.35.2**：双平台 Native 注入，补齐账号验证页与 Ultra 套餐说明。[适配与验收记录](docs/work/upgrade-2.35.2-2026-11-27.md)
- **v2.35.1**：适配收件箱、内联权限卡片、听写语言多选、编排器模型选择、插件权限与语言服务 4 处提示词补丁。[适配与验收记录](docs/work/upgrade-2.35.1-2026-11-25.md)

<details>
<summary>展开更早版本记录（v2.14.0 – v2.34.0）</summary>

- **v2.34.0**：适配新版侧边栏、输入框、权限卡片、登录页与 macOS 桌面控制浮层。[适配与分平台验收](docs/work/upgrade-2.34.0-2026-11-22.md)
- **v2.32.0 / v2.32.1**：新增 SSH 断线页、认证提示及连接诊断条件注入，绑定双平台语言服务与 Native 清单。[macOS 2.32.0 记录](docs/work/upgrade-2.32.0-2026-11-15.md) · [Windows 2.32.1 记录](docs/work/upgrade-2.32.1-windows-2026-11-15.md) · [关闭辅助标签复验](docs/work/close-label-2026-11-15.md)
- **v2.31.0 / v2.31.2**：适配 Windows Native 加载前汉化、模型选择器气泡、定时任务与插件市场货架解锁。
- **v2.29.0**：确立“优先走 Native，DOM 做跨版本临时兜底”的双轨协同架构，接入后端动态推送通用渲染出口，覆盖项目选择器远程菜单与全链路语音聊天控制栏。
- **v2.28.0 / v2.28.2**：适配 Windows 工具卡片内嵌前端、模型用量浮层、个性化市场分类与第三方插件说明。[工具卡片适配记录](docs/tool-card-2282-coverage.md)
- **v2.24.0 – v2.26.0**：适配模型选择器、Gemini 4 Argon 限额/档位、工具活动反混排门禁与文件查看器边界保护。[2.25.0 记录](docs/work/upgrade-2.25.0-2026-10-21.md) · [2.24.0 记录](docs/work/upgrade-2.24.0-2026-10-16.md)
- **v2.21.0 – v2.23.1**：适配语言服务附件版标题模板、哈希自举、离线审计工具与跨会话搜索公告。[2.23.0 记录](docs/work/upgrade-2.23.0-2026-10-13.md) · [2.22.0 记录](docs/work/upgrade-2.22.0-2026-10-10.md) · [2.21.1 记录](docs/work/upgrade-2.21.1-2026-10-08.md) · [2.21.0 记录](docs/work/upgrade-2.21.0-2026-10-07.md)
- **v2.14.0 – v2.19.1**：补齐会话分组、PDF/Mermaid 视图、WSL 独立启动页、原生菜单/托盘/通知与主进程回环加载稳定化。

</details>

## 反馈漏译与常见问题

### 反馈漏译或改进译文

提交问题时建议附带：**Antigravity 版本与操作系统、英文原文或清晰截图、触发路径**。开发者也可按 [运行时漏译收集步骤](.agents/skills/antigravity-localization/references/upgrade-checklist.md#运行时漏译收集) 导出本地 JSON 后使用 `node lib/audit.js` 离线比对。

### 常见问题

- **提示“当前版本尚未适配 Native 汉化”并拒绝安装**：生产环境已移除 DOM 兜底模式；如刚升级到未适配的新版本，请等待本仓库更新适配（或先使用官方自带中文）；`<=2.40.1` 旧版客户端请检出对应历史标签（如 `v2.40.1`）。
- **提示缺少 Node.js 或 ASAR 工具**：需先安装 Node.js；ASAR 解包/打包已内置无需联网。Windows 如缺少 `resedit`，请确认仓库内 `vendor/node_modules/resedit` 与 `pe-library` 完整。
- **macOS 提示无法打开或无执行权限**：运行 `chmod +x *.command`，如系统拦截请在“系统设置 → 隐私与安全性”放行。重签为 Ad-hoc 属于修改本机资源后的预期行为。
- **官方更新后汉化消失**：官方更新会替换 `app.asar`，确认本项目已支持新版本后重新运行安装脚本即可。
- **设置搜索框搜英文关键词无结果**：2.41+ 官方启用本地化消息表后，设置面板按当前激活的中文文案匹配（例如搜索“浏览器”、“权限”），不再同时匹配英文原词，属于官方本地化检索预期行为。
- **切到英文/日文后仍有少量中文**：本补丁定位为纯简体中文补充包，仅官方消息表会随语言切回原语言，未进表的硬编码简中补充与原生外壳仍保持中文；如需完整非中文界面请执行[一键还原官方英文](#一键还原官方英文)。

## 致谢

感谢所有提供版本信息、真实界面截图、Windows/macOS 测试和翻译反馈的贡献者。
