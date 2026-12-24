# Antigravity 2.43.1 双平台离线适配

2026-12-24，在 `dev` 的 `a65ca38` 基础上补齐 Windows x64 并发布 `v2.43.1`。Windows x64 与 macOS arm64 的官方 `app.asar`、前端 `main.js`、`i18n/zh-CN.json` 完全相同，共用 [Native 规则清单](../../lib/frontend-rules-2431.json)。

## 官方输入

| 文件 | SHA-256 |
|---|---|
| Windows 安装包（`Antigravity-x64.exe`） | `51fb9863b2837c00d2d2c636af2fa8d2ea643c8157fbbb4d0095cb8b27864210` |
| macOS DMG（`Antigravity.dmg`） | `4f7a344fe4c299d7faa0ce40a95874750e1f63b36078d4d958b68453877b2acb` |
| app.asar | `8f9bc53c9069bb8d97568f45016224e7e7b937028272543bd6f58c816e7703d2` |
| Antigravity.exe | `ecaae62e174d282770cd3227815a492172c44033b6e68204bcac8e28c5bca2cf` |
| Windows `language_server.exe` | `4983d9bda866057ad119e6635f268eeb1f0a6fa26d7155a703d3ca7b58152674` |
| macOS `language_server` | `fe6d2adcf92165d09ac06f29d162daf8e2155f562f061e4b79e10e82d5aa0669` |

Windows `RSDS` Build ID（PE Debug Directory CodeView 前 24 字节）：`525344533e97644b834425b64c4c44205044422e01000000`。

## 相对 2.43.0 的变化

- `app.asar` 仅 `package.json` 更新版本号（其余文件逐字节未变）。
- `language_server` 内嵌 ZIP 共 579 项，仅 `index.html`（缓存参数 `main.js?v=ab5ba791`）和 `main.js`（+1,189 字节）变化，`i18n/zh-CN.json`（`6e93924c8d7f76fe6090190c38b84b057be704261faa3fc6a1eb369c0793b226`）逐字节未变。
- `main.js` 的 `i18n` 实验默认仍为关闭（`enabled: !1`），继续受服务端 `enable-i18n` 灰度控制；官方把启动/登录异步切语言逻辑重构为 `u7e` / `v7e` / `t7e`。
- 873 条规则精确对齐 `2.43.1`（其中 61 条因 Closure 重新压缩做 token 级标识符同步），并将原两条内联 `ua.setEnabled(...)` 规则收敛为 `v7e` 回调规则，锁定中文启用态并保留官方竞态保护。

## 验证边界

- [2.43.1 回放测试](../../tests/native-2431.test.js)分别使用 macOS arm64 与 Windows x64 真实官方二进制完成 8 处等长提示词补丁、内嵌 ZIP 只读校验、前端哈希、`v7e` 回调锁定、`y6e` 语言入口隐藏及全量 7,577 条消息检查。
- macOS 隔离副本已验证严格哈希模式「安装 → 幂等重装 → `--huifu` 还原」哈希一致。
- Windows 实机安装、重签/ElectronAsar 回读与 UI 交互验收尚未在 Windows 主机执行。
