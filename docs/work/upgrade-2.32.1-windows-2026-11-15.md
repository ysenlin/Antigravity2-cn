# Antigravity 2.32.1 Windows 接续（2026-11-15）

用户在完成 2.32.0 Windows 适配后提供已下载的 2.32.1，要求继续最新版。本轮基于 `c6911f9`，该提交直接继承 Mac `f6483e1`；开始前 fetch 确认远端 dev 与本地相同且工作树 clean。没有合并冲突、main/tag/release 操作。

## 官方输入和差异

用户下载的 `Antigravity-x64（2.32.1）.exe` 为 189004024 字节，文件/产品版本均 2.32.1，Google LLC Authenticode Valid。SHA-256：`f216ee69d6a6d0c69f7fca01e3ccef9f0f1d78f861fa24891a6db185d6fa5ee1`。

| 文件 | 字节 | 官方 SHA-256 |
|---|---:|---|
| Antigravity.exe | 246599680 | `aeaf47c28ac1b7406f27ae610dded0e4c8e2f972f553d8840cdee7db767bf1e8` |
| resources/app.asar | 5656861 | `5b493943e67e500638555315594d5b1acbc7a02e6dac3c786651921c1ee8519f` |
| resources/bin/language_server.exe | 215547392 | `65cdb8d132fc61056625081be7d07d4d22f57eba485de7edf0d24d98e77c891f` |
| 内嵌 main.js | 12061895 | `4c0a1ff5659e7dd92e6ad249a386c0dbce2c8e94b88522a2f366ff20b397081e` |

独立解包比较 2.32.0/2.32.1 官方 ASAR：无新增/删除文件，仅 package.json 变化。内嵌 main.js 字节全等，因此复用 2320 前端规则，不复制一份同内容 manifest。Windows 语言服务自身 CodeView RSDS 指纹为 `525344535c67e00c75d7c5994c4c44205044422e01000000`，偏移 168166028，后接 language_server.pdb。不得采用第一个 RSDS 假字符串或内嵌 ripgrep 指纹。

## 实现

- Windows 2.32.1 独立 SHA、长度、构建指纹与版本 owner 映射；Darwin 未添加未经验证的 2.32.1 owner。
- 运行时增加 2.32.1，继续要求 appVersion 与 manifest.version 精确相等、owner/资产哈希一致，不能因为前端相同而接受旧 2.32.0 manifest。
- 两条官方实包测试覆盖平台隔离、单字节变异普通/strict 准入拒绝、提示词等长/幂等和内嵌 main.js 不变；追加 runtime 新版正例和旧 manifest 拒绝反例。
- 独立只读审查未发现阻断问题，审查者另行跑实包定向 2/2 并确认构建指纹。

## Windows 验证

- Candidate 首装、重复安装三件哈希一致；还原三件精确匹配官方值。
- 生产安装入口注入 Windows 完整性资源写入故障，实际到达注入点、返回失败并还原三件官方文件。
- 首轮重复测试启动时与初装尚未结束发生测试编排重叠，比较基线不一致；停止该次结论，待初装退出后顺序重跑，通过。未以失败运行作为验证通过依据。
- 真实升级前完整备份 2.32.0 的 430 个文件并逐文件核对；官方安装器退出码 0，实装版本 2.32.1。
- 真实汉化安装→官方还原→再汉化通过，官方及汉化哈希均与独立 Candidate 相同。保留自动更新配置，不修改共享 agy 或 IDE。
- 原始 510 项全量通过，0 跳过；增加 runtime 两个用例后定向 delivery 27/27 通过。最终全量结果另附。
- ElectronAsar 资源更新/回读通过。安装包签名和被修改 EXE 的签名是不同证据，不保证修改后原厂签名有效。

| 最终汉化文件 | SHA-256 |
|---|---|
| Antigravity.exe | `fa8201d2675ac65108bcf22cb424dbe9964f8f7ad5d900005881a68fad7ed351` |
| resources/app.asar | `93c4dbbc1caed02f122bab5186c5458d6e95f202ecbed11a54870e5ad0493b77` |
| language_server.exe | `b5d27afc537c83e602b5a3f1dabf65d7e20b90079543d5192ac6d297c4e9039e` |

本机证据和旧版恢复备份位于 `D:\project\ag2321-windows-evidence`，官方二进制不提交到 Git。可见 UI 单独记录，旧 2.32.0 截图不能冒充新版验收。

## 最终回归与真实 UI 边界

最终全量 **512/512 通过、0 失败、0 跳过**，运行约 106 秒；语法、词典 JSON 与 diff whitespace 检查通过。最后 ASAR 写入 UTC 08:09:40，主进程启动 UTC 08:09:58，后续仍存活。

独立 GUI 工作者重新取得新版冷启动后的实际窗口，AX 主界面显示中文工作区/视图/窗口、新建会话/自动化/个性化、项目与会话列表、设置、打开 IDE、问候/输入提示及项目/模型选择器。窗口中没有显示版本号，版本依据实际安装文件，不以 AX 臆断。新版截图失败：`IGraphicsCaptureItemInterop.CreateForMonitor failed: Could not capture the given monitor. (0x80070057)`。旧版点击此前失败为 `GetCursorPos failed: 拒绝访问。 (0x80070005)`。因此本轮不是完整截图布局或交互验收，设置、市场、真实新会话、自动化表单等均不能声明已逐项复验。

已登记的残留：旧 2.32.0 可见右侧目录面板的 Directory/Workspace 为应用 UI chrome；源码中可定位目录 tab fallback 和 workspace 面板默认标题。2.32.1 官方前端与旧版相同，存在同一残留的风险，但新版未打开同一面板复测。部分 AX 名称 View Diff/Refresh/Close Directory/Fold code block 及新版区域名 Announcements and tips 仍需精确上下文核对，不对用户文件或会话内容全局替换。残留窄修复会改变 Mac/Windows 共用的 2320 manifest 输出，留待独立补丁并通知 Mac 原会话复验，本次仅交付安全的最新平台适配，不宣称跨平台全 UI 完成。
