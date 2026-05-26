/** @jsxImportSource @opentui/solid */
import { createSignal, For, Show, onCleanup } from "solid-js"
import type { TuiPlugin, TuiPluginModule } from "@opencode-ai/plugin/tui"

// ─── Data Model ───────────────────────────────────────────────────────────────

interface TaskSummary {
  sessionID: string
  objective: string
  background: string
  status: "busy" | "idle" | "retry" | "error"
  messageCount: number
  updatedAt: number
}

// ─── Constants ────────────────────────────────────────────────────────────────

const KV_PREFIX = "task-summary:"
const KV_INDEX_KEY = "task-summary:index"

// ─── Plugin ───────────────────────────────────────────────────────────────────

const tui: TuiPlugin = async (api, _options, _meta) => {
  await api.kv.ready

  const [summaries, setSummaries] = createSignal<TaskSummary[]>([])

  // ── KV operations ─────────────────────────────────────────────────────────

  async function loadSummaries() {
    try {
      const index: string[] = (await api.kv.get<string[]>(KV_INDEX_KEY)) ?? []
      const loaded: TaskSummary[] = []

      for (const sid of index) {
        const data = await api.kv.get<TaskSummary>(`${KV_PREFIX}${sid}`)
        if (data) loaded.push(data)
      }

      loaded.sort((a, b) => b.updatedAt - a.updatedAt)
      setSummaries(loaded)
    } catch {
      // ignore
    }
  }

  async function saveSummary(sessionID: string, status: TaskSummary["status"]) {
    const session = api.state.session.get(sessionID)
    if (!session) return

    const messages = api.state.session.messages(sessionID)
    const userMsg = messages.find((m) => m.role === "user")

    const background =
      userMsg && "summary" in userMsg && userMsg.summary?.body
        ? userMsg.summary.body.slice(0, 200)
        : ""

    const summary: TaskSummary = {
      sessionID,
      objective: session.title ?? "Untitled session",
      background,
      status,
      messageCount: messages.length,
      updatedAt: Date.now(),
    }

    await api.kv.set(`${KV_PREFIX}${sessionID}`, summary)

    const index: string[] = (await api.kv.get<string[]>(KV_INDEX_KEY)) ?? []
    if (!index.includes(sessionID)) {
      index.push(sessionID)
      await api.kv.set(KV_INDEX_KEY, index)
    }

    await loadSummaries()
  }

  // ── Events ─────────────────────────────────────────────────────────────────

  const unsubStatus = api.event.on("session.status", (event) => {
    const { sessionID } = event.properties
    const st = event.properties.status.type
    if (st === "idle" || st === "busy" || st === "retry") {
      saveSummary(sessionID, st)
    }
  })

  const unsubError = api.event.on("session.error", (event) => {
    const { sessionID } = event.properties
    if (sessionID) saveSummary(sessionID, "error")
  })

  const unsubCreated = api.event.on("session.created", () => loadSummaries())
  const unsubDeleted = api.event.on("session.deleted", () => loadSummaries())

  onCleanup(() => {
    unsubStatus()
    unsubError()
    unsubCreated()
    unsubDeleted()
  })

  loadSummaries()

  const refreshTimer = setInterval(loadSummaries, 15000)
  onCleanup(() => clearInterval(refreshTimer))

  // ── Sidebar slot ───────────────────────────────────────────────────────────

  api.slots.register({
    slots: {
      sidebar_content: () => {
        return (
          <box flexDirection="column" gap={0} paddingRight={1}>
            <text fg="cyan">
              <b>{"\u25b8"} Agent Tasks</b>
            </text>
            <box height={1} />
            <Show when={summaries().length === 0}>
              <text fg="gray">No tasks tracked yet</text>
            </Show>
            <For each={summaries()}>
              {(s) => {
                const color = (() => {
                  switch (s.status) {
                    case "busy":
                      return "yellow"
                    case "idle":
                      return "green"
                    case "retry":
                      return "yellow"
                    case "error":
                      return "red"
                    default:
                      return "white"
                  }
                })()

                return (
                  <box flexDirection="column" gap={0} paddingLeft={1}>
                    <text>
                      <span style={{ fg: color }}>{"\u25cf"}</span>{" "}
                      <b>{s.objective}</b>{" "}
                      <span style={{ fg: color }}>({s.status})</span>
                    </text>
                    <Show when={s.background}>
                      <text fg="gray" wrapMode="word">
                        {s.background}
                      </text>
                    </Show>
                    <box height={1} />
                  </box>
                )
              }}
            </For>
          </box>
        )
      },
    },
  })
}

const plugin: TuiPluginModule = {
  id: "task-summary-sidebar",
  tui,
}

export default plugin
