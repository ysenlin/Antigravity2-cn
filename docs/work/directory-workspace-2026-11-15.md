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

注意产品固定标题精确等于 Workspace/Workspaces 时统一中文，不能只凭字符串区分同名自定义产品文案；其他自定义值均保持，真实目录同名亦保持。Mac 接续证据及尚未完成的 UI 项见下。

## macOS 2.32.0 接续复验

2026-11-15 从干净的 `dev@f6483e1` 获取并快进到精确交接提交 `cc53b5ec3c5afe676384f20a3bdadec7668e9f49`，没有本地独有提交或待保留改动。仓库元数据已随 Windows 更新为 2.32.1；本次实际安装对象、ASAR 元数据和运行时 manifest 均仍为 **macOS arm64 2.32.0**，不构成 Mac 2.32.1 验收。

### 自动回归与安装身份

- 显式传入本机已核验的 2.29.0、2.31.2、2.32.0 官方前端运行 `node --test`：**514 项，511 通过、0 失败、3 跳过**。跳过项是既有 2.29.0 反馈夹具，以及本机未提供 Windows 2.32.0/2.32.1 二进制的两项实包检查；不把这些跳过计为平台通过。
- 新增的两代目录/工作区标题回归均实际执行并通过，包含默认标题、单/多工作区、显式产品标题、真实目录名和自定义值的保护反例。`node --check localization_engine.js`、24 个词典 JSON 解析、`git diff --check` 通过。
- 修改前完整另存当前应用，并核验 ASAR、语言服务、官方备份及严格签名。带标记隔离候选首次更新、重复安装及真实安装产物的核心哈希、manifest 完全一致；语言服务和外层应用严格验签通过，官方备份哈希保持原值。
- IDE 会话明确让出 GUI 后，先检查桌面窗口与可见任务状态，再正常退出并确认目标进程已退出；未结束 IDE 或共享 agy。真实安装使用严格语言服务哈希校验并保留自动更新偏好，未清理用户缓存、登录态、会话或业务数据。

| 最终实装产物 | SHA-256 / ID |
|---|---|
| ASAR | `0985fcb7f88e7f3f6a037aefa5c120bb85e49e5103a6b94160c6eef8bff82069` |
| 重签语言服务（与本轮修改前相同） | `4893b3ddeb412cd9b63ebbead0337d2d0d773abf90bbc4ceb44106407a42dd6b` |
| Native 输出 / ID | `42f997bd9f158b6ddef994ef0ade04167e3ae00c4553ca44723d41cfbef19589` |
| 带成功标记的加载资产 | `2a8e7f30251053399c3b0e19cb583459859c4f3dde71f3cb2b770759a004f9b4` |

ASAR 写入时间为北京时间 16:32:41，主进程冷启动为 16:32:57；16:33:08 的只读运行时身份探针实际读到上述 Native ID，与已装文件一致。身份探针不操作界面，不能替代以下可见 UI 证据。

本轮未改安装/还原事务，未重复进行真实官方还原或故障注入；相关完整生命周期证据沿用 [2.32.0 Mac 初次适配记录](upgrade-2.32.0-2026-11-15.md)，本轮新证据限于候选更新、幂等、真实更新、签名、备份及冷启动身份。

### 实际 UI 与剩余范围

- 使用 CUA 在冷启动后的现有无敏感探针会话中打开测试文件和文件查看器侧栏，AX 树及截图均显示产品标题 **工作区**。
- 在测试路径的面包屑目录树中，实际名为 **Directory**、**Workspace** 的目录保持原名与大小写。该证据只覆盖目录树，不替代它们作为目录视图标签时的验收。
- 通用目录视图的默认 **目录** 标签及空 basename、同名目录标签尚无实机证据；文件树双击、面包屑导航均未进入该视图，两个测试目录的右键菜单也只有禁用的“复制”，没有打开目录入口。两代相关分支只有本轮实际官方源码回归通过，不能据此声明这两个显示面的完整 Mac UI 验收全部通过。
- 未发送模型请求、编辑业务文件或更改订阅/安全设置。未重跑多工作区、自定义产品标题及上一轮列明的完整动态场景；右侧另见的 Review、Refresh、Close Review 英文属于后续待核对项，本轮未扩展修复。

本地证据索引为 `scratch/directory-workspace-macos-2026-11-15/`：`full-test.log`、`candidate*.json`、`live.json`、`live-startup.json`、`live-native.json` 与 `ui-report.md`。截图仅在 CUA 工具会话中观察，未提供不存在的本地图片附件。Windows 记录与 Mac 记录独立，本轮不新增 Windows 运行态结论。
