# Antigravity 2.x 简体中文汉化补丁

面向 Windows 与 macOS 的 Antigravity 2.x 社区简体中文汉化项目。项目采用 **Native 加载前注入为主、DOM 引擎做跨版本临时兜底** 的双轨架构，通过修改本机安装目录中的 Electron `app.asar` 与 `language_server`（仅等长提示词替换）实现零闪烁、长会话零 DOM 监视开销的简体中文体验；不分发 Google 官方程序、修改后的应用包或可执行文件。

> [!IMPORTANT]
> 本项目是非官方社区补丁，与 Google 没有隶属或背书关系。汉化只处理用户界面文案与模型显示提示词，用户消息、代码、终端输出和技术标识默认保持原样。

## 为什么选择本项目

市面上常见的社区汉化或增强方案多采用运行时 DOM 翻译或开启 `--remote-debugging-port` 的 CDP 注入；本项目专注**纯净、零开销、全链路原生中文体验**：

- **真·全链路覆盖（不止网页壳）**：除主渲染界面外，同时覆盖顶部系统菜单、系统托盘与桌面控制分组、原生右键菜单、更新器、加载页窗口按钮、SSH/WSL 独立页面、系统原生通知，以及 **`language_server` 8 处等长提示词补丁**（会话标题、子智能体角色名、工具摘要、实时焦点与步骤清单原生生成简体中文）。
- **Native 加载前替换，零闪烁、零后台开销**：2.33.0+ 生产态停用 DOM 监视器，长历史会话零运行时扫描开销，不闪英文、不拖慢界面。
- **纯本地离线，零额外攻击面**：**无需开启 `--remote-debugging-port` 调试端口**，不常驻后台 Sidecar 守护进程，不轮询私有 RPC，纯 Node.js 离线执行、不联网。
- **严格隔离防误翻，工程级安全可回滚**：默认隔离用户消息、代码块、终端、编辑器、文件名、模型名与内部枚举；安装前强制校验并锁定官方备份，异常自动回滚，随时双击一键还原官方英文；内置跨版本自动化防回退测试门禁。

> 维护说明：本项目按个人节奏跟进官方新版本（Windows x64 / macOS arm64 双平台实测）；官方升级若尚未适配，可先一键还原回官方英文，欢迎提交漏译截图或 PR。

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

## 当前适配版本（2.43.0）

| 项目 | 说明 |
|---|---|
| 当前适配版本 | **Antigravity 2.43.0**（macOS arm64、Windows x64） |
| 汉化架构 | 安装时读取语言服务自带的简体中文消息表，配合 `lib/frontend-rules-2430.json` 和共用词典，在本地 Hub 加载前完成汉化。常规运行不开启全局 DOM 监视器 |
| 语言服务提示词补丁 | 双平台各自绑定官方 `language_server` SHA-256 与 Windows `RSDS` 指纹，覆盖 **8 处等长提示词模板**（会话标题、子智能体 `Role`、并列子智能体 `Role`、通用/命令 `toolSummary`、`update_focus`、`update_steps` 与浏览器浮层 `intention`），内嵌 ZIP 逐字节不变 |
| 本轮核心更新 | 沿用官方中文并将人工覆盖从 550 条减至 160 条。补译首次使用提示、自定义工作区、节日额度重置、PDF 查看器和组织结算提示，防止语言实验回调将界面切回英文 |
| 回归门禁 | 检查消息 ID、变量与复数分支、最终脚本哈希和跨版本英文残留。运行时还需验证菜单、动态通知和后端下发的描述 |
| 运行要求 | Node.js；ASAR 解包/打包为内置纯 Node 实现，无需联网。Windows 完整性写入优先使用仓库内 `vendor/node_modules/resedit` |
| 发布语言 | 简体中文（25 个有序静态词典分片 `dicts/*.json`） |

> [!NOTE]
> **2.43.0 汉化后无需选择界面语言。**
> 原版已内置语言选择器，其显示受官方实验开关（`enable-i18n`）控制。补丁固定加载简体中文，无法通过该选项切换界面语言。为避免误导，补丁隐藏了「设置 → 外观 → 语言」、对应的设置搜索结果，以及自动语言提示条中指向该设置的「还原」按钮。语音听写语言仍可单独设置。
>
> 如果之前已安装显示语言选择器的 2.43.0 汉化补丁，重新运行新版安装脚本并重启应用即可隐藏该入口。如需恢复官方语言行为，请按[一键还原官方英文](#一键还原官方英文)卸载补丁。

> 本项目以当前官方版本、真实安装包和实际界面为准，不用词典总数代替真实覆盖率，也不承诺每个实验功能、低频错误或延迟加载界面绝对没有英文残留。2.33.0+ 本地 Hub 默认走 Native 前端；Native 交付失败或 SSH/WSL 远程 Hub 回退官方前端时，独立 SSH 对话框仍通过专用源码注入汉化。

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

- 仅支持包含 `app.asar` 的 2.x 安装目录；1.x 目录、未知参数或缺少有效路径都会在探测前直接拒绝。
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

## 汉化范围与防误翻译边界

### 覆盖范围

- **主渲染界面（Native 加载前替换 + DOM 兜底）**：侧边栏、概览面板、项目与工作区、远程项目菜单、会话过程与工具卡片、步骤清单、实时思考、模型选择与配额、设置、权限、快捷键、插件市场、智能体、MCP、知识库、计划任务、弹窗、下拉菜单、右键菜单与悬浮提示。
- **动态与组合文案**：相对时间、耗时、数量单复数、文件大小、Token 统计、快捷键标签、配额刷新提示、云端公告及复合错误链（保留路径、服务名、方法名、错误码与原始大小写）。
- **独立主进程与原生界面**：应用菜单（`menu.js`）、原生右键菜单（`ipcHandlers.js`）、托盘菜单及桌面控制分组（`tray.js`）、桌面控制原生通知（`computer/computerTray.js`）、更新菜单与提示（`updater.js`）、加载层与窗口按钮（`loadingOverlay.js`）、内置安装向导（`ideInstall/wizardHtml.js`）、WSL 启动页（`provisionSplash.js`）、SSH 远程断线/认证页（`dist/remote/*`）及主进程/浏览器系统通知。
- **后端语言服务提示词（`language_server`）**：等长替换会话标题、子智能体与并列子智能体显示角色名、通用/命令工具摘要、`update_focus` 实时焦点、`update_steps` 步骤标题与浏览器浮层 `intention` 说明（共 8 处），保留全部调用标识与参数校验规则。

### 隔离与防误翻译

以下区域默认不改写正文，未知英文形态原样回退：

- 用户消息容器 `data-testid="user-input-step"`（仅处理官方复制/撤销按钮的已知 `aria-label`）。
- 带有 `data-ag-localization-skip` 的元素及其后代。
- `script`、`style`、`code`、`pre`、`input`、`textarea`、`svg`、`canvas` 与 `contenteditable` 编辑区。
- Monaco 编辑器、终端、输出窗口、调试控制台、代码视图、纯文本文件查看器正文与交付件内容区。
- 设置搜索倒排索引、模型名、内部枚举、协议值、URL 与文件路径。

## 工作原理与安全边界

1. **通用事务保护**：安装前关闭目标 Antigravity 进程；首次安装校验并创建官方备份（备份缺失、无效、版本不匹配或已汉化时 fail closed）；重复安装先清理旧标记保持幂等；任一关键阶段失败自动回滚；卸载直接恢复官方备份。
2. **macOS**：同步更新 `Info.plist` 中的 `ElectronAsarIntegrity`，移除下载隔离属性；`language_server` 补丁后先保留 `allow-jit` 权限 ad-hoc 重签该二进制，再对外层 `.app` 执行深度重签与 `codesign --verify --deep --strict`。
3. **Windows**：保留 `app.asar.bak`、`Antigravity.exe.bak` 与 `language_server.exe.bak` 三类官方备份；打包 ASAR 后同步并回读 `Antigravity.exe` 的 `ElectronAsar` PE 资源（修改资源会使 Google 原厂 Authenticode 签名失效，还原官方 EXE 后恢复）。
4. **语言服务哈希策略**：默认在通过官方结构门禁（体积 > 1MB、全部已知模板唯一且未本地化）后写入 `.bak` + `.meta.json` 自举锁定本机哈希；可使用 `--strict-language-server-hash` 强制仅接受内置官方 SHA-256 白名单。

## 验证口径与项目结构

| 证据层级 | 可以证明 | 不能证明 |
|---|---|---|
| JSON、语法与 `node --test` | 词典有效、规则与跨版本防回退门禁通过 | 实际安装包结构无变化 |
| 官方二进制与 ASAR 解包重包 | 注入锚点命中、产物可生成且哈希匹配 | 每个界面在运行态均无英文 |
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
lib/renderer/                           按职责拆分的 DOM 兜底与动态翻译源码
tests/*.test.js                         词典、动态规则、跨版本防回退与安装安全回归
docs/images/                            README 实机界面截图说明文件
双击安装中文汉化.bat / .command          Windows / macOS 一键安装入口
双击卸载还原官方英文.bat / .command      Windows / macOS 一键还原入口
```

> 发布或复制源码时必须保留完整的 `lib/`、`lib/renderer/` 与 `dicts/` 目录；详细模块职责与注入面契约见 [仓库地图](.agents/skills/antigravity-localization/references/repository-map.md)。

## 历史版本记录

- **v2.41.1 / v2.41.2**：切换至官方内置 `i18n/zh-CN.json` 消息表 + 外层 Native 规则双层架构，补齐定时计划/后台定时器/倒计时/推迟提醒 24 小时制中文显示、边缘原生安全/设备/Passkey 弹窗，并统一 LLM 上下文 `tokens` 术语。[2.41.1 迁移与验收记录](docs/work/upgrade-2.41.1-2026-12-16.md)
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

- **提示缺少 Node.js 或 ASAR 工具**：需先安装 Node.js；ASAR 解包/打包已内置无需联网。Windows 如缺少 `resedit`，请确认仓库内 `vendor/node_modules/resedit` 与 `pe-library` 完整。
- **macOS 提示无法打开或无执行权限**：运行 `chmod +x *.command`，如系统拦截请在“系统设置 → 隐私与安全性”放行。重签为 Ad-hoc 属于修改本机资源后的预期行为。
- **官方更新后汉化消失或安装旧版本**：官方更新会替换 `app.asar`，确认本项目已支持新版本后重新运行安装脚本即可。主干仅保留最近纯 `i18n` 世代（`2.41.1+`）Native 规则清单；`<=2.40.1` 旧版客户端请检出对应历史标签（如 `v2.40.1`），否则将自动回退至 DOM 兼容模式。
- **设置搜索框搜英文关键词无结果**：2.41+ 官方启用本地化消息表后，设置面板按当前激活的中文文案匹配（例如搜索“浏览器”、“权限”），不再同时匹配英文原词，属于官方本地化检索预期行为。
- **为什么仍有少量英文**：可能是官方新增文案、实验功能、动态拼接或低频错误；提供截图与触发路径即可按官方包精准补齐。

## 致谢

感谢所有提供版本信息、真实界面截图、Windows/macOS 测试和翻译反馈的贡献者。
