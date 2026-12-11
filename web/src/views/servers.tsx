import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Copy, Pencil, Plus, Server as ServerIcon, Trash2 } from "lucide-react"
import { api, type Server } from "@/lib/api"
import { ServerDialog } from "@/components/server-dialog"

function protoBadgeVariant(type: string): "default" | "secondary" | "tertiary" {
  if (type === "vless" || type === "tuic") return "default"
  if (type === "hysteria" || type === "trojan") return "tertiary"
  return "secondary"
}

export function ServersView() {
  const [servers, setServers] = useState<Server[]>([])
  const [filterType, setFilterType] = useState<string>("all")
  const [editing, setEditing] = useState<Server | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  async function load() {
    try {
      setServers(await api<Server[]>("/api/admin/servers"))
    } catch (err) {
      toast.error((err as Error).message)
    }
  }
  useEffect(() => {
    // 规则不允许 effect 直接同步调用含 setState 的函数，推迟到微任务
    void Promise.resolve().then(load)
  }, [])

  async function remove(s: Server) {
    if (!window.confirm(`确认删除节点「${s.name}」？`)) return
    try {
      await api(`/api/admin/servers/${s.id}`, { method: "DELETE" })
      toast.success("已删除")
      load()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  async function duplicate(s: Server) {
    try {
      await api(`/api/admin/servers/${s.id}/duplicate`, { method: "POST" })
      toast.success("已复制为「" + s.name + " 副本」")
      load()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const types = useMemo(() => {
    const counts = new Map<string, number>()
    for (const s of servers) counts.set(s.type, (counts.get(s.type) ?? 0) + 1)
    return Array.from(counts.entries())
  }, [servers])

  const visibleServers = useMemo(
    () =>
      filterType === "all"
        ? servers
        : servers.filter((s) => s.type === filterType),
    [servers, filterType]
  )

  const chipClass = (active: boolean) =>
    `cursor-pointer rounded-base border-2 border-border px-3 py-1 text-xs font-base transition-all duration-100 ${
      active
        ? "bg-main text-main-foreground shadow-shadow"
        : "bg-secondary-background text-foreground hover:bg-background"
    }`

  return (
    <div className="flex flex-col gap-4">
      {/* Header row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="nb-card flex flex-wrap items-center justify-between gap-4 p-5 lg:col-span-7">
          <div className="flex items-center gap-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-base border-2 border-border bg-main text-main-foreground shadow-shadow">
              <ServerIcon className="size-5" />
            </span>
            <div>
              <h2 className="font-heading text-xl tracking-tight">节点</h2>
              <p className="text-xs text-muted-foreground">
                管理代理节点与协议传输配置，NodeID 即卡片左上角数字
              </p>
            </div>
          </div>
          <Button
            size="lg"
            className="cursor-pointer"
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            <Plus /> 新建节点
          </Button>
        </div>

        <div className="nb-card flex flex-col justify-between gap-3 p-5 lg:col-span-5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-heading tracking-widest uppercase">
              协议筛选
            </span>
            <span className="font-mono tabular-nums">
              共 {servers.length} 个节点
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setFilterType("all")}
              className={chipClass(filterType === "all")}
            >
              全部 ({servers.length})
            </button>
            {types.map(([t, count]) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={chipClass(filterType === t)}
              >
                {t} ({count})
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Node cards */}
      {visibleServers.length === 0 ? (
        <div className="nb-card flex flex-col items-center justify-center gap-3 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-base border-2 border-border bg-background">
            <ServerIcon className="size-5 text-muted-foreground" />
          </span>
          <div className="text-sm text-muted-foreground">
            {servers.length === 0
              ? "暂无节点，点右上角新建"
              : "当前筛选下没有节点"}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleServers.map((s) => (
            <div
              key={s.id}
              className="nb-card nb-card-interactive flex flex-col justify-between gap-4 p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-base border-2 border-border bg-background px-2 py-0.5 font-mono text-xs font-base text-foreground tabular-nums">
                    #{s.id}
                  </span>
                  <Badge variant={protoBadgeVariant(s.type)}>{s.type}</Badge>
                </div>
                <div className="inline-flex items-center gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    title="复制此节点"
                    className="cursor-pointer"
                    onClick={() => duplicate(s)}
                  >
                    <Copy />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    title="编辑"
                    className="cursor-pointer"
                    onClick={() => {
                      setEditing(s)
                      setDialogOpen(true)
                    }}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    title="删除"
                    className="cursor-pointer text-destructive hover:bg-error-container hover:text-on-error-container"
                    onClick={() => remove(s)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <h3 className="truncate font-heading text-base tracking-tight">
                  {s.name}
                </h3>
                {s.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {s.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-base border-2 border-border bg-background px-2 py-0.5 text-[11px] text-muted-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="nb-inset grid grid-cols-3 gap-2 p-3 text-xs">
                <div className="col-span-2 min-w-0">
                  <div className="text-[10px] text-muted-foreground">
                    连接地址
                  </div>
                  <div className="truncate font-mono text-foreground">
                    {s.host}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground">
                    端口 / 服务
                  </div>
                  <div className="font-mono text-foreground tabular-nums">
                    {s.port}
                    {String(s.server_port) !== String(s.port)
                      ? ` → ${s.server_port}`
                      : ""}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ServerDialog
        key={editing?.id ?? "new"}
        editing={editing}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSaved={load}
      />
    </div>
  )
}
