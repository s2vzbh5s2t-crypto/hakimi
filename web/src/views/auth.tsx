import { useState } from 'react';
import { toast } from 'sonner';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';

export function AuthView({ configured, onAuthed }: { configured: boolean; onAuthed: () => void }) {
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (!configured) {
        if (password.length < 8) throw new Error('密码至少 8 位');
        if (password !== password2) throw new Error('两次密码不一致');
        await api('/api/admin/setup', { method: 'POST', body: { password } });
      }
      await api('/api/admin/login', { method: 'POST', body: { password } });
      onAuthed();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-svh items-center justify-center overflow-hidden bg-surface p-6">
      {/* Subtle M3 Expressive ambient tonal backdrop */}
      <div className="pointer-events-none absolute -top-32 left-1/2 size-96 -translate-x-1/2 rounded-full bg-primary-container/35 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 right-1/4 size-80 rounded-full bg-tertiary-container/30 blur-3xl" />

      <Card className="relative w-full max-w-sm rounded-[28px] bg-surface-container-low p-2 shadow-xl ring-1 ring-outline-variant/50">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-14 items-center justify-center rounded-2xl bg-primary-container text-on-primary-container shadow-xs">
            <Sparkles className="size-6" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">Hakimi</CardTitle>
          <CardDescription>单人节点中枢</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="flex flex-col gap-4">
            {!configured && (
              <>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="p1">设置管理密码（至少 8 位）</Label>
                  <Input
                    id="p1"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoFocus
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="p2">确认密码</Label>
                  <Input
                    id="p2"
                    type="password"
                    value={password2}
                    onChange={(e) => setPassword2(e.target.value)}
                  />
                </div>
              </>
            )}
            {configured && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="p">管理密码</Label>
                <Input
                  id="p"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoFocus
                />
              </div>
            )}
            <Button type="submit" size="lg" disabled={busy} className="mt-1 w-full cursor-pointer">
              {configured ? '登录' : '创建并登录'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
