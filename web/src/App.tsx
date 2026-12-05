import { useEffect, useState } from 'react';
import { ThemeProvider, useTheme } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { Button } from '@/components/ui/button';
import { KeyRound, LogOut, Moon, Rss, Server, Settings, Sparkles, Sun } from 'lucide-react';
import { cn } from 'cn';
import { api } from '@/lib/api';
import { AuthView } from '@/views/auth';
import { ServersView } from '@/views/servers';
import { UsersView } from '@/views/users';
import { SubsView } from '@/views/subs';
import { SettingsView } from '@/views/settings';

type Stage = 'loading' | 'auth' | 'main';
type TabId = 'servers' | 'users' | 'subs' | 'settings';

const NAV_ITEMS: { id: TabId; label: string; shortLabel: string; icon: typeof Server }[] = [
  { id: 'servers', label: '节点', shortLabel: '节点', icon: Server },
  { id: 'users', label: '用户凭据', shortLabel: '凭据', icon: KeyRound },
  { id: 'subs', label: '订阅', shortLabel: '订阅', icon: Rss },
  { id: 'settings', label: '设置', shortLabel: '设置', icon: Settings },
];

function ThemeToggleButton({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <Button
      variant="ghost"
      size="icon"
      title={isDark ? '切换到浅色模式 (快捷键 D)' : '切换到深色模式 (快捷键 D)'}
      className={cn('cursor-pointer text-muted-foreground hover:text-foreground', className)}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      {isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </Button>
  );
}

function Panel() {
  const [stage, setStage] = useState<Stage>('loading');
  const [configured, setConfigured] = useState(false);
  const [tab, setTab] = useState<TabId>('servers');

  useEffect(() => {
    api<{ configured: boolean; authed: boolean }>('/api/admin/me')
      .then((me) => {
        setConfigured(me.configured);
        setStage(me.authed ? 'main' : 'auth');
      })
      .catch(() => setStage('auth'));
  }, []);

  useEffect(() => {
    const onLogout = () => setStage('auth');
    window.addEventListener('hakimi:logout', onLogout);
    return () => window.removeEventListener('hakimi:logout', onLogout);
  }, []);

  function logout() {
    api('/api/admin/logout', { method: 'POST' }).catch(() => {});
    setStage('auth');
  }

  if (stage === 'loading') {
    return (
      <div className="flex min-h-svh items-center justify-center bg-surface">
        <div className="flex size-14 animate-pulse items-center justify-center rounded-2xl bg-primary-container text-on-primary-container">
          <Sparkles className="size-6" />
        </div>
      </div>
    );
  }

  if (stage === 'auth') {
    return <AuthView configured={configured} onAuthed={() => setStage('main')} />;
  }

  return (
    <div className="flex min-h-svh flex-col bg-surface md:flex-row">
      {/* Desktop M3 Navigation Rail */}
      <aside className="sticky top-0 z-40 hidden h-svh w-24 shrink-0 flex-col items-center justify-between border-r border-outline-variant/40 bg-surface-container-low py-5 md:flex">
        <div className="flex flex-col items-center gap-6">
          <div
            className="flex size-12 items-center justify-center rounded-2xl bg-primary-container text-on-primary-container shadow-xs"
            title="Hakimi · 节点中枢"
          >
            <Sparkles className="size-5" />
          </div>

          <nav className="flex flex-col items-center gap-2.5" aria-label="主导航">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className="group flex w-20 cursor-pointer flex-col items-center gap-1 rounded-2xl py-1 outline-none"
                >
                  <span
                    className={cn(
                      'flex h-8 w-14 items-center justify-center rounded-full transition-all duration-200 ease-[var(--ease-spring)]',
                      active
                        ? 'bg-secondary-container text-on-secondary-container shadow-xs'
                        : 'text-muted-foreground group-hover:bg-surface-container-high group-hover:text-foreground group-active:scale-95',
                    )}
                  >
                    <Icon className="size-[19px]" />
                  </span>
                  <span
                    className={cn(
                      'text-[11px] leading-tight transition-colors',
                      active ? 'font-semibold text-foreground' : 'font-medium text-muted-foreground',
                    )}
                  >
                    {item.shortLabel}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2">
          <ThemeToggleButton />
          <Button
            variant="ghost"
            size="icon"
            title="退出登录"
            className="cursor-pointer text-muted-foreground hover:bg-error-container/60 hover:text-on-error-container"
            onClick={logout}
          >
            <LogOut className="size-5" />
          </Button>
        </div>
      </aside>

      {/* Mobile Top App Bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-outline-variant/40 bg-surface-container-low/90 px-4 py-3 backdrop-blur-md md:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary-container text-on-primary-container">
            <Sparkles className="size-4" />
          </div>
          <div className="text-base font-semibold tracking-tight">
            Hakimi <span className="font-normal text-muted-foreground">· 节点中枢</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggleButton className="size-9" />
          <Button
            variant="ghost"
            size="icon-sm"
            title="退出"
            className="cursor-pointer text-muted-foreground hover:text-destructive"
            onClick={logout}
          >
            <LogOut className="size-4" />
          </Button>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-8 sm:py-8">
        {/* key 保证切回标签时重新拉取数据 */}
        {tab === 'servers' && <ServersView key="servers" />}
        {tab === 'users' && <UsersView key="users" />}
        {tab === 'subs' && <SubsView key="subs" />}
        {tab === 'settings' && <SettingsView key="settings" />}
      </main>

      {/* Mobile Bottom M3 Navigation Bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-outline-variant/40 bg-surface-container-low/95 px-2 py-2 backdrop-blur-md md:hidden"
        aria-label="主导航"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="flex flex-1 cursor-pointer flex-col items-center gap-1 py-0.5 outline-none"
            >
              <span
                className={cn(
                  'flex h-7 w-14 items-center justify-center rounded-full transition-all duration-200 ease-[var(--ease-spring)]',
                  active
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'text-muted-foreground active:scale-95',
                )}
              >
                <Icon className="size-[18px]" />
              </span>
              <span
                className={cn(
                  'text-[11px] leading-tight',
                  active ? 'font-semibold text-foreground' : 'font-medium text-muted-foreground',
                )}
              >
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider defaultTheme="dark">
      <Panel />
      <Toaster position="bottom-center" />
    </ThemeProvider>
  );
}

export default App;
