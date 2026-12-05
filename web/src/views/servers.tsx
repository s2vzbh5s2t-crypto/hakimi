import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Copy, Pencil, Plus, Server as ServerIcon, Trash2 } from 'lucide-react';
import { api, type Server } from '@/lib/api';
import { ServerDialog } from '@/components/server-dialog';

function protoBadgeVariant(type: string): 'default' | 'secondary' | 'tertiary' {
  if (type === 'vless' || type === 'tuic') return 'default';
  if (type === 'hysteria' || type === 'trojan') return 'tertiary';
  return 'secondary';
}

export function ServersView() {
  const [servers, setServers] = useState<Server[]>([]);
  const [editing, setEditing] = useState<Server | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  async function load() {
    try {
      setServers(await api<Server[]>('/api/admin/servers'));
    } catch (err) {
      toast.error((err as Error).message);
    }
  }
  useEffect(() => {
    load();
  }, []);

  async function remove(s: Server) {
    if (!window.confirm(`确认删除节点「${s.name}」？`)) return;
    try {
      await api(`/api/admin/servers/${s.id}`, { method: 'DELETE' });
      toast.success('已删除');
      load();
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  async function duplicate(s: Server) {
    try {
      await api(`/api/admin/servers/${s.id}/duplicate`, { method: 'POST' });
      toast.success('已复制为「' + s.name + ' 副本」');
      load();
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-primary-container text-on-primary-container">
            <ServerIcon className="size-5" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">节点</h2>
            <p className="text-sm text-muted-foreground">管理代理节点与协议传输配置</p>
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
          <Plus /> 新建节点
        </Button>
      </div>

      <div className="overflow-hidden rounded-[24px] bg-surface-container-low ring-1 ring-outline-variant/45">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-14">ID</TableHead>
              <TableHead>名称</TableHead>
              <TableHead>类型</TableHead>
              <TableHead>地址</TableHead>
              <TableHead>端口</TableHead>
              <TableHead>服务端口</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {servers.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  暂无节点，点右上角新建
                </TableCell>
              </TableRow>
            )}
            {servers.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">{s.id}</TableCell>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell>
                  <Badge variant={protoBadgeVariant(s.type)}>{s.type}</Badge>
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{s.host}</TableCell>
                <TableCell className="font-mono text-xs tabular-nums">{s.port}</TableCell>
                <TableCell className="font-mono text-xs tabular-nums">{s.server_port}</TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="复制此节点"
                      className="cursor-pointer"
                      onClick={() => duplicate(s)}
                    >
                      <Copy />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="编辑"
                      className="cursor-pointer"
                      onClick={() => {
                        setEditing(s);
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
                      onClick={() => remove(s)}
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

      <ServerDialog
        key={editing?.id ?? 'new'}
        editing={editing}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSaved={load}
      />
    </div>
  );
}
