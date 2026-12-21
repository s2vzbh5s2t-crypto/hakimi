import { useEffect, useMemo, useState } from "react"
import {
  Button,
  Modal,
  Select,
  SelectItem,
  Tag,
  TextInput,
  Tile,
} from "@carbon/react"
import { Add, Copy, Edit, Renew, Rss, TrashCan } from "@carbon/icons-react"
import { toast } from "@/components/toast"
import { api, type Subscription, type User } from "@/lib/api"
import { PageHeader } from "@/components/page-header"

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
    <Modal
      open={open}
      size="md"
      modalHeading={editing ? `编辑订阅 #${editing.id}` : "新建订阅"}
      primaryButtonText="保存"
      secondaryButtonText="取消"
      primaryButtonDisabled={busy}
      onRequestClose={() => onOpenChange(false)}
      onSecondarySubmit={() => onOpenChange(false)}
      onRequestSubmit={save}
    >
      <div className="hakimi-form">
        <TextInput
          id="sub-name"
          labelText="名称"
          value={name}
          placeholder="我的订阅"
          onChange={(e) => setName(e.target.value)}
        />
        <Select
          id="sub-user"
          labelText="绑定凭据"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
        >
          {users.map((u) => (
            <SelectItem
              key={u.id}
              value={String(u.id)}
              text={`#${u.id} ${u.email}`}
            />
          ))}
        </Select>
        <TextInput
          id="sub-types"
          labelText="协议过滤 types（留空=全部，逗号分隔）"
          value={types}
          placeholder="vless,trojan"
          onChange={(e) => setTypes(e.target.value)}
        />
        <TextInput
          id="sub-keywords"
          labelText="关键词过滤（匹配名称/标签）"
          value={keywords}
          placeholder="香港,IEPL"
          onChange={(e) => setKeywords(e.target.value)}
        />
      </div>
    </Modal>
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
    <>
      <PageHeader
        icon={Rss}
        title="订阅"
        description="按客户端 UA 自动输出 Clash / sing-box / URI 格式，可加 ?flag= 强制指定。"
        actions={
          <Button
            kind="primary"
            renderIcon={Add}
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

      <Tile className="hakimi-tile">
        <span className="hakimi-section-title">URL 参数筛选</span>
        <div className="hakimi-proto-legend">
          <code className="hakimi-code-pill">?types=vless</code>
          <code className="hakimi-code-pill">?filter=香港</code>
          <code className="hakimi-code-pill">?flag=clash</code>
        </div>
      </Tile>

      {subs.length === 0 ? (
        <Tile className="hakimi-empty-tile">
          <Rss size={24} />
          <span>暂无订阅</span>
        </Tile>
      ) : (
        <div className="hakimi-cards">
          {subs.map((s) => {
            const owner = userMap.get(s.user_id)
            const types = s.filter_json?.types ?? []
            const keywords = s.filter_json?.keywords ?? []
            const url = subUrl(s.token)

            return (
              <Tile key={s.id} className="hakimi-tile hakimi-card">
                <div className="hakimi-card__top">
                  <div className="hakimi-inline">
                    <span className="hakimi-id">#{s.id}</span>
                    <Tag type="cool-gray" size="sm">
                      凭据 #{s.user_id} {owner ? `· ${owner.email}` : ""}
                    </Tag>
                  </div>
                  <div className="hakimi-inline">
                    <Button
                      kind="ghost"
                      size="sm"
                      hasIconOnly
                      renderIcon={Renew}
                      iconDescription="轮换 token"
                      onClick={() => rotate(s)}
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
                  {(types.length > 0 || keywords.length > 0) && (
                    <div className="hakimi-tags">
                      {types.map((t) => (
                        <Tag key={`t-${t}`} type="blue" size="sm">
                          {t}
                        </Tag>
                      ))}
                      {keywords.map((k) => (
                        <Tag key={`k-${k}`} type="gray" size="sm">
                          {k}
                        </Tag>
                      ))}
                    </div>
                  )}
                </div>

                <div className="hakimi-inset hakimi-code-row">
                  <code className="hakimi-code hakimi-muted">{url}</code>
                  <Button
                    kind="tertiary"
                    size="sm"
                    renderIcon={Copy}
                    onClick={() => copy(url)}
                  >
                    复制
                  </Button>
                </div>
              </Tile>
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
