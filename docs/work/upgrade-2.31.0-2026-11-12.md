# 2.31.0 平台适配记录 (Windows)

当前阶段：Windows 2.31.0 官方安装包对比、差异审计、Native 前端规则迁移生成、5 处截图漏译全面补漏与全量测试门禁通过；隔离 Candidate 生命周期演练（初始安装、重复安装幂等、官方还原）全部通过。

## 官方基线

官方更新安装包 `Antigravity-x64（2.31.0）.exe`（173,896,784 字节）Authenticode 包含有效 Google LLC 签名。从该包只读提取的核心文件基线核验：

| 文件或资源 | 体积 (字节) | SHA-256 |
|---|---|---|
| Antigravity.exe | `246,599,680` | `9f26f3863c47b3c6e0e1bbc1a0936c54e484c5a6a2c01823c358390c526e6c9f` |
| resources/app.asar | `5,274,972` | `03f3d09472c08a6225a6c2625d28839781c8e6596b8b6f57ff7ff5d575bdbbb4` |
| resources/bin/language_server.exe | `197,971,968` | `77b76711786bd78b51a6879fa57e66f9f5d398ac5d369cf8b5b3e2fb5cfc741b` |
| 内嵌原始 main.js | `11,871,831` | `00c7aa77bcd1f0bce710f98a97be1e10c0b0fe91770d79216c94b47f2e591308` |

- CodeView PDB RSDS 记录为 `52534453ae10defcc1a5118f4c4c44205044422e01000000`；
- 会话标题提示词在官方 2.31.0 中重构为带缩写保持要求的单一 624 字节模板；
- 八个常驻注入面、WSL 条件面及 Native 加载前交付通道保持完全可用。

## 版本差异与关键发现

1. **语言服务标题模板合并**：
   - 官方移除旧版 427 字节双模板，合并为单一 624 字节模板，增加了缩写与首字母缩略词保留规则（`Keep abbreviations and acronyms from the USER's request as-is rather than guessing what they stand for.`）；
   - 新增 `CONVERSATION_TITLE_PROMPT_2310` 与等长填充 `LOCALIZED_CONVERSATION_TITLE_PROMPT_2310`（471 字节 + 153 空格 = 624 字节），单模板精确命中与等长替换。
2. **二进制内嵌物理扇区安全红线**：
   - 严格遵循仓库准则：Windows `language_server.exe` 内嵌 ZIP 扇区已满，严禁修改 `lib/tool-card-headers-2290.js` 二进制扇区；
   - 所有后续卡片与漏译文案全部移至 Electron 外层 Native 规则清单（`lib/frontend-rules-2310.json`），享受无空间限制的安全扩展。
3. **用户 5 处截图漏译根因与彻底修复**：
   - **截图 0（模型选择器悬浮气泡）**：
     - 现象：`Gemini 4 Carbon is currently available to Ultra plan subscribers.` 显示为英文；
     - 根因：模型选择器组件中的 `s1`（`a.tagDescription`、`a.tagTitle`）和 `gnc`（`modelWarning`）在官方源码中裸传给组件，Native 模式下未接入 `__agFrontendText(...)` 调度；
     - 修复：在 2310 Native 规则清单中拦截这两个出口并接入 `__agFrontendText2290` 调度，并在 `dicts/common.12-transitional-notices.json` 中补齐 `Gemini 4 Carbon` 家族订阅及可用性文案。
   - **截图 1（Git / 搜索筛选栏 `No Results`）**：
     - 现象：筛选栏无匹配时显示 `No Results`；
     - 修复：在 `dicts/common.09-browser-conversations.json` 中补充 `"No Results": "无结果"`，并在 2310 规则清单中精确替换。
   - **截图 2（会话列表卡片 `Outside of Project`）**：
     - 现象：悬浮提示或卡片辅助信息显示 `Outside of Project`；
     - 修复：在 `dicts/common.10-access-notifications.json` 中补充词条，并在 2310 规则清单中将独立标签 `"Outside of Project"` 替换为 `"项目外部"`。
   - **截图 3（定时计划下拉 `Custom…` 与 `Every weekday`）**：
     - 现象：触发器下拉项中 `Custom…` 与 `Every weekday` 未汉化；
     - 修复：在 `dicts/common.08-projects-scheduling.json` 中补充词条，并在 2310 规则清单中完成替换。
   - **截图 4（插件市场 `More Plugins` 货架整组英文回退）**：
     - 现象：`More Plugins` 货架标题及描述变为英文；
     - 根因：`catalogHelper.group` 具有防御机制 `group.items.every(known)`，官方 2.31.0 新增了 6 款插件（Gmail、Arize AX、Granola、invideo、Neo4j、Spacefast），因未录入已知插件列表导致整个货架判定未知而回退英文；
     - 修复：在 2310 清单 `catalogDisplay.items` 中精准录入这 6 款插件的规范中文字段，解锁整货架汉化。

## 工具卡片与活动状态外层 Native 规则补齐

为彻底根治 Native 模式下 DOM 监视器下线后工具卡片英文残留问题，在外层规则清单中补齐以下 14 组核心规则：
1. **活动栏状态汇总（`Dyc`/`Eyc`）**：`Running command`（正在运行命令）、`Exploring`（正在探索）、`Working`/`Thinking`（正在工作/正在思考）、`Explored`（已探索）、`Ran commands`（已运行命令）、`Done`（完成）；
2. **工作耗时与状态**：4 处 `Worked for` 统一映射为 `已工作`；
3. **单步工具卡片前缀**：覆盖 `run_command`、`read_file`、`edit_file`、`write_file` 的全部运行与完成前缀（`Running/Ran/Reading/Read/Editing/Edited/Writing/Wrote`），以及 `Rejected/Canceled/Interrupted/Errored` 执行终态；
4. **终端退出码**：`· Exited with code (-?\d+)` 替换为 `· 退出代码为 $1`；
5. **任务日志**：`Analyzing/Analyzed Task Log` 替换为 `正在分析/已分析任务日志`；
6. **规则合流**：规则数扩充至 3107 条，零重叠、按偏移保序，且产物通过 `vm.Script` 完整语法验证。

## 验证与门禁证据

1. **语法与静态测试**：
   - `node --check localization_engine.js`：0 错误；
   - 24 个词典分片 JSON：全部通过 `JSON.parse`；
   - `git diff --check`：0 警告；
   - `node --test tests/ui-2310.test.js`：5/5 全部通过。
2. **全量单元测试**：
   - 471 项测试中，469 项 pass，0 项 fail，2 项 skipped（耗时约 104 秒）。
3. **隔离 Candidate 生命周期演练**（`D:/antigravity-localization-evidence/2.31.0-candidate`）：
   - 初始安装：成功生成加载前中文源码，同步 ElectronAsar 完整性哈希，成功生成官方备份；
   - 重复安装：提示 `language_server 会话标题语言补丁已存在`，完全幂等；
   - 官方还原（`--huifu`）：三件核心文件（`Antigravity.exe`、`app.asar`、`language_server.exe`）还原后 SHA-256 与官方分发包 100% 逐字节一致。
