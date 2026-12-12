import { useEffect, useState } from "react"
import { Toaster } from "@/components/ui/sonner"
import { Button } from "@/components/ui/button"
import {
  KeyRound,
  LayoutGrid,
  LogOut,
  Menu,
  Rss,
  Server,
  Settings,
  Sparkles,
  X,
} from "lucide-react"
import { cn } from "cn"
import { AnimatePresence, motion } from "motion/react"
import { api } from "@/lib/api"
import { AuthView } from "@/views/auth"
import { OverviewView } from "@/views/overview"
import { ServersView } from "@/views/servers"
import { UsersView } from "@/views/users"
import { SubsView } from "@/views/subs"
import { SettingsView } from "@/views/settings"

type Stage = "loading" | "auth" | "main"
type TabId = "overview" | "servers" | "users" | "subs" | "settings"

const NAV_ITEMS: {
  id: TabId
  label: string
  shortLabel: string
  icon: typeof Server
}[] = [
  { id: "overview", label: "总览", shortLabel: "总览", icon: LayoutGrid },
  { id: "servers", label: "节点", shortLabel: "节点", icon: Server },
  { id: "users", label: "用户凭据", shortLabel: "凭据", icon: KeyRound },
  { id: "subs", label: "订阅", shortLabel: "订阅", icon: Rss },
  { id: "settings", label: "设置", shortLabel: "设置", icon: Settings },
]

function SidebarNav({
  tab,
  onNavigate,
  onLogout,
}: {
  tab: TabId
  onNavigate: (tab: TabId) => void
  onLogout: () => void
}) {
  return (
    <div className="flex h-full flex-col gap-4 p-3">
      {/* Brand */}
      <div className="flex items-center gap-2.5 px-1.5 pt-1.5 pb-2">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-base border-2 border-border bg-main text-main-foreground shadow-shadow">
          <Sparkles className="size-4" />
        </div>
        <div className="flex flex-col leading-tight">
          <span className="font-heading text-base tracking-tight">Hakimi</span>
          <span className="text-[11px] text-muted-foreground">节点中枢</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex flex-col gap-1.5" aria-label="主导航">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={cn(
                "flex cursor-pointer items-center gap-2.5 rounded-base border-2 px-3 py-2.5 text-sm font-base transition-all duration-100 outline-none",
                active
                  ? "border-border bg-main text-main-foreground shadow-shadow"
                  : "border-transparent text-foreground hover:border-border hover:bg-background"
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="mt-auto flex flex-col gap-1.5 border-t-2 border-border pt-3">
        <div className="px-1.5 font-heading text-[11px] tracking-widest text-muted-foreground uppercase">
          Cloudflare Workers + D1
        </div>
        <Button
          variant="ghost"
          className="w-full justify-start px-3 py-2.5 text-sm"
          onClick={onLogout}
        >
          <LogOut className="size-4" /> 退出登录
        </Button>
      </div>
    </div>
  )
}

function Panel() {
  const [stage, setStage] = useState<Stage>("loading")
  const [configured, setConfigured] = useState(false)
  const [tab, setTab] = useState<TabId>("overview")
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    api<{ configured: boolean; authed: boolean }>("/api/admin/me")
      .then((me) => {
        setConfigured(me.configured)
        setStage(me.authed ? "main" : "auth")
      })
      .catch(() => setStage("auth"))
  }, [])

  useEffect(() => {
    const onLogout = () => setStage("auth")
    window.addEventListener("hakimi:logout", onLogout)
    return () => window.removeEventListener("hakimi:logout", onLogout)
  }, [])

  function logout() {
    api("/api/admin/logout", { method: "POST" }).catch(() => {})
    setStage("auth")
  }

  function navigate(next: TabId) {
    setTab(next)
    setMenuOpen(false)
  }

  if (stage === "loading") {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background">
        <div className="flex size-16 animate-pulse items-center justify-center rounded-base border-2 border-border bg-main text-main-foreground shadow-shadow">
          <Sparkles className="size-7" />
        </div>
      </div>
    )
  }

  if (stage === "auth") {
    return (
      <AuthView configured={configured} onAuthed={() => setStage("main")} />
    )
  }

  return (
    <div className="relative min-h-svh bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 border-r-2 border-border bg-secondary-background lg:block">
        <SidebarNav tab={tab} onNavigate={navigate} onLogout={logout} />
      </aside>

      {/* Mobile drawer */}
      {menuOpen && (
        <button
          type="button"
          aria-label="关闭菜单"
          className="fixed inset-0 z-40 cursor-pointer bg-black/50 lg:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 border-r-2 border-border bg-secondary-background transition-transform duration-200 ease-[var(--ease-emphasized)] lg:hidden",
          menuOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <button
          type="button"
          title="关闭菜单"
          className="absolute top-3 right-3 z-10 flex size-8 cursor-pointer items-center justify-center rounded-base border-2 border-border bg-secondary-background hover:bg-background"
          onClick={() => setMenuOpen(false)}
        >
          <X className="size-4" />
        </button>
        <SidebarNav tab={tab} onNavigate={navigate} onLogout={logout} />
      </aside>

      {/* Content */}
      <div className="lg:pl-60">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b-2 border-border bg-secondary-background px-4 py-2.5 lg:hidden">
          <button
            type="button"
            className="flex cursor-pointer items-center gap-2"
            onClick={() => setTab("overview")}
          >
            <span className="flex size-8 items-center justify-center rounded-base border-2 border-border bg-main text-main-foreground shadow-shadow">
              <Sparkles className="size-4" />
            </span>
            <span className="font-heading text-sm tracking-tight">Hakimi</span>
          </button>
          <button
            type="button"
            title="打开菜单"
            className="flex size-9 cursor-pointer items-center justify-center rounded-base border-2 border-border bg-secondary-background shadow-shadow hover:translate-x-boxShadowX hover:translate-y-boxShadowY hover:shadow-none"
            onClick={() => setMenuOpen(true)}
          >
            <Menu className="size-4" />
          </button>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 pt-5 pb-10 sm:px-6 sm:pt-7 lg:px-8">
          {/* key 保证切回标签时重新拉取数据；mode=wait 让旧视图退场后再进场 */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 14 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: {
                  type: "spring",
                  stiffness: 520,
                  damping: 40,
                  mass: 0.7,
                },
              }}
              exit={{
                opacity: 0,
                y: -10,
                transition: { duration: 0.12, ease: "easeIn" },
              }}
            >
              {tab === "overview" && (
                <OverviewView key="overview" onNavigate={navigate} />
              )}
              {tab === "servers" && <ServersView key="servers" />}
              {tab === "users" && <UsersView key="users" />}
              {tab === "subs" && <SubsView key="subs" />}
              {tab === "settings" && <SettingsView key="settings" />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

export function App() {
  return (
    <>
      <Panel />
      <Toaster position="bottom-center" richColors />
    </>
  )
}

export default App
