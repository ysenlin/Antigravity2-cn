# Antigravity 2.43.1 之后汉化路线收敛记录

2026-12-25，基于干净官方原版 Antigravity 2.43.1（Windows x64，`language_server.exe` SHA-256 为 `4983d9bda866057ad119e6635f268eeb1f0a6fa26d7155a703d3ca7b58152674`，原厂签名 `Valid`）的实测与讨论，确定下一阶段减法与长期演进方向。

## 一、已确认的方向决策

1. **交还语言开关与入口（自 2.43.1 `dev` 起）**
   - 汉化包默认假设目标语言为简体中文，不再隐藏官方语言选择入口（`y6e`）、设置搜索语言项（`showLanguage`）与自动切换还原按钮（`auto-locale-butter-bar-revert`），亦不再强制锁定 `v7e` 启用态。
   - 保留官方 `p6e(...)` 的 `enabled` / `storageService` / `autoSwitchMode` 初始化流程，仅通过条件 `fetchFn` 拦截 `i18n/zh-CN.json` 返回修订中文表，其余语言透传官方加载。
   - **已知边界（显式披露，不扩展为多语言适配）**：当用户切至 `en`/`ja` 或灰度 `fa=false` 冷启动时，官方消息表（`chrome.i18n.getMessage`）准确回退至对应官方语言，但未进官方消息表的硬编码补充规则（如 `aBa({ window: "weekly" })` → `每周限额`）及原生外壳仍固定输出简体中文；如需完整非中文界面请使用一键还原。
2. **移除生产 DOM 兜底监视层与 `preload` 重复词典（已在 2.43.1 `dev` 完成离线落地）**
   - 官方已进入 `i18n` 灰度期，不再保留跨版本空窗期的全局 DOM `MutationObserver` 兜底代码，未适配版本在安装预检（停进程、写备份前）直接 fail-closed 拒绝安装。
   - 生产 `preload.js` 的 `generateJs()` 注入片段仅保留 `window.Notification` 翻译管道与共享纯函数，在追加精确别名之前从静态词典派生 `longEntries`（保持 4,926 项原序且不污染非精确输入），注入片段体积从 981,535 B 降至 568,129 B（约 -42.1%，指注入片段而非完整 `preload.js`）；`generateLegacyDomScript()` 仅保留给离线审计与历史 DOM 夹具。
3. **长期定位：只做官方 `i18n` 补充**
   - 官方 `i18n/zh-CN.json` 已有 7,577 条消息；`i18n.overrides` 已从 2.41.1 的 613 条收敛至 2.43.1 的 160 条。
   - 规则基线区分：**发布标签 `v2.43.1`（`main`）保留 873 条规则**（含 4 条语言控制锁/隐藏规则）；**`dev` 预演基线为 874 条规则**（撤除 4 条语言控制规则 + 补齐 3 处历史遗留 `wB` 紧凑时间出口 + 2 处窄范围工具卡片展示出口：`OQd`/`PQd` 偏移 `9687780` 默认原样透传、`XQd` 偏移 `9696973` 仅对 `manage_task(Action:"list")` 与 `run_command` 展示分支显式启用，不改动 `V`/`rawTarget`/`stepRenderInfo` 或其他调用者）。
   - **升级门禁基线说明**：若拿 `dev` 规则清单对照旧发布标签 `v2.43.1` 运行 `check-upgrade-regression.js --phase end`，出现的 7 项差异全部属于上述预期的语言控制撤销（含 3 个派生字面量）；后续适配新版本（`> 2.43.1`）应直接以 `dev` 的 2.43.1 清单为基线对比，**不要全局放宽防回退门禁**。

## 二、干净官方 2.43.1 对照实测结论

针对 `lib/title-prompt.js` 维护的 8 处 `language_server` 运行态提示词，在未修改任何官方二进制的条件下完成对照：

| 类别 | 包含项（共 8 处） | 是否受用户全局 Rule 控制 | 2.43.1 无补丁实测现象 |
|---|---|---|---|
| **独立标题生成器（1 处）** | `CONVERSATION_TITLE_PROMPT_2310` | **不受控**（独立轻量请求，不加载用户 Rule） | **仍生成英文标题**（已由用户实测确认） |
| **工具参数描述（7 处）** | `SUBAGENT_ROLE`、`SUBAGENT_SIBLING_ROLE`、`TOOL_SUMMARY`、`COMMAND_TOOL_SUMMARY`、`UPDATE_FOCUS`、`UPDATE_STEPS_TITLE`、`BROWSER_INTENTION` | **受控**（主会话模型生成的工具调用参数） | 默认仅写“默认用简体中文沟通”时，模型倾向跟随英文 schema 示例（如 `toolSummary` 输出英文）；显式要求后可直接输出中文 |

### 最终决策（现阶段）

- **暂不使用全局 Rule 软约束替代**：8 处 `language_server` 运行态提示词（1 处独立会话标题 + 7 处工具参数）现阶段统一继续走安装期等长注入修改，保证开箱即用、不依赖用户配置额外规则。
- **可否整体退化为标准 Antigravity 插件？**
  - 现阶段暂不整体退化；原生外壳（菜单/托盘/右键菜单/独立页/安全弹窗）、`i18n/zh-CN.json` 覆写、未进表硬编码（如 `Ran commands, edited file`、`Ran`、`Created`）、后端动态推送标签和插件市场卡片仍需安装期补丁承担。

## 三、进展分层与下一版本（> 2.43.1）执行清单

### 已在 `dev` 完成（仅离线门禁与官方二进制 VM 回放）

- [x] 交还官方语言控制（移除 `y6e`、`v7e`、`showLanguage`、`auto-locale-butter-bar-revert`，保留官方 `p6e` 参数并仅对 `i18n/zh-CN.json` 走条件 `fetchFn`），补齐 `en`/`ja` 切换、灰度 `false` 异步 settle 与 `aBa` 简中边界交叉回归。
- [x] 移除生产 `observer.js` / `guards.js` / `translateNode` 与重复词典物化（`generateJs()` 注入片段由 981,535 B 降至 568,129 B，约 -42.1%），并确保 `longEntries` 在追加别名前从词典派生。
- [x] 统一 `OFFICIAL_OWNER_SHA256`、`isSupportedNativeVersion`、`requiredNativeOwnerSha256`、`SUPPORTED_DELIVERY_VERSIONS` 与 `>= 2.42.0` 自动 `serviceLabel` 一致性门禁，未适配版本安装预检 fail-closed 拒绝。
- [x] 补齐 2.43.1 历史遗留的 3 处 `wB(...)` 紧凑时间裸传出口（偏移 `9300267`、`9627663`、`12148234`），仅包裹显示值，不全局替换 `wB`，并补齐真实 Native 出口回归测试。
- [x] 补齐实机动态验收发现的两处 P2 工具卡片标题漏译（`OQd`/`PQd` 偏移 `9687780` 默认保持原样 + `XQd` 偏移 `9696973` 仅对 `manage_task(Action:"list")` 下的 `0 tasks`/`1 task`/`N tasks` 与 `run_command` 末尾 `· Exited with code N` 显式传参渲染）：共享 `OQd` 其他调用者、非目标工具（`send_message`/`list_directory`/`read_file`/`manage_task(status)`）、`fQd` 的 `rawTarget` 与原始 `stepRenderInfo` 均保持原样。

### 待下一版本适配与实机验收

- [ ] 适配 `> 2.43.1` 官方新版时，直接以 `dev` 基线（874 条）运行 `check-upgrade-regression.js`，对照新版官方 `i18n/zh-CN.json` 继续退还 `i18n.overrides` 并清理已入表偏移规则。
- [ ] 现阶段继续保留 `language_server` 全部 8 处运行态提示词等长注入补丁（暂不切 Rule）。
- [ ] 补齐 Windows / macOS 实机「安装 → 幂等重装 → 实机核验官方 `enable-i18n` 灰度与 UI 冒烟 → `--huifu` 还原」验证记录。
