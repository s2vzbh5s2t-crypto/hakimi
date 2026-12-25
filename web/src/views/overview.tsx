import { useEffect, useMemo, useState } from "react"
import { Badge, Button, Card, ProgressBar } from "@fluentui/react-components"
import {
  ArrowClockwiseRegular,
  ArrowRightRegular,
  ArrowUpRightRegular,
  CopyRegular,
  KeyRegular,
  PulseRegular,
  RssRegular,
  ServerRegular,
  SettingsRegular,
  ShieldRegular,
  SparkleRegular,
} from "@fluentui/react-icons"
import { toast } from "@/components/toast"
import {
  api,
  type Server,
  type Settings,
  type Subscription,
  type User,
} from "@/lib/api"
import {
  protoBadge,
  protoColor,
  protoGradient,
  protoShort,
} from "@/lib/proto-style"
import { SectionTitle } from "@/components/page-header"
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
      {/* Microsoft Store 风格 Spotlight Hero 焦点横幅 */}
      <section className="store-hero" aria-label="中枢概览">
        <div className="store-hero__content">
          <span className="store-hero__eyebrow">
            <SparkleRegular fontSize={14} />
            Hakimi 节点中枢 · Cloudflare Workers + D1
          </span>
          <h1 className="store-hero__title">统一调度节点与多端订阅</h1>
          <p className="store-hero__desc">
            {loading
              ? "正在同步最新节点、凭据与订阅数据…"
              : `当前已托管 ${servers.length} 个节点、${enabledUsers} 份启用凭据与 ${subs.length} 条订阅链接${
                  topProtocol ? `，主力协议为 ${topProtocol[0].toUpperCase()}` : ""
                }。`}
          </p>
          <div className="store-hero__actions">
            <Button
              appearance="primary"
              className="store-hero__btn-primary"
              icon={<ServerRegular />}
              onClick={() => onNavigate("servers")}
            >
              管理节点
            </Button>
            <Button
              appearance="subtle"
              className="store-hero__btn-ghost"
              icon={<RssRegular />}
              onClick={() => onNavigate("subs")}
            >
              订阅分发
            </Button>
            <Button
              appearance="subtle"
              className="store-hero__btn-ghost"
              icon={<ArrowClockwiseRegular />}
              disabled={loading}
              onClick={() => void load()}
            >
              刷新
            </Button>
          </div>
        </div>

        <div className="store-hero__stats">
          <button
            type="button"
            className="store-hero__stat"
            onClick={() => onNavigate("servers")}
          >
            <span className="store-hero__stat-label">在线节点</span>
            <span className="store-hero__stat-value">
              {loading ? "–" : servers.length}
            </span>
            <span className="store-hero__stat-sub">
              {loading ? "同步中" : `${protoStats.length} 种协议`}
            </span>
          </button>

          <button
            type="button"
            className="store-hero__stat"
            onClick={() => onNavigate("users")}
          >
            <span className="store-hero__stat-label">启用凭据</span>
            <span className="store-hero__stat-value">
              {loading ? "–" : enabledUsers}
            </span>
            <span className="store-hero__stat-sub">
              {loading ? "同步中" : `共 ${users.length} 份`}
            </span>
          </button>

          <button
            type="button"
            className="store-hero__stat"
            onClick={() => onNavigate("subs")}
          >
            <span className="store-hero__stat-label">订阅链接</span>
            <span className="store-hero__stat-value">
              {loading ? "–" : subs.length}
            </span>
            <span className="store-hero__stat-sub">Clash / sing-box</span>
          </button>

          <button
            type="button"
            className="store-hero__stat"
            onClick={() => onNavigate("servers")}
          >
            <span className="store-hero__stat-label">主力协议</span>
            <span className="store-hero__stat-value">
              {loading
                ? "–"
                : topProtocol
                  ? `${Math.round((topProtocol[1] / servers.length) * 100)}%`
                  : "0%"}
            </span>
            <span className="store-hero__stat-sub">
              {loading ? "同步中" : (topProtocol?.[0] ?? "暂无节点")}
            </span>
          </button>
        </div>
      </section>

      <div className="hakimi-grid">
        {/* 节点一览 — Microsoft Store 应用货架式瓷贴 */}
        <Card className="hakimi-span-8 hakimi-tile">
          <SectionTitle
            icon={PulseRegular}
            title="节点一览"
            action={
              <Button
                appearance="subtle"
                size="small"
                icon={<ArrowRightRegular />}
                iconPosition="after"
                onClick={() => onNavigate("servers")}
              >
                查看全部
              </Button>
            }
          />

          {loading ? (
            <div className="hakimi-empty">正在加载节点…</div>
          ) : servers.length === 0 ? (
            <div className="hakimi-empty">
              暂无节点，点击上方「管理节点」新建
            </div>
          ) : (
            <div className="store-shelf-grid">
              {servers.slice(0, 6).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onNavigate("servers")}
                  className="store-mini-tile"
                >
                  <span
                    className="store-squircle store-squircle--sm"
                    style={{ background: protoGradient(s.type) }}
                  >
                    {protoShort(s.type)}
                  </span>
                  <div className="store-mini-tile__body">
                    <span className="store-mini-tile__name">{s.name}</span>
                    <span
                      className="store-mini-tile__host hakimi-mono"
                      title={`${s.host}:${s.port}`}
                    >
                      {s.host}:{s.port}
                    </span>
                  </div>
                  <Badge appearance="tint" color={protoBadge(s.type)}>
                    {s.type}
                  </Badge>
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
                {servers.length} 个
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
                      <div style={{ flex: 1, minWidth: 32 }}>
                        <ProgressBar
                          value={count / servers.length}
                          thickness="medium"
                        />
                      </div>
                      <span className="hakimi-proto-count hakimi-mono">
                        {count} · {pct}%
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
                size="small"
                icon={<ArrowUpRightRegular />}
                iconPosition="after"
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
                appearance="primary"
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
      </Card>
    </>
  )
}
