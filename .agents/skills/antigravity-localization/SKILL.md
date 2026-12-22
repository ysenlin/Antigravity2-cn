---
name: antigravity-localization
description: Use when maintaining this repository's Antigravity 2.x Simplified Chinese localization, including version upgrades, missing-English audits, screenshot fixes, Windows conversation tool cards, dynamic or composite text injection, Electron ASAR installation and restore, Windows ElectronAsar integrity, UI acceptance, repository governance, or dev/main/tag release preparation.
---

# Antigravity 汉化维护

以当前官方未汉化安装包和实际运行窗口为事实来源。全局边界与路线准则以根 [AGENTS.md](../../../AGENTS.md) 为准，本文件只做任务路由和核心流程。

## 按范围路由

| 任务类型 | 动作与参考 |
|---|---|
| 截图或单条漏译 | 定位真实英文 → 最小修改 → 定向回归，不做全版本审计 |
| 菜单 / 搜索框 / 悬浮提示 | 按[菜单逐层验收](references/upgrade-checklist.md#菜单逐层验收)复核相邻状态与子菜单 |
| 版本升级或“检查遗漏” | 执行下方升级流程，并按需读取 [upgrade-checklist.md](references/upgrade-checklist.md) |
| 动态验收 / 工具卡片回归 | 读取 [dynamic-acceptance.md](references/dynamic-acceptance.md) |
| 仓库结构 / 注入面 / 治理 | 读取 [repository-map.md](references/repository-map.md) |
| 安装 / 还原 | 先核验官方备份与目标路径；临时副本使用 `--install-dir <副本> --isolated-copy`（`resources/.antigravity-localization-isolated-copy`） |
| 提交 / 合并 / 标签 / 推送 | 仅在用户明确授权后执行 |

## 版本升级流程（2.41+ / 2.42+）

1. 检查 `git status`、当前分支与近期提交，保留无关改动。
2. 提取官方新包并记录版本号、`app.asar`、双平台 `language_server` 与 Windows `Antigravity.exe` 的 SHA-256（Windows `RSDS` 从 PE Debug Directory 精确读取）。
3. 对比内嵌 `main.js` 与 `i18n/zh-CN.json` 哈希：
   - 哈希与上一版一致：直接复用规则清单，仅绑定新二进制哈希并扫描 `app.asar` 新增原生弹窗；
   - 哈希变化：运行 `scripts/check-upgrade-regression.js`（详见[跨版本防回退脚本门禁](references/upgrade-checklist.md#跨版本防回退脚本门禁)）完成迁移与收尾验收。
4. **以官方中文为主、逐步瘦身**：通过 `check-upgrade-regression.js --phase start --json` 的 `locale.overrideAudit` 自动拆分旧版 `i18n.overrides`；官方已补译且准确的条目（核验占位符/ICU 与同键多消费点后）优先退还给官方并更新 `i18n.retiredOverridesSha256`，仅保留未译项与极少数错译/术语红线（如 LLM `tokens` 保留原文）。
5. 单独检查 ASAR 原生注入面（菜单、托盘、更新、SSH、浏览器安全/设备/Passkey 弹窗）和 `language_server` 8 处提示词。
6. 先写失败回归测试，再改词典、规则或引擎；在隔离副本跑通「安装 → 幂等重装 → 还原」后再做实机验收。

## 翻译决策速查

| 原文形态 | 处理方式 |
|---|---|
| 稳定完整文案 | 优先复用官方 `zh-CN.json`；未进消息表者写入 `dicts/*.json`（禁止跨分片重复键） |
| 含变量的固定句族 | 窄范围模板重组，保留变量和大小写；禁产中英混排尾巴 |
| 后端动态推送 / 短动作按钮 | 通用渲染出口接 `__agFrontendText(...)`；短按钮用 `serviceLabel` 隔离，禁改协议载荷/tag/检索原词 |
| 设置搜索倒排索引 / Console 日志 / 枚举 / 路径 / URL | **严禁汉化** |
| 首尾依赖空格的文案 | 不用静态词典键（会被 `trim()`），改用动态规则 |
| 原生弹窗 / 独立 HTML / 提示词 | 分别走 `lib/injections.js`、`lib/remote-ssh.js`、`lib/title-prompt.js` |

## 完成门禁

```powershell
node --check localization_engine.js
node --test
git diff --check
```

同时用 Node 解析全部 `dicts/*.json`。区分静态测试、打包成功、启动冒烟和实际 UI 验收；未测项必须明确列出。

## 禁止误判

- 词典测试通过或启动成功不等于 UI 无遗漏；主进程启动时间须晚于安装写入时间。
- 折叠箭头仅限 Unicode 符号集 `[>›˅∨\^▼▶▸▾⌄]`，严禁混入小写字母 `v`。
- 插件市场 `displayName` / `description` 须按官方真实字段字符级匹配。
- 不恢复繁体词典/脚本；不把隔离模式结果写成真实安装验收。
