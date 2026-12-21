import { useEffect, useMemo, useState } from "react"
import { Button, Tag, Tile } from "@carbon/react"
import {
  Activity,
  ArrowUpRight,
  Copy,
  KeyValues,
  Layers,
  MagicWand,
  Rss,
  ServerDns,
  Settings as SettingsIcon,
  ShieldInfinity,
} from "@carbon/icons-react"
import { toast } from "@/components/toast"
import {
  api,
  type Server,
  type Settings,
  type Subscription,
  type User,
} from "@/lib/api"
import { protoColor, protoTag } from "@/lib/proto-style"
import { HeroBanner } from "@/components/hero-banner"
import { SectionTitle } from "@/components/page-header"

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

  useEffect(() => {
    Promise.all([
      api<Server[]>("/api/admin/servers"),
      api<User[]>("/api/admin/users"),
      api<Subscription[]>("/api/admin/subscriptions"),
      api<Settings>("/api/admin/settings"),
    ])
      .then(([s, u, sub, cfg]) => {
        setServers(s)
        setUsers(u)
        setSubs(sub)
        setSettings(cfg)
      })
      .catch((err) => toast.error((err as Error).message))
      .finally(() => setLoading(false))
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

  return (
    <>
      {/* 0. 首图横幅 */}
      <div className="hakimi-grid">
        <HeroBanner api={settings?.hero_image_api} className="hakimi-span-12" />
      </div>

      <div className="hakimi-grid">
        {/* 1. Hero */}
        <Tile className="hakimi-span-8 hakimi-tile hakimi-tile--between">
          <div className="hakimi-hero-head">
            <div className="hakimi-hero-brand">
              <span className="hakimi-hero-logo">
                <MagicWand size={20} />
              </span>
              <div>
                <div className="hakimi-hero-title-row">
                  <h2 className="hakimi-hero-title">Hakimi 中枢</h2>
                  <Tag type="green" size="sm">
                    在线
                  </Tag>
                </div>
                <p className="hakimi-muted">
                  Cloudflare Workers + D1 节点调度面板
                </p>
              </div>
            </div>
          </div>

          <div className="hakimi-stats">
            <button
              type="button"
              onClick={() => onNavigate("servers")}
              className="hakimi-stat"
            >
              <span className="hakimi-stat__label">节点</span>
              <span className="hakimi-stat__value">
                {loading ? "–" : servers.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("users")}
              className="hakimi-stat"
            >
              <span className="hakimi-stat__label">凭据</span>
              <span className="hakimi-stat__value">
                {loading ? "–" : enabledUsers}
                <span className="hakimi-stat__unit">/{users.length}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("subs")}
              className="hakimi-stat"
            >
              <span className="hakimi-stat__label">订阅</span>
              <span className="hakimi-stat__value">
                {loading ? "–" : subs.length}
              </span>
            </button>
          </div>

          <div className="hakimi-actions">
            <Button
              kind="primary"
              size="sm"
              renderIcon={ServerDns}
              onClick={() => onNavigate("servers")}
            >
              管理节点
            </Button>
            <Button
              kind="tertiary"
              size="sm"
              renderIcon={Rss}
              onClick={() => onNavigate("subs")}
            >
              订阅链接
            </Button>
          </div>
        </Tile>

        {/* 2. Protocol distribution */}
        <Tile className="hakimi-span-4 hakimi-tile hakimi-tile--between">
          <SectionTitle
            icon={Layers}
            title="协议分布"
            action={
              <span className="hakimi-muted hakimi-mono">
                {servers.length} 个节点
              </span>
            }
          />

          {servers.length === 0 ? (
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
              <div className="hakimi-proto-legend">
                {protoStats.map(([type, count]) => (
                  <Tag key={type} type={protoTag(type)} size="sm">
                    {type} · {count}
                  </Tag>
                ))}
              </div>
            </div>
          )}
        </Tile>
      </div>

      <div className="hakimi-grid">
        {/* 3. Backend ApiKey & polling */}
        <Tile className="hakimi-span-5 hakimi-tile hakimi-tile--between">
          <SectionTitle
            icon={ShieldInfinity}
            title="后端通信"
            action={
              <Button
                kind="ghost"
                size="sm"
                hasIconOnly
                renderIcon={SettingsIcon}
                iconDescription="前往设置"
                onClick={() => onNavigate("settings")}
              />
            }
          />

          <div className="hakimi-stack-sm">
            <div className="hakimi-inset hakimi-code-row">
              <code className="hakimi-code">
                {settings?.server_token ?? "…"}
              </code>
              <Button
                kind="ghost"
                size="sm"
                hasIconOnly
                renderIcon={Copy}
                iconDescription="复制 ApiKey"
                onClick={() =>
                  copy(settings?.server_token ?? "", "已复制 ApiKey")
                }
              />
            </div>
            <div className="hakimi-kv-row">
              <span className="hakimi-muted hakimi-mono">
                Pull {settings?.pull_interval ?? "–"}s
              </span>
              <span className="hakimi-muted hakimi-mono">
                Push {settings?.push_interval ?? "–"}s
              </span>
            </div>
          </div>
        </Tile>

        {/* 4. Quick subscriptions */}
        <Tile className="hakimi-span-7 hakimi-tile hakimi-tile--between">
          <SectionTitle
            icon={Rss}
            title="快捷订阅"
            action={
              <Button
                kind="ghost"
                size="sm"
                renderIcon={ArrowUpRight}
                onClick={() => onNavigate("subs")}
              >
                全部订阅
              </Button>
            }
          />

          {subs.length === 0 ? (
            <div className="hakimi-empty hakimi-empty--row">
              <span>还没有订阅，创建后即可一键复制链接导入客户端</span>
              <Button
                kind="tertiary"
                size="sm"
                onClick={() => onNavigate("subs")}
              >
                去创建
              </Button>
            </div>
          ) : (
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
                    <Button
                      kind="ghost"
                      size="sm"
                      hasIconOnly
                      renderIcon={Copy}
                      iconDescription="复制订阅链接"
                      onClick={() =>
                        copy(subUrl(s.token), `已复制「${s.name}」订阅链接`)
                      }
                    />
                  </div>
                )
              })}
            </div>
          )}
        </Tile>
      </div>

      <div className="hakimi-grid">
        {/* 5. Recent nodes */}
        <Tile className="hakimi-span-8 hakimi-tile">
          <SectionTitle
            icon={Activity}
            title="节点一览"
            action={
              <Button
                kind="ghost"
                size="sm"
                renderIcon={ArrowUpRight}
                onClick={() => onNavigate("servers")}
              >
                管理全部
              </Button>
            }
          />

          {servers.length === 0 ? (
            <div className="hakimi-empty">
              暂无节点，点击上方「管理节点」新建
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
                    <Tag type={protoTag(s.type)} size="sm">
                      {s.type}
                    </Tag>
                  </div>
                  <div className="hakimi-node-card__name">{s.name}</div>
                  <div className="hakimi-muted hakimi-mono">
                    {s.host}:{s.port}
                  </div>
                </button>
              ))}
            </div>
          )}
        </Tile>

        {/* 6. Quick reference */}
        <Tile className="hakimi-span-4 hakimi-tile hakimi-tile--between">
          <div className="hakimi-stack">
            <SectionTitle icon={KeyValues} title="订阅参数速查" />
            <div className="hakimi-stack-sm">
              <div className="hakimi-inset hakimi-param-row">
                <code className="hakimi-code">?types=vless,trojan</code>
                <span className="hakimi-muted">按协议筛选</span>
              </div>
              <div className="hakimi-inset hakimi-param-row">
                <code className="hakimi-code">?filter=香港</code>
                <span className="hakimi-muted">按名称/标签</span>
              </div>
              <div className="hakimi-inset hakimi-param-row">
                <code className="hakimi-code">?flag=clash</code>
                <span className="hakimi-muted">强制输出格式</span>
              </div>
            </div>
          </div>

          <Button
            kind="tertiary"
            size="sm"
            renderIcon={SettingsIcon}
            className="hakimi-btn-full"
            onClick={() => onNavigate("settings")}
          >
            编辑 mihomo 下发模板
          </Button>
        </Tile>
      </div>
    </>
  )
}
