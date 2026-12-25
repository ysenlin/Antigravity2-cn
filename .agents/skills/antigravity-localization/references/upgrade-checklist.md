# Antigravity 版本升级与遗漏审计清单

面向当前 2.41+ / 2.43.1+（官方 `i18n/zh-CN.json` 仅对 `zh-CN` 覆写 + 纯 Native 注入，无生产 DOM 兜底）主线。实现分布见 [repository-map.md](repository-map.md)，动态验收见 [dynamic-acceptance.md](dynamic-acceptance.md)。

## 1. 权威输入

- 官方新版本号及未汉化的 `app.asar`、双平台 `language_server`、Windows `Antigravity.exe`（记录大小、SHA-256 与 Authenticode 状态）。
- 官方 ASAR 解包到仓库外临时目录（避免 `node --test` 扫描依赖内自带测试）。
- 隔离副本验证使用 `--install-dir <副本目录> --isolated-copy` 且 `resources/` 含空标记文件 `.antigravity-localization-isolated-copy`；隔离模式不终止本机进程，不可充当实机验收。
- 运行态 V8 缓存（仅作辅助线索）：退出目标进程后只清理可自动重建的 `Code Cache/`，严禁清理登录态、存储、`User`、词典和备份。

## 2. 版本差异分类

| 分类 | 处理 |
|---|---|
| 内嵌 `main.js` 与 `i18n/zh-CN.json` 未变 | 直接复用规则清单，仅登记新双平台哈希并扫描 `app.asar` 新增原生弹窗 |
| 官方消息表新增/补译 | 对账 `i18n.overrides`，官方已译且准确的条目优先**退还给官方** |
| 未进消息表的硬编码 / 动态入口 | 补 Native 规则并接入 `__agFrontendText(...)` |
| 共享模块抽离 / 原生弹窗新增 | 按 `diff` 核对 `dist/`，在 `lib/injections.js` 或 `lib/remote-ssh.js` 补唯一锚点注入 |
| 技术标识 / 搜索索引 / 内部日志 | **严禁汉化** |

## 3. 漏译覆盖面

### 跨版本防回退脚本门禁

在版本升级适配**开始**与**收尾**各运行一次 `.agents/skills/antigravity-localization/scripts/check-upgrade-regression.js`：

```powershell
# 开始（迁移诊断 + i18n.overrides 自动瘦身分类，建议加 --json 保存完整报告）
node .agents/skills/antigravity-localization/scripts/check-upgrade-regression.js --phase start --old-rules lib/frontend-rules-<旧版>.json --new <新版language_server或main.js> [--old <旧版language_server或main.js>] [--new-rules lib/frontend-rules-<新版>.json] [--new-locale-en <en.json> --new-locale-zh <zh-CN.json>] [--old-locale-en <en.json> --old-locale-zh <zh-CN.json>] --json

# 收尾（残余对比 + 语言表占位符/ICU 校验；核实后的保留原值按版本单独维护 --allow）
node .agents/skills/antigravity-localization/scripts/check-upgrade-regression.js --phase end --old-rules lib/frontend-rules-<旧版>.json --new-rules lib/frontend-rules-<新版>.json --new <新版language_server或main.js> [--old <旧版language_server或main.js>] [--allow <本版豁免.json>] --json
```

**官方语言表与迁移必查项（2.41.1+ / 2.42.0+）**：
1. 优先直接传入两版官方 `language_server` 自动读取内嵌目录；利用 `start` 报告的 `locale.overrideAudit` 处理可退还官方项（`retirableToOfficial`）、保留修订项（`customRevisions`）、已删 ID（`removedIds`）与新增未译 ID（`newUntranslated`），收尾核验键集合、直接调用、占位符元数据与 ICU 分支，并将退还 ID 列表的 SHA-256 登记到 `i18n.retiredOverridesSha256`（由 `F17` 门禁校验）。
2. **退还与补译红线**：核查同一消息 ID 是否被多个不同渲染器共用（同键多消费点语境兼容），补译/修订须与同域术语一致（LLM 上下文用量保留 `token`/`tokens`，不译作认证语境“令牌”）。
3. **显示边界与协议载荷隔离**：只包裹最终显示值，严禁污染 MCP 协议文本（如 `value:"Continue"`）、遥测键 `telemetryKey`、通知去重 `tag`、命令面板英文检索别名、问卷原值与权限弹窗 `origin`/默认阻止行为；短动作按钮走 `serviceLabel` 精确查表，避免误入任务摘要动词解析器。
4. **Windows `RSDS` Build ID**：必须从 PE Debug Directory CodeView 记录精确读取，不可盲取全文首个 `RSDS`。
5. **Proto 枚举宿主名与自由标识符漂移**：核查 `SlashCommandType` / `CortexStepStatus` 等宿主名并在 `tests/native-<ver>.test.js` 加反向断言；禁止 `after` 残留旧混淆变量引发 `ReferenceError` 白屏。
6. **版本白名单与交付入口同步**：无论是复用旧规则清单还是新建规则清单，登记新版本时必须同步检查三处入口：① `lib/tool-card-archive.js` + `lib/title-prompt.js` + `lib/frontend-assets.js`（`OFFICIAL_OWNER_SHA256` 为唯一真相源，自动驱动 `isSupportedNativeVersion` 与 `requiredNativeOwnerSha256`）；② `lib/frontend-delivery.js` 的 `SUPPORTED_DELIVERY_VERSIONS`（漏填会导致运行期拒绝交付）；③ `lib/frontend-source-2290.js` 的 `manifests`（`lib/frontend-text.js` 的 `serviceLabel` 已对 `>= 2.42.0` 自动启用）。其中 `tests/e2e-localization-requirements.test.js` 的 `F17` 门禁会自动核对已登记 `OFFICIAL_OWNER_SHA256` 与 `SUPPORTED_DELIVERY_VERSIONS`、各规则文件及 `serviceLabel` helper 的一致性；而 `lib/frontend-source-2290.js` 的 `manifests` 实际注册与 `lib/title-prompt.js` 的严格哈希表仍需显式核对并通过真实二进制离线回放确认。同时核查 `dist/languageServer.js`（`http:` / `https:`）与 `index.html` 的 `<script src="/main.js?v=...">`，确保 `lib/frontend-delivery.js` 同步放行。
7. **同名多消费点与三元真分支**：修复漏译时穷举 `main.js` 内全部消费点，并核查 `cond ? "A" : "B"` 等冒号邻接字符串。
8. **设置搜索本地化行为与 `enable-i18n` 观察**：2.41+ 设置搜索按当前激活 `zh-CN` 本地化结果单向匹配（搜中文命中、搜英文原词可能为空，不为此强改倒排索引）；每次升级顺带观察 `enable-i18n` 是否已对外部默认放开（不碰 `devMode`）。
9. **真实二进制与 ASAR 离线回放**：设置 `AG_DARWIN_<VER>_BINARY`、`AG_WINDOWS_<VER>_BINARY`、`AG_ASAR_2411_DIST` 指向官方原件与解包 `dist/`，运行 `tests/native-2411.test.js`、`tests/native-<ver>.test.js` 与 `tests/asar-2411.test.js`。
10. **2.43.1+ 官方语言控制交还与边界验证**：不再隐藏官方语言入口（`y6e`）、设置搜索语言项（`showLanguage`）或自动切换还原按钮（`auto-locale-butter-bar-revert`），亦不再强制锁定 `v7e` 启用态；`p6e(...)` 完整保留官方 `enabled` / `storageService` / `autoSwitchMode` 参数，仅通过条件 `fetchFn` 拦截 `i18n/zh-CN.json` 返回内嵌修订表，其余语言透传原生 `fetch`。离线回放须验证：① `zh-CN` 零网络请求返回修订表；② `await api.setLocale("en")` / `await api.setLocale("ja")` 与 `v7e` 灰度 `false` 异步 settle 后，`locale`、`document.documentElement.lang` 与 `chrome.i18n.getMessage` 恢复对应官方语言；③ 同时在测试与文档中明确保留简中补充定位的已知边界——未进官方消息表的硬编码中文规则（如 `aBa({ window: "weekly" })`）在非中文下仍固定输出简体中文，不扩展为多语言工程。模型档位的英文后缀匹配与最终显示标签仍须分开验证。

### 菜单逐层验收

- 逐层展开父级入口、子菜单、搜索占位符、正常结果、空结果、无数据状态及悬浮提示/无障碍标签。
- 只翻译最终显示值，保留搜索输入、资源名、设置注册键与回调。
- 双平台分别核对运行窗口 `lang`、Native 标记、本机 manifest 与二进制/应用完整性。

### 运行时漏译收集

- 默认关闭，仅内存保留最多 1000 条，不自动写盘或联网。
- 渲染层 DevTools：`window.__setLocalizationAuditEnabled(true)` → 重现界面 → `copy(window.__dumpMissingTranslations())` → `window.__setLocalizationAuditEnabled(false)`。
- 主进程调试：启动时设 `ANTIGRAVITY_LOCALIZATION_DEBUG=1`，通过 `globalThis.__agLocalizationAudit.dump()` 导出。
- 离线比对：`node lib/audit.js <缓存/解包目录/导出的JSON> --json --output <报告.json>`（`--unpacked <官方unpacked目录>` 显式校验 sidecar）。

### 严禁汉化的伪阳性

1. 设置面板搜索倒排索引分词序列（如 `;` 或空格分隔的分区名序列）。
2. 编辑器/语言服务控制台调试日志。
3. 语法残片、枚举值、协议路径、URL、模型名、IPC 事件名。
4. 首尾依赖空格的文案（词典加载器会 `trim()`，须改用动态规则）。

## 4. 安装、还原与发布门禁

- **安装前**：确认写权限与目标进程已退出；验证 `app.asar.bak`、`Antigravity.exe.bak` 和 `language_server(.exe).bak` 均有效且未汉化。
- **安装后**：ASAR 可读、标记单一；Windows `ElectronAsar` 已同步并回读一致（EXE 变为 `NotSigned` 属预期）；`language_server` 8 处模板命中且体积不变；macOS 已重签 `language_server` 与外层 `.app`。
- **还原后**：三件文件哈希恢复官方值，Windows 恢复 Google LLC `Valid` 签名。
- **发布门禁**：
  1. `node --check localization_engine.js`、Node 解析全部 `dicts/*.json`、`node --test`、`git diff --check`。
  2. 完成目标平台安装/启动/UI/还原证据并明确未测项。
  3. 用户明确授权后：在 `dev` 提交 → `--no-ff` 合并到 `main` → 创建注释标签指向 `main` 提交 → `git fetch --prune --no-tags` 后原子推送并核验远端引用。

## 5. 跨项目（`antigravity2-cn` 与 `Antigravity-IDE-cn`）官方 i18n 瘦身策略

- 2.42.0 起官方 `zh-CN.json` 覆盖率已达 **95.79%**（7,003 / 7,311），后续版本遵循“**以官方为主、逐步瘦身**”：
  1. 每次升级自动拆分 `i18n.overrides` 为「官方未译补齐」与「官方已译修订」；
  2. 官方已译且语义准确的条目优先退还给官方，只留极少数明确错译/术语红线（对齐隔壁 `Antigravity-IDE-cn` 的稀疏覆盖模式）；
  3. 2.43.1 `dev` 起已移除生产 DOM 兜底监视器与 `preload` 重复词典物化（未适配版本在安装预检 fail-closed 拒绝），并交还官方语言开关与仅对 `zh-CN` 覆写的条件 `fetchFn`；后续持续向轻量补充包收敛（真漏译 + 未进表动态入口 + 原生壳弹窗 + `language_server` 提示词）。
- 升级时同步核对两端的 Go 提示词模板、`/main.js` 同构度与共享词源；详见 `D:\project\Antigravity-IDE-cn`。
