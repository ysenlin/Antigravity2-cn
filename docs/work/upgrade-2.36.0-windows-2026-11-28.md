# Antigravity 2.36.0 Windows x64 汉化适配

Windows x64 2.36.0 加入 Native 准入。安装前校验该平台的官方 `language_server.exe` SHA-256。遇到同一 PE CodeView 构建标识且字节不同的语言服务时，拒绝把它当作新的官方备份。Windows 和 macOS 的官方内嵌前端字节一致，使用同一份 2.36.0 汉化规则。新增功能覆盖见 [macOS 适配记录](upgrade-2.36.0-macos-2026-11-28.md#新版功能与汉化范围)。

## 官方输入

| 文件 | SHA-256 |
|---|---|
| Google Windows x64 安装包 | `8ccd8a7a7239b779703f9c3a549a14f74ea62bf7ecf70f4f0e783397c32b4587` |
| `Antigravity.exe` | `853362ad0b5de854c917e2b42de92da2ba5b65c8389a7ee3cf176b4b2a548859` |
| `resources/app.asar` | `d2bc25eab00f2ff6f14395e45f13347eef605af5a63f28db7edbfd2ab42a7571` |
| `resources/bin/language_server.exe` | `a8895eeba5c358b02ef369ce239e334aa4627b2a4e95763497b5242e098ebdee` |
| 语言服务 ZIP 中的 `main.js` | `8308222d320d1fc27088a886e94e10ff5866ac0ecffd3a4cef07c3c2837eeb55` |

本地下载包和此前从 Google 官方分发获得的安装包 SHA-256 一致。在 Windows 上校验的安装包 Authenticode 状态为 `Valid`，签名者为 Google LLC。由该安装包直接提取的 `Antigravity.exe` 本身无 Authenticode 证书表，官方基线状态为 `NotSigned`。还原使用原始备份，并核对实际文件哈希和签名状态。

## 验收

- `AG_WINDOWS_2360_BINARY` 使用本版官方语言服务夹具。定向测试核验严格哈希准入、构建指纹、四处提示词等长替换、内嵌 ZIP 字节、Native 前端哈希与幂等性。Windows 和 macOS 定向测试共 44 项通过。全量自动测试 640 项，625 通过、0 失败、15 跳过。
- Parallels Windows 11 ARM64 使用隔离目录和独立配置运行 x64 App。首次安装与重装的产物一致；`app.asar` 备份、`Antigravity.exe` 备份和被修改的语言服务备份分别通过官方哈希核对。`ELECTRONASAR` 中 `resources/app.asar` 的哈希回读一致，`resources/default_app.asar` 的记录及文件保持官方值。预加载注入标记唯一，采用 Native 模式。
- 冷启动读取 Native ID `61e71343404cb18972c7030c53451746fa3589ab326ce283769799681c2ad36a`，与本地 manifest 一致。真实窗口稳定显示中文欢迎页、Google 和企业账号入口以及登录帮助。隔离还原后，ASAR、EXE 和语言服务的哈希恢复官方基线，应用 EXE 的签名状态为 `NotSigned`，协议注册回读一致。
- 在写入新 ASAR 后模拟一次 `ELECTRONASAR` 更新失败。安装器返回失败并执行回滚，三份文件的 SHA-256 和两条完整性记录均恢复到官方基线。
- 本轮实际界面验收到未登录欢迎页。登录后的浮动输入框、动态页、凭据、真实任务和系统通知沿用源码及生成前端回归，Windows 实际交互仍待覆盖。原始证据保存在 `scratch/upgrade-2360/native-audit/transport-results/`。
