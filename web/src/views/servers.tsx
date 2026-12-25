import { useEffect, useMemo, useState } from "react"
import {
  Badge,
  Button,
  Card,
  CounterBadge,
  Tab,
  TabList,
} from "@fluentui/react-components"
import {
  AddRegular,
  CopyRegular,
  DeleteRegular,
  EditRegular,
  ServerRegular,
} from "@fluentui/react-icons"
import { toast } from "@/components/toast"
import { api, type Server } from "@/lib/api"
import { protoBadge, protoGradient, protoShort } from "@/lib/proto-style"
import { ServerDialog } from "@/components/server-dialog"
import { PageHeader } from "@/components/page-header"
import { IconButton } from "@/components/icon-button"

export function ServersView({ query = "" }: { query?: string }) {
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

  const visibleServers = useMemo(() => {
    const q = query.trim().toLowerCase()
    return servers.filter((s) => {
      if (filterType !== "all" && s.type !== filterType) return false
      if (!q) return true
      return (
        s.name.toLowerCase().includes(q) ||
        s.host.toLowerCase().includes(q) ||
        s.type.toLowerCase().includes(q) ||
        String(s.id).includes(q) ||
        (s.tags ?? []).some((t) => t.toLowerCase().includes(q))
      )
    })
  }, [servers, filterType, query])

  return (
    <>
      <PageHeader
        icon={ServerRegular}
        title="节点"
        description="管理代理节点与协议传输配置，支持按协议分类与顶部搜索实时筛选"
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

      {/* Microsoft Store 分类标签栏 */}
      <div className="store-tablist-wrap">
        <TabList
          appearance="subtle"
          selectedValue={filterType}
          onTabSelect={(_e, data) => setFilterType(String(data.value))}
        >
          <Tab value="all">
            <span className="hakimi-inline">
              全部
              <CounterBadge
                count={servers.length}
                size="small"
                appearance="ghost"
              />
            </span>
          </Tab>
          {types.map(([t, count]) => (
            <Tab key={t} value={t}>
              <span className="hakimi-inline">
                {t}
                <CounterBadge count={count} size="small" appearance="ghost" />
              </span>
            </Tab>
          ))}
        </TabList>
      </div>

      {visibleServers.length === 0 ? (
        <Card className="hakimi-empty-tile">
          <ServerRegular />
          <span>
            {servers.length === 0
              ? "暂无节点，点右上角新建"
              : "当前筛选或搜索下没有匹配节点"}
          </span>
        </Card>
      ) : (
        <div className="hakimi-cards">
          {visibleServers.map((s) => (
            <Card key={s.id} className="store-app-card">
              <div className="hakimi-card__top">
                <div className="store-card-head">
                  <span
                    className="store-squircle"
                    style={{ background: protoGradient(s.type) }}
                  >
                    {protoShort(s.type)}
                  </span>
                  <div className="store-card-head__text">
                    <h3 className="hakimi-card__title" title={s.name}>
                      {s.name}
                    </h3>
                    <div className="hakimi-inline">
                      <span className="hakimi-id">#{s.id}</span>
                      <Badge appearance="tint" color={protoBadge(s.type)}>
                        {s.type}
                      </Badge>
                    </div>
                  </div>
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

              {s.tags?.length > 0 && (
                <div className="hakimi-tags">
                  {s.tags.map((tag) => (
                    <Badge key={tag} appearance="outline" color="subtle">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}

              <div className="hakimi-inset hakimi-meta-grid">
                <div className="hakimi-meta-grid__wide">
                  <div className="hakimi-meta-label">连接地址</div>
                  <div className="hakimi-meta-value hakimi-mono" title={s.host}>
                    {s.host}
                  </div>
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
