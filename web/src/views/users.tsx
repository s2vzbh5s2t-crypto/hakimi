import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Copy, KeyRound, Pencil, Plus, Trash2 } from 'lucide-react';
import { api, type User } from '@/lib/api';

function copy(text: string) {
  navigator.clipboard.writeText(text).then(() => toast.success('已复制'));
}

function UserDialog({
  editing,
  open,
  onOpenChange,
  onSaved,
}: {
  editing: User | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSaved: () => void;
}) {
  const [email, setEmail] = useState(editing?.email ?? '');
  const [uuid, setUuid] = useState(editing?.uuid ?? '');
  const [enabled, setEnabled] = useState(editing ? editing.enabled !== 0 : true);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const payload = { email, uuid, enabled };
      if (editing) await api(`/api/admin/users/${editing.id}`, { method: 'PUT', body: payload });
      else await api('/api/admin/users', { method: 'POST', body: payload });
      toast.success('已保存');
      onOpenChange(false);
      onSaved();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? `编辑凭据 #${editing.id}` : '新建凭据'}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>备注</Label>
            <Input value={email} placeholder="我的手机" onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label>UUID（留空自动生成）</Label>
            <Input value={uuid} placeholder="自动生成" onChange={(e) => setUuid(e.target.value)} />
          </div>
          <label className="flex items-center justify-between rounded-2xl bg-surface-container px-4 py-3 text-sm font-medium">
            <span>启用此凭据</span>
            <Switch checked={enabled} onCheckedChange={setEnabled} />
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" className="cursor-pointer" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button className="cursor-pointer" disabled={busy} onClick={save}>
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function UsersView() {
  const [users, setUsers] = useState<User[]>([]);
  const [editing, setEditing] = useState<User | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  async function load() {
    try {
      setUsers(await api<User[]>('/api/admin/users'));
    } catch (err) {
      toast.error((err as Error).message);
    }
  }
  useEffect(() => {
    load();
  }, []);

  async function remove(u: User) {
    if (!window.confirm(`确认删除凭据「${u.email}」？使用它的订阅将失效。`)) return;
    try {
      await api(`/api/admin/users/${u.id}`, { method: 'DELETE' });
      toast.success('已删除');
      load();
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-container text-on-primary-container">
            <KeyRound className="size-5" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">用户凭据</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              一份凭据 = 一个 UUID，trojan/SS 密码由它派生。按订阅或设备分开创建，丢失单独作废。
            </p>
          </div>
        </div>
        <Button
          size="lg"
          className="cursor-pointer shadow-sm"
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus /> 新建凭据
        </Button>
      </div>

      <div className="overflow-hidden rounded-[24px] bg-surface-container-low ring-1 ring-outline-variant/45">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-14">ID</TableHead>
              <TableHead>备注</TableHead>
              <TableHead>UUID</TableHead>
              <TableHead>状态</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                  暂无凭据
                </TableCell>
              </TableRow>
            )}
            {users.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">{u.id}</TableCell>
                <TableCell className="font-medium">{u.email}</TableCell>
                <TableCell>
                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-surface-container px-2.5 py-1">
                    <code className="font-mono text-xs text-foreground/85">{u.uuid}</code>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      title="复制 UUID"
                      className="cursor-pointer"
                      onClick={() => copy(u.uuid)}
                    >
                      <Copy />
                    </Button>
                  </div>
                </TableCell>
                <TableCell>
                  {u.enabled ? (
                    <Badge variant="tertiary">启用</Badge>
                  ) : (
                    <Badge variant="secondary">停用</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="编辑"
                      className="cursor-pointer"
                      onClick={() => {
                        setEditing(u);
                        setDialogOpen(true);
                      }}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="删除"
                      className="cursor-pointer text-destructive hover:bg-error-container/60 hover:text-on-error-container"
                      onClick={() => remove(u)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <UserDialog
        key={editing?.id ?? 'new'}
        editing={editing}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSaved={load}
      />
    </div>
  );
}
