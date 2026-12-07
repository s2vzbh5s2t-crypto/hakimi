import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Activity,
  ArrowUpRight,
  Copy,
  KeyRound,
  Layers,
  Rss,
  Server as ServerIcon,
  Settings as SettingsIcon,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api, type Server, type Settings, type Subscription, type User } from '@/lib/api';

type TabId = 'overview' | 'servers' | 'users' | 'subs' | 'settings';

function copy(text: string, label = '已复制') {
  if (!text) return;
  navigator.clipboard.writeText(text).then(() => toast.success(label));
}

function protoColor(type: string): string {
  if (type === 'vless') return 'bg-chart-1';
  if (type === 'trojan') return 'bg-chart-2';
  if (type === 'hysteria') return 'bg-chart-3';
  if (type === 'tuic') return 'bg-chart-4';
  return 'bg-chart-5';
}

export function OverviewView({ onNavigate }: { onNavigate: (tab: TabId) => void }) {
  const [servers, setServers] = useState<Server[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api<Server[]>('/api/admin/servers'),
      api<User[]>('/api/admin/users'),
      api<Subscription[]>('/api/admin/subscriptions'),
      api<Settings>('/api/admin/settings'),
    ])
      .then(([s, u, sub, cfg]) => {
        setServers(s);
        setUsers(u);
        setSubs(sub);
        setSettings(cfg);
      })
      .catch((err) => toast.error((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  const enabledUsers = useMemo(() => users.filter((u) => u.enabled !== 0).length, [users]);

  const protoStats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of servers) {
      counts.set(s.type, (counts.get(s.type) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [servers]);

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  function subUrl(token: string) {
    const prefix = settings?.subscribe_path?.replace(/^\/+|\/+$/g, '') || 's';
    return `${window.location.origin}/${prefix}/${token}`;
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-6 lg:grid-cols-12">
      {/* 1. Hero Bento Tile */}
      <div className="bento-tile relative overflow-hidden md:col-span-6 lg:col-span-5 lg:row-span-2">
        <div className="pointer-events-none absolute -top-16 -right-16 size-48 rounded-full bg-primary-container/50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-12 size-40 rounded-full bg-tertiary-container/40 blur-3xl" />

        <div className="relative flex h-full flex-col justify-between gap-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-primary-container text-on-primary-container shadow-xs">
                <Sparkles className="size-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight">Hakimi 中枢</h2>
                  <Badge variant="tertiary" className="text-[11px]">
                    在线
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">Cloudflare Workers + D1 节点调度面板</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('servers')}
              className="group flex cursor-pointer flex-col gap-1 rounded-2xl bg-surface-container/80 p-3.5 text-left ring-1 ring-outline-variant/30 transition-all hover:bg-surface-container-high hover:ring-primary/40"
            >
              <span className="text-xs text-muted-foreground">节点</span>
              <span className="text-2xl font-bold tracking-tight tabular-nums">
                {loading ? '–' : servers.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('users')}
              className="group flex cursor-pointer flex-col gap-1 rounded-2xl bg-surface-container/80 p-3.5 text-left ring-1 ring-outline-variant/30 transition-all hover:bg-surface-container-high hover:ring-primary/40"
            >
              <span className="text-xs text-muted-foreground">凭据</span>
              <span className="text-2xl font-bold tracking-tight tabular-nums">
                {loading ? '–' : enabledUsers}
                <span className="text-xs font-normal text-muted-foreground">/{users.length}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('subs')}
              className="group flex cursor-pointer flex-col gap-1 rounded-2xl bg-surface-container/80 p-3.5 text-left ring-1 ring-outline-variant/30 transition-all hover:bg-surface-container-high hover:ring-primary/40"
            >
              <span className="text-xs text-muted-foreground">订阅</span>
              <span className="text-2xl font-bold tracking-tight tabular-nums">
                {loading ? '–' : subs.length}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" className="cursor-pointer" onClick={() => onNavigate('servers')}>
              <ServerIcon className="size-4" /> 管理节点
            </Button>
            <Button size="sm" variant="tonal" className="cursor-pointer" onClick={() => onNavigate('subs')}>
              <Rss className="size-4" /> 订阅链接
            </Button>
          </div>
        </div>
      </div>

      {/* 2. Protocol Distribution Bento Tile */}
      <div className="bento-tile flex flex-col justify-between gap-4 md:col-span-3 lg:col-span-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Layers className="size-4 text-primary" />
            <span>协议分布</span>
          </div>
          <span className="text-xs text-muted-foreground tabular-nums">{servers.length} 个节点</span>
        </div>

        {servers.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-2xl bg-surface-container/60 py-6 text-xs text-muted-foreground">
            暂无节点数据
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface-container-highest">
              {protoStats.map(([type, count]) => (
                <div
                  key={type}
                  className={protoColor(type)}
                  style={{ width: `${(count / servers.length) * 100}%` }}
                  title={`${type}: ${count}`}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {protoStats.map(([type, count]) => (
                <div
                  key={type}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-surface-container px-2.5 py-1 text-xs"
                >
                  <span className={`size-2 rounded-full ${protoColor(type)}`} />
                  <span className="font-medium">{type}</span>
                  <span className="font-mono text-muted-foreground tabular-nums">{count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Backend ApiKey & Polling Bento Tile */}
      <div className="bento-tile flex flex-col justify-between gap-4 md:col-span-3 lg:col-span-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="size-4 text-tertiary" />
            <span>后端通信</span>
          </div>
          <Button
            variant="ghost"
            size="icon-xs"
            title="前往设置"
            className="cursor-pointer"
            onClick={() => onNavigate('settings')}
          >
            <ArrowUpRight className="size-4" />
          </Button>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-surface-container px-3 py-2">
            <code className="truncate font-mono text-xs text-foreground/85">
              {settings?.server_token ?? '…'}
            </code>
            <Button
              variant="ghost"
              size="icon-xs"
              title="复制 ApiKey"
              className="shrink-0 cursor-pointer"
              onClick={() => copy(settings?.server_token ?? '', '已复制 ApiKey')}
            >
              <Copy className="size-3.5" />
            </Button>
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Pull {settings?.pull_interval ?? '–'}s</span>
            <span>Push {settings?.push_interval ?? '–'}s</span>
          </div>
        </div>
      </div>

      {/* 4. Quick Subscriptions Bento Tile */}
      <div className="bento-tile flex flex-col justify-between gap-4 md:col-span-6 lg:col-span-7">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Rss className="size-4 text-primary" />
            <span>快捷订阅</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 cursor-pointer px-2.5 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => onNavigate('subs')}
          >
            全部订阅 <ArrowUpRight className="size-3.5" />
          </Button>
        </div>

        {subs.length === 0 ? (
          <div className="flex items-center justify-between rounded-2xl bg-surface-container/60 px-4 py-5 text-xs text-muted-foreground">
            <span>还没有订阅，创建后即可一键复制链接导入客户端</span>
            <Button size="sm" variant="tonal" className="cursor-pointer" onClick={() => onNavigate('subs')}>
              去创建
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {subs.slice(0, 4).map((s) => {
              const owner = userMap.get(s.user_id);
              return (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-surface-container/80 px-3.5 py-2.5 ring-1 ring-outline-variant/30"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{s.name}</div>
                    <div className="truncate text-[11px] text-muted-foreground">
                      凭据 #{s.user_id} {owner ? `· ${owner.email}` : ''}
                    </div>
                  </div>
                  <Button
                    variant="tonal"
                    size="icon-sm"
                    title="复制订阅链接"
                    className="shrink-0 cursor-pointer"
                    onClick={() => copy(subUrl(s.token), `已复制「${s.name}」订阅链接`)}
                  >
                    <Copy className="size-3.5" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. Recent Nodes Bento Tile */}
      <div className="bento-tile flex flex-col gap-4 md:col-span-6 lg:col-span-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Activity className="size-4 text-primary" />
            <span>节点一览</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 cursor-pointer px-2.5 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => onNavigate('servers')}
          >
            管理全部 <ArrowUpRight className="size-3.5" />
          </Button>
        </div>

        {servers.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-2xl bg-surface-container/60 py-8 text-xs text-muted-foreground">
            暂无节点，点击上方「管理节点」新建
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {servers.slice(0, 6).map((s) => (
              <div
                key={s.id}
                onClick={() => onNavigate('servers')}
                className="flex cursor-pointer flex-col gap-2 rounded-2xl bg-surface-container/80 p-3.5 ring-1 ring-outline-variant/30 transition-all hover:bg-surface-container-high hover:ring-primary/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">#{s.id}</span>
                  <Badge variant="secondary" className="text-[11px]">
                    {s.type}
                  </Badge>
                </div>
                <div className="truncate text-sm font-semibold">{s.name}</div>
                <div className="truncate font-mono text-[11px] text-muted-foreground tabular-nums">
                  {s.host}:{s.port}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 6. Quick Reference / Shortcuts Bento Tile */}
      <div className="bento-tile flex flex-col justify-between gap-4 md:col-span-6 lg:col-span-4">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <KeyRound className="size-4 text-tertiary" />
          <span>订阅参数速查</span>
        </div>

        <div className="flex flex-col gap-2 text-xs">
          <div className="flex items-center justify-between rounded-xl bg-surface-container/80 px-3 py-2">
            <code className="font-mono text-foreground">?types=vless,trojan</code>
            <span className="text-muted-foreground">按协议筛选</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-surface-container/80 px-3 py-2">
            <code className="font-mono text-foreground">?filter=香港</code>
            <span className="text-muted-foreground">按名称/标签</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-surface-container/80 px-3 py-2">
            <code className="font-mono text-foreground">?flag=clash</code>
            <span className="text-muted-foreground">强制输出格式</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="flex cursor-pointer items-center justify-between rounded-2xl bg-surface-container px-3.5 py-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-container-high hover:text-foreground"
        >
          <span className="flex items-center gap-2">
            <SettingsIcon className="size-3.5" /> 编辑 mihomo 下发模板
          </span>
          <ArrowUpRight className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
