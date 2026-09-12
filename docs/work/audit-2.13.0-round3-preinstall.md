# Antigravity 2.13.0 第三方审计 · 第三轮安装前复核

日期：2026-09-12  
目的：Gemini 按第二轮报告修复后，判断是否可进入真实安装 UI 实测。

## 门禁

| 检查 | 结果 |
|---|---|
| `node --check localization_engine.js` / renderer 相关 | 通过 |
| 23 份 `dicts/*.json` 解析 | 通过 |
| `node --test` | **81/81 通过** |
| `git diff --check` | 通过 |
| 词典规模 | 2401 键 |

## 第二轮残余覆盖（必须翻译清单）

对第二轮 P0/P1 共 41 项 FORCE 清单，经 `translateTextNode` / `translateAttribute` 实测：

- **全部命中并产出中文**（含动态：`Failed to stat file`、`Attachment error:`、`MCP error:`、`No MCP servers found for "x"`、`Select model, current:`、`Successfully imported project:`、`Error checking microphone availability:`、认证错误前缀等）
- 禁止翻译项（倒排索引、Monaco 调试、用户内容、路径）**未误译**

## 结论：可以进入安装实测（附 2 条非阻断观察）

### 阻断项：无

词典/动态规则/测试/JSON/语法均已闭合第二轮清单，拒绝项未被回补。

### 非阻断观察（建议安装实测时重点看，可不先改代码）

1. **活动动词规则过宽（存量问题，非本轮引入）**  
   `dynamic-activity-errors.js` 会把以 `Running/Checking/...` 开头的整句译成 `正在运行 <英文尾巴>`，例如：
   - `Running this command outside the sandbox` → `正在运行 this command outside the sandbox`  
   短活动行（`Running tests`）是预期行为；长英文错误句若作为独立文本节点会出现中英混排。安装后若在终端/沙箱提示里看到此类混排，再收窄该规则（仅空详情或已知详情词典命中时才改写）。

2. **认证错误前缀锚定在句尾 `click `**  
   规则要求文本节点以 `click ` 结束。若 React 把 `... click here` 合在同一节点，将无法命中。安装后用登录失败路径确认 DOM 拆分方式。

### 明确不译（维持）

- 设置搜索倒排索引（`Permissions;Appearance;…`）
- Monaco 内部调试（`Failed to extract element/range context:`）
- 代码碎片（`Best of N (`）
- 内部代号（CitC / Jetski / Google3 / Fig 等）

## 安装实测建议关注面

1. 瞬间状态：连接语言服务、建立上下文、工作树加载、创建/安装向导  
2. 二级菜单：worktree 运行、Hooks/Skills、排队消息、合并策略  
3. 错误 Toast：`Failed to …` 家族、附件/MCP/上传错误  
4. 设置二级页：Drive、沙箱、安全、通知说明  
5. 反例：搜索设置时输入英文关键词仍应能定位（倒排索引未汉化）

## 证据边界

本轮为静态覆盖 + 生成脚本行为实测，**未**做真实 `app.asar` 安装/启动/截图。安装验收仍按升级清单独立进行。
