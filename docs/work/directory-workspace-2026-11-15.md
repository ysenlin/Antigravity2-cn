# Directory / Workspace 面板窄修复（2026-11-15）

基于 Windows 2.32.1 平台适配 `e5cc192`。GUI 工作者在此前真实 2.32.0 窗口观察到右侧目录标签 Directory、文件树标题 Workspace，均为应用 UI 而非用户内容。2.32.0/2.32.1 官方前端输入字节一致；本次修复的证据限于相应显示面，不称完整 UI 交互验收。

## 定位与范围

- 旧侧栏第一代 getTabTitle 只翻译空目录名 fallback，非 directoryView 分支仍英文；第二代 getTabTitle 两分支均未翻译。
- 两代文件树标题均从 productCopy.fileTreeTitle 接收产品文案。第一代已有 nullish fallback 翻译，但明确传入 Workspace/Workspaces 时未翻译；第二代 fallback 亦遗漏。
- 仅修改四个已定位的渲染表达式，不改目录 URI、basename、treeId、tabId、workspace/目录操作。实际目录叫 Directory 或 Workspace 时仍显示原名。标题仅精确映射产品固定值 Workspace/Workspaces，未知、自定义、空字符串及尾部空格保持不变。
- 没有增加全局字符串替换、DOM 监视或修改 helper；没有顺带处理 View Diff、Refresh、Close Directory、Fold code block、Announcements and tips 等待核对项。

## 共享影响

仅共享 `lib/frontend-rules-2320.json` 输出变化：

- 输入：`4c0a1ff5659e7dd92e6ad249a386c0dbce2c8e94b88522a2f366ff20b397081e`（不变）
- helper：`3caf183810ba01dc7a4bf18b2c883c54bc86275a0b06b8ef1ad5b2925ac42ae6`（不变）
- 旧输出：`4a72589696bd1bc113ac1297e60870b94ee10af2136dbd8f9db402b9fc86d460`
- 新输出：`42f997bd9f158b6ddef994ef0ade04167e3ae00c4553ca44723d41cfbef19589`

影响 Windows 2.32.0、Windows 2.32.1、Mac 2.32.0；其他版本 manifest 不变。原 Mac 任务必须取得精确交接提交，重新验证安装/加载身份及这两个显示面后才能声称相应 Mac 修复完成；本轮 Windows 证据不替代 Mac 验收。

## 回归

新增 `tests/ui-2320-directory.test.js` 直接执行真实生成脚本中的两代标题函数/表达式，验证 fallback、单/多工作区、显式产品标题和用户目录/自定义值负例。定向 2/2 通过。全量及 Windows 安装结果在交接时补记。

Windows 最终全量 **514/514 通过、0 失败、0 跳过**。独立审查另外执行定向 2/2 通过，无阻断发现。Candidate 安装成功；真实 Windows 2.32.1 安装→官方还原→再安装三件哈希与 Candidate/官方值分别一致，保持自动更新配置，旧三件已另外备份。完整实装后的可见界面仍需单独观测，不把 CLI/生成脚本通过当作 UI 通过。

最终 Windows 文件哈希：
- EXE：`8c70c3bdd71c17ab376a3cbbd500b60c946d965956508f5bc67eb0843b747211`
- ASAR：`df510d30579396749c3b1ac75e2f46f64a3c52fcb823e69978e992b8aa52782b`
- language_server：`b5d27afc537c83e602b5a3f1dabf65d7e20b90079543d5192ac6d297c4e9039e`（未变）

注意产品固定标题精确等于 Workspace/Workspaces 时统一中文，不能只凭字符串区分同名自定义产品文案；其他自定义值均保持，真实目录同名亦保持。Mac 复验尚未完成，交接后由原 Mac 会话补充证据。
