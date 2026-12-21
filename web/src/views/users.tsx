import { useEffect, useMemo, useState } from "react"
import { Button, Modal, Tag, TextInput, Tile, Toggle } from "@carbon/react"
import { Add, Copy, Credentials, Edit, TrashCan } from "@carbon/icons-react"
import { toast } from "@/components/toast"
import { api, type User } from "@/lib/api"
import { PageHeader } from "@/components/page-header"

function copy(text: string) {
  navigator.clipboard.writeText(text).then(() => toast.success("已复制"))
}

function UserDialog({
  editing,
  open,
  onOpenChange,
  onSaved,
}: {
  editing: User | null
  open: boolean
  onOpenChange: (v: boolean) => void
  onSaved: () => void
}) {
  const [email, setEmail] = useState(editing?.email ?? "")
  const [uuid, setUuid] = useState(editing?.uuid ?? "")
  const [enabled, setEnabled] = useState(editing ? editing.enabled !== 0 : true)
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    try {
      const payload = { email, uuid, enabled }
      if (editing)
        await api(`/api/admin/users/${editing.id}`, {
          method: "PUT",
          body: payload,
        })
      else await api("/api/admin/users", { method: "POST", body: payload })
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
      size="sm"
      modalHeading={editing ? `编辑凭据 #${editing.id}` : "新建凭据"}
      primaryButtonText="保存"
      secondaryButtonText="取消"
      primaryButtonDisabled={busy}
      onRequestClose={() => onOpenChange(false)}
      onSecondarySubmit={() => onOpenChange(false)}
      onRequestSubmit={save}
    >
      <div className="hakimi-form">
        <TextInput
          id="user-email"
          labelText="备注"
          value={email}
          placeholder="我的手机"
          onChange={(e) => setEmail(e.target.value)}
        />
        <TextInput
          id="user-uuid"
          labelText="UUID（留空自动生成）"
          value={uuid}
          placeholder="自动生成"
          onChange={(e) => setUuid(e.target.value)}
        />
        <Toggle
          id="user-enabled"
          labelText="启用此凭据"
          labelA="停用"
          labelB="启用"
          toggled={enabled}
          onToggle={setEnabled}
        />
      </div>
    </Modal>
  )
}

export function UsersView() {
  const [users, setUsers] = useState<User[]>([])
  const [editing, setEditing] = useState<User | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  async function load() {
    try {
      setUsers(await api<User[]>("/api/admin/users"))
    } catch (err) {
      toast.error((err as Error).message)
    }
  }
  useEffect(() => {
    // 规则不允许 effect 直接同步调用含 setState 的函数，推迟到微任务
    void Promise.resolve().then(load)
  }, [])

  async function remove(u: User) {
    if (!window.confirm(`确认删除凭据「${u.email}」？使用它的订阅将失效。`))
      return
    try {
      await api(`/api/admin/users/${u.id}`, { method: "DELETE" })
      toast.success("已删除")
      load()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const enabledCount = useMemo(
    () => users.filter((u) => u.enabled !== 0).length,
    [users]
  )

  return (
    <>
      <PageHeader
        icon={Credentials}
        title="用户凭据"
        description="一份凭据 = 一个 UUID，trojan/SS 密码由它派生。按订阅或设备分开创建，丢失单独作废。"
        actions={
          <Button
            kind="primary"
            renderIcon={Add}
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            新建凭据
          </Button>
        }
      />

      <Tile className="hakimi-tile">
        <div className="hakimi-stats hakimi-stats--two">
          <div className="hakimi-stat-static">
            <span className="hakimi-stat__label">已启用</span>
            <span className="hakimi-stat__value">{enabledCount}</span>
          </div>
          <div className="hakimi-stat-static">
            <span className="hakimi-stat__label">总凭据</span>
            <span className="hakimi-stat__value">{users.length}</span>
          </div>
        </div>
      </Tile>

      {users.length === 0 ? (
        <Tile className="hakimi-empty-tile">
          <Credentials size={24} />
          <span>暂无凭据</span>
        </Tile>
      ) : (
        <div className="hakimi-cards">
          {users.map((u) => (
            <Tile key={u.id} className="hakimi-tile hakimi-card">
              <div className="hakimi-card__top">
                <div className="hakimi-inline">
                  <span className="hakimi-id">#{u.id}</span>
                  {u.enabled ? (
                    <Tag type="green" size="sm">
                      启用
                    </Tag>
                  ) : (
                    <Tag type="gray" size="sm">
                      停用
                    </Tag>
                  )}
                </div>
                <div className="hakimi-inline">
                  <Button
                    kind="ghost"
                    size="sm"
                    hasIconOnly
                    renderIcon={Edit}
                    iconDescription="编辑"
                    onClick={() => {
                      setEditing(u)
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
                    onClick={() => remove(u)}
                  />
                </div>
              </div>

              <h3 className="hakimi-card__title">
                {u.email || `凭据 #${u.id}`}
              </h3>

              <div className="hakimi-inset hakimi-code-row">
                <code className="hakimi-code">{u.uuid}</code>
                <Button
                  kind="ghost"
                  size="sm"
                  hasIconOnly
                  renderIcon={Copy}
                  iconDescription="复制 UUID"
                  onClick={() => copy(u.uuid)}
                />
              </div>
            </Tile>
          ))}
        </div>
      )}

      <UserDialog
        key={`${editing?.id ?? "new"}-${dialogOpen}`}
        editing={editing}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSaved={load}
      />
    </>
  )
}
