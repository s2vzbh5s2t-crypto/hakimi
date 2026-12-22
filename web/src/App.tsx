import { useEffect, useState } from "react"
import { Button, Spinner, Tooltip } from "@fluentui/react-components"
import {
  DashboardRegular,
  NavigationRegular,
  PeopleRegular,
  RssRegular,
  ServerRegular,
  SettingsRegular,
  SignOutRegular,
  WandRegular,
} from "@fluentui/react-icons"
import type { FluentIcon } from "@fluentui/react-icons"
import { api } from "@/lib/api"
import { ToastHost } from "@/components/toast"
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
  icon: FluentIcon
}[] = [
  { id: "overview", label: "总览", icon: DashboardRegular },
  { id: "servers", label: "节点", icon: ServerRegular },
  { id: "users", label: "用户凭据", icon: PeopleRegular },
  { id: "subs", label: "订阅", icon: RssRegular },
  { id: "settings", label: "设置", icon: SettingsRegular },
]

function Panel() {
  const [stage, setStage] = useState<Stage>("loading")
  const [configured, setConfigured] = useState(false)
  const [tab, setTab] = useState<TabId>("overview")
  // 桌面端使用顶部横向导航；移动端使用抽屉式导航
  const [isDesktop, setIsDesktop] = useState(
    () => window.matchMedia("(min-width: 66rem)").matches
  )
  const [navExpanded, setNavExpanded] = useState(false)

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

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 66rem)")
    const onChange = (e: MediaQueryListEvent) => {
      setIsDesktop(e.matches)
      if (e.matches) setNavExpanded(false)
    }
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  function logout() {
    api("/api/admin/logout", { method: "POST" }).catch(() => {})
    setStage("auth")
  }

  function navigate(next: TabId) {
    setTab(next)
    setNavExpanded(false)
  }

  if (stage === "loading") {
    return (
      <div className="hakimi-center-screen">
        <span className="hakimi-auth__logo">
          <WandRegular />
        </span>
        <Spinner label="加载中" labelPosition="below" />
      </div>
    )
  }

  if (stage === "auth") {
    return (
      <AuthView configured={configured} onAuthed={() => setStage("main")} />
    )
  }

  return (
    <>
      <header className="hakimi-shell-header">
        {!isDesktop && (
          <Button
            appearance="subtle"
            className="hakimi-menu-btn"
            icon={<NavigationRegular />}
            aria-label={navExpanded ? "关闭菜单" : "打开菜单"}
            onClick={() => setNavExpanded((v) => !v)}
          />
        )}
        <button
          type="button"
          className="hakimi-brand"
          onClick={() => navigate("overview")}
        >
          <span className="hakimi-brand__mark">
            <WandRegular />
          </span>
          <span>Hakimi 中枢</span>
        </button>
        <nav className="hakimi-nav" aria-label="主导航">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                className={`hakimi-nav-link${tab === item.id ? " is-active" : ""}`}
                aria-current={tab === item.id ? "page" : undefined}
                onClick={() => navigate(item.id)}
              >
                <Icon />
                {item.label}
              </button>
            )
          })}
        </nav>
        <div className="hakimi-header-actions">
          <Tooltip content="退出登录" relationship="description">
            <Button
              appearance="subtle"
              icon={<SignOutRegular />}
              aria-label="退出登录"
              onClick={logout}
            />
          </Tooltip>
        </div>
      </header>

      {navExpanded && (
        <div
          className="hakimi-drawer-backdrop"
          onClick={() => setNavExpanded(false)}
        />
      )}
      <nav
        className={`hakimi-drawer${navExpanded ? " is-open" : ""}`}
        aria-label="主导航"
        aria-hidden={!isDesktop && !navExpanded}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              className={`hakimi-nav-link${tab === item.id ? " is-active" : ""}`}
              aria-current={tab === item.id ? "page" : undefined}
              onClick={() => navigate(item.id)}
            >
              <Icon />
              {item.label}
            </button>
          )
        })}
        <div className="hakimi-drawer__footer">
          <span>Cloudflare Workers + D1</span>
          <Button
            appearance="subtle"
            icon={<SignOutRegular />}
            onClick={logout}
          >
            退出登录
          </Button>
        </div>
      </nav>

      <main className="hakimi-content">
        <div className="hakimi-viewport" key={tab}>
          {tab === "overview" && (
            <OverviewView key="overview" onNavigate={navigate} />
          )}
          {tab === "servers" && <ServersView key="servers" />}
          {tab === "users" && <UsersView key="users" />}
          {tab === "subs" && <SubsView key="subs" />}
          {tab === "settings" && <SettingsView key="settings" />}
        </div>
      </main>
    </>
  )
}

export function App() {
  return (
    <>
      <Panel />
      <ToastHost />
    </>
  )
}

export default App
