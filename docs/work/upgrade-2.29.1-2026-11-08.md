# 2.29.1 平台适配记录 (Windows & macOS)

当前阶段：Windows 2.29.1 官方安装包与 macOS 2.29.1 官方 DMG（`Antigravity(2.29.1).dmg`）对比、差异审计、Native 前端规则平移生成与全量测试门禁通过；双平台隔离 Candidate 生命周期演练（初始安装、重复安装幂等、官方还原、代码重签名）通过；Windows 用户实机实测通过，macOS 适配完成。

## 官方基线

### 1. Windows 基线
官方更新安装包 `Antigravity-x64（2.29.1）.exe`（169,324,448 字节）Authenticode 包含有效 Google LLC 签名。从该包只读提取的三件核心文件与适配前安装逐一核验：

| 文件或资源 | 体积 (字节) | SHA-256 |
|---|---|---|
| Antigravity.exe | `245,737,472` | `b236e5fbcbfcd67a99d2969a8858ab9708d27a52b86ef5ad282e46825f4a7a03` |
| resources/app.asar | `4,797,365` | `a6bfd4567c2560495860e895c8894106ed40782e4a31e459713fec1cc2a0d02b` |
| resources/bin/language_server.exe | `187,440,128` | `dd122c1937d353f44920f306d36dee5542e036f8a9d4771373d6b2fc5d500dbb` |
| 内嵌原始 main.js | `11,188,738` | `eec7297695f3b4f25d4e92f5f9d0bc4efeec86523cddcddddefc3410c5efe37a` |
| 内嵌打补丁后 main.js | `11,198,767` | `e529f0f94d7270f582e448e9ad0aac1dfd79c79b7c26ed0525d7cc8f151b882d` |

### 2. macOS 基线
官方更新安装包 `Antigravity(2.29.1).dmg` 挂载后的 `Antigravity.app`（Mach-O 64-bit arm64）：

| 文件或资源 | 体积 (字节) | SHA-256 |
|---|---|---|
| Contents/Resources/app.asar | `4,797,365` | `a6bfd4567c2560495860e895c8894106ed40782e4a31e459713fec1cc2a0d02b` |
| Contents/Resources/bin/language_server | `170,449,360` | `4fc02a11d38ec400543ea47d00bb1d4922de26476758e1ab5c116defc3a2d206` |
| 内嵌原始 main.js | `11,188,738` | `eec7297695f3b4f25d4e92f5f9d0bc4efeec86523cddcddddefc3410c5efe37a` |
| 内嵌打补丁后 main.js | `11,198,767` | `e529f0f94d7270f582e448e9ad0aac1dfd79c79b7c26ed0525d7cc8f151b882d` |

- 双平台 `app.asar` SHA-256 完全一致（`a6bfd456...`）；
- 双平台语言服务内嵌的原始前端 `main.js`（`eec72976...`）与打补丁后前端（`e529f0f9...`）完全字节一致；
- 内嵌 ZIP 扇区物理预算一致（`3,303,274` 字节），压缩后为 `3,302,893` 字节，剩余 381 字节安全空间；
- 四份提示词（附件标题、角色名、通用摘要、命令摘要）在 macOS Mach-O 中保持独立唯一命中与等长替换；
- macOS 深度重签名（ad-hoc codesign）通过严格校验。

- 四份现用提示词（附件标题、角色名、通用摘要、命令摘要）仍分别唯一命中，保持等长替换合法性；
- CodeView PDB RSDS 记录为 `52534453b5bb497614d56a1e4c4c44205044422e01000000`；
- 八个常驻注入面、WSL 条件面及 Native 交付通道保持完全可用。

## 版本差异审计

1. **ASAR 包内文件差异**：
   - 提取全量 745 个文件进行双向哈希比对，744 个文件（包含所有主进程、渲染层、preload 等 JS）完全字节级一致；
   - 仅 `package.json` 中的版本号从 `"2.29.0"` 改为 `"2.29.1"`，无任何新增或变动代码。
2. **语言服务与内嵌前端差异**：
   - `language_server.exe` 体积从 187,342,336 变为 187,440,128 字节（增加 97,792 字节）；
   - 内嵌 ZIP 扇区物理预算从 3,302,880 变为 3,303,274 字节（增加 394 字节）；
   - 内嵌 `main.js` 在第 8358 行增加了一个 Voice（语音）相关的 protobuf 定义（增加 821 字节），后续混淆变量产生微调，其余全部业务逻辑未变动；
   - 现有的 22 组 Native 卡片精确替换（`tool-card-headers-2290.js` 和 `tool-card-source-2290.js`）全部 100% 唯一命中；
   - 替换后压缩大小为 3,302,893 字节，扇区剩余 381 字节，空间充裕且处于安全预算内。
3. **前端 Native 规则差异**：
   - 原 3,545 条规则全部在 2.29.1 中存在（0 条丢失）；
   - 根据第 8358 行平移量重定位全部 `start` 偏移，生成 `lib/frontend-rules-2291.json`；
   - 绑定 `inputSha256`（`e529f0f9...`）与打补丁后 `outputSha256`（`787ad8dd...`），并在 VM 沙箱中确认语法 100% 合法。

## 改动与实现

- **版本白名单与哈希绑定**（`lib/tool-card-archive.js` & `lib/title-prompt.js`）：
  - 登记 Windows 2.29.1 与 macOS 2.29.1 官方语言服务哈希（Win: `dd122c19...` / Mac: `4fc02a11...`）、体积及内嵌源码哈希（`eec72976...`）；
  - 扩充 `SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256` 与 `SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256` 许可白名单；
  - 在 `patchWindowsToolCardArchiveBuffer` 中将 macOS 2.29.1 纳入 2291 处理分支。
- **Native 前端规则清单**（`lib/frontend-rules-2291.json`）：
  - 生成 2.29.1 专用平移规则清单，确保零运行时 DOM 监视开销。
- **版本门禁与分发兼容**（`lib/frontend-assets.js`、`lib/frontend-delivery.js` & `lib/frontend-source-2290.js`）：
  - 放行 `2.29.1` 版本号并按平台与版本双向切换期望的官方语言服务哈希；
  - 前端派发器支持按 `inputSha256` 自动路由，兼顾 2.29.0 与 2.29.1 的双版本向下兼容；
  - `package.json` 版本升级至 `2.29.1`。
- **专属回归测试**（`tests/ui-2291.test.js`、`tests/frontend-assets-darwin.test.js` & `tests/installer-governance.test.js`）：
  - 锁定 2.29.1 双平台官方常量、哈希白名单、清单不重叠约束与分发派发幂等性。
- **文档维护**：
  - 更新仓库地图 `references/repository-map.md` 与 `README.md`。

## 验证证据

| 层级 | 当前证据 |
|---|---|
| **静态检查** | `node --check localization_engine.js` 通过；`git diff --check` 通过；全量 24 个词典及规则 JSON 解析无误 |
| **自动化回归** | `node --test` 运行 465 项测试中 **463 项通过**、0 项失败、2 项跳过（官方可选大样本测试） |
| **Candidate 隔离演练 (Windows)** | 在 `D:/antigravity-localization-evidence/2.29.1-candidate` 进行：初始安装（0）、三份官方备份哈希全等校验、提示词替换（0 原文 / 4 中文）、ASAR 9 处注入面语法合法、Windows ElectronAsar 完整性全等回读、重复安装幂等（0，快照 100% 字节一致）、官方还原（0，三核心文件恢复官方 SHA-256） |
| **Candidate 隔离演练 (macOS)** | 在 `/tmp/antigravity-candidate-2291/Antigravity.app` 进行：从 `Antigravity(2.29.1).dmg` 提取原包；初始安装（0，9 处注入面正常、内嵌前端扇区压缩 3,302,893 字节在安全预算内、会话标题与工具摘要补丁生效、本地 ad-hoc 深度重签名并通过 strict 校验）；重复安装幂等（0，标题补丁与注入点保持一份）；官方卸载还原（0，`app.asar` 与 `language_server` 恢复官方 SHA-256：`a6bfd456...` / `4fc02a11...`，无备份残留，重签通过） |
| **实机运行态** | Windows 经用户实机确认覆盖安装 2.29.1 后运行汉化无异常；macOS 已就绪供用户实机验证 |
