import { useEffect, useState } from 'react';
import { ThemeProvider, useTheme } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { Button } from '@/components/ui/button';
import { KeyRound, LayoutGrid, LogOut, Moon, Rss, Server, Settings, Sparkles, Sun } from 'lucide-react';
import { cn } from 'cn';
import { api } from '@/lib/api';
import { AuthView } from '@/views/auth';
import { OverviewView } from '@/views/overview';
import { ServersView } from '@/views/servers';
import { UsersView } from '@/views/users';
import { SubsView } from '@/views/subs';
import { SettingsView } from '@/views/settings';

type Stage = 'loading' | 'auth' | 'main';
type TabId = 'overview' | 'servers' | 'users' | 'subs' | 'settings';

const NAV_ITEMS: { id: TabId; label: string; shortLabel: string; icon: typeof Server }[] = [
  { id: 'overview', label: '总览', shortLabel: '总览', icon: LayoutGrid },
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
      title={isDark ? '切换到浅色模式' : '切换到深色模式'}
      className={cn('cursor-pointer rounded-full text-muted-foreground hover:text-foreground', className)}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  );
}

function Panel() {
  const [stage, setStage] = useState<Stage>('loading');
  const [configured, setConfigured] = useState(false);
  const [tab, setTab] = useState<TabId>('overview');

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
    <div className="relative min-h-svh bg-surface">
      {/* Top Bento Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-outline-variant/35 bg-surface/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setTab('overview')}
            className="flex cursor-pointer items-center gap-2.5 text-left outline-none"
          >
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary-container text-on-primary-container shadow-xs">
              <Sparkles className="size-4" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-base font-bold tracking-tight">Hakimi</span>
              <span className="hidden text-xs text-muted-foreground sm:inline">节点中枢</span>
            </div>
          </button>

          {/* Desktop Segmented Pill Nav */}
          <nav
            className="hidden items-center gap-1 rounded-full border border-outline-variant/45 bg-surface-container-low p-1 shadow-xs md:flex"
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
                  className={cn(
                    'flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200',
                    active
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:bg-surface-container hover:text-foreground',
                  )}
                >
                  <Icon className="size-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Actions Pill */}
          <div className="flex items-center gap-1 rounded-full border border-outline-variant/45 bg-surface-container-low p-1">
            <ThemeToggleButton className="size-8" />
            <Button
              variant="ghost"
              size="icon"
              title="退出登录"
              className="size-8 cursor-pointer rounded-full text-muted-foreground hover:bg-error-container/60 hover:text-on-error-container"
              onClick={logout}
            >
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Bento Canvas */}
      <main className="mx-auto w-full max-w-7xl px-4 pt-5 pb-24 sm:px-6 sm:py-7 lg:px-8">
        {/* key 保证切回标签时重新拉取数据 */}
        {tab === 'overview' && <OverviewView key="overview" onNavigate={setTab} />}
        {tab === 'servers' && <ServersView key="servers" />}
        {tab === 'users' && <UsersView key="users" />}
        {tab === 'subs' && <SubsView key="subs" />}
        {tab === 'settings' && <SettingsView key="settings" />}
      </main>

      {/* Mobile Floating Bottom Navigation */}
      <nav
        className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-full border border-outline-variant/50 bg-surface-container-low/95 p-1.5 shadow-lg backdrop-blur-xl md:hidden"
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
              className={cn(
                'flex flex-1 cursor-pointer flex-col items-center gap-0.5 rounded-full py-1.5 text-[11px] transition-all',
                active
                  ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                  : 'text-muted-foreground font-medium',
              )}
            >
              <Icon className="size-4" />
              <span>{item.shortLabel}</span>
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
