# Antigravity 2.x 简体中文汉化仓库约束

## 适用范围

本仓库维护 Antigravity 2.x 的简体中文汉化、Electron ASAR 注入、Windows/macOS 安装还原脚本和发布标签。仅提供简体中文；不要恢复繁体词典、脚本或文档。

涉及版本升级、漏译审计、动态组合文本、ASAR 安装还原、Windows 完整性或发布时，必须使用项目 Skill `antigravity-localization`，并按需读取其升级清单。单张截图或单条词汇采用最小修改和定向验证，不自动扩大为全量审计。

## 分层披露与更新机制

- 根 `AGENTS.md` 只维护全仓稳定约束、授权边界和完成门禁；实现分布与易变版本事实维护在项目 Skill 的 [仓库地图](.agents/skills/antigravity-localization/references/repository-map.md)，专项流程维护在对应 checklist，回归不变量落实到测试。
- 本仓库使用统一安装入口、模块化实现和同一套 `node --test` 门禁，不因文件拆分设置二级或三级 `AGENTS.md`。只有目录形成独立构建/测试入口、平台专属安全边界或明显不同的修改契约时，才在该目录增加下层文件；下层只写相对根规则的增量，不复制上层全文。
- 出现以下事件时，在同一治理任务中检查规则是否需要更新：官方 bundle/注入面移动，平台、备份或签名流程改变，同类纠错重复出现，安装/还原事故暴露缺口，目录职责或验证命令变化。
- 更新按“复现或证据 → 选择唯一真相层 → 最小修改 → 定向回归 → 交叉检查链接与冲突”执行。通用授权写根规则；任务路由写 `SKILL.md`；实现地图和版本易变事实写 `references/`；可执行不变量写测试。未经用户明确要求，不把单次经验自动扩写为个人 Skill。

## 权威文件

- `localization_engine.js`：唯一 2.x 命令行入口与安装、还原事务调度；被 require 时不执行 CLI，`--help`/`-h` 只显示用法，未知参数或缺少参数在安装目录探测前失败；不再兼容 1.x 目录，`lib/` 承载词典、渲染、原生注入和平台实现。
- `dicts/*.json`：按原始条目顺序组织的简体中文静态词典分片；连续语义块用于保序，不表示页面完全隔离。
- `tests/*.test.js`：词条、动态生成脚本和安装生命周期回归门禁；`tests/helpers/` 维护共享夹具。
- `.agents/skills/antigravity-localization/references/repository-map.md`：代码职责、注入面契约和改动路由。
- `双击安装中文汉化.*`、`双击卸载还原官方英文.*`：用户入口。
- 官方新版本的未汉化 `app.asar` 和实际 UI：版本适配的事实来源；旧标签、旧备份和截图只是辅助证据。

## 修改规则

1. 先检查 `git status`、当前分支和近期提交，保留无关修改；只暂存任务文件。
2. 静态完整文案优先放进正确的 `dicts/*.json`。含数量、时间、大小、路径、服务名、方法或错误码的组合文案使用窄范围动态规则，保留技术标识和原始大小写。
3. 不翻译内部枚举、协议值、路径、URL、模型名或机器可读代码，除非它们同时是明确的用户可见文案。
4. 新增或修改动态注入前先写失败回归测试；测试实际 `generateJs()` 产物。未知输入必须原样回退。
5. 注入必须幂等；重复安装只能保留一组标记和 helper。目标 bundle 或插入点变化时明确失败或警告，不静默宣称成功。
6. 删除旧词条前，证明它在当前官方包和运行路径中均已废弃；改名、移动、延迟加载或动态生成不算废弃。
7. 不因局部修复顺手重构共享引擎或改变模块边界，也不增加依赖或新的发布流程。

## 必查注入面

- 渲染层文本节点、属性、Shadow DOM、异步 DOM 与 React portal。
- 浏览器 `window.Notification` 和 Electron 主进程 `Notification`。
- `menu.js`、`tray.js`、`updater.js`、`loadingOverlay.js`。
- `ipcHandlers.js` 中 `window:show-context-menu` 的原生右键菜单；复用静态词典，只改标签，保留菜单 ID、回调、状态和快捷键。
- 不加载主 preload 的 `ideInstall/wizardHtml.js` 等独立窗口。
- 平台 `language_server` 中独立执行的会话标题生成提示词、子智能体显示角色与工具摘要的参数说明（Windows 为 `.exe`，macOS 为无后缀二进制并需重签）；保留调用标识。
- 错误、超时、权限、认证、MCP、文件大小、截断、空状态和未知错误回退。

## 安装与还原安全边界

- 修改已安装程序前确认目标目录、官方版本和备份；未经请求不安装、不启动、不结束用户进程。
- Windows 必须同时验证 `app.asar.bak`、`Antigravity.exe.bak` 和被修改时的 `language_server.exe.bak`；macOS 必须验证 `app.asar.bak` 和被修改时的 `language_server.bak`。备份缺失、无效、版本不匹配或已被汉化时 fail closed。
- Windows 修改 ASAR 后必须更新并回读 EXE 内 `ElectronAsar` 资源。这会使原厂 Authenticode 签名失效；还原时必须直接恢复官方 EXE 备份。
- 修改 `language_server` 前必须通过官方结构门禁（体积、每份已知显示文案提示词唯一、未本地化、无未知同族模板）并在安装时锁定 SHA-256（默认自举写入 `.bak` + `.meta.json`，或 `--strict-language-server-hash` 强制内置白名单），逐模板保持等长替换；macOS 还必须在补丁后重签该二进制再重签外层 `.app`；还原时直接恢复官方备份，不反向修改二进制。
- 打包、完整性同步或签名阶段失败必须回滚；不能把警告当成功。
- macOS 与 Windows 的通过互不替代。用户明确只要求一个平台时，不扩大到另一平台。

## 验证与证据

提交或声称完成前至少执行：

```powershell
node --check localization_engine.js
node --test
git diff --check
```

同时用 Node 解析全部词典 JSON。版本升级或安装器修改还要按风险验证 ASAR 可读、单一注入标记、全部备份哈希、所有已知标题模板逐一命中、完整性回读、启动稳定性、失败回滚和官方还原哈希。

清楚区分：静态测试、打包成功、启动冒烟和实际 UI 验收。没有操作到的悬浮提示、低频错误或另一平台必须列为未测试，不能宣称“全部汉化完成”。

每次版本适配都执行项目 Skill 的 [会话过程与通知动态验收清单](.agents/skills/antigravity-localization/references/dynamic-acceptance.md)，分别保留旧场景回归、新模板差异和目标平台 UI 证据；自动回归通过不替代实际交互验收。

## Git 与发布

- 默认在 `dev` 开发并完成验证；不要提前更新 `main`。
- 未经用户明确要求，不提交、不推送、不移动 `main`、不创建/替换标签、不创建发行页。
- 发布前获取远端，确认无意外移动；只提交预期文件。
- 经授权发布时，先在 `dev` 提交已验证改动，再用 `--no-ff` 合并到 `main` 生成仅属于发布分支的提交；注释标签只指向该 `main` 发布提交，`dev` 不包含此标签提交。迁移已有标签必须锁定远端旧标签对象并使用 lease 保护，优先原子推送，推送后分别核验远端引用与标签包含关系。
- 本仓库不自动上传发布附件，除非用户另行明确要求。
