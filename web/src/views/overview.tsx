import { useEffect, useMemo, useState } from "react"
import { Badge, Button, Card } from "@fluentui/react-components"
import {
  ArrowClockwiseRegular,
  ArrowUpRightRegular,
  CopyRegular,
  DashboardRegular,
  KeyRegular,
  PeopleRegular,
  PulseRegular,
  RssRegular,
  ServerRegular,
  SettingsRegular,
  ShieldRegular,
} from "@fluentui/react-icons"
import { toast } from "@/components/toast"
import {
  api,
  type Server,
  type Settings,
  type Subscription,
  type User,
} from "@/lib/api"
import { protoBadge, protoColor } from "@/lib/proto-style"
import { PageHeader, SectionTitle } from "@/components/page-header"
import { IconButton } from "@/components/icon-button"

type TabId = "overview" | "servers" | "users" | "subs" | "settings"

function copy(text: string, label = "已复制") {
  if (!text) return
  navigator.clipboard.writeText(text).then(() => toast.success(label))
}

export function OverviewView({
  onNavigate,
}: {
  onNavigate: (tab: TabId) => void
}) {
  const [servers, setServers] = useState<Server[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [subs, setSubs] = useState<Subscription[]>([])
  const [settings, setSettings] = useState<Settings | null>(null)
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const [s, u, sub, cfg] = await Promise.all([
        api<Server[]>("/api/admin/servers"),
        api<User[]>("/api/admin/users"),
        api<Subscription[]>("/api/admin/subscriptions"),
        api<Settings>("/api/admin/settings"),
      ])
      setServers(s)
      setUsers(u)
      setSubs(sub)
      setSettings(cfg)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // 规则不允许 effect 直接同步调用含 setState 的函数，推迟到微任务
    void Promise.resolve().then(load)
  }, [])

  const enabledUsers = useMemo(
    () => users.filter((u) => u.enabled !== 0).length,
    [users]
  )

  const protoStats = useMemo(() => {
    const counts = new Map<string, number>()
    for (const s of servers) {
      counts.set(s.type, (counts.get(s.type) ?? 0) + 1)
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1])
  }, [servers])

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users])

  function subUrl(token: string) {
    const prefix = settings?.subscribe_path?.replace(/^\/+|\/+$/g, "") || "s"
    return `${window.location.origin}/${prefix}/${token}`
  }

  const topProtocol = protoStats[0]

  return (
    <>
      <PageHeader
        icon={DashboardRegular}
        title="总览"
        description="Hakimi 节点调度面板 · Cloudflare Workers + D1"
        actions={
          <>
            <Button
              appearance="outline"
              icon={<ArrowClockwiseRegular />}
              disabled={loading}
              onClick={() => void load()}
            >
              刷新
            </Button>
            <Button
              appearance="primary"
              icon={<ServerRegular />}
              onClick={() => onNavigate("servers")}
            >
              管理节点
            </Button>
          </>
        }
      />

      {/* 关键指标 */}
      <div className="hakimi-kpi-grid">
        <button
          type="button"
          className="hakimi-kpi"
          onClick={() => onNavigate("servers")}
        >
          <span className="hakimi-kpi__head">
            <span className="hakimi-kpi__label">
              <ServerRegular />
              节点
            </span>
            <ArrowUpRightRegular className="hakimi-kpi__arrow" />
          </span>
          <span className="hakimi-kpi__value">
            {loading ? "–" : servers.length}
          </span>
          <span className="hakimi-kpi__hint">
            {loading ? "正在加载" : `${protoStats.length} 种协议`}
          </span>
        </button>

        <button
          type="button"
          className="hakimi-kpi"
          onClick={() => onNavigate("users")}
        >
          <span className="hakimi-kpi__head">
            <span className="hakimi-kpi__label">
              <PeopleRegular />
              启用凭据
            </span>
            <ArrowUpRightRegular className="hakimi-kpi__arrow" />
          </span>
          <span className="hakimi-kpi__value">
            {loading ? "–" : enabledUsers}
            {!loading && (
              <span className="hakimi-kpi__unit">/ {users.length}</span>
            )}
          </span>
          <span className="hakimi-kpi__hint">
            {loading ? "正在加载" : `共 ${users.length} 份凭据`}
          </span>
        </button>

        <button
          type="button"
          className="hakimi-kpi"
          onClick={() => onNavigate("subs")}
        >
          <span className="hakimi-kpi__head">
            <span className="hakimi-kpi__label">
              <RssRegular />
              订阅
            </span>
            <ArrowUpRightRegular className="hakimi-kpi__arrow" />
          </span>
          <span className="hakimi-kpi__value">
            {loading ? "–" : subs.length}
          </span>
          <span className="hakimi-kpi__hint">Clash / sing-box / URI</span>
        </button>

        <button
          type="button"
          className="hakimi-kpi"
          onClick={() => onNavigate("servers")}
        >
          <span className="hakimi-kpi__head">
            <span className="hakimi-kpi__label">
              <KeyRegular />
              协议种类
            </span>
            <ArrowUpRightRegular className="hakimi-kpi__arrow" />
          </span>
          <span className="hakimi-kpi__value">
            {loading ? "–" : protoStats.length}
          </span>
          <span className="hakimi-kpi__hint">
            {loading
              ? "正在加载"
              : topProtocol
                ? `${topProtocol[0]} 占比 ${Math.round(
                    (topProtocol[1] / servers.length) * 100
                  )}%`
                : "暂无节点数据"}
          </span>
        </button>
      </div>

      <div className="hakimi-grid">
        {/* 节点一览 */}
        <Card className="hakimi-span-8 hakimi-tile">
          <SectionTitle
            icon={PulseRegular}
            title="节点一览"
            action={
              <Button
                appearance="subtle"
                className="hakimi-btn-link"
                size="small"
                icon={<ArrowUpRightRegular />}
                onClick={() => onNavigate("servers")}
              >
                管理全部
              </Button>
            }
          />

          {loading ? (
            <div className="hakimi-empty">正在加载节点…</div>
          ) : servers.length === 0 ? (
            <div className="hakimi-empty">
              暂无节点，点击右上角「管理节点」新建
            </div>
          ) : (
            <div className="hakimi-node-grid">
              {servers.slice(0, 6).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onNavigate("servers")}
                  className="hakimi-node-card"
                >
                  <div className="hakimi-node-card__top">
                    <span className="hakimi-id">#{s.id}</span>
                    <Badge appearance="tint" color={protoBadge(s.type)}>
                      {s.type}
                    </Badge>
                  </div>
                  <div className="hakimi-node-card__name">{s.name}</div>
                  <div
                    className="hakimi-node-card__host hakimi-muted hakimi-mono"
                    title={`${s.host}:${s.port}`}
                  >
                    {s.host}:{s.port}
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>

        {/* 协议分布 */}
        <Card className="hakimi-span-4 hakimi-tile">
          <SectionTitle
            icon={KeyRegular}
            title="协议分布"
            action={
              <span className="hakimi-muted hakimi-mono">
                {servers.length} 个节点
              </span>
            }
          />

          {loading ? (
            <div className="hakimi-empty">正在加载…</div>
          ) : servers.length === 0 ? (
            <div className="hakimi-empty">暂无节点数据</div>
          ) : (
            <div className="hakimi-stack">
              <div className="hakimi-proto-bar">
                {protoStats.map(([type, count]) => (
                  <div
                    key={type}
                    className="hakimi-proto-bar__seg"
                    style={{
                      width: `${(count / servers.length) * 100}%`,
                      backgroundColor: protoColor(type),
                    }}
                    title={`${type}: ${count}`}
                  />
                ))}
              </div>
              <div className="hakimi-proto-list">
                {protoStats.map(([type, count]) => {
                  const pct = Math.round((count / servers.length) * 100)
                  return (
                    <div key={type} className="hakimi-proto-row">
                      <span
                        className="hakimi-proto-dot"
                        style={{ backgroundColor: protoColor(type) }}
                      />
                      <span className="hakimi-proto-name">{type}</span>
                      <span className="hakimi-proto-meter" aria-hidden="true">
                        <span
                          className="hakimi-proto-meter__fill"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: protoColor(type),
                          }}
                        />
                      </span>
                      <span className="hakimi-proto-count hakimi-mono">
                        {count} 个 · {pct}%
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </Card>
      </div>

      <div className="hakimi-grid">
        {/* 快捷订阅 */}
        <Card className="hakimi-span-7 hakimi-tile">
          <SectionTitle
            icon={RssRegular}
            title="快捷订阅"
            action={
              <Button
                appearance="subtle"
                className="hakimi-btn-link"
                size="small"
                icon={<ArrowUpRightRegular />}
                onClick={() => onNavigate("subs")}
              >
                全部订阅
              </Button>
            }
          />

          {loading ? (
            <div className="hakimi-empty">正在加载订阅…</div>
          ) : subs.length === 0 ? (
            <div className="hakimi-empty hakimi-empty--row">
              <span>还没有订阅，创建后即可一键复制链接导入客户端</span>
              <Button
                appearance="outline"
                size="small"
                onClick={() => onNavigate("subs")}
              >
                去创建
              </Button>
            </div>
          ) : (
            <div className="hakimi-stack">
              <div className="hakimi-sub-grid">
                {subs.slice(0, 4).map((s) => {
                  const owner = userMap.get(s.user_id)
                  return (
                    <div key={s.id} className="hakimi-inset hakimi-list-item">
                      <div className="hakimi-list-item__text">
                        <div className="hakimi-list-item__title">{s.name}</div>
                        <div className="hakimi-muted">
                          凭据 #{s.user_id} {owner ? `· ${owner.email}` : ""}
                        </div>
                      </div>
                      <IconButton
                        icon={CopyRegular}
                        label="复制订阅链接"
                        onClick={() =>
                          copy(subUrl(s.token), `已复制「${s.name}」订阅链接`)
                        }
                      />
                    </div>
                  )
                })}
              </div>
              <span className="hakimi-muted">
                仅展示前 4 条订阅，复制链接后可直接导入客户端。
              </span>
            </div>
          )}
        </Card>

        {/* 订阅参数速查 */}
        <Card className="hakimi-span-5 hakimi-tile">
          <SectionTitle
            icon={KeyRegular}
            title="订阅参数速查"
            action={
              <Button
                appearance="subtle"
                className="hakimi-btn-link"
                size="small"
                icon={<SettingsRegular />}
                onClick={() => onNavigate("settings")}
              >
                下发模板
              </Button>
            }
          />
          <div className="hakimi-param-grid">
            <div className="hakimi-inset hakimi-param-card">
              <code className="hakimi-code">?types=vless,trojan</code>
              <span className="hakimi-muted">按协议筛选</span>
            </div>
            <div className="hakimi-inset hakimi-param-card">
              <code className="hakimi-code">?filter=香港</code>
              <span className="hakimi-muted">按名称/标签筛选</span>
            </div>
            <div className="hakimi-inset hakimi-param-card">
              <code className="hakimi-code">?flag=clash</code>
              <span className="hakimi-muted">强制输出格式</span>
            </div>
          </div>
        </Card>
      </div>

      {/* 后端通信 */}
      <Card className="hakimi-tile">
        <SectionTitle
          icon={ShieldRegular}
          title="后端通信"
          action={
            <Button
              appearance="subtle"
              className="hakimi-btn-link"
              size="small"
              icon={<SettingsRegular />}
              onClick={() => onNavigate("settings")}
            >
              通信设置
            </Button>
          }
        />
        <div className="hakimi-backend-row">
          <div className="hakimi-stack-sm hakimi-backend-row__token">
            <span className="hakimi-muted">后端 ApiKey</span>
            <div className="hakimi-inset hakimi-code-row">
              <code className="hakimi-code">
                {settings?.server_token ?? "…"}
              </code>
              <IconButton
                icon={CopyRegular}
                label="复制 ApiKey"
                onClick={() =>
                  copy(settings?.server_token ?? "", "已复制 ApiKey")
                }
              />
            </div>
          </div>
          <div className="hakimi-inset hakimi-kv-card">
            <span className="hakimi-muted">Pull 间隔</span>
            <span className="hakimi-kv-value hakimi-mono">
              {settings?.pull_interval ?? "–"}s
            </span>
          </div>
          <div className="hakimi-inset hakimi-kv-card">
            <span className="hakimi-muted">Push 间隔</span>
            <span className="hakimi-kv-value hakimi-mono">
              {settings?.push_interval ?? "–"}s
            </span>
          </div>
        </div>
        <p className="hakimi-muted" style={{ margin: 0 }}>
          节点后端使用此 ApiKey 拉取配置并上报流量，轮询节奏可在设置页调整。
        </p>
      </Card>
    </>
  )
}
