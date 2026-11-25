# Antigravity 2.35.1 简体中文适配

本次从 `dev` 既有的 `2.34.0` 基础继续适配。对 `E:\迅雷下载` 中的 Windows x64 安装包（已核验 Google LLC Authenticode 签名）与 macOS arm64 DMG（已解包核验二进制与 ASAR）进行了只读解包和差异审计。两个平台的官方 `app.asar` 与内嵌前端 `main.js` 分别逐字节一致，各自平台的 `language_server` 使用独立 SHA-256 做安装与还原预检。

| 官方输入 | macOS arm64 | Windows x64 |
|---|---|---|
| 安装包 SHA-256 | `be9694a3baff68c4126c4e298990d8f33309a471f6941936c377989602d163a6` | `b90d07974759f2f267be4c966ec7e62839b0873b2aa7d2732e74de955a077df0` |
| 语言服务 SHA-256 | `c27cb2c84b7fbd7f9bc0aaf824bf77b5ae35744bf541280d1213bee6ce45c8a6` | `73ce9a2405b455a93d1f13db2ae555da50406110217a349b6dd85c377fbdb9d1` |
| 官方 ASAR SHA-256 | `9f0aad7274795d7fbde04931d96b348dcfc5f3d81d7373e6b70aeb09307442df` | 同左 |
| 官方内嵌前端 SHA-256 | `f039eca519f153aeac9a0f1d10abc7afd8ff4b8009ef78d684669a3c7955f54d` | 同左 |

## 新版差异

- **ASAR 注入面与宿主变化**：2.35.1 官方 `app.asar` 共 180 个非 `node_modules` 文件，移除旧的 `dist/computer/{hud,hudAgents,hudState}.js`（改由原生 Swift `agy-desktop-helper` 承担，与既有 `desktop-hud` 条件注入保持兼容），新增 `dist/appChannel.js`、`dist/computer/idleProbe.js`、`dist/computer/permissionGuide.js`、`dist/customWindowControls.js`；三个 Native 宿主插入点（`main.js init`、`utils.js hub`、`customScheme.js scheme`）均保持唯一命中，八个常规注入面与 WSL/SSH 注入通过隔离打包。
- **语言服务提示词结构变化**：2.35.1 中 `run_command` 改为动态构建参数 schema，二进制内不再包含 `json:"toolSummary" ...` 字段前缀（0 次命中），但 `COMMAND_TOOL_SUMMARY_DESCRIPTION` 仍独立唯一出现一次；`lib/title-prompt.js` 在 `commandSummaryFieldCount === 0` 时自动定位并等长替换该独立说明，其余三处（会话标题、子智能体角色、通用任务摘要）继续逐一唯一匹配。Windows 与 macOS 官方二进制均已用实际官方样本通过四处提示词的等长补丁及内嵌 ZIP 逐字节保留测试。
- **内嵌前端与 Native 清单（`lib/frontend-rules-2351.json`）**：生成 3,803 条有序无重叠 Native 规则，`vm.Script` 语法通过，Native ID（`outputSha256`）为 `013545ef94fa214bc0c102b4c9fccbb8a0109950c9497c7f76ef6917450f5ee8`。主要新特性与迁移覆盖：
  - 内联权限卡片重做（`Fzc` 对含加粗强调段的 `labelParts` 保持原始命令/域名并在外围短语中文化；`VYc` / `WYc` / `g7c` / `Permission decision` / `Yes, allow for this task` / 权限授予展示）；
  - 行内问答与状态卡片（`No longer active`、`Expired · Action not taken`、`Answered in chat`、`Recommended`、`Type your own answer`）；
  - 侧边栏收件箱模式与筛选重构（`Inbox Mode`、`Working Section`、`Auto-Resolve`、`All caught up`、`Resolved`、`Returned conversation to Inbox`、`Sort Conversations`、`Show Automations`、`Show Plugins`）；
  - 设置与账户 Sentence-case 迁移（`Enable sounds for agent`、`Your plan`、`Not signed in`、`Available AI credits`、`Device name`、`Google One referral`、`Invite a Friend`、`Pick one of these themes under Preset in Settings > Appearance.`、`Open Appearance`）；
  - 语音听写语言多选排序（`Dictation languages`、`Auto-detect (browser defaults)`、`#1 Primary` 与「新」徽标）、编排器模型选择模式（`Model selection`、`Default (Gemini Pro)`）与插件权限详情（`Plugin permissions`、`Allowed by you`、`Included with plugin`）；
  - 附加提问「作为新会话继续」（`Continue as a New Conversation` / `Continue in Current/Shared/New Workspace`）、查看器与 RTL 方向切换（`Open with`、`pic` 查看器列表、`Switch to RTL text direction`）、个人/团队自定义智能体（`For Me`、`For My Team`、`What should this agent accomplish?`）、远程/本地克隆与后台任务完成后的排队提示；
  - 同步修正 `Odd` / `G5` / `l.option.label` 中已失效的 `lW.test(...)`  minified 标识符引用为字面量正则 `/-(low|medium|high|xhigh|max)$/.test(...)`，`G5` 徽标与悬浮提示接入 `__agFrontendModelBadgeLabels2290` + `__agFrontendText2290` 调度（补充 `Paid Pro`、`Available on paid Google AI Pro and Ultra plans. Not included with your current plan.` 及 `Use <Model> for better quality with lower quota usage. Leaving on <Date>.` 静/动态覆盖），修正 `knowledgeArtifacts`「新」徽标（不再误用「新建」）、`GenericTool` 变量绑定、`qe` 全局权限作用域变量及 `SlashCommandType`（`G.SlashCommandType`）绑定。
- **历史清单哈希刷新**：同步刷新了 `2290`、`2310`、`2312`、`2320`、`2340` 清单的 `helperSha256` 与 `outputSha256`（由对应真实输入重新计算）；`2291` 与 `2330` 因当前机器未留存对应的 `inputSha256` 原始样本，仅更新了 `helperSha256`（对应 `2330` `outputSha256` 未基于二进制重算）。

## 已完成验证（Windows 离线 + 隔离副本）

- **静态与新增单测**：新增并运行 `tests/windows-2351.test.js`、`tests/darwin-2351.test.js`、`tests/dictionary-2351.test.js`、`tests/frontend-source-2351.test.js`（注入真实 2.35.1 官方前端及 Windows/macOS 官方 `language_server` 样本，13 项全部通过）。
- **Windows x64 `--isolated-copy` 全生命周期演练**（临时副本目录，未触碰本机真实安装目录，未终止用户进程）：
  - 严格模式安装：生成配对备份（`Antigravity.exe.bak`、`app.asar.bak`、`language_server.exe.bak` + `.meta.json`），ASAR 内核及三个 Native 宿主锚点均为单一注入标记，`dist/ag-cn/manifest.json`（`version: "2.35.1"`）与 `Antigravity.exe` `ELECTRONASAR` 资源回读一致；`language_server.exe` 四处提示词 4/4 本地化且保留内嵌 ZIP。
  - 重复安装幂等：第二次安装后 ASAR 与 EXE 与首次逐字节一致，`language_server.exe` 识别已补丁状态并保持备份完整。
  - 还原（`--huifu`）：`Antigravity.exe`、`resources/app.asar` 与 `resources/bin/language_server.exe` 均恢复至安装前官方 SHA-256，备份与元数据全部清理。

## 未测试与边界说明

- 本轮**未修改**用户本机实际安装的 Antigravity，**未启动**真实 Electron 窗口或交互 UI 验收（所有 UI、悬浮提示、系统通知、实时设置与侧边栏交互均为未测状态）。
- macOS 仅在本机 Windows 上完成 DMG 解包、哈希绑定、ASAR 注入跳过已移除桌面浮层的单元测试及 `language_server` 四处提示词二进制补丁测试；**未在 macOS 实体机上执行 `codesign`、冷启动或 UI 验收**。
- 受机器样本所限，`2.33.0` 与 `2.29.1` 的 Native 清单 `outputSha256` 未在本轮基于对应二进制重新计算。
