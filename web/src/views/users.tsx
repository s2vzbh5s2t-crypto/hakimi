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
import { Switch } from "@/components/ui/switch"
import { Copy, KeyRound, Pencil, Plus, Trash2 } from "lucide-react"
import { api, type User } from "@/lib/api"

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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editing ? `编辑凭据 #${editing.id}` : "新建凭据"}
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>备注</Label>
            <Input
              value={email}
              placeholder="我的手机"
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label>UUID（留空自动生成）</Label>
            <Input
              value={uuid}
              placeholder="自动生成"
              onChange={(e) => setUuid(e.target.value)}
            />
          </div>
          <label className="flex cursor-pointer items-center justify-between rounded-base border-2 border-border bg-background px-4 py-3 text-sm font-base">
            <span>启用此凭据</span>
            <Switch checked={enabled} onCheckedChange={setEnabled} />
          </label>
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
    <div className="flex flex-col gap-4">
      {/* Header row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="nb-card flex flex-wrap items-center justify-between gap-4 p-5 lg:col-span-8">
          <div className="flex items-start gap-3.5">
            <span className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-base border-2 border-border bg-main text-main-foreground shadow-shadow">
              <KeyRound className="size-5" />
            </span>
            <div>
              <h2 className="font-heading text-xl tracking-tight">用户凭据</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                一份凭据 = 一个 UUID，trojan/SS
                密码由它派生。按订阅或设备分开创建，丢失单独作废。
              </p>
            </div>
          </div>
          <Button
            size="lg"
            className="cursor-pointer"
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            <Plus /> 新建凭据
          </Button>
        </div>

        <div className="nb-card grid grid-cols-2 gap-3 p-5 lg:col-span-4">
          <div className="nb-inset flex flex-col justify-center px-4 py-2.5">
            <span className="text-xs text-muted-foreground">已启用</span>
            <span className="font-heading text-2xl tracking-tight text-foreground tabular-nums">
              {enabledCount}
            </span>
          </div>
          <div className="nb-inset flex flex-col justify-center px-4 py-2.5">
            <span className="text-xs text-muted-foreground">总凭据</span>
            <span className="font-heading text-2xl tracking-tight tabular-nums">
              {users.length}
            </span>
          </div>
        </div>
      </div>

      {/* Credential cards */}
      {users.length === 0 ? (
        <div className="nb-card flex flex-col items-center justify-center gap-3 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-base border-2 border-border bg-background">
            <KeyRound className="size-5 text-muted-foreground" />
          </span>
          <div className="text-sm text-muted-foreground">暂无凭据</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {users.map((u) => (
            <div
              key={u.id}
              className="nb-card nb-card-interactive flex flex-col justify-between gap-4 p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-base border-2 border-border bg-background px-2 py-0.5 font-mono text-xs font-base text-foreground tabular-nums">
                    #{u.id}
                  </span>
                  {u.enabled ? (
                    <Badge variant="tertiary">启用</Badge>
                  ) : (
                    <Badge variant="secondary">停用</Badge>
                  )}
                </div>
                <div className="inline-flex items-center gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    title="编辑"
                    className="cursor-pointer"
                    onClick={() => {
                      setEditing(u)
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
                    onClick={() => remove(u)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>

              <div className="truncate font-heading text-base tracking-tight">
                {u.email || `凭据 #${u.id}`}
              </div>

              <div className="nb-inset flex items-center justify-between gap-2 px-3.5 py-2.5">
                <code className="truncate font-mono text-xs text-foreground">
                  {u.uuid}
                </code>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  title="复制 UUID"
                  className="shrink-0 cursor-pointer"
                  onClick={() => copy(u.uuid)}
                >
                  <Copy />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <UserDialog
        key={editing?.id ?? "new"}
        editing={editing}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSaved={load}
      />
    </div>
  )
}
