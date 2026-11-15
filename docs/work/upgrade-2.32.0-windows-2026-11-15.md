# Antigravity 2.32.0 Windows 接续（2026-11-15）

基于 Mac 交接 `f6483e1e5e0ff7d0929bf02ba69db0d9b0e5f574`，仅推进 `dev`，不发布 main/标签。Windows 与 Mac 验收分别记录。

## 官方基线

从官方 https://antigravity.google/download 获取的 Windows x64 下载链接：
https://storage.googleapis.com/antigravity-public/antigravity-hub/2.32.0-6141816156848128/windows-x64/Antigravity-x64.exe

安装包版本 2.32.0，189012392 字节，SHA-256 `ceb0f16656311a53550e2b8b1cc6f80704ee105119fd693a970d26b0e5ca5066`；Authenticode 为 Valid，签名者 Google LLC。只读解包和实际安装后的三个核心文件一致。**该官方包内 EXE 和语言服务本身为 NotSigned**，不能把外层安装包签名当成内部文件签名。

| 官方文件 | SHA-256 |
|---|---|
| Antigravity.exe | `ac2f1cae4d28fa037ed30a4a5c1acf20aeb62aac87d5f55c74d277f9478d34b3` |
| resources/app.asar | `bd1fcf2588ab1d92b308734b5cfa9053efcecc0ad3ec6ce1b09b3b1eaa92b792` |
| resources/bin/language_server.exe | `9cb6c3a32159aa98d822b615ced73ea3d390d3e5a7b44b359d286b4d0de00533` |
| 内嵌 main.js | `4c0a1ff5659e7dd92e6ad249a386c0dbce2c8e94b88522a2f366ff20b397081e` |

语言服务 215545856 字节，main.js 12061895 字节，与已核验 Mac 2.32.0 前端字节一致，复用 2320 规则。语言服务自身 CodeView 指纹为 `52534453bafb0dde23d00c144c4c44205044422e01000000`，PDB 路径尾部为 `language_server.pdb`，不使用二进制里第一个碰巧包含 RSDS 的字符串或内嵌 ripgrep 指纹。

## 实现与离线验证

- 在 tool-card-archive、title-prompt、frontend-assets 增加 Windows 独立官方 owner、构建长度及指纹。没有套用 Mac owner，也没有扩大旧受限内嵌组件补丁。
- 两条新增测试验证平台隔离、undefined 不准入、修改构建识别，以及真实包提示词等长/幂等与内嵌前端不变。
- 配置 `AG_FRONTEND_2320_SOURCE`、`AG_FRONTEND_2312_SOURCE`、`AG_TOOL_CARD_FROZEN_SOURCE`、`AG_WINDOWS_2320_BINARY` 后，全量 508 项通过，0 失败，0 跳过；Node v24.14.0。
- 独立 Candidate 首装、重复安装通过，三件文件重复哈希一致；还原后三件恢复官方值。
- 在 Candidate 生产安装入口注入 Windows 资源写入异常，确认实际到达故障点、安装返回失败、回滚恢复全部三件官方文件。未将前置参数拒绝误算为故障回滚。
- ElectronAsar 完整性更新并回读通过。Windows 修改后不能承诺维持原厂签名。

## 实际安装与待验收

升级前完整备份现有 2.31.2 安装目录，430 个文件逐一核验内容哈希。旧备份仅保存在本机证据目录，不提交官方程序或用户数据。停止进程仅针对桌面安装路径；未操作共享 agy 或 IDE。

官方安装器静默升级成功，退出码 0，实际文件版本 2.32.0。真实汉化安装成功且三件哈希与 Candidate 一致，保留自动更新偏好。

可见 UI 尚未验收：Computer Use 绑定实际 Antigravity 窗口返回 `Computer Use app approval timed out`。没有绕过应用访问审批，没有以源码、启动存活或调试探针替代可见界面验收。需要应用访问批准后继续设置、市场、会话工具卡、自动化等 Windows 定向路径；SSH、通知和低频动态场景仍须明确分项记录。

本地证据目录：`D:\project\ag2320-windows-evidence`。原始官方输入和临时测试产物不随源码发布。

## 真实循环最终结果

实际安装→官方还原→再安装已通过；还原三件哈希等于上表官方值，最终三件哈希与隔离 Candidate 一致。故障回滚亦通过，所有本轮失败均未遗留半安装状态。

| 最终汉化文件 | SHA-256 |
|---|---|
| Antigravity.exe | `47de2e6917754542b4a2de853cc1678b67aaa47b715991d5e09e39b7d792362e` |
| resources/app.asar | `f60f9becfdde1e94c3066216a60ce7e9983bc341421947e79fc68e865ebe84e3` |
| language_server.exe | `cf1f3847d14c7b5a2a0c0314e9b7a0de6e0bb5534c31280d4f23734c86f203b9` |

最终 ASAR 写入为 UTC 07:50:58，主进程冷启动为 UTC 07:51:30，后续仍存活。只证明冷启动存活，不证明 Native 已在可见界面成功执行。磁盘 Native manifest 与资产哈希单独校验，不作运行时 UI 标记证据。

独立只读审查未发现阻断问题，另行验证官方样本和 language_server.pdb 指纹；已将单字节篡改在严格及 Windows 默认准入路径均拒绝的负例固化，定向复跑 2/2 通过。正式代码仍只有平台准入增量，不修改翻译规则或用户内容。
