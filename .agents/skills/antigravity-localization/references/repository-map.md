# Antigravity 汉化仓库地图

本文件记录易随实现演进的代码分布和契约。根 `AGENTS.md` 只保留全仓稳定规则；具体任务先由 `SKILL.md` 路由，再按需读取本文件或升级清单。

## 入口与唯一真相源

| 路径 | 职责 | 修改时的最低验证 |
|---|---|---|
| `localization_engine.js` | 词典加载、动态翻译生成、ASAR 注入、备份、完整性、签名、安装与还原 | 语法、全量测试、JSON 解析；生命周期改动再做目标平台 Candidate/真实验收 |
| `dicts/*.json` | 按页面维护静态完整文案 | JSON 解析、对应词条回归、全量测试 |
| `tests/dict_regressions.test.js` | 动态产物、边界保护和生命周期不变量 | `node --test` |
| `双击安装中文汉化.*` / `双击卸载还原官方英文.*` | 用户可见入口与参数转发 | 对应平台脚本解析、编码和真实入口验证 |
| `README*.md` | 用户安装、还原和版本说明 | 与当前受支持版本和脚本行为核对 |
| `.agents/skills/antigravity-localization/` | AI 任务路由、升级清单和本仓库地图 | Skill 校验、链接和重复规则检查 |

官方未汉化安装包及实际 UI 始终是版本事实来源。仓库中的备份、临时目录、旧标签和截图只能提供辅助证据。

## 核心引擎职责

- `loadDictionaryFromDir()` / `loadDictionary()`：加载全部 JSON；目录缺失、空目录、文件不可读或 JSON 非对象时失败闭锁，不能生成部分词典。
- `generateJs()`：生成渲染层注入脚本，覆盖文本节点、属性、Shadow DOM、异步节点和浏览器通知。
- `clean*()` 与各 bundle 注入段：移除旧标记并幂等重建；目标文件或稳定插入点改变时停止 Candidate，不降级成“成功但少一块”。
- `closeAntigravityProcesses()`：仅用于真实安装/还原，按参数数组查询和终止目标进程，并在写文件前复核退出结果。macOS 必须排除 `Antigravity IDE` 和 `Antigravity Tools`。
- `install20()` / `restore20()` / `rollbackFailed20()`：统一维护备份、ASAR、Windows `ElectronAsar`、macOS 重签名和 Windows 会话标题补丁的事务边界。
- `install10()` / `restore10()`：遗留 1.x 兼容路径。修改前先证明仍有受支持用户或明确删除授权，不与 2.x 治理混改。

## 2.x 注入面契约

当前受支持的 2.x ASAR 必须包含以下文件；任一缺失都视为版本结构变化，停止安装并进入升级审计：

| 注入面 | 覆盖内容 | 契约 |
|---|---|---|
| `dist/main.js` | 主进程通知、对话框和单实例逻辑 | 必需；锁定目标必须唯一处于官方或已补丁状态 |
| `dist/preload.js` | 渲染层词典与动态规则 | 必需；注入标记必须单一且可清理 |
| `dist/menu.js` | 原生应用菜单 | 必需；菜单插入点必须命中 |
| `dist/tray.js` | 托盘菜单和运行数量 | 必需；静态与动态目标都必须命中或已是幂等结果 |
| `dist/updater.js` | 更新菜单及通知 | 必需；`updateActions` 插入点必须命中 |
| `dist/loadingOverlay.js` | 加载覆盖层 | 必需；原文或已汉化结果必须可识别 |
| `dist/ideInstall/wizardHtml.js` | 不加载主 preload 的独立向导 | 必需；关键语言和标题必须验证 |

Windows `language_server.exe` 会话标题补丁属于平台条件面：文件存在并命中受支持哈希时必须完成；未知版本、非唯一提示词或缺失所需备份时失败闭锁。macOS 不修改该二进制，避免破坏其签名。

## 运行态与隔离副本

- 真实安装或还原会影响本机应用文件并可能结束 Antigravity 进程，必须由当前请求明确授权。
- 临时复制、离线打包和 Candidate 验证使用 `--install-dir <副本目录> --isolated-copy`。副本的 `resources` 目录还必须由调用者创建空标记文件 `.antigravity-localization-isolated-copy`；缺少手动路径或标记时拒绝运行。
- 隔离模式在安装、失败回滚和还原全过程都跳过进程终止。它只能证明副本生命周期和产物，不能替代本机真实安装、启动、UI、签名或还原验收。
- 任何脚本不得通过进程名模糊匹配结束 `Antigravity IDE`、`Antigravity Tools` 或当前汉化脚本自身。

## 改动路由

| 任务 | 首选位置 |
|---|---|
| 稳定完整可见文案 | 最贴近页面的 `dicts/*.json` + 定向测试 |
| 含变量、错误链或未知回退 | `localization_engine.js` 的窄规则 + 生成脚本测试 |
| 原生菜单、托盘、通知、向导 | 对应 bundle 注入段 + 插入点与幂等测试 |
| 安装、备份、签名、完整性、回滚 | 生命周期函数 + 失败路径测试 + 平台证据 |
| 版本结构变化 | 更新本地图和 `upgrade-checklist.md`，再更新实现 |
| 全仓授权或发布边界变化 | 根 `AGENTS.md` |

## 何时再增加下层 AGENTS.md

只有出现独立子系统才下沉，例如平台目录拥有独立入口和验证命令、生成代码目录需要特殊只读规则，或某子目录有不同的安全/发布责任。下层文件只声明作用域差异、权威入口和局部门禁；仍由根规则提供授权、证据与 Git 边界。普通 `dicts/` 分类和单个测试目录不满足下沉条件。
