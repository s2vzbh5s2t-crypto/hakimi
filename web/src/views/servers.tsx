import { useEffect, useMemo, useState } from "react"
import { Button, Tag, Tile } from "@carbon/react"
import { Add, Copy, Edit, ServerDns, TrashCan } from "@carbon/icons-react"
import { toast } from "@/components/toast"
import { api, type Server } from "@/lib/api"
import { protoTag } from "@/lib/proto-style"
import { ServerDialog } from "@/components/server-dialog"
import { PageHeader } from "@/components/page-header"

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
        icon={ServerDns}
        title="节点"
        description="管理代理节点与协议传输配置，NodeID 即卡片左上角数字"
        actions={
          <Button
            kind="primary"
            renderIcon={Add}
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            新建节点
          </Button>
        }
      />

      <Tile className="hakimi-tile">
        <div className="hakimi-section-head">
          <span className="hakimi-section-title">协议筛选</span>
          <span className="hakimi-muted hakimi-mono">
            共 {servers.length} 个节点
          </span>
        </div>
        <div className="hakimi-filter-row">
          <Button
            size="sm"
            kind={filterType === "all" ? "primary" : "tertiary"}
            onClick={() => setFilterType("all")}
          >
            全部 ({servers.length})
          </Button>
          {types.map(([t, count]) => (
            <Button
              key={t}
              size="sm"
              kind={filterType === t ? "primary" : "tertiary"}
              onClick={() => setFilterType(t)}
            >
              {t} ({count})
            </Button>
          ))}
        </div>
      </Tile>

      {visibleServers.length === 0 ? (
        <Tile className="hakimi-empty-tile">
          <ServerDns size={24} />
          <span>
            {servers.length === 0
              ? "暂无节点，点右上角新建"
              : "当前筛选下没有节点"}
          </span>
        </Tile>
      ) : (
        <div className="hakimi-cards">
          {visibleServers.map((s) => (
            <Tile key={s.id} className="hakimi-tile hakimi-card">
              <div className="hakimi-card__top">
                <div className="hakimi-inline">
                  <span className="hakimi-id">#{s.id}</span>
                  <Tag type={protoTag(s.type)} size="sm">
                    {s.type}
                  </Tag>
                </div>
                <div className="hakimi-inline">
                  <Button
                    kind="ghost"
                    size="sm"
                    hasIconOnly
                    renderIcon={Copy}
                    iconDescription="复制此节点"
                    onClick={() => duplicate(s)}
                  />
                  <Button
                    kind="ghost"
                    size="sm"
                    hasIconOnly
                    renderIcon={Edit}
                    iconDescription="编辑"
                    onClick={() => {
                      setEditing(s)
                      setDialogOpen(true)
                    }}
                  />
                  <Button
                    kind="ghost"
                    size="sm"
                    hasIconOnly
                    renderIcon={TrashCan}
                    iconDescription="删除"
                    className="hakimi-icon-danger"
                    onClick={() => remove(s)}
                  />
                </div>
              </div>

              <div className="hakimi-card__body">
                <h3 className="hakimi-card__title">{s.name}</h3>
                {s.tags?.length > 0 && (
                  <div className="hakimi-tags">
                    {s.tags.map((tag) => (
                      <Tag key={tag} type="gray" size="sm">
                        {tag}
                      </Tag>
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
            </Tile>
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
