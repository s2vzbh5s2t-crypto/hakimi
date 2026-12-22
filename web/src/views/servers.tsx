import { useEffect, useMemo, useState } from "react"
import { Badge, Button, Card } from "@fluentui/react-components"
import {
  AddRegular,
  CopyRegular,
  DeleteRegular,
  EditRegular,
  ServerRegular,
} from "@fluentui/react-icons"
import { toast } from "@/components/toast"
import { api, type Server } from "@/lib/api"
import { protoBadge } from "@/lib/proto-style"
import { ServerDialog } from "@/components/server-dialog"
import { PageHeader } from "@/components/page-header"
import { IconButton } from "@/components/icon-button"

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

  return (
    <>
      <PageHeader
        icon={ServerRegular}
        title="节点"
        description="管理代理节点与协议传输配置，NodeID 即卡片左上角数字"
        actions={
          <Button
            appearance="primary"
            icon={<AddRegular />}
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            新建节点
          </Button>
        }
      />

      <Card className="hakimi-tile">
        <div className="hakimi-section-head">
          <span className="hakimi-section-title">协议筛选</span>
          <span className="hakimi-muted hakimi-mono">
            共 {servers.length} 个节点
          </span>
        </div>
        <div className="hakimi-filter-row">
          <Button
            size="small"
            appearance={filterType === "all" ? "primary" : "outline"}
            onClick={() => setFilterType("all")}
          >
            全部 ({servers.length})
          </Button>
          {types.map(([t, count]) => (
            <Button
              key={t}
              size="small"
              appearance={filterType === t ? "primary" : "outline"}
              onClick={() => setFilterType(t)}
            >
              {t} ({count})
            </Button>
          ))}
        </div>
      </Card>

      {visibleServers.length === 0 ? (
        <Card className="hakimi-empty-tile">
          <ServerRegular />
          <span>
            {servers.length === 0
              ? "暂无节点，点右上角新建"
              : "当前筛选下没有节点"}
          </span>
        </Card>
      ) : (
        <div className="hakimi-cards">
          {visibleServers.map((s) => (
            <Card key={s.id} className="hakimi-tile">
              <div className="hakimi-card__top">
                <div className="hakimi-inline">
                  <span className="hakimi-id">#{s.id}</span>
                  <Badge appearance="tint" color={protoBadge(s.type)}>
                    {s.type}
                  </Badge>
                </div>
                <div className="hakimi-inline">
                  <IconButton
                    icon={CopyRegular}
                    label="复制此节点"
                    onClick={() => duplicate(s)}
                  />
                  <IconButton
                    icon={EditRegular}
                    label="编辑"
                    onClick={() => {
                      setEditing(s)
                      setDialogOpen(true)
                    }}
                  />
                  <IconButton
                    icon={DeleteRegular}
                    label="删除"
                    danger
                    onClick={() => remove(s)}
                  />
                </div>
              </div>

              <div className="hakimi-card__body">
                <h3 className="hakimi-card__title">{s.name}</h3>
                {s.tags?.length > 0 && (
                  <div className="hakimi-tags">
                    {s.tags.map((tag) => (
                      <Badge key={tag} appearance="outline" color="subtle">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="hakimi-inset hakimi-meta-grid">
                <div className="hakimi-meta-grid__wide">
                  <div className="hakimi-meta-label">连接地址</div>
                  <div className="hakimi-meta-value hakimi-mono">{s.host}</div>
                </div>
                <div>
                  <div className="hakimi-meta-label">端口 / 服务</div>
                  <div className="hakimi-meta-value hakimi-mono">
                    {s.port}
                    {String(s.server_port) !== String(s.port)
                      ? ` → ${s.server_port}`
                      : ""}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ServerDialog
        key={`${editing?.id ?? "new"}-${dialogOpen}`}
        editing={editing}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSaved={load}
      />
    </>
  )
}
