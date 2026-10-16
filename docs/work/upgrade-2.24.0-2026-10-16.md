# Antigravity 2.24.0 Windows x64 离线适配记录

2026-10-16，先将干净的 `dev` 从 `e1e332d` 快进同步至远端 `d2f991f0165b7008183dd24e2dfd7ec975a82788`，再使用用户提供的 2.24.0 Windows x64 安装包完成离线适配与隔离 Candidate 验证。初轮保留本机 2.23.0 不变；随后用户自行完成 2.24.0 安装和汉化，提供截图并授权静态缓存核对与漏译修复。本会话没有安装、启动、停止应用或清理用户缓存。

## 官方输入

安装包内部 ProductVersion/FileVersion 均为 `2.24.0`，Google LLC 的安装包 Authenticode 签名有效。解包目录位于仓库外，保留原包不变。

| 文件 | 字节数 | SHA-256 |
|---|---:|---|
| 官方安装包 | 165103488 | `b707cce37f3df44a1b731a4cc88d657114267bb7ca11da9d44ac0a5b791643a3` |
| `Antigravity.exe` | 246081536 | `045a622bb57e7fcdceaafe37e561d53a48353c0e227cbb045e653df448c856b3` |
| `resources/app.asar` | 4486221 | `bd10a0054ca3ad469142b2c2757566493ecc0afb934b9a61ce45d38a4d09316e` |
| `resources/bin/language_server.exe` | 171416064 | `12ae561f6f070b52d8342056fa28c9e45043f07712bb735868842c0314257dc4` |

解出的官方 EXE 与语言服务本身均报告 `NotSigned`，还原后的 EXE 也为 `NotSigned`；这与安装包容器签名有效是不同检查，未声称应用二进制具备有效的原厂嵌入签名。

## 差异与最小修改

- 对照用户留存的官方 Windows x64 2.23.0 安装包：ASAR 共 1085 个文件条目，新增/删除均为 0，仅 `package.json` 变化；unpacked sidecar 逐条校验大小与可用 SHA-256，未发现内容变化。八个必需注入面及 `dist/provisionSplash.js` 字节相同，`getPathForFile` 接口保留。
- 新语言服务仍只有附件版标题模板，旧纯文本标题模板不存在；附件标题、子智能体角色、通用工具摘要、命令专用运行时摘要四处均独立唯一。命令摘要另有转义 Go 类型符号副本，实际补丁只命中完整运行时字段标签，类型符号保持不变。
- 更新仓库 `package.json` 至 `2.24.0`，新增已核验 Windows 语言服务哈希供可选 `--strict-language-server-hash` 使用；默认安装仍沿用结构门禁和 `.bak` + `.meta.json` 本机哈希锁定。该阶段没有改变模板、注入引擎、安装流程或词典；后续截图补词见下节。
- 先扩充现有严格哈希回归，确认缺少新哈希时失败，再加入白名单及导出；修复后该领域 31 项回归通过。实际官方语言服务同时验证等长替换、幂等和完整补丁字节一致。

## 同范围审计

使用当前 `generateJs()` 的实际文本/属性管道，对两版官方 ASAR 解包后的 `dist/` 分别审计；候选新增/消失均为 0。共 3265 个候选，排除 1113、覆盖 63、部分命中 5、未命中 2084。输入包含依赖测试、日志与内部代码，数字不代表 UI 漏译数或覆盖率。

五个部分命中项另用生成脚本复核正文和属性，均已整句翻译；其中 Windows、WSL、Antigravity、ID、`.app`、`/mnt` 为应保留的产品或技术标识。来源与译文保存在 `candidate-dispositions.json`；未据此新增词条或删除旧词条。其余未命中大清单没有逐项人工核验，也没有默认为排除。

初轮没有新鲜前端缓存基线。用户自行运行新版本后，现有 V8 大缓存仍为 10 月 10 日，不能作为 2.24.0 的新输入；当日 HTTP 缓存提供了可只读解压的前端源码，详见下节。语言服务已变化，ASAR 的零文案差异不能外推到语言服务承载的 React UI。

## 用户安装后的截图与缓存补译

只读核对本机 EXE 内部版本为 `2.24.0`，官方 ASAR 备份完整 SHA-256 与本轮官方输入相同；汉化 ASAR 写入于本地 08:11:49，应用最早进程启动于 08:12:06，晚于该次用户安装写入。此观察绑定用户安装的原产物，不是补译后的 UI 验收。

- 当日 HTTP 缓存 `f_000171` 于本地 08:12:12 生成，gzip 3049625 字节；解压的 React 源码 10095222 字节，SHA-256 `7a0bf9576e8ffd8e9fb39716368b1c79c2ccd965da65e049fe846100f34edf88`。同日 08:10:52 的 `f_00016d` 解压内容相同。没有清理或改写原缓存。
- 源码菜单的完整标签为 `Sort Projects`、`Auto Pin`，项目重命名为工作区时同一分支使用 `Sort Workspaces`。三者均不在 10 月 14 日留存的 HTTP 源码中；旧缓存只按时间标记，未假定其精确客户端版本。补入 `page_workspaces.json`，不改菜单状态、回调或内部标识。
- 截图的完整公告正文为 `Gemini 4 Argon is now available to paid Pro plan subscribers.`，补入公告专用静态分片，译为“Gemini 4 Argon 现已向付费 Pro 计划订阅者开放。”。缓存源码的 NUX 卡片接收服务端 `body`，不含该完整实例；原文以用户截图为依据。标题 `Gemini 4 Argon` 是模型名，保持原样。
- `Dismiss` 在原源码和本机原注入词典中已有“忽略”；用户后续截图及澄清确认按钮已译，只有正文漏译。没有改动内容禁区或新建公告规则。
- 先新增失败回归，再补四条完整词条。50 项定向测试通过，覆盖正文、属性、异步 NUX 卡片及重复处理；模型名、代码/用户内容和未知追加说明保持原样。补译后全仓 219/219，并重新执行当前源码绑定的隔离生命周期验证。

缓存哈希与时间见 `screenshot-cache-source.json`，原文分类及生成脚本结果见 `screenshot-dispositions.json`。这次只核对截图及其菜单同族分支，没有把约 10 MB 源码扩展为全量漏译人工审计。

## 后续静态清单补齐（`dev` 本地）

首批适配与截图补译已在用户授权下以 `e1637e2` 提交并推送到 `dev`，未移动 `main` 或创建标签。随后用户明确要求补齐检查清单，将本机汉化安装与界面测试保留为自行操作；补译验证完成后，用户另行授权仅将本批改动提交并推送到 `dev`，不打标签。

- 对照 `scratch/upgrade-2.24.0/static-review-report.json`，补齐全部 69 条完整文案，按原语义分片归入标签页菜单、插件、自动化、认证、权限、浏览器、遥测、项目资源、欢迎页和反馈错误；未加入内部错误或 MCP 协议说明。
- 5 个模板样例采用最小实现：两种云端运行说明各保存完整固定句，数量添加按钮、凭据剩余时长和含查询词的云端插件空状态复用既有动态管道。没有加入 `Add All`、`Schedules and events.`、`Schedules only.` 这三个独立碎片词条。
- 搜索词从 `originalVal` 提取，保留连续空格、引号与大小写；凭据时长只在现有完整时长解析器接受时翻译，未知时长或追加说明整句原样回退。保留 Google Antigravity、DevTools、Drive、Context-Aware Access 及界面内部标识。
- 先新增四条失败回归，再修改词典和规则。完整标签与属性通过后，拆分按钮仍复现失败：只有数量节点延迟插入时，观察器不会重新处理原有前缀。最终在已识别的完整数量按钮上下文中复用 `translateNode()` 处理前缀，保持单一观察器、数字节点、控件属性和标识不变。
- `tests/ui-2240.test.js` 覆盖 69 条文案、两条云端完整句、3 类动态规则的变体/未知回退、搜索词空白、用户内容/代码保护、异步插入和 Shadow DOM；没有放宽原断言。全仓 `node --test` 223/223，零失败、零跳过；24 份词典、CLI 与生成脚本语法、`git diff --check` 通过。
- 74 个清单输入（69 条原文 + 5 个模板样例）的生成脚本审计没有未命中项；5 项仍被保守扫描器标成 `partial`，逐项回读仅保留上述技术名称或查询词，并非普通英文尾巴。没有改动全局审计过滤器以隐藏这些结果。

本地证据为 `batch2-red.log`、`batch2-split-green.log`、`batch2-tests-full.log`、`batch2-coverage.json` 与本批 Candidate 核验。此前 `candidate-verification-first-four.json`、`manifest-before-batch2.json` 保留首批产物绑定；本批当前源码和产物以 `batch2-manifest.json` 为准。后续本机安装、菜单展开、通知和动态 UI 仍由用户复验。

本批隔离副本再次通过默认安装、严格模式幂等重装、九面语法、七组单一标记、当前完整生成脚本入包、三类官方备份/meta、EXE 完整性回读、官方哈希还原和模拟完整性失败回滚；原始程序保持不变。所有 69 条完整词条均有唯一词典归属且已入包。具体见 `batch2-candidate-verification.json` 和 `batch2-candidate-verification.log`。

## 当前验证

| 证据层 | 结果 |
|---|---|
| 静态 | CLI 与生成渲染脚本语法、24 份词典 JSON 解析、`git diff --check` 通过 |
| 旧场景回归 | 改动前动态验收 10/10；初轮全仓 218/218；首批截图补译 219/219；后续清单补齐后 `node --test` 223/223，零失败、零跳过 |
| Candidate 安装 | 默认模式首次安装、严格哈希模式重复安装成功；九个注入面 JS 语法通过、七组 START/END 标记各一份，preload 包含当前完整生成脚本 |
| 提示词及备份 | 四处运行时模板独立唯一、旧原文消失；语言服务等长、完整补丁字节一致；三类 `.bak` 均匹配官方输入，meta 哈希锁一致 |
| 完整性与幂等 | EXE `ElectronAsar` 独立回读与 ASAR header 哈希一致；两次安装的 ASAR、EXE、语言服务完整哈希逐一相同 |
| 官方还原 | 三类文件完整 SHA-256 精确恢复官方值，全部相关 `.bak` 与 meta 清理 |
| 失败回滚 | 仓库外 runner 在实际官方隔离副本的完整性阶段注入失败；安装返回失败并自动恢复三类官方文件哈希 |
| 本机保护 | 两轮均未启动/停止本机应用，各轮隔离生命周期中的本机三类文件哈希均与该轮操作前相同；两轮之间的真实升级由用户操作 |

首批四条截图补译的 Candidate ASAR SHA-256 为 `3723f7a0986863153815f471a063fa1fc3461ea77374db533fa1008b219364d8`，EXE 为 `591a0c635069de468a9d5a03a11b727ac447f69444df9ec8dc506e22a2d6c010`，绑定保留于 `candidate-verification-first-four.json`。后续清单补齐后的当前 Candidate ASAR 为 `6dca9b51e2ebfc2c406b2b073c6976ac94d53f2b4b15ed15e4185fc238f0e8ff`，EXE 为 `f44f1a4516e9e542df5b4bf47a824273cee0c5a7e9ddcc69840adc694f5b832f`；语言服务仍为 `736e80304e63f2744f0aa6878ad855f3e34dd4e234a613fb7fc5c19f4fdc4393`。副本最终已还原为官方字节，汉化产物及核验数据保存在仓库外解包目录和本地报告中；最初离线适配产物绑定保留于 `candidate-verification-initial.json` 与 `manifest-initial.json`。

## 证据与未测边界

本地忽略目录 `scratch/upgrade-2.24.0/` 保存 `workspace.txt`、官方预检/签名、同范围审计、哈希和截图红绿回归、全量测试和 Candidate 安装/重装/还原/失败回滚日志与 `candidate-verification.json`。首批截图结果见 `tests-screenshot-full.log`（219/219）和 `candidate-screenshot-verification.log`；后续清单的当前结果见 `batch2-tests-full.log`（223/223）、`batch2-candidate-verification.log` 和 `batch2-manifest.json`。`manifest.json` 保留历史首批源码绑定；动态矩阵见 `scratch/dynamic-acceptance/2.24.0-windows-2026-10-16.md`。

用户已完成真实升级和初轮汉化，本轮只读核对其版本/备份及启动时间，截图提供局部 UI 证据。新增正文和菜单词条尚待用户重新汉化后复验；真实官方还原循环、稳定冷启动、完整旧/新会话过程、设置与二级菜单、全量新缓存漏译、实际权限/错误/重试、浏览器和系统原生通知、macOS 均未验收。不能据此宣称 2.24.0 UI 或发布验收全部通过。

本轮没有注入面、平台流程或治理契约变化，无需修改根规则或项目 Skill；没有修改个人 Skill。首批适配和后续清单补译分别获得用户提交、推送授权，Git 操作均仅限 `dev`，不移动 `main`、打标签或创建发行页。独立网络诊断的脱敏报告和脚本保留在本地忽略目录，不混入补译提交。
