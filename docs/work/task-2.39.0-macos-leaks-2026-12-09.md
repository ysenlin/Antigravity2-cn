# Task：2.39.0 macOS 端补齐汉化漏点并实机验收

## 背景与状态

- 2.39.0 适配已在 Windows x64 实机安装，前端汉化生效，剩余漏点属小问题。
- Windows 首次安装未汉化的根因是 `lib/frontend-delivery.js` 的 manifest 版本白名单缺 `'2.39.0'`。已补并加回归测试（`tests/frontend-delivery.test.js`）。
- macOS arm64 的 2.39.0 官方语言服务哈希已登记（`OFFICIAL_DARWIN_2390_SHA256`），但尚未在 macOS 实机安装和验收。
- 本 task 在 macOS 上完成：先装机，再对照官方 2.39.0 前端 bundle 逐点修复，最后实机验收。

## 目标

1. 在 macOS 上安装 2.39.0 汉化，确认 Native 前端生效（`ag-cn` manifest、owner 哈希、语言服务重签）。
2. 修复下列漏点：规则与词典已有的，改位置规则；词典没有的，用官方原文核对后新增。
3. 全量测试通过后，在 macOS 实机逐项复核截图点位。

## 漏点清单（Windows 实机截图）

| # | 位置 | 英文 | 现状 |
|---|---|---|---|
| 1 | 设置 > 模型额度 | When toggled on, Antigravity will use your AI credits to fulfill model requests once you're out of model quota. Antigravity will always use your model quota first before using AI credits. | `page_settings.02` 只有前半句，核对原文 |
| 2 | 设置 > 常规 | Interface Layout | 词典与 2390.json 有，未生效 |
| 3 | 会话右键菜单 | Pin This Conversation | 词典与 2390.json 有，未生效 |
| 4 | 项目悬浮卡 | Updated 12月4日, 18:34 | 前缀与日期组合未命中 |
| 5 | 侧栏筛选子菜单 | Filters、Any time、7 days、14 days、21 days | `Any time`/`7 days` 在 2370/2380 规则里有，2390 没有；“最近活动”右侧值同样是英文 |
| 6 | 自动化页 | New、No automations yet | 词典没有 |
| 7 | 新建自动化 | Required（两处）、Uses your local files and tools. Schedules only.、Scheduled | 词典有，未生效；说明句核对原文 |
| 8 | 个性化页 | Marketplace / Installed 分段切换 | 词典有，未生效 |
| 9 | 插件卡片 | Remove、Upload all local (N)、Swarm 描述 Unlock the power of agent swarms. | `Remove` 有但未生效；后两项词典没有，N 为动态数字 |
| 10 | 回复反馈悬浮提示 | Good response、Bad response | 词典与 2390.json 有，tooltip 未生效 |
| 11 | 会话折叠行 | Worked for 2 分钟 | 前缀未译；统一措辞 |
| 12 | 本地权限弹层 | Request Review（标题）、Run commands in sandbox; ask before sensitive operations. | 标题词典有；描述词典没有。Auto、Turbo 为模式名，保持原样 |

## 判断与建议路径

- 多数词条已在词典或规则中，却没有生效，疑似 2.39.0 官方前端换了渲染位置，或 `frontend-rules-2390.json` 的位置规则沿用 2380 而未覆盖新位置。
- 先提取官方 2.39.0 的未汉化前端，逐个出现点核对，再补位置规则。不要只补词典。
- 新词条先用官方原文做字符级核对；动态数字走窄范围动态规则，并同步 `lib/frontend-text.js` Helper（Native 与 DOM 语义一致）。
- 不改 `lib/tool-card-headers-2290.js`。规则统一维护在 `lib/frontend-rules-2390.json`。
- 每处先写失败回归测试（测试实际 `generateJs()` 或 patch 产物），未知输入原样回退。

## 验收

- 门禁：`node --check localization_engine.js`、`node --test`、`git diff --check`，并用 Node 解析全部词典 JSON。
- macOS：官方备份哈希、`language_server` 补丁后重签、再重签外层 `.app`、`ElectronAsar` 回读、冷启动、单一注入标记、官方还原哈希。
- 实机：逐项复核上表 12 个点位，并按 [动态验收清单](../../.agents/skills/antigravity-localization/references/dynamic-acceptance.md) 做会话过程与通知验收。未操作到的悬浮提示或低频错误须列为未测试。
- Windows 重装 2.39.0 后，需再确认修复后的 `frontend-delivery.js` 和新规则仍然生效。
