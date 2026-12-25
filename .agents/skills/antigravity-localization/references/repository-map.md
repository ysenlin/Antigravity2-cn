# Antigravity 汉化仓库地图

记录当前 2.x 实现分布、注入面契约与改动路由。全局边界见根 [AGENTS.md](../../../../AGENTS.md)，升级流程见 [upgrade-checklist.md](upgrade-checklist.md)。

## 当前主线（2.41.1 / 2.41.2 / 2.42.0 / 2.43.0 / 2.43.1）

- 双平台分别绑定官方 `language_server` SHA-256（Windows 另锁 PE Debug CodeView `RSDS` Build ID）。2.41.2 与 2.41.1 内嵌 `main.js`（`2247c7df...`）及 `i18n/zh-CN.json`（`a4351234...`）逐字节一致，共用 `lib/frontend-rules-2411.json`；2.42.0 升级至 `lib/frontend-rules-2420.json`（`99440909...` / `969918f8...`）。
- 安装期由 `lib/frontend-assets.js` 将官方 `i18n/zh-CN.json` 传给 `lib/frontend-source-2290.js`，按规则清单校验哈希、覆盖 `i18n.overrides`（保留 `placeholders` 与 `i18n.preserved`）并单次内嵌进 `main.js`，生产环境已彻底移除全局 DOM 监视器。
- 无消息 ID 的硬编码、动态推送和插件卡片继续通过 Native helper 与共用词典处理；`lib/frontend-delivery.js` 支持 `http:` / `https:` 本地回环 `/main.js`（含 `?v=` 参数）一次性交付。
- 2.43.1 双平台共用 `lib/frontend-rules-2431.json`（`ab5ba791...` / `6e93924c...`），完整交还官方语言选择、设置搜索语言项与自动切换还原入口，保留官方 `enabled` / `storageService` / `autoSwitchMode` 初始化流程，仅通过条件 `fetchFn` 在请求 `i18n/zh-CN.json` 时返回修订表，其他语言透传官方加载。真实二进制回放见 `tests/native-2431.test.js`。
- 仅保留 2.41+ 官方消息表世代规则清单。`<=2.40.1` 历史规则清单已退役并由对应历史 Git Tag 承载；未登记版本在安装预检（停进程、写备份之前）直接 fail-closed 拒绝安装。详细演进见 `git log` 与 `docs/work/`。

## 入口与模块职责

| 路径 | 职责 | 最低验证 |
|---|---|---|
| `localization_engine.js` | 2.x CLI、隔离模式检查、安装/还原/回滚事务（拒绝 1.x） | 语法、`node --test`、生命周期 |
| `lib/frontend-assets.js` / `lib/frontend-delivery.js` | 双平台版本白名单、安装期中文源码生成与本地回环交付 | 哈希绑定、协议/查询参数、隔离副本 |
| `lib/frontend-source-2290.js` / `lib/frontend-rules-*.json` / `lib/frontend-text.js` | 官方消息表内嵌、精确偏移替换与 Native 动态 helper（无 DOM 扫描） | input/helper/output 哈希、占位符与未知回退 |
| `lib/tool-card-archive.js` / `lib/title-prompt.js` | ZIP 读取、双平台 `language_server` 官方哈希锁定、8 处提示词等长替换与备份/重签 | 唯一命中、等长、备份与还原哈希 |
| `lib/injections.js` / `lib/constants.js` / `lib/wsl-splash.js` | ASAR 常驻与条件注入面、标记清理、共享窗口控制与边缘原生弹窗 | 锚点唯一、幂等、漂移拒绝 |
| `lib/remote-ssh.js` | SSH 断线页、认证窗口、回调页、连接错误及麦克风/配置重选弹窗 | 锚点唯一、转义/CSP 与主机原值 |
| `lib/dictionary.js` / `dicts/*.json` | 25 个有序静态词典分片（`common.01~12`、`page_settings.01~09` 及其他分片，零重复键） | JSON 解析、顺序、零重复与分片完整性 |
| `lib/composite-errors.js` / `lib/runtime-labels.js` / `lib/static-ui-labels.js` | 主进程/渲染层共用错误链、数量/活动模板与字段专用短词 | 参数保真、词边界与未知回退 |
| `lib/renderer.js` / `lib/renderer/*.js` | 生产 `generateJs()` 仅生成精简浏览器通知管道与共享纯函数（零 DOM 观察/遍历/重复词典）；`generateLegacyDomScript()` 仅用于离线审计与历史测试夹具 | 生产产物体积、禁区符号断言与通知边界回归 |
| `lib/integrity.js` / `lib/io.js` / `lib/processes.js` | Windows `ElectronAsar` 同步、文件重试、精确进程识别（macOS 按可执行路径） | 备份校验、回滚与还原哈希 |
| `lib/auto-update-settings.js` | 真实安装成功后提示关闭官方自动更新（10 秒默认关闭） | `tests/auto-update-settings.test.js` |
| `lib/audit.js` / `lib/runtime-audit.js` | 离线候选审计与默认关闭的运行时漏译收集 | 禁区过滤与 JSON 导出 |
| `双击安装中文汉化.*` / `双击卸载还原官方英文.*` | 用户可见入口 | 脚本解析与编码 |

发布或复制源码必须保留完整 `lib/`、`lib/renderer/` 与 `dicts/`。

## 2.x 注入面契约

| 注入面 | 覆盖内容 | 契约 |
|---|---|---|
| `dist/main.js` | 单实例锁、主进程只读 `Notification.prototype.show()` 与 `dialog` 包装 | 必需；唯一命中 |
| `dist/preload.js` | 精简浏览器通知管道与共享纯函数（生产不含 DOM 观察器/遍历层与重复词典副本） | 必需；标记单一 |
| `dist/ipcHandlers.js` | `window:show-context-menu` 原生右键菜单 | 必需；两处 label 复用词典，保留 ID/回调 |
| `dist/menu.js` / `dist/tray.js` / `dist/updater.js` | 应用菜单、托盘菜单与运行计数、更新检查菜单 | 必需；兼容新旧托盘形态 |
| `dist/loadingOverlay.js` / `dist/customWindowControls.js` | 加载覆盖层与共享窗口控制按钮（最小化/最大化/关闭） | 必需/共享；标签表唯一 |
| `dist/ideInstall/wizardHtml.js` | 不加载主 preload 的独立 IDE 安装向导 | 必需；`lang="zh-CN"` 与标题 |
| `dist/provisionSplash.js` | Windows WSL 首次配置启动页 | 条件面；`lib/wsl-splash.js` 幂等注入 |
| `dist/computer/computerTray.js` | Computer Use 托盘原生通知 | 条件面；保留应用名 |
| `dist/remote/*` | SSH 断线页、回调页、认证提示、连接错误、麦克风/配置重选弹窗 | 条件面；精确锚点，不改身份/CSP/密码 |
| `dist/webviewBrowser.js` / `webviewPopupSecurity.js` / `deviceChooser.js` / `webauthn.js` / `cablev2.js` | 内置浏览器剪贴板授权、连接安全信息、WebHID/USB/串口设备选择、Passkey 账号与扫码弹窗 | 条件面；漂移 fail closed，保留 `origin`/默认阻止、证书/设备/`rpId` |

`language_server` 8 处运行态提示词模板：旧文本标题、附件/图片标题、子智能体 `Role`、并列子智能体 `Role`、通用 `toolSummary`、命令专用 `toolSummary`、`update_focus`、`update_steps` 与浏览器浮层 `intention`。Windows 等长替换且不改内嵌 ZIP；macOS 补丁后重签该二进制再重签 `.app`。默认自举写入 `.bak` + `.meta.json`，支持 `--strict-language-server-hash`。

## 产品公告维护

- 固定文案：`dicts/common.12-transitional-notices.json`（禁止与其他分片大小写/规范化冲突）。
- 含变量句式：`lib/renderer/dynamic-announcements.js`（严格校验完整英文月份/日期/闰年与已知模型/套餐名；任一未知则整句原样回退）。
- 拆分碎片：`lib/renderer/text-context.js` 的 `translateConversationSearchNoticeFragment()`。
- 回归：`node --test tests/announcements.test.js tests/dictionary-order.test.js tests/renderer-safety.test.js tests/renderer-rule-order.test.js`。

## 改动路由

| 任务 | 首选位置 |
|---|---|
| 稳定完整文案 | 对应 `dicts/*.json`（保持全仓零重复键） + 定向测试 |
| 2.41+ 官方消息表修订/退还 | `lib/frontend-rules-*.json` 的 `i18n.overrides` / `preserved` / `retiredOverridesSha256` + 重新锁定 `outputSha256` |
| Native 规则与动态 helper | `lib/frontend-rules-*.json` / `lib/frontend-text.js` + `tests/native-*.test.js` |
| 原生菜单、托盘、弹窗、独立页 | `lib/injections.js` / `lib/remote-ssh.js` + 幂等与漂移测试 |
| 安装、备份、完整性、签名、回滚 | `localization_engine.js` / `lib/integrity.js` / `lib/title-prompt.js` |
| 版本结构变化 | 更新本地图与 `upgrade-checklist.md`，再改实现 |
