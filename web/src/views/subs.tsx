import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Copy, Pencil, Plus, RefreshCw, Rss, Trash2 } from "lucide-react"
import { api, type Subscription, type User } from "@/lib/api"

function copy(text: string) {
  navigator.clipboard.writeText(text).then(() => toast.success("已复制"))
}

function SubDialog({
  editing,
  users,
  open,
  onOpenChange,
  onSaved,
}: {
  editing: Subscription | null
  users: User[]
  open: boolean
  onOpenChange: (v: boolean) => void
  onSaved: () => void
}) {
  const [name, setName] = useState(editing?.name ?? "")
  const [userId, setUserId] = useState(
    String(editing?.user_id ?? users[0]?.id ?? "")
  )
  const [types, setTypes] = useState(
    (editing?.filter_json?.types ?? []).join(",")
  )
  const [keywords, setKeywords] = useState(
    (editing?.filter_json?.keywords ?? []).join(",")
  )
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    try {
      const payload = {
        name,
        user_id: Number(userId),
        filter: {
          types: types
            .split(/[,，]+/)
            .map((t) => t.trim())
            .filter(Boolean),
          keywords: keywords
            .split(/[,，]+/)
            .map((t) => t.trim())
            .filter(Boolean),
        },
      }
      if (editing)
        await api(`/api/admin/subscriptions/${editing.id}`, {
          method: "PUT",
          body: payload,
        })
      else
        await api("/api/admin/subscriptions", { method: "POST", body: payload })
      toast.success("已保存")
      onOpenChange(false)
      onSaved()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editing ? `编辑订阅 #${editing.id}` : "新建订阅"}
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>名称</Label>
            <Input
              value={name}
              placeholder="我的订阅"
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label>绑定凭据</Label>
            <Select value={userId} onValueChange={setUserId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {users.map((u) => (
                  <SelectItem key={u.id} value={String(u.id)}>
                    #{u.id} {u.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label>协议过滤 types（留空=全部，逗号分隔）</Label>
            <Input
              value={types}
              placeholder="vless,trojan"
              onChange={(e) => setTypes(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label>关键词过滤（匹配名称/标签）</Label>
            <Input
              value={keywords}
              placeholder="香港,IEPL"
              onChange={(e) => setKeywords(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            className="cursor-pointer"
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>
          <Button className="cursor-pointer" disabled={busy} onClick={save}>
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function SubsView() {
  const [subs, setSubs] = useState<Subscription[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [editing, setEditing] = useState<Subscription | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  function subUrl(token: string) {
    return `${window.location.origin}/s/${token}`
  }

  async function load() {
    try {
      const [s, u] = await Promise.all([
        api<Subscription[]>("/api/admin/subscriptions"),
        api<User[]>("/api/admin/users"),
      ])
      setSubs(s)
      setUsers(u)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }
  useEffect(() => {
    // 规则不允许 effect 直接同步调用含 setState 的函数，推迟到微任务
    void Promise.resolve().then(load)
  }, [])

  async function rotate(s: Subscription) {
    if (!window.confirm("轮换后旧链接立即失效，确认？")) return
    try {
      const d = await api<{ token: string }>(
        `/api/admin/subscriptions/${s.id}/rotate`,
        { method: "POST" }
      )
      copy(subUrl(d.token))
      load()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  async function remove(s: Subscription) {
    if (!window.confirm(`确认删除订阅「${s.name}」？`)) return
    try {
      await api(`/api/admin/subscriptions/${s.id}`, { method: "DELETE" })
      toast.success("已删除")
      load()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users])

  return (
    <div className="flex flex-col gap-4">
      {/* Header row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="nb-card flex flex-wrap items-center justify-between gap-4 p-5 lg:col-span-8">
          <div className="flex items-start gap-3.5">
            <span className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-base border-2 border-border bg-main text-main-foreground shadow-shadow">
              <Rss className="size-5" />
            </span>
            <div>
              <h2 className="font-heading text-xl tracking-tight">订阅</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                按客户端 UA 自动输出 Clash / sing-box / URI 格式，可加 ?flag=
                强制指定。
              </p>
            </div>
          </div>
          <Button
            size="lg"
            className="cursor-pointer"
            onClick={() => {
              if (!users.length) {
                toast.error("请先创建用户凭据")
                return
              }
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            <Plus /> 新建订阅
          </Button>
        </div>

        <div className="nb-card flex flex-col justify-between gap-3 p-5 lg:col-span-4">
          <span className="font-heading text-xs tracking-widest text-muted-foreground uppercase">
            URL 参数筛选
          </span>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <code className="rounded-base border-2 border-border bg-background px-2 py-1 font-mono">
              ?types=vless
            </code>
            <code className="rounded-base border-2 border-border bg-background px-2 py-1 font-mono">
              ?filter=香港
            </code>
            <code className="rounded-base border-2 border-border bg-background px-2 py-1 font-mono">
              ?flag=clash
            </code>
          </div>
        </div>
      </div>

      {/* Subscription cards */}
      {subs.length === 0 ? (
        <div className="nb-card flex flex-col items-center justify-center gap-3 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-base border-2 border-border bg-background">
            <Rss className="size-5 text-muted-foreground" />
          </span>
          <div className="text-sm text-muted-foreground">暂无订阅</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {subs.map((s) => {
            const owner = userMap.get(s.user_id)
            const types = s.filter_json?.types ?? []
            const keywords = s.filter_json?.keywords ?? []
            const url = subUrl(s.token)

            return (
              <div
                key={s.id}
                className="nb-card nb-card-interactive flex flex-col justify-between gap-4 p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-base border-2 border-border bg-background px-2 py-0.5 font-mono text-xs font-base text-foreground tabular-nums">
                      #{s.id}
                    </span>
                    <Badge
                      variant="secondary"
                      className="font-mono tabular-nums"
                    >
                      凭据 #{s.user_id} {owner ? `· ${owner.email}` : ""}
                    </Badge>
                  </div>
                  <div className="inline-flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      title="轮换 token"
                      className="cursor-pointer"
                      onClick={() => rotate(s)}
                    >
                      <RefreshCw />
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
                  {(types.length > 0 || keywords.length > 0) && (
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {types.map((t) => (
                        <Badge
                          key={`t-${t}`}
                          variant="tertiary"
                          className="text-[11px]"
                        >
                          {t}
                        </Badge>
                      ))}
                      {keywords.map((k) => (
                        <span
                          key={`k-${k}`}
                          className="rounded-base border-2 border-border bg-background px-2 py-0.5 text-muted-foreground"
                        >
                          {k}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="nb-inset flex items-center justify-between gap-2 px-3.5 py-2.5">
                  <code className="truncate font-mono text-xs text-muted-foreground">
                    {url}
                  </code>
                  <Button
                    variant="tonal"
                    size="sm"
                    className="h-7 shrink-0 cursor-pointer px-2.5 text-xs"
                    onClick={() => copy(url)}
                  >
                    <Copy className="size-3.5" /> 复制
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <SubDialog
        key={editing?.id ?? "new"}
        editing={editing}
        users={users}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSaved={load}
      />
    </div>
  )
}
