# 2.29.0 Windows 适配记录

当前阶段：Windows 2.29.0 组件适配与首轮历史 UI 验收通过；追加 DOM 优化已通过 317 项回归、隔离生命周期及实装核验。用户手动恢复认证后，同组历史各三轮前后对照已完成，正文及完整历史数据哈希保持一致；改善幅度与样本限制见后文。未提交或发布。

## 官方基线

本机更新缓存的 2.29.0 安装包 Authenticode 为有效 Google LLC 签名。从该包只读解出的三件文件与适配前安装逐一一致，真实还原后再次逐一匹配。官方 ASAR 解包及完整 Candidate 均在仓库外；不将内层 EXE 的未签名状态称为有效签名。

| 文件或资源 | SHA-256 |
|---|---|
| Antigravity.exe | `946aa7ebe4c3a82069423cebf849b1e8fc0b3fb7a58a5a2cc264f44c46a422e0` |
| app.asar | `290e1b7a1caa430a0c5367c7b433e8d284e2ca5d0b305e91e5ce8ec926f43283` |
| language_server.exe | `c98e7c331da5bcc37002a550e7d625b4c636f775fa2804f73777c6a500e1c3d5` |
| 内嵌 main.js | `8d1196a22cd3eb9779e8faf5c31eb732d3df8d9d037b685733ed4e3d6cdfb5a2` |

四份现用提示词（附件标题、角色、通用摘要、命令摘要）仍分别唯一命中；新增 Windows 严格哈希绑定。八个常驻注入面及 WSL 条件面可用。

## 改动与当前证据

- 保留任务开始前四份词典和 `tests/customizations-marketplace-archived.test.js` 的未提交改动。
- 补齐 97 条已在该版官方前端确认的可见文案，覆盖附加提问、自动化、资源、设置和下载；不据候选数推算 UI 覆盖率。
- 对拆分的显示已提交、显示更多和生成步骤数量增加实际生成脚本回归，数量或尾部变为未知输入时恢复原始前缀。另补更早步骤与筛选数量模板。
- 组件层共 22 组精确替换：四类常用 generic 工具、viewFile/listDirectory、三处耗时、过程汇总、已确认的任务完成通知和独立命令退出状态。专用 runCommand/codeAction 与整套浏览器矩阵仍由现有 DOM 回退处理。
- `Worked for`、`Explored` 等汇总是前端根据步骤计算；新标题/摘要的中文持久数据由既有语言服务提示词影响。组件显示转换不会把既有历史数据库改写成中文，也不宣称已测得实机提速。
- 当前运行语言服务的只读 RPC 取样：最近三段历史为 4/237/113 步，其中 15 条完成通知均为 `task_notification`，`renderInfo.title` 使用“任务名 + finished”，无 `titlePrefix/titleParts`。只保存脱敏结构及统计，不保存真实名称、ID、正文或凭据。

## 协作分工

用户明确要求两个原生子智能体协助。按 `agents-route` 与 `native-delegation` 分派，均使用新的有界上下文，禁止递归派出、真实应用/历史数据库写入、进程操作、提交或发布。

| task_id / scene_id | 模型与 effort | 所有权与选择理由 | 审查方式 |
|---|---|---|---|
| `tool_prefix_2290` / `code_moderate` | `gpt-6.1-sol` / `medium` | 新版常用工具组件适配和专属夹具/测试；现有来源字段、状态矩阵及精确替换契约下的有界实现 | 对方独立上下文检查边界，主控核验官方全量产物与生命周期 |
| `activity_headers_2290` / `code_moderate` | `gpt-6.1-sol` / `medium` | 新版耗时、过程汇总与系统完成通知适配和专属夹具/测试；沿用现有词源与精确替换契约 | 对方独立上下文检查边界，主控核验官方全量产物与生命周期 |

均为 new；未把同模型上下文审查称为跨模型复查。主控独占版本/ZIP 绑定、共同替换验证器、安装证据和本记录。

复查派出：复用 `tool_prefix_2290` 对 header 产物做只读检查，复用 `activity_headers_2290` 对 prefix 产物做只读检查。两者仍为 `code_moderate`、`gpt-6.1-sol / medium`、`independent_context`；保留与另一实现隔离的首次研判，检查来源字段、未知回退、载荷保护及真实变换测试，不重复完整实现。未把复用称为新模型或跨模型复查。

复查发现 P1：官方状态为数字枚举，prefix 初版夹具却使用字符串，掩盖常规卡片查表未命中。交回原作者 `tool_prefix_2290` 返修，仍为 `code_moderate / gpt-6.1-sol / medium / reuse`：在协议枚举与显示词表之间显式映射，并将夹具和输入改为官方数字；复验由 header 代理继续只读完成。另一个中央锚点问题（after 包含 before）已在完整官方源的校验器中固化后修复。

P1 已由作者先红后绿修复，header 代理以官方数字枚举独立复验 8/8 通过。prefix 代理复查 header 初版无可复现阻塞问题。后续复用 prefix 代理检查新增的、已取得历史字段样本的 `task_notification` 入口及主控版本绑定（`code_moderate / Sol medium / independent_context`）；该入口仅显示转换，不写原始对象。

复查新增入口发现 P2：未知事件在 Q6b 保留英文后仍可能被后续 DOM 改写。交回 `activity_headers_2290` 按真实 DOM 路径补原始标题字段保护和反例；继续 `code_moderate / Sol medium / reuse`，同字段与同模块返修，prefix 代理只读复验。版本/ZIP 绑定复查未发现阻塞问题。

P2 作者返修后的 header 定向 5/5；原 prefix 代理复用相同 `code_moderate / Sol medium / independent_context` 契约复验新变化，重点检查完整 t_/K_/B1b 到 DOM 的未知事件、纯文本/富标题和固定系统 UI 回退，不重复旧源码检查。

P2 复验通过；后续发现的 P3 悬浮标题属性丢失由主控以最小 `title` 属性补回，并有先红后绿回归。最终三轮 DOM 观察中，受保护任务标题及属性保持原值。

运行态新增返修：实际历史 `run_command / DONE(3) / Ran` 的第二个 `titleParts` 为独立 `· Exited with code 1`，前缀已译而退出状态仍英文。复用 `tool_prefix_2290` 补这一明确来源字段与反例，`code_moderate / Sol medium / reuse`；复用 `activity_headers_2290` 独立上下文只读审查边界。不要从任意任务摘要文本猜测退出状态；数据样本仅留脱敏结构。

退出状态返修先红后绿，prefix 定向 9/9，header 5/5；对方复验未发现 P0–P3 问题。仅明确内置命令、完成状态、原始 `Ran` 前缀、至少两个标题部分且最后独立文本完全匹配时转换显示，保留负号、前导零和原始元数据。

## 最终离线验证

| 层级 | 当前证据 |
|---|---|
| 静态 | CLI 与生成 renderer 语法有效；24 份 JSON 可解析；package 元数据与官方包一致；`git diff --check` 通过 |
| 自动回归 | `AG_TOOL_CARD_FROZEN_SOURCE` 指向 2.29.0 官方完整前端，初轮 307/307；DOM 优化后 317/317 通过，零跳过，新增 10 项保护/去重回归；包括旧 2.28.2 领域夹具和 D01–D11 自动场景 |
| 完整前端 | 22 组锚点前后精确唯一、幂等、语法有效；最终 main.js 为 `7ae69d6f7c9444419711977847559307bcbae25ebb29aec2ac7bf10548a28a5a` |
| ZIP 与外层 | main.js 压缩后 3,302,512 字节，原空间 3,302,880 字节，余 368 字节；另 547 个成员内容/偏移、ZIP 边界和 187,342,336 字节 EXE 长度不变 |
| 隔离安装 | 完整副本严格哈希安装、重复安装字节一致、官方还原、回滚后重装通过；包含从提示词补丁升级为组件补丁的前序验证 |
| 备份与完整性 | 三件 `.bak` 均恢复并匹配官方 SHA-256；四模板原文计数为 0、中文计数为 4；九个适用 JS 面语法有效，preload renderer 及主进程标记各一套；独立回读 ElectronAsar 与 ASAR header 哈希一致 |
| 失败保护 | 损坏语言服务备份的安装/还原及损坏当前语言服务均拒绝，目标与备份快照不变；模拟完整性失败返回失败，三件核心文件回滚到官方完整哈希 |
| 真实安装 | 经用户明确授权执行公共 CLI 安装、官方还原及最终重装；最终三件核心文件与隔离 Candidate 一致，官方备份均保留，完整性回读通过 |

## Windows 运行态定向验收

- 最终安装于 09:20 完成，主进程于 09:20:37 冷启动，晚于核心文件写入；无需重新登录，原会话可打开。实际解析的 `main.js`（`Debugger.getScriptSource`）匹配上表最终 SHA-256，而非仅从磁盘或网络读取候选。
- 对同一原有历史会话逐段加载全部 237 步，9 个 `Worked for` 及 7 个 `finished` 按钮均显示中文，对应英文按钮数为 0。窗口捕获确认“已工作 4 分钟”“已探索 文件, 已运行 命令, 已编辑 文件”和任务完成后缀。
- 展开首段汇总后，真实 React `t_` 属性中已包含 24 个“已运行”、1 个“已分析”、1 个“已创建”和 4 个中文退出状态；有 26 个原始标题标记和 57 个禁译标记。窗口捕获确认命令独立后缀为“退出代码 1”。这证明所抽检前缀与状态在 DOM 翻译前已生成；该次 UI 验收未量化速度，后续切换 CPU 采样见下文。
- 只读 `GetCascadeTrajectory` 返回的 237 步逻辑 JSON 在原生英文、上一候选及最终候选之间保持 SHA-256 `d5c92b05201a384c9f6ea3fc98939bcdd0375bccc94f7f41dcd52d0c2f5f2ad1`。未发送新消息、调用模型或修改历史记录；登录态、偏好和业务存储未清理。
- 目标进程退出后，两次将可重建 `Code Cache` 改名留存，使冷启动重建缓存；未递归删除。初次包含强制结束进程与递归清理的复合命令被自动审批以 `blocked by policy` 拒绝，未执行；后续使用现有公共安装入口及可逆缓存改名完成授权范围。
- 主界面问候语、右侧搜索占位仍观察到局部英文，记作非本轮目标的待确认项。源码/生成脚本的 97 条补译不等于所有设置和低频界面均已实机逐项验收。

本节首轮运行产物：`app.asar` 为 `47e08326563852e04783a13efde255af4405d8a5ec676f498317195e93485412`，`Antigravity.exe` 为 `4f9f1c5796886d290bd8ac0760194c34cbbb127528bfe77e58ef18237268fe1e`，`language_server.exe` 为 `efd1ed3c244c3e1c0bd2cc1d5af940b08b1aa99ae234bef815e1a6b1aad16578`。独立回读的 ElectronAsar 资源值为 `24a21a9de51088661e69e119267bee80551c69d5ee24db29ba2db887d7639bfe`。DOM 优化后的产物见后文。Windows 主 EXE 修改后不保留原厂 Authenticode；还原验证直接恢复官方文件。

审计器新出现的 5 条 partial 均为译文中合法保留 Google/Google Drive/GitHub、Enter、Shift+Delete；实际生成脚本文本与属性断言通过。其他启发式候选保留待确认，未推算覆盖率。未取得前版同范围官方包/缓存基线，不把本轮未出现的词条判作废弃。

跨项目趋同观察仅只读：当前本地 IDE companion 前端与桌面前端哈希不同，97 条本轮静态样本有 77 条同时出现，20 条动作样本有 16 条同时出现；当前 IDE 二进制未取得同版官方未补丁基线，四份原提示词的字节等同关系未确认。Electron/ASAR 完整性与 VS Code/NLS/checksum 宿主边界仍不同。这些是定向样本，不能据此声称全量超过 80% 或启动合并；未改动兄弟仓。

## 时间与计数 helper 的备用压缩方案

2026-11-04 经用户要求完成只读测算，并在本记录保存供后续空间不足时使用。**当前实现保持不变，尚未采用以下精简方案；已安装产物仍余 368 字节。** 普通词典和 DOM 回退位于 ASAR，删除它们不会返还语言服务内嵌 ZIP 的此处预算；共用词源仍服务其他入口，不能因本入口不需要就从整个项目删除。

### 测算口径与当前开销

以本记录的官方 2.29.0 内嵌前端为输入，保留常用工具前缀补丁，所有反事实变体只在内存生成。统一对完整 `main.js` 使用 `deflateRawSync({level:9, memLevel:6})`，固定槽为 3,302,880 字节。当前完整变体重新计算的源哈希仍为 `7ae69d6f7c9444419711977847559307bcbae25ebb29aec2ac7bf10548a28a5a`。

| 依次加入的内容 | 整份前端压缩字节 | 本阶段增量 | 剩余字节 |
|---|---:|---:|---:|
| 官方源码重新压缩 | 3,297,700 | — | 5,180 |
| 常用工具前缀 | 3,298,544 | 844 | 4,336 |
| 时间解析、耗时包装与三处调用 | 3,299,878 | 1,334 | 3,002 |
| 汇总翻译器、适配与调用 | 3,302,403 | 2,525 | 477 |
| 完成通知与原始标题保护 | 3,302,512 | 109 | 368 |

因此耗时、汇总和通知在这一固定加入顺序中合计占 3,968 个压缩字节。Deflate 对上下文和布局敏感；这些是整份产物的阶段差值，不是可任意顺序相加的模块独立账单，也不能根据删除的源码字节推算压缩收益。

主要原因是 `lib/tool-card-headers-2290.js` 通过 `createRuntimeLabelTranslator.toString()` 带入完整通用工厂，并复用完整 `translateTimeSpan()`，没有按本版汇总入口收窄。工厂包含 34 组名词、74 种词形、40 种动作和 7 类额外句型（活动标题前缀、目录、子智能体定义、问卷、工具开关、文件变更、完整英文耗时）。官方 `gDb()` 此处只返回空串、`file/files`、`artifact/artifacts`，`whc()` 另生成 `command/commands`；目标路径只需 3 组名词、6 种词形和 4 种动作，汇总不插入实际数字。运行中的原始模型摘要在调用此 helper 前直接返回，必须继续保持原值。

时间入口仅消费官方 `Pv()` 生成的整数 `s/m/h/d` 及其固定组合。通用解析器额外支持完整单位名称、毫秒、周、小数、英文短语和多种分隔符；这些是全项目其他入口的能力，但不是当前冻结组件路径的必要能力。

| 注入 helper 的 UTF-8 源码 | 当前字节 | 保留当前可达功能的专用样本字节 |
|---|---:|---:|
| 时间解析 | 1,831 | 184 |
| 通用标签工厂及汇总适配 | 6,943 | 567 |
| 耗时包装、原始标题保护 | 267 | 267 |
| 合计 | 9,041 | 1,018 |

专用样本的规模不是数学最小值，也不是已经验收的实现。原始标题保护、未知输入整句回退和官方格式边界不是可删除项。

### 后续空间不足时的选择

以下每行均独立相对当前完整产物计算，不累加各行收益：

| 内存样本方案 | 前端压缩字节 | 可回收字节 | 最终余量 |
|---|---:|---:|---:|
| 仅移除 7 类当前不可达的通用句型 | 3,302,362 | 150 | 518 |
| 再收窄名词和动作词表，保留通用计数算法 | 3,301,117 | 1,395 | 1,763 |
| 在上一方案中进一步收窄为 `Pv()` 时间格式 | 3,300,346 | 2,166 | 2,534 |
| 使用当前输出域的专用汇总 helper，并收窄时间 | 3,299,522 | 2,990 | 3,358 |

反例：仅收窄时间在当前完整布局中回收 120 字节，与词表共同收窄时收益不同，说明不能按源码比例或把单项差值相加估算。建议空间不足时先评估保留通用算法的 2,166 字节方案；若仍不足，再评估专用汇总方案。实际选择必须重新测量届时整个前端，而不是沿用本表作为固定收益。

每个样本对照 10,018 个官方时长输出和 1,152 个汇总组合，并检查原始模型摘要、未知时间回退及完整前端语法。组合限定当前官方可达域：有编辑步骤时 `gDb()` 必然返回文件或交付件名词；未来新增输出不自动纳入。相关源码和已安装三件核心文件在测算前后哈希一致，未写入候选或安装目录。**这些内存对照不替代项目完整回归、归档成员/偏移校验、安装还原和 UI 验收。**

实施触发条件为后续内嵌槽空间不足；届时先重新核验官方 `Pv/gDb/whc/vhc` 的真实输出域，保留未知回退、元数据和悬浮属性保护，完成定向先红后绿、全量门禁、整包预算/偏移/CRC/幂等、隔离及授权运行态验证。IDE 项目只能复用分析方法和语义，不得套用桌面的混淆名称、哈希、压缩槽或此表收益。

## 切换历史会话的 DOM 开销诊断

同日用户反馈实装后切换历史仍慢，在本节初次只读诊断阶段，helper、DOM 引擎和已安装产物尚未修改。主控复用 `tool_prefix_2290` 做 `code_moderate / Sol medium / reuse` 的有界只读调用检查，主控独占实机采样及判断；当时未追加修复或关闭观察器的 A/B 实验。

### 代码确认的执行路径

- `translateNode()` 在完整翻译规则之前检查显式 `data-ag-localization-skip`，命中后立即退出，不再翻译该节点及其子树；但全局 MutationObserver 仍接收事件并调用入口，检查本身仍有成本。
- 未命中节点还会再次遍历祖先检查用户消息边界，并经过文件查看器、禁止区、属性和文本规则。禁止区判断包含最多 12 层祖先检查、子节点数组构建及部分 `textContent` 读取，已中文但未标记的普通内容也可能经过这些检查。
- mutation 回调逐项处理新增节点、文本及相关属性，没有批内父子节点去重；相关属性事件可能递归访问整个目标子树。所有属性变化先送达回调，再过滤 class/style 等非翻译属性。
- 文本和属性翻译可能再产生 mutation。文本 WeakMap 能避免重复翻译，但命中缓存前仍经过保护检查；相等才写回限制了持续重写，不能据此称为无限循环。
- body 全局扫描及 100/300/1000/3000/6000 毫秒补扫属于启动阶段，未发现“每次切会话必定按这些定时器全局扫描”的证据。

源码位置：`lib/renderer/translate-node.js`、`guards.js`、`attributes.js`、`observer.js`。因此“已组件化”表示目标字段不再由 DOM 二次改写，不表示全局观察和其余 UI 的遍历成本已经消失。

### 当前实机采样

在既有窗口切换两个已有历史会话，通过本地 V8 CPU sampler（1 毫秒间隔）、renderer Performance 计数和 RPC 时间元数据采样；未替换页面函数、未断开 MutationObserver、未发送新模型请求。仅保存聚合数值、公开方法名和代码哈希，不保存请求正文/头、URL、历史 ID、会话文本或完整 CPU profile。普通 UI 导航可能由应用自身更新阅读注解；不将其表述为零内部 RPC 写入。

| 指标 | 回切原历史会话 | 随后静置对照 |
|---|---:|---:|
| 采样窗口（含空闲） | 35.118 秒 | 15.143 秒 |
| 非空闲 CPU 采样累计 | 2,240.529 毫秒 | 139.283 毫秒 |
| `translateNode` 路径（每个样本按函数名去重） | 1,639.247 毫秒，约占非空闲样本 73.2% | 未采到 |
| `isInBlockedZone` 路径 | 1,147.551 毫秒 | 未采到 |
| `isInLocalizationSkipZone` 路径 | 273.211 毫秒 | 未采到 |
| `isFileViewerPayload` 路径 | 67.741 毫秒 | 未采到 |
| renderer TaskDuration 增量 | 2,279.103 毫秒 | 148.691 毫秒 |
| renderer ScriptDuration 增量 | 1,860.960 毫秒 | 0 |

父子函数的 inclusive 时间重叠，不能将上表各函数相加；忽略区检查同时包含命中和未命中，273 毫秒不是已标记叶节点的单独成本。这里的秒数是整个采样窗口中累计 CPU 样本，不是点击到可交互的端到端时延。静置“未采到”也不等于数学上的零执行。

运行脚本哈希为 `d63026412f7875bbd9d49fe87670bd9729686871f5a465b22a51fdd9e382e069`，其中精确包含当前 `generateJs()` 产物（752,715 字节，SHA-256 `8f04d782ebc475d57a342b159c8e7ff13cce4842a491180ffbe189337ddc97b8`）；另有 14,312 字节 preload 包装。因此结论采用上表实际 `translateNode` 栈归因，而非将整个 preload 的所有工作都计作 DOM 翻译。回切结束时 DOM 约 1,769 个元素、无可见 spinner；仅针对当次已挂载内容，不外推至全部历史步骤。

同时观察到一次 `GetCascadeNuxes` 请求约 1,177 毫秒，历史状态还通过长期流更新；网络等待、原生渲染及 React 工作可能重叠。上述请求不是已证明的关键路径，也不能与 CPU 时间相加。较早的 `switch-to-other` 短窗口结束时仍在加载，不用于完整切换结论，其中旧版按栈深度累计的函数行也不复用。

**当前判断：DOM 保护检查是本次切换的重要热点，用户关于“过滤也消耗时间”的判断成立；尚不能把全部体感等待归因于它。** 若后续授权性能修复，应先衡量保护检查的重复工作、mutation 合并/去重和已接管区域的快速排除，保留载荷隔离及未迁移卡片回退。删除全部 DOM 规则既不能返还内嵌 ZIP 预算，也不等于解决这些观察和遍历成本。

这是少量暖态样本，包含 UI 自动化/截图及 profiler 扰动，没有官方版对照、随机重复或观察器关闭实验，不能据此承诺优化后可节省同等端到端时间。证据为本地 `performance-switch-to-original.json`、`performance-idle-baseline.json` 和只读诊断脚本 `profile-conversation-switch.cjs`。本次核对 27 个实现/词典/测试文件及三件已安装核心文件，哈希与此前验收快照一致。

## DOM 性能优化与前后对照

用户随后授权按保护检查、mutation 去重、组件跳过路径的顺序优化，并要求同一组历史会话的实装前后对照。时间和计数 helper、组件词表和兼容回退不改；主控先保存当前实装基线，再开放源码实施，负责集成、候选与真实安装及对照。沿用原有两位执行者，各自不得操作应用、进程、历史数据库或发布。

| task_id / scene_id | 模型与 effort / 复用 | 所有权与选择理由 | 验收与审查 |
|---|---|---|---|
| `dom_guard_optimization` / `code_moderate` | `gpt-6.1-sol / medium / reuse(activity_headers_2290)` | `guards.js`、`attributes.js` 及独立 guard 回归；在明确的单次同步批处理缓存边界内消除重复昂贵检查，保持十二层限制、Shadow DOM、用户内容和 fastpick 例外 | 先红后绿；主控集成与另一作者独立上下文复查 |
| `dom_mutation_batch` / `code_moderate` | `gpt-6.1-sol / medium / reuse(tool_prefix_2290)` | `observer.js`、`translate-node.js` 及独立 mutation 回归；复用当前同步回调，不引入异步调度，使用实际访问去重而非盲目删除后代事件 | 先红后绿；主控集成与另一作者独立上下文复查 |

两者均先只读设计及编写失败回归，待主控记录基线后才改运行源码。共享缓存批处理契约由主控协调，禁止跨回调持久缓存或放松内容保护以提高数字。性能样本需绑定实际加载 renderer 及组件前端哈希，分别报告 CPU 累计、保护热点和端到端代理指标，不能把二者混为一谈。

### 已冻结的优化前基线

当前实装重新启动后，预热同一组 A/B 旧会话，分别做三次往返，未展开更早历史。A 保留原会话概览浮层、审查编辑器收起，约 2,210 个 DOM 元素；B 无该浮层，约 692 个元素。正文只读段落在每次切换后均须匹配固定 SHA-256；不在报告中保存正文或原始会话 ID。计时从本地调试协议收到路由变化事件起，到正文匹配，再连续稳定至少 400 毫秒；随后额外采 400 毫秒用于观察后续处理。此指标不包含所有点击前工作，也不是精确绘制/可交互时间。

| 方向 | 首次正文匹配，三次（毫秒） | 稳定正文，三次（毫秒） | DOM 汉化路径采样，三次（毫秒） |
|---|---|---|---|
| B → A | 2,210 / 2,188 / 2,478 | 2,683 / 2,666 / 2,952 | 1,865.994 / 1,869.871 / 1,988.837 |
| A → B | 466 / 354 / 450 | 942 / 834 / 924 | 329.938 / 321.967 / 326.977 |

首次匹配中位数为 A 2,210 / B 450 毫秒，稳定中位数为 A 2,683 / B 924 毫秒；DOM 路径中位数为 A 1,869.871 / B 326.977 毫秒。六次 renderer 均为 `8f04d782ebc475d57a342b159c8e7ff13cce4842a491180ffbe189337ddc97b8`，组件前端均为 `7ae69d6f7c9444419711977847559307bcbae25ebb29aec2ac7bf10548a28a5a`。原实装三件产物另复制到仓库外 `D:/antigravity-localization-evidence/2.29.0-dom-baseline` 并校验完整哈希。证据：`dom-benchmark-before-{1,2,3}-{A,B}.json`、`dom-benchmark-targets.json`、`dom-baseline-freeze.json` 及 `benchmark-dom-switch.cjs`。

### 已实施和验证的改动

- `guards.js`：同一同步批次中对精确输入节点一次走访得到 strong/user 两种 skip 状态，批次退出即丢弃。保持内容边界、Shadow host、输入相对的 contenteditable 和十二层 blocked 规则；不缓存依赖文本的 blocked/fastpick 结果。
- `guards.js` / `attributes.js`：普通节点先检查结构与规范化的 `Show ` 前缀，只有可能匹配时才聚合 `textContent` 并执行原完整正则；支持拆分节点、任意长度数字及原空白格式，没有按字符上限截断。
- `translate-node.js` / `observer.js`：每批用 WeakSet 去重实际到达的节点，嵌套复用、异常后清理，保留同步执行。没有按包含关系丢弃尚未到达的后代，祖先提前裁剪后的独立 fastpick、用户控件和 Shadow 事件继续工作；属性仍保留原完整路径。
- 组件现有强禁译标记继续作为早退出边界，批内复用避免重复检查；没有把仍需 DOM 翻译的整张卡片一概跳过。时间/计数 helper、内嵌组件补丁及兼容回退均未更改，语言服务及内嵌前端哈希不变，ZIP 仍余 368 字节。

新增实际 `generateJs()` 回归 10 项，分别先红后绿；两位作者交叉只读复查均未发现可复现 P0–P3。完整 `node --test` 为 317/317、零跳过；24 份 JSON、CLI 及生成脚本语法、差异检查通过。隔离副本的重复安装字节一致、损坏备份拒绝、完整性失败回滚、官方三件哈希还原及重装通过，确认没有改动基线实装。

另用完全相同的生成脚本做 100 行合成 DOM 重放（不是实机时延），比较前后属性读取 735,074 → 157,439，聚合文本 getter 调用 7,954,784 → 2,428,146，属性枚举 1,805 → 903；正文、CODE 和显式禁区不变，按钮翻译一致。该数据仅说明此构造工作负载中重复操作减少，不用于推算真实切换百分比。证据：`dom-synthetic-operation-counts.json`。

### 实装与优化后对照

用户授权范围内已于 10:45 经统一 CLI 安装，实际三件文件与隔离产物一致、三份官方备份及 ElectronAsar 回读通过。当前 ASAR SHA-256 为 `0e863922596b0607e135e88700244296133cd6b61025e61a6f171faf03336387`，主 EXE 为 `338d049b9e82fcda68499d522086f0bc75273638677d5696b0fe7fe13a61455e`，资源值为 `abe0aba10216cd2563e50904e18ca7d37d1839e41a7b580ba4f13c5adc40eea9`。实际解析的新 renderer 为 `fee2d8a81451763cba85c8fd8d1cc6cfb6d2a6a73d1d9031113ed90c7824ace1`，仅一份；实际组件前端仍为 `7ae69d6f7c9444419711977847559307bcbae25ebb29aec2ac7bf10548a28a5a`。

重启时曾观察到 `GetAuthStatus` 超时并进入登录页；用户随后手动恢复登录。没有自动化身份验证、清理登录/会话存储或修改账户设置，也不凭静态结果判定认证故障原因。恢复后先预热 A/B，确认固定段落正文 SHA-256 与基线完全相同，再按原方向、轮询和稳定判定做三次往返；六份 `after-*` 均核对实际解析的新 renderer 为 `fee2d8a81451763cba85c8fd8d1cc6cfb6d2a6a73d1d9031113ed90c7824ace1`，组件前端哈希保持不变。

| 方向 | 优化后首次正文匹配，三次（毫秒） | 优化后稳定正文，三次（毫秒） | 优化后 DOM 路径采样，三次（毫秒） |
|---|---|---|---|
| B → A | 921 / 916 / 910 | 1,392 / 1,389 / 1,382 | 490.026 / 496.609 / 467.428 |
| A → B | 116 / 205 / 125 | 583 / 672 / 593 | 82.493 / 87.055 / 94.794 |

各方向按三次样本中位数比较：

| 指标 | A：优化前 → 优化后 | A：下降 | B：优化前 → 优化后 | B：下降 |
|---|---|---:|---|---:|
| 首次正文匹配 | 2,210 → 916 毫秒 | 58.6% | 450 → 125 毫秒 | 72.2% |
| 稳定正文 | 2,683 → 1,389 毫秒 | 48.2% | 924 → 593 毫秒 | 35.8% |
| DOM 汉化路径采样 | 1,869.871 → 490.026 毫秒 | 73.8% | 326.977 → 87.055 毫秒 | 73.4% |
| blocked 保护路径采样 | 1,365.305 → 237.120 毫秒 | 82.6% | 229.060 → 29.341 毫秒 | 87.2% |
| skip 保护路径采样 | 268.855 → 45.360 毫秒 | 83.1% | 50.630 → 11.770 毫秒 | 76.8% |

首次正文匹配是路由变化后固定段落出现的代理指标；稳定正文额外包含至少 400 毫秒稳定判定。两者都不是精确点击到可交互或绘制时间。inclusive 函数路径重叠，不能相加；CPU 样本下降也不能直接视为端到端时延下降。

**本机这组暖态样本中，DOM 路径开销明显降低，正文就绪代理指标同步改善。** 仅各方向三次、按先优化前后优化后的固定顺序采样，未随机交错或做官方版本对照，不外推到所有会话。A 的挂载 DOM 元素由 2,210 增至 2,324（概览及工作区状态有变化），B 保持 692；正文哈希一致，但界面、缓存、重启和后台条件并非完全相同，不能将所有就绪时延变化独占归因于 DOM 优化。

补充控制条件：优化前存在两个该安装目录的语言服务进程；统一安装入口关闭应用进程树后，重启为一个。此差异及缓存、后台请求、profiler/轮询和界面快照均可能扰动结果。完成后用只读 `GetCascadeTrajectory` 复核，A 的 237 步仍为 `d5c92b05201a384c9f6ea3fc98939bcdd0375bccc94f7f41dcd52d0c2f5f2ad1`，B 的 112 步仍为 `7a785e757f7983d04f4a69d445f72522b02955c677bba914a9e0b60bc6bc8292`；均与优化前一致。当前挂载的完成态耗时/通知继续显示中文；没有调用模型或发送新消息生成测试历史。

证据另见 `dom-optimization-tests.log`、`dom-candidate-verification.json`、`dom-live-install.log`、`live-verify-installed-dom-optimized.json`、`dom-optimized-runtime-binding.json`、`dom-source-freeze.json`、`dom-final-source-freeze.json`、`dom-benchmark-after-{1,2,3}-{A,B}.json`、`dom-benchmark-comparison.json`、`dom-final-acceptance.json` 和 `live-observation-dom-{baseline-B,after-A,after-B}.json`。代码在 317 项回归后未变，恢复登录和对照期间核对过源文件及三件实装哈希。当前没有提交、推送或发布。

## 加载前汉化与停止 DOM 监视：实施阶段

用户明确同意按 IDE 的加载前替换思路实施，并由主控带两位执行者落地。目标是在已核验的 Windows 2.29.0 主前端加载前生成中文源码，使该界面不启动汉化 DOM 观察器；保留内容保护、原生通知及未适配资源的兼容路径。时间和计数 helper 本轮不压缩，历史和登录数据不改，未授权提交、推送或发布。

先确认 HTTPS 资源交付、语言服务身份和生命周期，再补足组件/静态可见字段覆盖。完整候选需通过精确源哈希、未知输入回退、备份/幂等/还原/失败回滚，再实装并复用 A/B 历史会话对照。现有 DOM 优化结果作为上一阶段基线保留，不提前声称新路线已通过。

| task / scene | 实际模型、effort、复用 | 所有权与选择理由 | 审查与停止条件 |
|---|---|---|---|
| `frontend_delivery_design` / `code_moderate` | `gpt-6.1-sol / medium / reuse(tool_prefix_2290)`；原档位相同 | 先只读核验官方 ASAR 的 HTTPS、session、窗口加载链，提出最小加载前交付接口；已有桌面组件上下文可复用 | 主控核验方案；传输身份、TLS 或失败回退不确定时先返回证据，不改实装 |
| `frontend_source_coverage` / `code_moderate` | `gpt-6.1-sol / medium / reuse(activity_headers_2290)`；原档位相同 | 先只读审计官方 main.js 与当前 DOM 规则、IDE 精确源码规则的差距，给出可迁移字段与保护边界；已有 helper 上下文可复用 | 主控定接口后再授权独占文件实现；不能以笼统替换所有字符串来覆盖未核验字段 |

主控独占安装器/注入集成、项目文档和实装操作；执行者不修改 IDE 仓库、不操作真实进程或用户数据，不递归派出。最终独立审查按实际交付中的传输/版本/失败路径风险选择新上下文，执行者自查不算独立审查。

`frontend_delivery_runtime` / `code_moderate`：复用 `tool_prefix_2290` 的 `gpt-6.1-sol / medium`，只实现 `lib/frontend-delivery.js` 与其独立测试；主控已确定 custom scheme + 精确 `onBeforeRequest` 路线，避免接管和重新发送所有 HTTPS 请求。执行者独占该模块，主控接官方三个注入锚点与安装期预生成文件。验收包括已登记 Hub/mainFrame、当前本地语言服务进程与文件哈希、一次性短时路由、未知/失败官方回退、非目标零干预、退出清理。新上下文审查候选 `gpt-6.1-sol / xhigh`：传输授权、导航时序、失败回退与无 DOM 模式互相影响，需针对实际实现独立复核，不因多文件而选档。

`frontend_source_migration` / `code_moderate`：复用 `activity_headers_2290` 的 `gpt-6.1-sol / medium`，独占 `lib/frontend-source-2290.js`、`lib/frontend-text.js`、`lib/frontend-rules-2290.json` 与同名独立测试/小夹具。以已核验 7ae 前端为唯一输入，按精确源码位置、原 token 和哈希做非级联替换；先审查静态可见字段，再对已确认的动态 UI 点复用原纯文本规则，禁止包装全局 React 工厂、用户内容和技术标识。现有时间/计数 helper 仅复用不精简。独立审查与集成实际 UI 将重点检查误改受保护内容和覆盖缺口，不能以候选数量充当验收。

`frontend_dynamic_peer` / `code_moderate`：复用已完成 transport 的 `tool_prefix_2290`，实际 `gpt-6.1-sol / medium`，只读审核另一作者的动态 UI 候选及后续规则，不修改其文件。具体检查未知标签/资源名与可翻译 UI 的边界、旧 DOM 动态规则是否仍有主要可见遗漏；返回源位置和反例，由 source 唯一写入者处理。属于同模型不同作者 peer，不冒充独立新上下文审查。

### 新路线实装前的有效基线

同一 A/B、固定正文哈希与相同采样脚本重新记录当前 DOM 优化版：实际 renderer 为 `fee2d8a81451763cba85c8fd8d1cc6cfb6d2a6a73d1d9031113ed90c7824ace1`，前端为 `7ae69d6f7c9444419711977847559307bcbae25ebb29aec2ac7bf10548a28a5a`。

| 目标 | 首次正文匹配三次，毫秒 | 稳定正文三次，毫秒 | DOM 路径三次，毫秒 |
|---|---|---|---|
| A | 1,065 / 980 / 1,873 | 1,560 / 1,442 / 2,344 | 647.765 / 507.837 / 982.333 |
| B | 275 / 121 / 226 | 1,199 / 595 / 698 | 98.199 / 91.678 / 92.776 |

有效样本见 `native-benchmark-before-{1,2,3}-{A,B}.json`、`native-baseline-summary.json`；正文哈希均与原固定样本一致。A 保留概览，元素 2,516–2,532；B 为 701。源码工作区变化会使概览文件数及 DOM 量变化，需在优化后如实报告。早期因快照失效或窗口焦点变化而超时的采样未生成结果，不当作有效样本；另一次 B 往返 `before-4-B` 作为过渡记录保留，不替换前三个有效样本。性能窗口和暖态顺序等限制继续适用。

按用户此前授权向 IDE 适配主控同步了本阶段方案与共享桌面焦点可能干扰采样的情况；只提供方法和进展，没有修改 IDE 仓库。

`frontend_native_independent_review` / `code_complex`：新上下文 `sol_xhigh`，实际 `gpt-6.1-sol / xhigh`。具体难点为 custom scheme 的进程/主 frame/来源授权、导航或重启期间的失败回退与 DOM 停启时序相互作用，以及 2,000 余条精确源码替换的受保护内容语义；需要审查真实调用方、规则、生成产物和测试反例，单一模块自查不足。只读审查，不操作真实安装或用户数据；按 P0–P3 返回可复现问题，主控协调唯一写入者返修。属于 independent_context，同模型换上下文不称跨模型。

首轮独审确认当前 Electron 44.5.1 支持所需的两条 initiatorOrigin 路径，但发现 P2 常用覆盖缺口：返回值型更新按钮生成器和设置选项/说明未进入初版位置清单，停止 DOM 后会恢复英文。实装暂缓；`frontend_return_ui_fix` / `code_moderate` 复用 `activity_headers_2290` 的 `gpt-6.1-sol / medium`，独占既有 source/rules/text/tests 范围，按审查者收敛的一批真实 UI 出口返修、先红后绿。不能包裹通用返回值或内部枚举来掩盖缺口；完成后由原独审者复核、主控重新绑定候选。初版隔离生命周期通过仅证明该初版产物的事务和打包，不能代替覆盖验收。

同轮另有 P2：已授权脚本路由在交付前过期时返回 404，会阻止主脚本加载。`frontend_expiry_fallback_fix` / `code_moderate` 复用 `tool_prefix_2290` 的 `gpt-6.1-sol / medium`，仅修改其 delivery/tests；正确来源的已签发过期请求应禁用 native 重定向并 307 回官方 URL，未知/外源/重放继续拒绝。未消费记录保持有界且不提前丢掉恢复所需的原 URL，满额的新请求走官方回退；Hub 销毁时清理其记录。先红后绿并交回原独审者，不能用延长 TTL 掩盖失败路径。

返修复核后两项 P2 已关闭，另发现 P1 宿主语义缺口：Electron ASAR 文件的 stat.ino 每次递增，普通磁盘夹具不能代表 ASAR 内 asset/manifest；原统一稳定 stat 比较会令 native 交付始终失败。根因是验证契约把 Node 真实磁盘与 Electron 虚拟文件混为一类，不能继续只看原定向测试通过。`frontend_asar_asset_fix` / `code_moderate` 复用 `tool_prefix_2290` 的 `gpt-6.1-sol / medium`，仅 delivery/tests：区分虚拟资产读取与真实 LS 文件身份，前者保留类型/体积/manifest/内容 SHA，后者完整 stat/hash/进程约束不降级；补 ASAR inode 与 size 实际类型语义反例，交原独审者复核。主控随后补实际 Electron 跨 scheme/ASAR 交付证据，再进行真实验收。

P1 返修后进行同轮回审：继续复用原 `frontend_native_review` 的 `gpt-6.1-sol / xhigh`，难点和只读边界不变，重点核实虚拟 ASAR 与真实 LS 文件信任边界没有被一并放松，并核对主控的实际 Electron 集成证据；无需重新扩大源码审计。

### 首次真实交付与 UI 覆盖反证

最终初版候选 356/356、零跳过，完整隔离事务与独审均通过后，已按授权完成真实官方还原/安装和重启。真实脚本 SHA 为 `2d43ba2ef584aff1fe4284c2c5754cf9f85f0f7e3d4745092197f20179ba6363`，nativeId 为 `a583ec37...`；实际 preload 中仅余官方主题桥观察器，汉化 observer 为 0，attachShadow 包装未启动。证据 `native-runtime-after.json`。没有再次登录或清理用户存储。

实际首页仍有 `Automations`、`Projects`、`Conversations`、输入提示和模型努力级别等英文，不能宣称覆盖验收通过。独审核实提取器已递归直接显示表达式的条件分支；真正遗漏来自先赋给变量、配置对象或稳定显示映射，再流到 UI 的间接 binding，不能用只扩条件叶子的办法修复。`frontend_visible_ui_fix` / `code_moderate` 复用 `activity_headers_2290` 的 `gpt-6.1-sol / medium`，独占 source/rules/text/tests：以实际 UI 为反证，对确证显示点做有限反向数据流与全部读者核验；排除条件测试、机器键/索引、函数协议参数和用户变量。先写上述主界面回归，再更新冻结规则；原独审者验证显示/状态分离，主控重新实装并抽检主要页面。真实交付成功与主要 UI 覆盖仍分别判定。真实纤维链的固定 UI 候选记录见 `native-visible-ui-regression.json`，只保存已知 UI key 与属性名，不保存用户字段值。

该批 2748 规则/14 项回归的独审只余一条新模板自身的部分汉化：`Secret for a new ${provider} account`。复用同作者 `gpt-6.1-sol / medium` 做单句 P2 收尾，只翻完整固定提示，provider 原样；修后停写交回原审查，不再扩大认证场景。

同时反证发现新冻结哈希受源码 checkout 换行影响：当前复用函数为 CRLF，helper 含 203 个 CRLF，直接 LF 化后 SHA 从 `cc1e7917...` 变为 `575c906d...`。`frontend_checkout_format` / `code_moderate` 复用 `tool_prefix_2290` 的 `gpt-6.1-sol / medium`，先只写独立换行回归并核对最小修法；生产文件暂只读。约束是规范序列化格式时，当前组件/helper 产物必须一字节不变、7ae/cc1e/ZIP/LS 哈希不变，不借机压缩或修改时间/计数实现。由主控在 source 作者停写后协调唯一写入，独审验证真实 LF/CRLF 函数来源语义，而非绕过源哈希。

### 用户补充 18 张截图：统一词源与补全迁移

用户补充的截图显示此前已汉化文案在停 DOM 后回退，明确要求检查固定词条混在 DOM 动态规则中的归属。范围仍属于本轮原生迁移，不能以启用全局 DOM 监视补漏。当前实装仍是首次 native 版本；`de7bda27...` 修复只在候选源码中，尚未覆盖所有截图，也尚未实装。

按三个事实分别判断：已有静态词典但缺源码显示消费者；固定文案/固定片段藏在动态实现中；真正需要数量/时间/参数组合的动态规则。固定译词归现有 `dicts` 分片，保护条件与显示归属仍留在窄消费者，不能为归类而对名字/协议值做全局替换。时间/计数 helper 不压缩，原内嵌组件字节不变；如果固定词源迁移影响新的 frontend helper，应重新冻结其哈希。

| 截图 | 目标 UI 族 | 必须保持 |
|---|---|---|
| 1 | 项目操作菜单：复制名称、项目设置、删除项目 | 项目名称、菜单 ID、行为和回调 |
| 2–7 | 分组/排序/筛选/显示/归档，Project/Status/None、Last Updated/Last Prompt/Custom Order、Last 7 days、Worktree | 持久化选项值、选中状态、资源名 |
| 8–9 | 模型努力级别、New/Notice、默认 Main Agent | 模型品牌/ID、用户自定义智能体名称与调用标识 |
| 10 | 自动化标题、空态和说明 | 查询/用户文本和创建动作 |
| 11 | Marketplace/Installed、分类、官方插件说明、更多计数、隐私声明 | 品牌、技术标识、URL、用户自定义插件内容 |
| 12–13 | 常规设置、计划提示、下载/语音/设备显示 | `/`、`plan`、下载路径、设备 ID/自定义设备名 |
| 14–15 | 会话步骤、主题预设、外观/高级/无障碍标题 | 主题键、字体名、色值、示例代码正文 |
| 16–17 | 快捷键分组、命令显示标签、搜索提示 | 键码/组合、命令 ID、用户绑定 |
| 18 | 模型额度组名、额度标题、重置模板和升级说明 | 模型品牌/ID、数字/时间变量和订阅计划名称 |

派工（先记录后调用）：

- `screenshots_sidebar_model_source` / `code_moderate`：复用 `activity_headers_2290`，实际 `gpt-6.1-sol / medium`，独占 source/text/rules 与其测试及 scratch 源规则生成器。负责截图 1–10 的源端显示迁移，收件并合入另一作者的设置/市场规则提案；全局规则清单只允许该作者写入。明确存储值与显示标签分离、默认名与用户 override 分离。
- `screenshots_settings_market_words` / `code_moderate`：复用 `tool_prefix_2290`，实际 `gpt-6.1-sol / medium`，负责截图 11–18 的词源盘点、必要静态归位、定向回归，以及独占 scratch 设置/市场源替换提案。可以改既有相关 settings 词典与 renderer 的固定词源引用；禁止修改 `time.js`、`runtime-labels.js`、内嵌 header/helper 及公共 source manifest。先盘点后最小迁移，所有字典/helper 哈希变化必须交 source 唯一作者重绑。
- 主控拥有文档、集成和真实 UI/性能验收。原独审者按实际增量在新冻结版本回审数据保护与显示/机器值边界；已关闭 transport 不重复扩大审查。两位执行者均保留他人改动，不修改 IDE 仓库、不操作真实进程/用户数据，不递归派出。

截图原图含用户字段，只提取固定 UI 文案建立回归，不把账户、邮箱、配额数值或原图写入仓库。最终需逐族记录原生迁移、定向测试与实际 UI 状态；不能以词条或替换数量代替验收。

模型徽标的 `New`/`Notice` 与动作按钮的通用译词不同，新增 `lib/static-ui-labels.js` 的字段专用只读表（新/提示）。DOM 回退原有 New 保护逻辑不变，只把固定译词改读该表；native 仅对采样徽标字段的两个 exact 值读取同源，未知名称不变。普通字典 New=新建、Notice=通知不改，不通过全局替换解决语境差异。原内嵌时间/计数产物继续保持原字节。

市场运行态以窄只读 RPC 留证：`SearchMarketplace`/`GetMarketplaceFeatured` 仅保留 `antigravity-plugins-official` 和 `antigravity-plugins-partners` 的公开字段，得到 17+51=68 项；原 67 项身份/描述不变，仅新增 Keenable SELECT，已补缺失静态词源。7 组名称及完整说明已有词典，原组 ID 仅记录指纹；显示消费者按完整已知元数据和已知成员归属判定，不把未知/混合组一概汉化。公开隐私声明仅读取已加载的 `third-party-tools-disclaimer-text` 的 marketplace 文本，链接 placeholder 独立保留。证据在仓库外 `2.29.0-public-marketplace*.json`，没有保留账户、配置、安装状态或凭据。

截图批最终增量独审 `screenshots_static_ownership_review` / `code_complex`：复用原 `frontend_native_review` 的 `gpt-6.1-sol / xhigh` 独立上下文，具体难点是公开目录与自定义字段在同一消费者中分流、显示拷贝与安装/反馈/排序数据值的边界、静态优先分派与动态未知回退的交互。已有 scope 的上下文连续性减少重复审查；不重复已关闭的传输审计。实际截图域、源提案、现词源/新增词源、严格 unknown 反例和完整生成产物作为输入，按 P0–P3 反馈。主控仍负责真实 UI 与 A/B 性能，执行者自测不替代独审。

用户再次补充 8 图，同批补充而非替换原目标：项目自定义智能体的删除 tooltip；项目管理/添加文件夹/Token 分类；反馈类型与占位符；概览分栏；侧栏搜索与 tooltip；审查/提交菜单的固定显示；会话标题。截图中的删除、Commit/Amend/Push、反馈提交仅是待汉化 UI，不构成执行这些动作的授权。代码示例、项目/agent 名、路径、Token 数值和反馈提交类别原值继续保护。

随后单图补充固定警告 `This conversation is also open in another app. Sending messages from both may cause conflicts.`，归 source 作者的同批显示迁移；现有 `common.10-access-notifications.json` 已含该整句，不新增同义词或用 DOM 修补。输入提示和模型努力显示继续同族回归，用户模型名不变。

`screenshots_sidebar_model_source` 增补第二批 1–2、4–8；`screenshots_settings_market_words` 增补第二批 3（反馈），向 source 唯一作者交提案。模型/反馈/排序中同时用于存储或提交的英文值，不移动为中文内部值，只在显示点消费静态词典。新增的固定词源优先 dictionary exact 查找；`frontend-text` 的完整动态匹配链只用于无固定命中的组合文本，需回归与旧 DOM 的静态优先语义一致。当前实测证明的是汉化观察/遍历/重匹配开销，未证明翻译引擎增加了多少 DOM 节点，不把两种结论混写。

截图增量独审收敛为两个 P2 族：新 quota 显示入口遗漏旧 parser 已支持的部分五小时和 baseline refresh 句型；公开市场隐私声明只检查链接 placeholder 前缀，未知后缀/缺链接标记仍被部分翻译。`screenshots_fallback_boundary_fix` / `code_moderate` 复用 `activity_headers_2290` 的 `gpt-6.1-sol / medium`，只修其独占源码消费者、入口与回归并重绑清单；先红后绿，不改旧时间/计数/parser 实现。原独审者复核这两个族后冻结，主控再执行候选、实装和真实界面对照。

### 截图批源码冻结（尚待本机 UI 与性能复验）

两族 P2 已由原独审独立复现并关闭；未知 quota 时间/尾句、未知完整隐私 flag 均整体回退，市场安装回调继续收到原始对象和原英文元数据。本批源码规则 2846 项仅用于固定源绑定，不作为 UI 覆盖率。输出源码 SHA-256 为 `3c6ca9e6200b575bcda1272323b623c2c81ec96a549af639f9d49d3959b3d63b`，新加载前 helper 为 `88cdf7caf10bf1816394f4b24b96b0b4b1a6ec6e8d26c8fcd8d82feb4be6b031`。静态词典优先精确查找；模型徽标仍单独按字段语境读取固定表，变量组合才进入既有窄解析器。

完整回归 `379/379`、零失败、零跳过；24 份词典可解析，入口语法与差异检查通过，日志 `native-screenshot-final-tests.log`。原内嵌组件输入仍为 `7ae69d6f...`，活动 header 数组仍 `3a0493d...`，时间/计数实现未压缩。加载前生成的完整前端资源写入 ASAR，不占用语言服务内嵌 ZIP 的 368 字节余量。此段冻结只表示源码和自动验证状态，真实安装、显示效果和切换指标另行记录。

首次截图批实装已核对前端 `5276dd7a...` / nativeId `3c6ca9e6...`、汉化 observer 为 0，仅官方主题桥观察器为 1；原厂“安全告示与数据使用”弹窗阻断交互，由用户手动选择，未代操作任何隐私设置。此时实际侧栏仍有固定 `Conversations` 英文，记为 UI 反证而非已完成。`screenshots_live_binding_fix` / `code_moderate` 复用 source 唯一作者 `activity_headers_2290` 的 `gpt-6.1-sol / medium`，只修该已确认显示消费者并先红后绿、重绑冻结；继续保护模式键和用户名称。原独审按同族读者边界做定向复核；主控待弹窗处理后完成其余截图族，合并发现后再统一候选与实装，避免逐词重复重装。

同轮实际抽检发现市场 hero 的 `Featured`、`Details` 及下载按钮的 `Change…`（U+2026，区别旧三点键），待与会话分区标题合批。`screenshots_live_word_ownership` / `code_clear` 复用 `tool_prefix_2290` 的 `gpt-6.1-sol / medium`（已有该词典与测试所有权，连续性减少重复定位），只确认固定词源/必要精确键并补既有定向回归，不写 source/text/manifest；source 唯一作者统一接消费者并重绑，主控复核未知与机器值不变。此批属于实机发现的既有截图族，不扩大到新的产品功能。

本机继续给出反证：外观对比度的 `Default`、内置 `Default Light` / `Default Dark` 仍英文；模型页从接口接收的组名、限额名和完整升级说明仍英文（`Gemini Models`、`Claude and GPT models`、`Weekly Limit Remaining`、`Five Hour Limit Remaining`、`You can upgrade to a Google AI Ultra plan to receive higher rate limits.`）。它们都有固定词源，不能因接口返回而归入 DOM 或改写存储对象。真实已挂载字段/组件链只保存固定文本、属性键和组件名到 `native-ui-*.json`，不保存账户与实际配额。上述同族问题统一交 source 唯一作者，必须增加实际显示消费者的回归，不能仅用词典或另一 literal 存在作验收。快捷键、外观会话步骤/高级宽度/无障碍和常规语音等已在当前 native 实机显示中文。

`screenshots_live_reader_review` / `code_complex`：复用独立 `frontend_native_review` 的实际 `gpt-6.1-sol / xhigh`，只复核实机反证引入的显示/原值边界。具体难点是内置主题 label 与事件反映射同用 preset 数据、接口 quota 文案与原对象共用字段、项目默认 noun 与显式 override 在按钮和属性中分流；相同上下文复用，不重新审已关闭 transport。最终作者冻结 2856 规则，未标记源码 `fa56ef4238aed7d296b8e949685e79762349a3aee01ee90132d9cd6b0ad665d2`，helper `b441de2fe7e98385e61766eee4174f01beff8050b62af7fe81bf2def5e7d9c4e`，30/30 定向，独审以实际转换后消费者和未知/回调/值不变反例为准；主控仍负责最终实装和同组性能。

本轮 reader 独审收敛两个新 P2：主题译名与自定义 raw key 同名时，真实 IQ 的 label→key Map 会覆盖并选错主题；qqb 整段升级说明替换覆盖了兄弟分支既有“已通过企业网关认证”和“项目 ID：”显示翻译。另有实机 Review tab/关闭属性仍英文（真实 I5.tab 显示链，提交菜单已中文）。`screenshots_live_reader_closeout` / `code_moderate` 复用同 source 作者 `gpt-6.1-sol / medium`，一次性修这三族，主题 selected/resolver 使用同一保守碰撞规则，不改全局 IQ；真实混合多 option 事件回调、qqb 各兄弟分支/未知值和 Review tab ID/用户自定义标题必须回归。原独审者只复核这三族和重新冻结哈希，不扩页面。先红后绿后再统一完整候选与实装。

性能复验校准反证：同 A 路由的实际段落由基线 300 字符/`4193d8c1...` 变为 303 字符/`0b4f7942...`，trim/空白合并不改变后者，故暂不运行或宣称有效 after 对照。`native_benchmark_content_triage` / `code_moderate` 复用 `tool_prefix_2290` 的 `gpt-6.1-sol / medium`，有界只读分析当前已打开窗口的段落结构/固定词节点和既有证据，独占 scratch 脱敏诊断文件，不修改应用、源码、基准或时间判定，不读取凭据、不落盘正文/路由/用户标识。主控处理后续基线控制与真实输入；不能为了得出改善百分比放宽正文门禁。

三族 closeout 已独审关闭（两种排序共 14 次真实 IQ 事件均回原 key）；当前范围无未解 P0–P3。最终未标记源码 `9ad1b6758276675aaf7f5cd75ed8961543cd81cf14fac9c40a162bf41d6d5c25`，2858 规则；helper `b441de2fe7e98385e61766eee4174f01beff8050b62af7fe81bf2def5e7d9c4e`。最终全量 `388/388`、零失败、零跳过，24 词典、入口语法和 diff-check 通过；其后进入隔离完整事务和最后一次实装复验。前次实装/379 项记录保留为中间阶段，不与新冻结混称。

### 同源码受控 DOM 对照

旧六份基线保留，不与 303/58 字符的新显示快照直接计算收益。只读诊断未解释差异；不能归咎于单个固定词误译。为继续检验用户关心的“已汉化后仍被 DOM 过滤”开销，以同一最终前端 `00ae4d9b...`、同一词典和同一 A/B 历史重建受控基线。仅测试 preload `force-dom-control.cjs` 调用已有 `generateJs()` 兼容路径；最终安装仍用正常 `generateJs(nativeId)`，不增加生产开关或保留测试覆盖。

隔离与实装分别回读：748 个 ASAR 文件逐一比较，除 `dist/preload.js` 中这段生成脚本外均逐字不变；EXE 只同步对应 ElectronAsar，语言服务仍 `efd1ed3c...`，三份官方备份不变。对照实际 preload 为 `e8732a1a...`，官方主题桥 1、汉化 observer 1；最终 preload 为 `8a6fd1d6...`，须实机复核汉化 observer 0。原 388 项测试的 125 份源码/测试文件哈希在全过程保持一致。

两组沿用原路由指纹，重新校准的 A 为 303 字符/`0b4f7942...`、B 为 58 字符/`5e5afb6b...`；所有计时样本必须逐字匹配各自指纹，未修改原 `native-benchmark-targets.json`。预热 A/B 后，各方向三次往返，沿用原路由事件、150 毫秒轮询、至少 400 毫秒稳定判定及 1 毫秒 profiler 采样。基线 A/B 原历史 237/112 步 JSON 哈希均与早前一致；无新消息、模型调用或数据库写入。记录前缀 `native-controlled-benchmark-*` 与 `native-control-*`，不混用旧基线。

### 用户接管界面验收：最后两处静态漏译

用户明确要求停止电脑控制，由其提供截图；此后停止所有 UI 输入和应用关闭/重启。用户反馈其余暂未发现，仅剩完整升级说明 `You can upgrade to a Google AI Ultra plan to receive higher rate limits.` 与 `Delete plugin` tooltip。两者均已有静态词源，记为真实显示消费者仍缺接，不恢复 DOM，不以先前单 fixture 通过抵消截图反证。

`manual_screenshot_two_reader_fix` / `code_moderate`：复用唯一 source 作者 `activity_headers_2290` 的实际 `gpt-6.1-sol / medium`，只修两处真实显示入口和实际类型/读者回归，特别核对 qqb 的 E 生产者及 React 值形态，不能继续假定为字符串。`manual_screenshot_reader_trace` / `code_moderate`：复用 `tool_prefix_2290` 的实际 `gpt-6.1-sol / medium`，只读独立追踪升级说明与 tooltip 的生产者到显示链，反馈确切根因、保护边界与测试缺口，不写 source/manifest。两者均不控制桌面、不读凭据、不安装或重启，不改旧时间/计数/helper/内嵌字节；候选离线完成后交用户手动界面验收，运行态更新尊重本次接管。

### 受控对照结果与实装状态

最终正常安装已恢复，真实 EXE 为 `80e7ebfd82ff3942df6e0ea927462848e3094aa0a9289024aad698fc2700be1e`，ASAR 为 `40c9f1d76139e5639d524b33774d541686fb7329b59459710690fca47513d1fd`，语言服务仍 `efd1ed3c...`。ElectronAsar 回读 `f36ed22b...` 与对应 ASAR header 一致；三份官方备份保持。真实解析前端 `00ae4d9b...` / nativeId `9ad1b675...`，preload `8a6fd1d6...`：汉化观察器 0、官方主题桥观察器 1、无汉化 attachShadow 包装。测量控制脚本只在 scratch，未加入生产入口或默认选项，当前实装已移除其效果。

| 方向 | 保留 DOM：首次/稳定，三次（毫秒） | 停止 DOM：首次/稳定，三次（毫秒） | DOM 路径采样，保留 → 停止（毫秒） |
|---|---|---|---|
| B → A | 266/755、228/713、233/707 | 182/648、181/648、206/671 | 94.608/91.614/90.513 → 0/0/0 |
| A → B | 880/1382、862/1331、1395/1906 | 789/1279、520/1015、1375/1884 | 407.734/399.810/601.187 → 0/0/0 |

| 中位数 | B → A | A → B |
|---|---|---|
| 首次固定正文 | 233 → 182 毫秒（下降 21.9%） | 880 → 789 毫秒（下降 10.3%） |
| 稳定固定正文 | 713 → 648 毫秒（下降 9.1%） | 1382 → 1279 毫秒（下降 7.5%） |
| preload DOM 汉化路径 | 91.614 → 0 毫秒 | 407.734 → 0 毫秒 |

十二份样本的完整前端哈希相同，A 的 303 字符和 B 的 58 字符指纹均逐次匹配；A/B 原始 237/112 步历史 JSON 哈希均与原适配前一致。A 挂载元素保持 853；B 从基线 2309 变为 2020/2020/2031，界面/后台与重启条件有差异。数据支持本机这两段暖态会话中移除了重复 DOM 汉化工作，不能把所有正文就绪变化独占归因于它，也不代表整个宿主 CPU 为 0。各方向仅三次、固定先后顺序，轮询/截图/profiler 会扰动；稳定指标含至少 400 毫秒等待，不是精确点击到可交互或绘制。第三次 B 仍有明显波动，宿主其他开销继续存在。

证据为 `native-controlled-benchmark-comparison.json`、十二份 `native-controlled-benchmark-{before,after}-{1,2,3}-{A,B}.json`、`native-runtime-{control,after}.json`、`native-control-{candidate,live}-verification.json`、`native-screenshot-final-candidate-verification.json`、`live-verify-installed-native-final.json`、`native-screenshot-{preinstall,final}-source-freeze.json` 和 `live-observation-native-{control-before,after-final}-{A,B}.json`。原旧基线和无法匹配的校准错误保留，不与这批混算。

停止监视后的实机已复验：市场“精选/详情”、默认对比度及内置主题选中名称、常规下载“更改…”及语音显示；此前已抽检反馈、分组排序/筛选/工作树、项目菜单/Token、概览八分栏等。用户接管后反馈仅剩上述升级说明和 Delete plugin 两处，当前正在源码闭环；其余用户巡检范围暂未发现新问题，不声称所有隐藏功能已验收。

两处独立只读 trace 已查清：`UserTier.upgrade_subscription_text` 在官方协议中确为 string，先前 E 字符串夹具的类型假设成立，但验证了错误页面入口。qqb 为账户路径；截图实际为 Models & Usage 的 Tub，另从 `c?.userTier?.upgradeSubscriptionText || ''` 赋值 m 并把 `description:m` 直接给 XP。插件提示为 cxb 固定 `deleteTitle:'Delete plugin'`，经 rS 参数 p 同时送 button aria-label 与 ZA tooltip。修复应在这两个确证显示入口，不泛化全部 XP/rS 或改服务器数据；原 qqb 和其兄弟分支回归继续保留。测试执行 Tub 实际 render 和 cxb→rS tooltip/属性链，避免用另一同名文案或错误 provider 自证。

`manual_two_reader_review` / `code_moderate`：复用 `tool_prefix_2290` 的实际 `gpt-6.1-sol / medium` 独立复核两条新规则；其只读 trace 已执行原 Tub 上游及 rS 显示链，未参与生产实现，连续性可验证是否修到真实入口。只复核本批 producer/consumer、未知整句/插件字段/回调身份，不重审已健康传输与其他规则。作者冻结 2860 规则、未标记源码 `dc2b9dd1f548ae6fc75d01fa3221974e9daef3322dd6408e76636d763e93175f`，helper `b441de2f...` 未变、35/35 定向；主控做完整测试和隔离候选，继续不操作电脑。

### 最后两处候选验收完成（未改当前运行程序）

两条新规则已由独立 trace 作者复核，无本批 P0–P3。完整 `Tub` 上游 userTier 到 React 显示、`cxb` 固定字段到 `rS` 属性/tooltip 回归先红 2/2，修后 35/35；完整门禁 `390/390`、零失败、零跳过，24 词典、入口语法及 diff-check 通过。最终未标记源码 `dc2b9dd1f548ae6fc75d01fa3221974e9daef3322dd6408e76636d763e93175f`，带标记 ASAR 资产 `24c0d7601b619dd1010ff0e444f58f39c8fe70b7cc52dd7f8cef30629ace56fd`；helper `b441de2f...` 不变。

完整隔离事务再次通过：初始官方还原、安装、逐字幂等重装、损坏备份安装/还原拒绝且不改文件、未知当前件拒绝、三件官方哈希还原、模拟完整性失败回滚及重装。实际用户安装目录三件文件在本轮隔离检查前后保持不变，未再次操作用户界面或重启。相对已实测的 9ad 版本，125 个源码/测试文件中仅 `frontend-rules-2290.json`、两个实际读者夹具及其测试三份文件有变化；内嵌 `7ae`、语言服务 `efd`、时间/计数 helper 和 ZIP 368 字节余量不变。

证据：`native-manual-two-final-tests.log`、`native-manual-two-candidate-verification.json`、`native-manual-two-build.json`、`native-manual-two-candidate-freeze.json`、`source-coverage/manual-screenshot-reader-trace.json`、`manual-two-readers-handoff.json` 及红/绿日志。当前运行版本仍为 9ad（前端 `00ae...`）；最后两处修复只在工作区和离线候选，待重新运行统一安装入口后由用户手动截图复验。没有把候选通过写成实装已生效，也没有对这两条纯显示补漏重新外推性能。当前未提交、推送或发布。

## 仍未验收与运行态边界

- 历史卡片、耗时、汇总、完成后缀和独立命令退出状态已定向验收；切换性能已完成同组会话各三轮前后 CPU/正文代理指标对照，完整端到端和全产品收益仍未测。运行中状态、新任务全过程、悬浮和瞬时动画未测。
- 模型新标题/角色/摘要的实际生成、权限取消、问卷、系统通知横幅/声音/点击、低频错误及完整设置矩阵均未触发。
- macOS 2.29.0 未验收；没有将 Windows 结论外推。
- 原 ZIP 仅余 368 字节，后续增加组件规则必须重新核验预算，超限应拒绝而非挪动其他成员。

本地证据位于 `scratch/upgrade-2.29.0-2026-11-04/`：`official-preflight.json`、`archive-build.json`、`candidate-verification.json`、`candidate-review.json`、`history-label-sample.json`、`convergence-observation.json`、`final-tests.log`、`live-observation-official-before.json`、`live-observation-patched-final.json`、`live-verify-official-final-restored.json`、`live-verify-installed-final-exit.json`、`live-final-cache-refresh.json` 及各先红后绿日志。动态矩阵另见 `scratch/dynamic-acceptance/2.29.0-windows-2026-11-04.md`。本节及前述“未提交/未发布”为各开发阶段的当时状态，最终 Git 交付见下节。

## v2.29.0 Git 交付

2026-11-04，用户明确授权提交和标签处理，并确认发布新 `v2.29.0`、保留 `v2.28.2`。发布前获取远端：`dev` 为 `971eeee`，`main` 为 `66e69b6`，旧注释标签对象为 `62398336742733ecfa8d220e8448742e12e8cb0d`，剥离后指向 `66e69b6`；远端尚无 `v2.29.0`。本轮只提交已验证的 2.29.0 适配源码、词典、测试和项目文档，不纳入 scratch、官方程序、修改后二进制、账户数据或临时证据。

按 `dev` 开发提交 → `main --no-ff` 发布合并 → 注释标签指向 main 发布提交交付，远端引用作为最终 Git 状态真相。保留 dev 工作区，main 合并在隔离 worktree 中执行；原子推送前再次校验远端基线，以 lease 保护新标签未被并发创建和分支未被并发更新，推送后核对 dev/main/tag、祖先关系及树一致性。

125 份源码/测试文件先与最终 390 项候选冻结核对一致；暂存检查另清除 `tool-card-headers-2290.js` 文件末尾的一个空行，不改函数实现，定向复核生成 header/helper/完整前端哈希不变。提交前重新执行 390 项全量（零失败/跳过）、入口语法、24 词典解析和差异检查。发布保留上文证据限制：最后两处纯显示补漏完成实际读者离线回归及完整隔离事务，尚未应用到本机并由用户截图复验；macOS、新任务全流程、系统通知和冷启动性能未验证。Git 交付不扩大这些 UI 结论，不操作桌面或本机应用，也不创建发行页或上传附件。
