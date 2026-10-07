# macOS 本机安装验收（2026-10-07）

目标为 `/Applications/Antigravity.app`，官方版本 2.19.1。本轮在用户要求“测试下本机的安装”后，执行真实安装 → 启动 → 还原 → 重装；最终保留最新版汉化。未提交或推送 Git，未操作 Antigravity IDE 或 Tools，未清理登录态、会话和用户数据。

## 安装与还原

| 检查 | 当前证据 |
|---|---|
| 安装前状态 | 已有旧版汉化，缺少本轮调试开关及模型重试修复 |
| 首次安装、还原、最终重装 | 三次 CLI 均退出 0，日志留在 `scratch/local-install-2026-10-07/` |
| 官方还原 | ASAR 和 language_server 的完整 SHA-256 均与安装前官方备份一致 |
| 最终官方备份 | 重新生成的 ASAR、language_server 备份及 meta 哈希与原始官方备份一致 |
| 注入与语法 | 最终 main/preload 可解析，START/END 各一份；新调试接口和重试翻译已进入安装包；旧只读 prototype 赋值已移除 |
| 标题提示词 | 最终 language_server 中文提示词 1 次、英文 0 次；官方备份英文 1 次、中文 0 次 |
| ElectronAsarIntegrity | Info.plist 回读与当前 ASAR header 的 SHA-256 一致 |
| 签名 | 最终应用 deep/strict 验签和 language_server strict 验签均退出 0；这是本地 ad-hoc 签名 |
| 启动 | 最终主进程于 15:50:18 启动，晚于 ASAR 写入 15:49:50；主进程和语言服务保持运行 |

官方 ASAR SHA-256：`341234faf45bd1776fd5418a3c288dedc5487ebfcf153f53d75de17cfe15c1de`。

官方 language_server SHA-256：`d36df3e4638094a4be2e968868228b019460cd608212ae8bcd6ad8394faf65f2`。

最终汉化 ASAR SHA-256：`1a6b4c590fa503483181a10da24936c92e08a02bc30f346f5fa03a164fd2ad7e`。

## 实际 UI 范围

原生菜单“文件 / 编辑 / 视图 / 窗口”及文件菜单“新建窗口 / 关闭窗口 / 全部关闭”已实际打开检查。首次安装启动后的可访问性树出现“欢迎使用 Antigravity 登录”“使用 Google 继续”“使用企业账号”“遇到问题？告诉我们”“上一步”“下一步”等中文。没有代替用户登录、发送模型请求或改动模型设置。

最终重装后实际进入主界面，侧边栏、消息输入提示、设置入口均为中文；账号状态显示“正在验证...”。打开模型选择器后显示“正在加载模型...”和“刷新”，尚未取得模型列表，因此未实际验收悬浮推荐提示与即将下线标签；没有发送请求触发模型重试状态。两处截图修复有生成脚本回归与最终安装包包含证据。终端、交付件、系统通知、低频原生对话框和 Windows 本机安装也未操作验收。

前一份 `audit-2026-10-07-closeout.md` 记录的是安装前的代码/离线审计；本报告补充其后获得授权并完成的真实 macOS 安装证据。未人为注入打包/签名故障，故本轮官方还原成功不等于真实失败回滚故障注入测试。

详细日志与哈希：`preflight.json`、`install-first.log`、`install-first-verification.json`、`restore.log`、`restore-verification.json`、`install-final.log`、`install-final-verification.json`，均保存在本地忽略目录 `scratch/local-install-2026-10-07/`。

最终安装备份核验完成后，删除本轮额外安全副本约 147 MB；应用资源目录中的官方备份及全部验证日志保留。

后续历史会话空列表调查：实际筛选菜单同时勾选“仅未读”“已归档”“计划任务”。用户取消限制后确认列表恢复，已排除此次空列表由汉化导致；调查未改动会话、归档状态或存储。
