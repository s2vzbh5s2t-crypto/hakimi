import { useSyncExternalStore } from "react"
import { MessageBar } from "@fluentui/react-components"
import type { MessageBarIntent } from "@fluentui/react-components"

type ToastKind = "success" | "error" | "info"
type ToastItem = { id: number; kind: ToastKind; message: string }

let nextId = 0
let items: ToastItem[] = []
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot() {
  return items
}

function remove(id: number) {
  const next = items.filter((t) => t.id !== id)
  if (next.length === items.length) return
  items = next
  emit()
}

function push(kind: ToastKind, message: string) {
  const id = ++nextId
  items = [...items, { id, kind, message }]
  emit()
  window.setTimeout(() => remove(id), 4000)
}

export const toast = {
  success: (message: string) => push("success", message),
  error: (message: string) => push("error", message),
  info: (message: string) => push("info", message),
}

const INTENT: Record<ToastKind, MessageBarIntent> = {
  success: "success",
  error: "error",
  info: "info",
}

/** 右上角 MessageBar 容器（挂载在 App 根部） */
export function ToastHost() {
  const list = useSyncExternalStore(subscribe, getSnapshot)
  return (
    <div className="hakimi-toasts" aria-live="polite">
      {list.map((t) => (
        <MessageBar key={t.id} intent={INTENT[t.kind]}>
          {t.message}
        </MessageBar>
      ))}
    </div>
  )
}
