---
name: antigravity-localization
description: Use when maintaining this repository's Antigravity 2.x Simplified Chinese localization, including version upgrades, missing-English audits, screenshot fixes, Windows conversation tool cards, dynamic or composite text injection, Electron ASAR installation and restore, Windows ElectronAsar integrity, UI acceptance, repository governance, or dev/main/tag release preparation.
---

# Antigravity 汉化维护

## 核心原则

以当前官方包中实际提供界面的代码和运行窗口为依据。常规渲染注入位于 `app.asar`，已适配的 Windows 会话工具卡片使用语言服务提供的前端。静态词条、动态组合文案和独立进程界面分别验收。

## 先判断任务范围

- 截图或单条漏译：只定位真实英文、补最小词条或规则、增加定向回归测试，不启动全版本审计。
- Windows 工具卡片漏译或误改时，先用[仓库地图](references/repository-map.md)定位组件与 DOM 各自负责的字段，再按[工具卡片验收步骤](references/dynamic-acceptance.md#工具卡片的真实会话回归)核对实机会话和生成产物。
- 版本升级或“检查遗漏”：完整执行下方流程，并读取 [references/upgrade-checklist.md](references/upgrade-checklist.md)。
- 版本升级、会话过程或通知的动态验收：同时执行 [references/dynamic-acceptance.md](references/dynamic-acceptance.md)，分别记录旧场景回归、新模板适配和目标平台 UI 结果。
- 仓库结构、注入面或治理调整：读取 [references/repository-map.md](references/repository-map.md)，先判断现有根规则、Skill 和测试是否已足够，不默认增加下层 `AGENTS.md`。
- 安装/还原：先检查官方备份与目标路径；修改已安装程序和结束进程都属于运行态操作。临时副本只用带标记的 `--isolated-copy` 模式，且不能作为真实安装证据。
- 发布：只有用户明确授权后才提交、同步 `main`、打标签或推送。

## 版本升级流程

1. 检查 `AGENTS.md`、`git status`、当前分支和近期提交。保留无关改动。
2. 记录官方新版本号以及未汉化的 `app.asar`、Windows `Antigravity.exe` 哈希；先只读提取并确认结构，不把旧备份、临时副本或已注入产物误当新版本。
3. 版本升级或全面漏译审计前，在确认目标进程已退出后，只清理可自动重建的运行时代码缓存（Windows: `%APPDATA%\Antigravity\Code Cache\`，macOS: `~/Library/Application Support/Antigravity/Code Cache/`）。不要清理登录态、会话存储、Preferences、User、词典与业务数据。清理后启动目标版本并实际打开相关界面，再读取新生成的 V8 缓存。
4. 对比前后版本的 ASAR 文件清单、目标 bundle 和可见英文，分类为：新增、改文案、移动、废弃、动态模板、技术标识。
5. 静态完整文案写入最合适的 `dicts/*.json`；带数量、大小、路径、错误码、方法名或服务名的文本使用窄范围组合翻译，并原样保留变量和大小写。禁止产出「中文词条 + 英文尾巴」的混排译文。
6. 单独检查渲染层、主进程和不加载主 preload 的界面。不要假设 `MutationObserver` 能覆盖原生菜单、托盘、系统通知或安装向导；二/三级菜单与下拉选项要在真实打开路径下抽检。
7. 先写能复现遗漏的测试，再改字典或引擎。动态规则至少覆盖原始样例、一个变体和未知输入回退；对已出现的中英混排样例必须有回归。
8. 先在隔离副本执行 Candidate，再在获得运行态授权后执行真实安装/还原循环和可见 UI 验收；明确每项结论的证据层级。
9. 删除仅在官方新版本中确实消失且引擎不再需要的旧词条。字符串未出现不等于功能废弃，先检查是否移动、延迟加载或改为动态生成。

## 翻译决策

| 原文形态 | 处理方式 |
|---|---|
| 稳定且完整的可见字符串 | 精确字典键 |
| 含变量的固定句型 | 解析模板后重组，保留变量 |
| 动态错误前缀家族（`Failed to...`、`Attachment error:...`） | 窄范围正则组合注入，严禁硬切半截静态词 |
| 搜索倒排索引/分词序列（如 `;` 分隔词串） | **严禁汉化**，避免破坏设置面板检索能力 |
| 首尾带空格的 UI 文本 | 确认加载器 `normalizeText` 截断特性，改用动态正则或独立节点规则 |
| 错误链、MCP 方法和错误码 | 组合翻译，仅翻译自然语言和已知代码说明 |
| `title`、`placeholder`、`aria-label` 等 | 属性翻译路径并做实际生成脚本测试 |
| 原生菜单、托盘、更新菜单、系统通知、独立向导 | 对对应 bundle 做幂等定向注入 |
| 编译进语言服务的会话标题提示词、子智能体 `Role` 显示名说明 | 版本与哈希锁定的等长二进制替换，保留官方备份和 `TypeName`/内部名称；macOS 补丁后重签 `language_server` |
| 内部枚举、协议值、路径、URL、模型名、代码、控制台日志 | 默认不翻译 |

## 完成标准

至少运行：

```powershell
node --check localization_engine.js
node --test
git diff --check
```

再按任务风险验证 JSON 可解析、注入标记仅一份、ASAR 可读、Windows 三类官方备份与 `ElectronAsar` 回读一致、所有已知标题模板逐一命中、失败可回滚、还原后官方哈希恢复、应用冷启动稳定。发布前必须重新获取远端，并独立核对 `HEAD`、`origin/dev`、`origin/main` 和注释标签的 peeled commit。发布时在 `dev` 保留开发提交，用 `--no-ff` 合并到 `main` 生成发布提交，标签只指向该 `main` 提交；迁移已有标签时必须以远端旧标签对象作为 lease。

结束任务前，按根 `AGENTS.md` 的更新机制检查本轮是否暴露了重复纠错、结构变化或新的安全不变量：实现分布更新仓库地图，版本/平台流程更新升级清单，可执行约束写测试；只有用户明确要求沉淀时才修改 Skill 本身。

## 禁止误判

- 词典测试通过不代表 UI 无英文残留。
- 审计差集只做 exact 键会误报；必须并入渲染层 `lowerMap`，并在修复后用 `generateJs()` 产物（`translateTextNode`/`translateAttribute`）对 FORCE 清单做“必须译/禁止译”实测。
- 启动成功不代表动态错误、悬浮提示和低频状态已验收；主进程启动时间须晚于安装写入时间。
- 严禁汉化设置搜索倒排索引分词序列（`;` 或空格分隔的分区名序列，如 `Permissions;Appearance;...`），会导致核心搜索能力失效。
- 严禁将带动态后缀的半截英文（如 `Failed to open `）强行截断存入静态字典，导致拼接断层。
- 活动动词（`Running`/`Checking`/…）规则不得把长英文说明句改写成“中文动词 + 英文尾巴”混排。
- 字典键在加载器中会被 `trim()`，依赖首尾空格的 UI 字符串不能作为静态带空格 key。
- Windows 为同步 ASAR 完整性会修改 EXE 资源并使原厂 Authenticode 签名失效；必须保留并验证 `Antigravity.exe.bak`，不能要求安装后 EXE 哈希保持官方值。
- 不用词条数量衡量覆盖率，不用模糊短片段替换，不静默吞掉注入点未命中。
- 不在临时副本或离线 Candidate 中结束本机进程，也不把隔离模式结果写成真实安装验收。
- 本项目只发布简体中文，不恢复 `dicts_tw`、繁体脚本或繁体文档。
