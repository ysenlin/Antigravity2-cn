# 侧栏关闭辅助标签窄修复（2026-11-15）

基于 `3c26d88`。目录/工作区实际截图验收后，AX 仍出现 `Close 目录`。官方输入确认第二代侧栏两处按钮的固定 ARIA 模板为 `Close ${t}`，第一代 `Close ${k}` 已翻译。

## 范围与安全边界

仅在共享 `frontend-rules-2320.json` 增加两个精确位置的模板替换：`Close ${t}` → `关闭 ${t}`。动态 t 保持逐字节内容，不翻译用户文件名、目录名、路径、空格或用户文本；不改 button 类型、test ID、pointer/click 回调、关闭与固定状态。条件分支的 `Unpin ${t}` 保持原状，不将其冒充已修复。

新增真实生成源码回归提取普通及条件 ARIA 表达式，验证中文标题、Directory、Workspace、config.plist、含 Close 的路径、双空格及模板样式用户文本，固定分支仍执行原行为。定向 1/1 通过；完整证据另附。

共享输入 `4c0a1ff5…` 与 helper `3caf1838…` 不变；输出从 `42f997bd…` 改为 `689bef54340efce9073a2ebd55330a0ae711e033a68cf128b5f5ea735cf980c9`。影响 Windows 2.32.0/2.32.1 与 macOS 2.32.0，Mac 必须取得本补丁提交后复验，不复用旧输出的实机证据，不宣称 Mac 2.32.1 支持。

## Windows 回归与交接

- 最终全量 **515/515 通过，0 失败、0 跳过**；独立审查真实 fixture 定向 1/1 通过，无阻断问题。
- 在已有目录补丁 Candidate 上更新成功，ElectronAsar 更新/回读通过；真实 Windows 2.32.1 更新后的三件文件哈希与 Candidate 精确一致，更新前的三件另存并核对。自动更新设置、官方备份和语言服务提示词保持。
- 本轮只改显示模板，未重复进行完整还原/失败注入；生命周期证据沿用前两轮 2.32.1 和目录补丁的真实循环，不把旧循环写成本轮新测试。
- Windows 已冷启动新产物；关闭辅助名称仍需 CUA 实际观察，Mac 共享输出尚需原会话取精确提交复验。源码/CLI 通过不等于两端实际辅助标签已验收，更不等于全 UI 完成。

本机日志：`D:\project\ag2321-windows-evidence\close-label-tests.log`、`close-label-candidate.log`、`close-label-live.log`、`close-label-live-hashes.json`。原始程序与本地备份不提交到 Git。
