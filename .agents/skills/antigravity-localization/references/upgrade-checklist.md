# Antigravity 版本升级与遗漏审计清单

## 1. 权威输入

- 官方新版本号和安装目录。
- 未汉化的官方 `resources/app.asar`；Windows 同时记录官方 `Antigravity.exe` 和被补丁覆盖的 `language_server.exe`。
- 上一发布标签和当前 `dev`，只用于差异比较，不能替代官方新包。
- Chromium/Electron 运行时 V8 代码缓存（Windows: `%APPDATA%\Antigravity\Code Cache\js\`，macOS: `~/Library/Application Support/Antigravity/Code Cache/js/`）：Antigravity 前端 React UI 由语言服务动态加载并生成 V8 缓存，可直接从中提取全量可见英文词条，比纯人工截图更全面。
- 用户截图、实际操作路径、错误原文和触发条件。

先记录文件大小、SHA-256、平台和签名状态。官方更新可能覆盖或删除旧 `*.bak`，因此在修改前确认备份内容与版本，不自动信任文件名。

为每项结论标记来源，禁止混用：

| 来源 | 可作为官方基线 | 可修改 | 典型用途 |
|---|---|---|---|
| 当前版本官方未汉化安装包 | 是 | 否，只读提取 | 结构、原文、哈希、签名基线 |
| V8 代码缓存 (`Code Cache/js/`) | 是 | 否，只读提取 | 前端 React UI 全量可见文案、条件菜单及属性提取 |
| 带标记的隔离副本 | 否 | 是 | Candidate 打包、失败回滚、还原演练 |
| 本机真实安装目录 | 仅在修改前核验为官方状态时 | 需明确运行态授权 | 启动、UI、签名、真实还原验收 |
| 旧标签、旧备份、截图 | 否 | 不适用 | 差异线索和历史回溯 |

## 2. 版本差异分类

对 ASAR 文件清单和相关 bundle 做差异，形成以下清单：

| 分类 | 动作 |
|---|---|
| 新增功能或新可见文案 | 加入词典或新动态规则，并测试 |
| 原文修改 | 用新版本真实原文替换旧键，检查旧键是否仍可达 |
| 文件或模块移动 | 更新注入目标和存在性检查 |
| 动态生成 | 找模板和变量边界，不枚举运行结果 |
| 已废弃 | 证明在新包和运行路径中均消失后移除 |
| 技术文本 | 保留错误码、方法、路径、模型名、服务名和协议值 |

先按 [repository-map.md](repository-map.md) 的 2.x 注入面契约检查 `dist/main.js`、`dist/preload.js`、`dist/menu.js`、`dist/tray.js`、`dist/updater.js`、`dist/loadingOverlay.js`、`dist/ideInstall/wizardHtml.js`，再从文件差异追踪新增 bundle。当前必需目标或稳定插入点消失时 Candidate 必须失败；只有先更新契约并给出平台证据，才能把新面标记为条件面或降级面。

## 3. 漏译覆盖面

### 前端 React Bundle 全量扫描流程（V8 Code Cache 审计）

当进行大版本更新或全面排查 UI 漏译时，优先使用此方法定位所有可能遗漏的可见字符串：
1. 定位 `Code Cache/js/` 中体积最大的前端主 bundle 缓存文件（通常 > 7MB）；
2. 提取长度 3-80 的可打印文本，过滤掉纯代码标识符（camelCase、CSS 类名、内部常量）；
3. 将提取结果与当前 23 份词典及 `map`/`lowerMap` 自动做集合差集对比；
4. 聚焦关键交互锚点上下文：
   - 上下文操作菜单（`onClick`、`handle*`、`splitscreen`、`bug_report`、`proceedPlanArtifact`）；
   - 悬浮提示与无障碍属性（`title`、`placeholder`、`aria-label`、`tooltip`）；
   - 切换状态反义词（如 `Pin` 对偶的 `Unpin`、`Archive` 对偶的 `Unarchive`、`Split` 对偶的 `Remove From Split`）；
   - 附件类型标签、表单占位符与反馈弹窗多选标签。

### 渲染层

- 文本节点和后续异步插入的节点。
- `title`、`placeholder`、`aria-label`、`data-tooltip*` 等可见属性。
- React portal、弹窗、下拉菜单、右键菜单、悬浮提示、Shadow DOM。
- 空状态、加载状态、禁用状态、截断提示、配额、归档、工作树和插件页面。
- 数量、时间、文件大小、快捷键以及单复数变体。

### 错误与通知

- 正常错误、超时、权限、认证、配置、文件不存在、网络失败和未知错误回退。
- MCP 服务名、`tools/list` 等方法、`CONFIGURATION_ERROR` 等代码和 Rust/后端错误链。
- 浏览器 `window.Notification` 与 Electron 主进程 `Notification` 都要验证。
- 调试信息、重试、忽略、设置入口和帮助链接的标题、正文、按钮。

### 非主 preload 界面

- Electron 原生应用菜单及快捷键助记符。
- 托盘菜单和动态运行数量。
- 更新检查菜单和无更新通知。
- 加载覆盖层。
- IDE 安装向导等独立窗口。
- 编译进 `language_server.exe` 的会话标题生成提示词及其请求语言约束。

## 4. 动态翻译约束

动态规则必须满足：

1. 匹配完整、窄范围句型，而不是常见短词。
2. 保留变量原文和大小写：路径、版本号、服务名、方法名、错误码、数字和单位值。
3. 同时支持已观察到的空格、标点、单复数变体。
4. 未知形态原样回退，不抛异常、不阻断业务。
5. 同一转换在文本节点、属性和通知中保持一致。
6. 重复安装只保留一套注入标记，不重复声明 helper。

测试实际由 `generateJs()` 生成的 preload 脚本，而不只复制一份测试版算法。每个新规则至少包含一个真实失败样例、一个边界变体、技术标识保持断言和未知输入回退断言。

## 5. Windows 安装与还原

先区分两类执行：

- 隔离 Candidate：复制完整安装目录，在副本的 `resources` 中创建空文件 `.antigravity-localization-isolated-copy`，再运行 `node localization_engine.js --install-dir <副本目录> --isolated-copy`。该模式禁止自动探测真实安装目录，并在安装、回滚、还原全程跳过进程终止。
- 真实安装/还原：只有当前请求明确授权修改本机应用和结束进程时执行。脚本必须先查询精确目标，终止后复核；无法查询、无法终止或仍有目标进程时停止写文件。

隔离 Candidate 的成功只证明副本产物与生命周期，不代表真实应用启动、UI、Windows 签名或系统资源写入已验收。

安装前：

- 确认写权限并关闭真正的 Antigravity 目标进程。
- `app.asar.bak` 必须可读、非空且不含汉化标记。
- `Antigravity.exe.bak` 必须是合理大小且以 `MZ` 开头。
- 修改标题提示词时，`language_server.exe.bak` 必须匹配已验证官方 SHA-256，旧提示词唯一命中且替换保持等长。
- 当前 ASAR 或语言服务已注入，但任一所需官方备份缺失时，拒绝继续。

安装后：

- ASAR 可读，注入开始/结束标记各一份。
- EXE 内 `ElectronAsar` 资源与新 ASAR 完整性完全一致，并回读验证。
- 标题提示词旧值消失、新值唯一命中，`language_server.exe` 文件大小不变；未知版本必须拒绝修改。
- 修改 EXE 会破坏原厂 Authenticode；报告这一事实，不误报签名保持有效。
- 打包、完整性写入或后续阶段抛异常时，自动恢复官方 ASAR/EXE，并保留无法安全删除的备份。

还原后：

- `app.asar`、`Antigravity.exe` 与被修改的 `language_server.exe` 哈希恢复到安装前官方值。
- 官方 EXE 签名状态恢复。
- 备份仅在完整还原成功后删除；部分成功必须报失败并可重试。

Windows 子进程调用使用参数数组，避免通过 `cmd.exe` 拼接带空格、中文、`&`、`^`、`%` 或括号的路径。批处理入口保持 UTF-8 代码页。

## 6. 平台证据矩阵

| 能力 | Windows | macOS |
|---|---|---|
| 运行进程识别 | 精确镜像名 `Antigravity.exe`，终止后复核 | 精确 `.app/Contents/` 命令行，排除 IDE/Tools，终止后复核 |
| ASAR 完整性 | 更新并回读 `Antigravity.exe` 的 `ElectronAsar` 资源 | 不使用 Windows 资源流程 |
| 应用签名 | 修改 EXE 后原厂 Authenticode 失效；还原官方 EXE 才恢复 | 修改后 ad-hoc 重签并执行严格校验 |
| 会话标题提示词 | 受支持哈希、唯一命中、等长替换和官方备份 | 不修改 `language_server` 二进制 |
| 完成证据 | Candidate + Windows 真实安装/启动/UI/还原 | Candidate + macOS 真实安装/启动/UI/还原 |

一个平台的绿灯不能替代另一平台。只做单平台任务时明确把另一平台列为未测试，不扩大战线。

## 7. 证据层级

| 证据 | 能证明 | 不能证明 |
|---|---|---|
| JSON/语法/单元测试 | 字典有效、规则和静态门禁通过 | 实际 bundle 插入点存在 |
| ASAR 解包重包与标记检查 | 注入产物可生成、可读取 | 每个界面实际显示中文 |
| 启动存活冒烟 | 应用未立即崩溃 | 低频错误和隐藏菜单已覆盖 |
| 定向 UI 操作或截图 | 被操作路径显示正确 | 全产品无遗漏 |
| 安装→启动→还原哈希循环 | 本机生命周期和可恢复性 | 另一平台或企业签名策略可用 |

最终报告分别列出已观察、由静态证据推断和未测试项。

## 8. 发布门禁

1. 保持工作先在 `dev` 完成；不要在验证前移动 `main`。
2. `node --check localization_engine.js`。
3. 用 Node 解析全部 `dicts/*.json`。
4. `node --test`，确认输出无失败。
5. `git diff --check`；只暂存预期文件。
6. 完成目标平台所需的真实安装、启动、UI 和还原证据。
7. `git fetch --prune --no-tags origin` 后确认远端分支未发生意外移动；标签使用 `git ls-remote` 单独读取，避免本地历史标签冲突污染检查。
8. 用户明确授权发布后，在 `dev` 提交改动，再用 `--no-ff` 合并到 `main` 生成发布提交，将注释标签创建或迁移到该提交并原子推送。迁移已有标签必须锁定远端旧标签对象并使用 lease 保护。
9. 独立核对 `origin/main` 与 `git rev-parse --verify '<tag>^{}'` 相同，`origin/dev` 是其祖先但不是同一提交，两者树对象一致，且标签提交不被 `dev` 包含。

禁止自动上传安装附件或创建发行页，除非用户另外明确要求。

## 9. 治理回注

当版本升级或事故暴露新事实时，按根 `AGENTS.md` 的更新机制选择唯一落点：全仓授权边界写根规则，任务路由写 `SKILL.md`，代码位置与注入面写仓库地图，本版本流程写本清单，可执行不变量写测试。提交前检查这些层之间是否重复、冲突或存在失效链接；不要把一次性排障记录永久固化成多份规则。
