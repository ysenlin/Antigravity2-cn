# Antigravity 2.13.0 第三方审计 · 第二轮（对 Gemini 复审反馈的复核）

日期：2026-09-12  
基线：官方 `app.asar.bak` + `Code Cache/js` 最大 15 个缓存 + `language_server` 抽样  
对照：当前工作区 23 份词典 + 渲染层 `lowerMap` + 已写入的动态前缀规则  
门禁：`node --check localization_engine.js` 通过；`node --test` **80/80 通过**

## 1. 对 Gemini 复审处置的复核

### 1.1 采纳部分 — 同意

第一轮 145 项候选中，Gemini 声称：

- 静态词条 123 条
- 动态正则 16 条（写入 `lib/renderer/dynamic-activity-errors.js`）

抽样复核（FORCE 清单 80+ 项）确认下列已覆盖：

| 类别 | 样例 | 状态 |
|---|---|---|
| 瞬间状态 | `Checking agent Google Drive access...` / `Connecting to language server...` / `Loading token usage...` / `Creating Sidecar` | 已覆盖 |
| 二级菜单 | `Run in a new worktree` / `Open Setup Window` / `Send Queued Message` / `Manage Hooks` / `Merge Strategy:` | 已覆盖 |
| Drive/Worktree | `Google Drive` / `Previous Worktrees` / `Search past worktrees...` / `Worktrees are not available for this project` | 已覆盖 |
| 设置说明 | sandbox / allow-deny / Drive 权限长句 | 已覆盖 |
| 动态错误 | `Failed to fetch branches for project X` / `Upload error: …` / `Total media size exceeds N MB limit` | 规则已写入 |

### 1.2 拒绝项 — 同意，维持不译

| 条目 | Gemini 理由 | 第三方复核 |
|---|---|---|
| `Permissions;Appearance;…` 等 3 条 | 设置搜索倒排索引 | **同意**。汉化会破坏英文关键词搜索，应永久排除 |
| `Failed to extract element context:` / `Failed to extract range context:` | Monaco 内部 console 调试 | **同意**。非用户可见 Toast/弹窗 |
| `Best of N (` | 代码拼接碎片 | **同意**。完整键 `Best of N` 已覆盖 |

补充建议：把「倒排索引」形态（`;` 连接的设置页关键词序列）写进审计过滤器，避免下轮再误报。

## 2. 第二轮仍缺口（真实 UI，词典/dynamic 均未覆盖）

FORCE 复核后仍有 **约 40** 条高置信缺口。按处置优先级：

### P0 — 瞬间状态 / 连接与会话切换（最符合用户体感）

| 原文 | 出现频次(缓存) | 建议 |
|---|---|---|
| `Setting up new context...` | 3 | 静态词条 |
| `Lost connection to the language server. Agent features may not work.` | 8 | 静态词条（警告条） |
| `Lost connection to the remote instance. Please wait a minute or refresh the page.` | 1 | 静态词条 |
| `Auto-dismissed due to conversation switching` | 4 | 静态词条 |
| `Setup may take over 5 minutes. Please keep this screen open during setup.` | 3 | 静态词条（安装向导） |
| `Error checking microphone availability:` | 10 | 动态前缀或静态+变量 |
| `There was an error with your authentication. To log in, click ` | 10 | 动态前缀（后接链接/按钮） |

### P0 — 错误前缀家族（应补动态规则，与已有 `Failed to read file` 同族）

| 原文 | 建议 |
|---|---|
| `Failed to stat file ` | 动态：`无法获取文件信息: $1` |
| `Failed to build code block, falling back to plaintext:` | 动态/静态前缀 |
| `Attachment error: ` | 动态：`附件错误: $1` |
| `MCP error: ` | 动态：`MCP 错误: $1` |
| `No MCP servers found for "` | 动态，保留服务名 |
| `Successfully imported project:` | 动态，保留项目名 |
| `Select model, current: ` | 动态，保留模型名（或已有 `Select Model` 需扩展） |

### P1 — 二级/三级菜单与面板标签

| 原文 | 建议 |
|---|---|
| `Generate rules` | 静态（注意与已覆盖的 `Generate personalized rules` 区分） |
| `Subagent Overview` | 静态 |
| `Sidecar View` | 静态 |
| `Agent Security Settings` | 静态 |
| `Agent Host Address` | 静态 |
| `Safe Merge` | 静态 |
| `Unknown Environment` | 静态 |
| `Unknown Server` | 静态 |
| `No projects found` | 静态（空状态） |
| `Web (desktop)` / `Web (mobile)` | 静态（注意已有带 remote control 的长键，勿重复覆盖错位） |
| `AI Credits Used to Generate Response` | 静态 |
| `Max tokens until compaction info` | 静态 |
| `Cannot send message to subagent.` | 静态 |
| `Permission` / `Quota`（单词标签） | 谨慎：短词易误伤，建议只在属性/特定选择器上下文翻译 |

### P1 — 设置说明（二级设置页）

| 原文 | 建议 |
|---|---|
| `Configure editor-specific behaviors and shortcuts.` | 静态 |
| `Configure tab completion, suggestions, and navigation behavior.` | 静态 |
| `Manage your notification preferences.` | 静态 |
| `Add an MCP server above or add a custom one via the MCP Config.` | 静态 |
| `Allows the agent to access files outside of your current workspace.` | 静态 |
| `Customization token budget exceeded. Large customizations will be truncated.` | 静态 |
| `If enabled, you can manage your conversations from the companion website.` | 静态 |
| `There are no customizations enabled.` | 静态 |
| `A Gemini-powered security agent decides if commands should be auto-approved.` | 静态 |
| `To configure browser control, please open the machine to enable and configure browser.` | 静态 |
| `The conversation's workspace does not match the current workspace.` | 静态 |
| `Drive settings are also managed` | 静态/动态前缀（句子可能截断） |
| `Open SSH connection in setup window. When finished, you will be able to select the workspace in the sidebar.` | 静态（向导） |
| `Configure your content sources or your generated CSS will be missing styles.` | 静态（插件/扩展说明） |

### P2 — 可再观察 / 可能为内部或产品代号

| 原文 | 建议 |
|---|---|
| `Failed to resolve git folder in enrichment` | 倾向 console/内部；若 UI Toast 再译 |
| `running this command outside the sandbox` | 可能是错误详情片段，需看完整句 |
| `using this MCP tool` | 片段，需看完整组合句 |
| `Drive settings are also managed` | 句子可能不完整，优先动态前缀 |
| `Inherit Editor` / `Project Agent` / `Project Folders` / `Project General` | 标签，可译但优先级低于上表 |
| `Work in Google3…` / Fig / CitC / Jetski | **维持不译**（内部产品代号） |

## 3. 与第一轮的差异结论

1. Gemini 对第一轮主清单的修复 **有效**：P0 瞬间状态与 Drive/Worktree/二级菜单主干已进词典。
2. 拒绝的 6 条 **判断正确**，无需回补。
3. 第二轮新暴露的，主要是：
   - 连接断开 / 向导等待 / 会话切换自动关闭等 **更深层瞬间状态**；
   - `Failed to stat file`、`Attachment error:`、`MCP error:` 等 **错误前缀家族未闭合**；
   - 设置页二级说明、子智能体/Sidecar/安全面板等 **三级入口标签**。
4. 静态差集方法对「拼接句子」「仅属性文案」仍有盲区；运行时截图验收仍不可省略。

## 4. 建议的下一轮最小修复集（若授权）

1. **动态规则**（先写失败测试）：`Failed to stat file`、`Attachment error:`、`MCP error:`、`No MCP servers found for`、`Select model, current:`、`There was an error with your authentication. To log in, click`、`Error checking microphone availability:`、`Successfully imported project:`。
2. **静态词典**：P0/P1 表中约 25–30 条完整句/标签。
3. **测试**：`tests/dictionaries-settings.test.js` 或对应领域测试补回归；保持未知输入原样回退。
4. **不在本轮处理**：倒排索引、Monaco 主题色、框架内部错误、内部代号。

## 5. 证据边界

- 本报告为静态字符串差集 + 词典/dynamic 覆盖核对，**未**做真实安装 UI 点击验收。
- 缓存最新大文件仍偏 2026-08；`language_server` 为 2026-09-11 官方包。低频新菜单可能仍未出现在缓存。
- 工作区仍有未提交改动；本文件为审计产物，未改词典/引擎。

## 6. Gemini 第二轮修复落地完成记录（2026-09-12 已落地）

已按照上述建议的最小修复集全部落地并闭环：
- **静态词条采纳补全**：**32 条**（已安全归入 `common.02`, `common.03`, `common.06`, `common.08`, `page_settings.01`, `page_settings.02`, `page_settings.03`, `page_settings.04`, `page_settings.05`, `page_settings.08`）。
- **动态错误与断连规则补齐**：**8 组**（已写入 `lib/renderer/dynamic-activity-errors.js`，包括 `Failed to stat file`、`Attachment error:`、`MCP error:`、`No MCP servers found for`、`Successfully imported project:`、`Error checking microphone availability:`、`There was an error with your authentication...` 等）。
- **P2 维持排除项**：Google3 / Fig / CitC / Jetski 等内部代号及单字 `Permission` / `Quota` 保持原样不译，避免误伤。
- **验证门禁**：新增 `test('covers Antigravity 2.13.0 round2 audit findings...')` 单元测试，`node --test` **81/81 全部通过**，全仓 23 份字典 JSON 解析校验与 `git diff --check` 完全干净。
