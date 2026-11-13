# 2.31.2 平台适配记录 (Windows & macOS)

当前阶段：Windows 2.31.2 已复验真实安装、冷启动和本轮截图场景。macOS 2.31.2 已在上一轮完成真实安装、冷启动和当时的截图场景复验。

## 2026-11-13 Windows 截图复验

- 旧安装的运行时白名单漏了 2.31.2，Hub 实际走 DOM 兜底。更新后冷启动，Hub 执行的脚本哈希及文档 Native 标记与已安装清单一致，汉化 DOM 监视未启动。
- 实际打开模型选择器并悬停 Gemini 4 Hydrogen，确认订阅资格提示为中文。打开新建计划任务，确认本地运行说明、触发器、指令、取消按钮、六项模型档位和时间下拉显示中文。时间选项仍提交原数值，测试表单以取消退出。
- `node --test` 使用两份官方前端样本运行，487 项通过。Windows 实际安装回读 `ElectronAsar` 完整性通过。macOS 本轮未重装复验。

## 官方基线

### Windows 基线
官方更新安装包 `Antigravity-x64（2.31.2）.exe`（173,870,872 字节）Authenticode 包含有效 Google LLC 签名。从该包只读提取的核心文件基线核验：

| 文件或资源 | 体积 (字节) | SHA-256 |
|---|---|---|
| Antigravity.exe | `246,599,680` | `49af23b65b409c1c66a36b39b7f6ee3ddb39824d1f73e6604c3ae6514162739f` |
| resources/app.asar | `5,274,972` | `94452cf0ce71bb4c21cfbdd51b31c0c6404e7aeb99539bdecce8954175b9dbaf` |
| resources/bin/language_server.exe | `197,992,960` | `e40f0447109c43ece15e7025ca0864a138e0e16cb8864d4ccf64a00512a99e1a` |
| 内嵌原始 main.js | `11,871,831` | `00c7aa77bcd1f0bce710f98a97be1e10c0b0fe91770d79216c94b47f2e591308` |

- CodeView PDB RSDS 记录为 `52534453b146eb74549277ff4c4c44205044422e01000000`；
- 会话标题提示词模板与 2.31.0 一致（626 UTF-8 字节的单模板），保持等长替换与缩写规则。
- 语言服务内嵌的前端 JS `official-embedded-main.js`（`00c7aa77...`）与 2.31.0 **100% 字节全等**。

### macOS 基线 (Darwin arm64)
本轮使用只读挂载的官方安装镜像 `Antigravity(2.31.2).dmg`（217,987,058 字节，Team ID `EQHXZ8M8AV`）。核心文件基线如下。

| 文件或资源 | 体积 (字节) | SHA-256 |
|---|---|---|
| Contents/Resources/app.asar | `5,274,972` | `94452cf0ce71bb4c21cfbdd51b31c0c6404e7aeb99539bdecce8954175b9dbaf` |
| Contents/Resources/bin/language_server | `180,194,000` | `a0b891ef2415ca59442f088cd80aabc0469bcad26f2cbe31bdc4c895cbed98ad` |
| 内嵌原始 main.js | `11,871,831` | `00c7aa77bcd1f0bce710f98a97be1e10c0b0fe91770d79216c94b47f2e591308` |

- `app.asar` SHA-256 与 Windows 2.31.2 **100% 字节全等**；
- 语言服务内嵌的前端 JS `official-embedded-main.js`（`00c7aa77...`）与 Windows 2.31.2 **100% 字节全等**；
- 会话标题沿用同一份 626 UTF-8 字节模板。语言服务在等长替换后独立重签。

## 11 月 13 日回退复核

- `f13f5e0` 与 `25c70b8` 的运行期白名单均缺少 `2.31.2`，当时的 Windows 反馈无法证明 Native 路径已生效。当前本机 Hub 文档标记 `ebc3e2e5…` 与已装 ASAR manifest 一致，确认加载了旧的中文 Native 脚本。该标记使 DOM 汉化停用，多个仍裸传的显示字段因此保留英文。
- 会话概览、系统斜杠说明、项目菜单及删除确认、反馈类型、市场货架及卡片、模型配额说明和工具活动均按实际渲染出口修正。原始命令名、菜单回调、反馈类型值、项目名、插件身份与市场数据继续使用官方值。
- 已装语言服务中的合并标题模板命中一次。官方前端从 `annotations.title` 或 `summary` 读取标题，现有证据无法确认截图中长标题的生成来源。新提示词要求中文标题为 4–12 字并概括意图，支持升级上一版已汉化模板。会话悬浮的“更新于”属于独立前端字段。
- 用各自官方输入重算 2.29.0 和 2.29.1 外层规则的 helper 与输出哈希，2.31.0 和 2.31.2 同源清单保持一致。Windows 的冻结内嵌前端补丁保持原字节边界。

## 版本差异审计与欢迎语补齐

1. **ASAR 包内文件差异**：
   - 提取全量 765 个文件进行双向比对，764 个文件完全字节级一致；
   - 仅 `package.json` 中的版本号从 `"2.31.0"` 变为 `"2.31.2"`，无任何主进程、渲染层或 preload 代码改动。
2. **语言服务与内嵌前端差异**：
   - Windows `language_server.exe` 增至 197,992,960 字节；macOS `language_server` 为 180,194,000 字节；
   - 内嵌前端 `main.js` 哈希均为 `00c7aa77...`，完整复用 3107 条外层 Native 规则清单（`lib/frontend-rules-2312.json`）。
3. **主页动态欢迎语（home-greeting）双轨覆盖**：
   - 官方在主页通过 `home-greeting` 计数器轮换展示 3 组欢迎语，且每组均分“带用户名（named）”与“不带用户名（unnamed）”：
     - `Hey ${name}, what should we build today?` / `Hey there, what should we build today?` -> `嗨 ${name}，今天我们来构建什么？` / `你好，今天我们来构建什么？`
     - `Welcome back, ${name}. Where should we pick up?` / `Welcome back. Where should we pick up?` -> `欢迎回来，${name}。我们要从哪里继续？` / `欢迎回来。我们要从哪里继续？`
     - `Good to see you, ${name}. What's next?` / `Good to see you. What's next?` -> `很高兴见到你，${name}。接下来做什么？` / `很高兴见到你。接下来做什么？`
   - Native 轨已在 `lib/frontend-rules-2312.json` 替换 `const R6=[...]`；
   - DOM / Helper 轨在 `lib/renderer/dynamic-activity-errors.js` 中补齐 `translateHomeGreeting` 动态正则，确保两种运行轨下均 100% 汉化。

## 验证与门禁证据

1. **语法与静态测试**：
   - `node --check localization_engine.js`：0 错误通过；
   - 24 个词典分片 JSON：全部通过 `JSON.parse` 校验；
   - `git diff --check`：0 警告；
   - 全量测试加载 2.31.2 官方前端与 2.29.0 冻结前端，485 项中通过 484 项。2.29.0 反馈历史夹具缺失，跳过 1 项，2.31.2 反馈消费者有独立回归。
2. **macOS 隔离副本**：
   - 从官方镜像安装后，使用同一副本升级上一版标题提示词。核对 ASAR 可读、单一标记、manifest 与已签名语言服务哈希、官方备份、626 字节提示词槽及内嵌 JS 原始哈希。
   - 重复安装时 ASAR 与语言服务的哈希一致。还原后两件核心文件与挂载镜像逐字节一致，应用包通过深度签名校验。
3. **macOS 实机**：
   - 实际还原后 ASAR 与语言服务逐字节匹配官方镜像，再安装当前工作区产物。签名通过，备份保持官方哈希。冷启动后，Hub 文档标记与已装 manifest 及规则输出一致（`ffefa6db1af4…`），确认加载新版 Native。
   - 项目菜单、危险区、删除确认、用量明细、系统斜杠说明、Drive 设置、会话概览和分栏菜单、设置导航、反馈选项、模型额度及 Argon 悬浮均实测。复制、发送、侧栏快捷键和历史会话“更新于”悬浮已显示中文。
   - 市场复验发现 Gemini API 和 Context7 的实际描述与旧映射不同，Build with Google 分组还出现了 Elephant-Goldfish Model。记录并接入精确官方字段后，实机复验确认相关分组及已抽查的卡片说明为中文。
   - 使用只读临时文件测试。新会话由首条消息临时标题更新为“macOS 汉化验证工具”，读取成功，展开工具卡显示“已分析”和原文件名。通知、低频错误和子智能体消息未在本轮触发。
   - 第二轮截图复验覆盖项目内新建会话、创建新项目、搜索会话和置顶悬浮，侧面板新标签页的扩展入口与子菜单、空项目提示，以及项目外会话设置。旧 Native 规则曾误译设置注册表的 `General` 键，导致导航按原键查询时漏掉常规页。本机布局开关已开启且设置可见，恢复原键后可从“常规”进入并看到“知识工作”和“软件工程”。官方布局开关和隐藏条件均保留。
   - 侧栏会话列表的相对时间由独立组件渲染，已接入共享时间翻译。macOS 实机列表显示“45分钟前”“1小时前”“6天前”等。分钟、小时、天、月、年及未知值回退均有组件回归。
   - 项目选择器复验覆盖主菜单及“此计算机”子菜单。子菜单显示“搜索项目…”，正常搜索保留项目名，无匹配时显示“没有匹配的项目”。远程机器和工作区变体已核对官方源码，当前 macOS 配置下未实测。
