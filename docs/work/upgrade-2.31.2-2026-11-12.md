# 2.31.2 平台适配记录 (Windows)

当前阶段：Windows 2.31.2 官方安装包对比、差异审计、Native 前端规则绑定、全量 478 项测试门禁通过；隔离 Candidate 生命周期演练（初始安装、重复安装幂等、官方还原）全部通过。

## 官方基线

官方更新安装包 `Antigravity-x64（2.31.2）.exe`（173,870,872 字节）Authenticode 包含有效 Google LLC 签名。从该包只读提取的核心文件基线核验：

| 文件或资源 | 体积 (字节) | SHA-256 |
|---|---|---|
| Antigravity.exe | `246,599,680` | `49af23b65b409c1c66a36b39b7f6ee3ddb39824d1f73e6604c3ae6514162739f` |
| resources/app.asar | `5,274,972` | `94452cf0ce71bb4c21cfbdd51b31c0c6404e7aeb99539bdecce8954175b9dbaf` |
| resources/bin/language_server.exe | `197,992,960` | `e40f0447109c43ece15e7025ca0864a138e0e16cb8864d4ccf64a00512a99e1a` |
| 内嵌原始 main.js | `11,871,831` | `00c7aa77bcd1f0bce710f98a97be1e10c0b0fe91770d79216c94b47f2e591308` |

- CodeView PDB RSDS 记录为 `52534453b146eb74549277ff4c4c44205044422e01000000`；
- 会话标题提示词模板与 2.31.0 完全一致（624 字节单模板），保持等长替换与缩写规则；
- 语言服务内嵌的前端 JS `official-embedded-main.js`（`00c7aa77...`）与 2.31.0 **100% 字节全等**。

## 版本差异审计

1. **ASAR 包内文件差异**：
   - 提取全量 765 个文件进行双向比对，764 个文件完全字节级一致；
   - 仅 `package.json` 中的版本号从 `"2.31.0"` 变为 `"2.31.2"`，无任何主进程、渲染层或 preload 代码改动。
2. **语言服务与内嵌前端差异**：
   - `language_server.exe` 体积从 197,971,968 增至 197,992,960 字节（增加 20,992 字节）；
   - 内嵌前端 `main.js` 哈希未变，因此 2.31.0 生成的 3107 条外层 Native 规则清单（`lib/frontend-rules-2312.json`，含 5 处截图补漏与 14 组工具卡片 Native 规则）完全无缝平移复用。

## 验证与门禁证据

1. **语法与静态测试**：
   - `node --check localization_engine.js`：0 错误通过；
   - 24 个词典分片 JSON：全部通过 `JSON.parse` 校验；
   - `git diff --check`：0 警告；
   - `node --test tests/ui-2312.test.js`：6/6 全部通过。
2. **全量单元测试**：
   - 478 项测试中，476 项 pass，0 项 fail，2 项 skipped（耗时约 67 秒）。
3. **隔离 Candidate 生命周期演练**（`D:/antigravity-localization-evidence/2.31.2-candidate`）：
   - 初始安装：生成加载前 Native 中文源码，同步 `ElectronAsar` 完整性哈希，成功建立官方 `.bak`；
   - 重复安装：提示 `language_server 会话标题语言补丁已存在`，完全幂等；
   - 官方还原（`--huifu`）：三件核心文件（`Antigravity.exe`、`app.asar`、`language_server.exe`）还原后 SHA-256 与官方分发包 100% 逐字节一致。
