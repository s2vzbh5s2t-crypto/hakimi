import { useEffect, useMemo, useState } from "react"
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Field,
  Input,
  Select,
} from "@fluentui/react-components"
import {
  AddRegular,
  ArrowClockwiseRegular,
  CopyRegular,
  DeleteRegular,
  EditRegular,
  RssRegular,
} from "@fluentui/react-icons"
import { toast } from "@/components/toast"
import { api, type Subscription, type User } from "@/lib/api"
import { PageHeader } from "@/components/page-header"
import { IconButton } from "@/components/icon-button"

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
    <Dialog open={open} onOpenChange={(_e, data) => onOpenChange(data.open)}>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>
            {editing ? `编辑订阅 #${editing.id}` : "新建订阅"}
          </DialogTitle>
          <DialogContent>
            <div className="hakimi-form">
              <Field label="名称">
                <Input
                  value={name}
                  placeholder="我的订阅"
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label="绑定凭据">
                <Select
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                >
                  {users.map((u) => (
                    <option key={u.id} value={String(u.id)}>
                      #{u.id} {u.email}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="协议过滤 types（留空=全部，逗号分隔）">
                <Input
                  value={types}
                  placeholder="vless,trojan"
                  onChange={(e) => setTypes(e.target.value)}
                />
              </Field>
              <Field label="关键词过滤（匹配名称/标签）">
                <Input
                  value={keywords}
                  placeholder="香港,IEPL"
                  onChange={(e) => setKeywords(e.target.value)}
                />
              </Field>
            </div>
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button
              appearance="primary"
              disabled={busy}
              onClick={() => void save()}
            >
              保存
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  )
}

export function SubsView({ query = "" }: { query?: string }) {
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

  const visibleSubs = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return subs
    return subs.filter((s) => {
      const owner = userMap.get(s.user_id)
      return (
        s.name.toLowerCase().includes(q) ||
        String(s.id).includes(q) ||
        (owner?.email ?? "").toLowerCase().includes(q) ||
        (s.filter_json?.types ?? []).some((t) => t.toLowerCase().includes(q)) ||
        (s.filter_json?.keywords ?? []).some((k) => k.toLowerCase().includes(q))
      )
    })
  }, [subs, query, userMap])

  return (
    <>
      <PageHeader
        icon={RssRegular}
        title="订阅"
        description="按客户端 UA 自动输出 Clash / sing-box / URI 格式，可加 ?flag= 强制指定。"
        actions={
          <Button
            appearance="primary"
            icon={<AddRegular />}
            onClick={() => {
              if (!users.length) {
                toast.error("请先创建用户凭据")
                return
              }
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            新建订阅
          </Button>
        }
      />

      <Card className="hakimi-tile">
        <span className="hakimi-section-title">URL 参数筛选</span>
        <div className="hakimi-proto-legend">
          <code className="hakimi-code-pill">?types=vless</code>
          <code className="hakimi-code-pill">?filter=香港</code>
          <code className="hakimi-code-pill">?flag=clash</code>
        </div>
      </Card>

      {visibleSubs.length === 0 ? (
        <Card className="hakimi-empty-tile">
          <RssRegular />
          <span>{subs.length === 0 ? "暂无订阅" : "没有匹配的订阅"}</span>
        </Card>
      ) : (
        <div className="hakimi-cards">
          {visibleSubs.map((s) => {
            const owner = userMap.get(s.user_id)
            const types = s.filter_json?.types ?? []
            const keywords = s.filter_json?.keywords ?? []
            const url = subUrl(s.token)

            return (
              <Card key={s.id} className="store-app-card">
                <div className="hakimi-card__top">
                  <div className="store-card-head">
                    <span
                      className="store-squircle"
                      style={{
                        background:
                          "linear-gradient(135deg, #0078d4 0%, #50e6ff 100%)",
                      }}
                    >
                      <RssRegular fontSize={20} />
                    </span>
                    <div className="store-card-head__text">
                      <h3 className="hakimi-card__title">{s.name}</h3>
                      <div className="hakimi-inline">
                        <span className="hakimi-id">#{s.id}</span>
                        <Badge appearance="tint" color="informative">
                          凭据 #{s.user_id} {owner ? `· ${owner.email}` : ""}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="hakimi-inline">
                    <IconButton
                      icon={ArrowClockwiseRegular}
                      label="轮换 token"
                      onClick={() => rotate(s)}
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

                {(types.length > 0 || keywords.length > 0) && (
                  <div className="hakimi-tags">
                    {types.map((t) => (
                      <Badge key={`t-${t}`} appearance="outline" color="brand">
                        {t}
                      </Badge>
                    ))}
                    {keywords.map((k) => (
                      <Badge key={`k-${k}`} appearance="outline" color="subtle">
                        {k}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="hakimi-inset hakimi-code-row">
                  <code className="hakimi-code hakimi-muted">{url}</code>
                  <Button
                    appearance="primary"
                    size="small"
                    icon={<CopyRegular />}
                    onClick={() => copy(url)}
                  >
                    复制
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <SubDialog
        key={`${editing?.id ?? "new"}-${dialogOpen}`}
        editing={editing}
        users={users}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSaved={load}
      />
    </>
  )
}
