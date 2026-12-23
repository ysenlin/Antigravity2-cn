# Antigravity 2.43.0 双平台离线适配

2026-12-23，在 `dev` 的 `24ba759` 基础上对比 2.42.0。Windows x64 与 macOS arm64 的官方 ASAR、前端脚本、中英文消息表相同，使用一份 [Native 规则清单](../../lib/frontend-rules-2430.json)。两端的语言服务仍各自锁定。

## 官方输入

| 文件 | SHA-256 |
|---|---|
| Windows 安装包 | `828623bfa7abcf536e19dfc695cc586e05b50552138cc5b2c9ea1f2bc6f5c3b8` |
| macOS DMG | `a24e54fa1ba4e6ec61171ce5f3c010fd94591726ea75ab610c136b10f611098d` |
| app.asar | `817d08c3ddaf271b6f024dab73c15f6f2b05b65a6e88f840603c5c2a3b3b850f` |
| Antigravity.exe | `da07a960695bceb3b8bb9aac00e02b29ac8ea9503d4ab2314bdd24af458337cd` |
| Windows language_server.exe | `549edf224263ae64d0fda3c66f7d27357f207b6260d9d6e023fc3400e584f3d8` |
| macOS language_server | `f99dd61feaf00864f1a22759ff58969b4b9329b81f28ceaef5b24665b5b8fa30` |

Windows 安装包、主程序和语言服务原始签名有效。Windows 构建指纹取自 PE Debug Directory 的 CodeView 记录。macOS 以 Info.plist 核对版本和 ASAR 头部哈希，以 Mach-O 头核对 arm64。

## 消息表与界面边界

- 官方两张表各有 7,577 项。按中英文不同且含汉字统计，官方中文有 7,418 项（97.90%）。该比例不代表真实界面覆盖率。
- 上版 550 条人工覆盖中，415 条改用官方译文，23 条 ID 不再存在，112 条沿用人工处理。新增 48 条后共 160 条，另保留 103 条快捷键、品牌、格式模板等原值。复核多处直接使用的已退还消息，隐藏主机数与 Chrome 配置文件空状态的语境一致。7 条官方复数消息的单数分支需要恢复 `#`。
- 官方仍读取 `enable-i18n` 实验。中文前端固定初始化语言，并在立即和延迟两个回调中保持启用。保留实验提供方、开发模式及用户偏好。模型档位先用原始英文识别名称后缀，再按官方消息表显示。
- ASAR 的 macOS 编辑菜单调整保留系统原生角色。电脑托盘聚焦变更沿用官方逻辑。对比两版 `dist/`，新增的控制器错误码、内部事件及日志不做文本替换。
- 收尾检查逐项复核 15 种残余。模型档位 5 项用于后缀匹配和标签分派，两个升级按钮字段已经过官方转换和精确查表。`Learn more` 的可见链接已接入中文，剩余值是转换器匹配条件。`unknown`、`project`、`docs`、`memory`、`en-US`、`Canceled`、`agent` 的增量来自内部状态、索引、语言代码或异常标识。只在本次离线报告中豁免，未放宽通用检查。

## 验证边界

- [2.43.0 回放](../../tests/native-2430.test.js)使用两端官方二进制，验证各 8 处等长提示词、内嵌 ZIP 不变、前端哈希、英文 URL 参数与延迟语言切换、消息取值、模型档位及命令面板检索。两端共用的 ASAR 另跑原生弹窗和 SSH 检查。
- Windows 严格哈希模式隔离副本安装、重装后的 ASAR、主程序、语言服务逐字节相同。三份备份匹配原件，注入标记单一，ElectronAsar 回读一致。修改后主程序签名为 `NotSigned`。正常还原和提示词写入后模拟异常均恢复三个官方哈希。正常还原后主程序和语言服务的 Google LLC 签名均为 `Valid`。
- 未执行正式安装、启动或实际 UI 验收。未采集新运行缓存，未验证菜单悬浮、真实工具卡片、低频错误、云端公告、插件市场实时数据和系统通知。macOS 未执行本机安装、重签及还原。原始记录保存在本地 `scratch/dynamic-acceptance/` 和仓库外的 `2.43.0-official/`。
