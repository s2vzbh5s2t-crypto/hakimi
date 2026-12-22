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
  Switch,
} from "@fluentui/react-components"
import {
  AddRegular,
  CopyRegular,
  DeleteRegular,
  EditRegular,
  PeopleRegular,
} from "@fluentui/react-icons"
import { toast } from "@/components/toast"
import { api, type User } from "@/lib/api"
import { PageHeader } from "@/components/page-header"
import { IconButton } from "@/components/icon-button"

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
    <Dialog open={open} onOpenChange={(_e, data) => onOpenChange(data.open)}>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>
            {editing ? `编辑凭据 #${editing.id}` : "新建凭据"}
          </DialogTitle>
          <DialogContent>
            <div className="hakimi-form">
              <Field label="备注">
                <Input
                  value={email}
                  placeholder="我的手机"
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              <Field label="UUID（留空自动生成）">
                <Input
                  value={uuid}
                  placeholder="自动生成"
                  onChange={(e) => setUuid(e.target.value)}
                />
              </Field>
              <Switch
                label="启用此凭据"
                checked={enabled}
                onChange={(_e, data) => setEnabled(data.checked)}
              />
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
        icon={PeopleRegular}
        title="用户凭据"
        description="一份凭据 = 一个 UUID，trojan/SS 密码由它派生。按订阅或设备分开创建，丢失单独作废。"
        actions={
          <Button
            appearance="primary"
            icon={<AddRegular />}
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            新建凭据
          </Button>
        }
      />

      <Card className="hakimi-tile">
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
      </Card>

      {users.length === 0 ? (
        <Card className="hakimi-empty-tile">
          <PeopleRegular />
          <span>暂无凭据</span>
        </Card>
      ) : (
        <div className="hakimi-cards">
          {users.map((u) => (
            <Card key={u.id} className="hakimi-tile">
              <div className="hakimi-card__top">
                <div className="hakimi-inline">
                  <span className="hakimi-id">#{u.id}</span>
                  {u.enabled ? (
                    <Badge appearance="tint" color="success">
                      启用
                    </Badge>
                  ) : (
                    <Badge appearance="tint" color="subtle">
                      停用
                    </Badge>
                  )}
                </div>
                <div className="hakimi-inline">
                  <IconButton
                    icon={EditRegular}
                    label="编辑"
                    onClick={() => {
                      setEditing(u)
                      setDialogOpen(true)
                    }}
                  />
                  <IconButton
                    icon={DeleteRegular}
                    label="删除"
                    danger
                    onClick={() => remove(u)}
                  />
                </div>
              </div>

              <h3 className="hakimi-card__title">
                {u.email || `凭据 #${u.id}`}
              </h3>

              <div className="hakimi-inset hakimi-code-row">
                <code className="hakimi-code">{u.uuid}</code>
                <IconButton
                  icon={CopyRegular}
                  label="复制 UUID"
                  onClick={() => copy(u.uuid)}
                />
              </div>
            </Card>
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
