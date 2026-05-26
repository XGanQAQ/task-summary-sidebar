# Task Summary Sidebar — Opencode TUI 插件

在 TUI 侧边栏中显示当前 Agent 任务的状态、目标与背景摘要。

## 功能

- **自动追踪会话** — 监听 `session.status`、`session.error`、`session.created`、`session.deleted` 事件
- **持久化存储** — 数据保存到 KV，重启 TUI 不丢失
- **状态指示** — `busy`（黄色·运行中）、`idle`（绿色·已完成）、`retry`（黄色·重试中）、`error`（红色·出错）
- **无需 API Key** — 直接使用 Opencode 内置的会话标题（AI 自动生成）和首条消息摘要作为背景

## 安装

```bash
git clone https://github.com/XGanQAQ/task-summary-sidebar.git .opencode
cd .opencode
npm install
```

创建 `.opencode/tui.json`：

```json
{
  "plugins": ["./plugins/task-summary-sidebar/tui.tsx"]
}
```

## 工作原理

| 字段 | 来源 |
|---|---|
| **objective** | `session.title` — Opencode 标题 Agent 自动生成 |
| **background** | 首条 `user` 消息 compaction 后的 `summary.body` |
| **status** | 来自 `session.status` 事件：`busy` / `idle` / `retry`，或 `session.error` |
| **持久化** | KV 键 `task-summary:<sessionID>` + 索引 `task-summary:index` |

## 开发

```bash
npm install
# 编辑 plugins/task-summary-sidebar/tui.tsx
# 重启 Opencode TUI 即可看到效果
```

## 许可

MIT
