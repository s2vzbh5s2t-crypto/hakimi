import { useEffect, useState } from "react"
import {
  Button,
  Content,
  Header,
  HeaderGlobalAction,
  HeaderGlobalBar,
  HeaderMenuButton,
  HeaderName,
  Loading,
  SideNav,
  SideNavDivider,
  SideNavItems,
  SideNavLink,
} from "@carbon/react"
import {
  Credentials,
  Dashboard,
  Logout,
  MagicWand,
  Rss,
  ServerDns,
  Settings,
} from "@carbon/icons-react"
import type { CarbonIconType } from "@carbon/icons-react"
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
  icon: CarbonIconType
}[] = [
  { id: "overview", label: "总览", icon: Dashboard },
  { id: "servers", label: "节点", icon: ServerDns },
  { id: "users", label: "用户凭据", icon: Credentials },
  { id: "subs", label: "订阅", icon: Rss },
  { id: "settings", label: "设置", icon: Settings },
]

function Panel() {
  const [stage, setStage] = useState<Stage>("loading")
  const [configured, setConfigured] = useState(false)
  const [tab, setTab] = useState<TabId>("overview")
  // 桌面端（>= 66rem）侧栏常驻展开，移动端默认收起成抽屉
  const [navExpanded, setNavExpanded] = useState(
    () => window.innerWidth >= 1056
  )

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
    const onChange = (e: MediaQueryListEvent) => setNavExpanded(e.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  function logout() {
    api("/api/admin/logout", { method: "POST" }).catch(() => {})
    setStage("auth")
  }

  function navigate(next: TabId) {
    setTab(next)
    if (window.innerWidth < 1056) setNavExpanded(false)
  }

  if (stage === "loading") {
    return (
      <div className="hakimi-center-screen">
        <span className="hakimi-auth__logo">
          <MagicWand size={24} />
        </span>
        <Loading description="加载中" withOverlay={false} small />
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
      <Header aria-label="Hakimi">
        <HeaderMenuButton
          aria-label={navExpanded ? "关闭菜单" : "打开菜单"}
          className="hakimi-menu-toggle"
          isActive={navExpanded}
          isCollapsible
          onClick={() => setNavExpanded((v) => !v)}
        />
        <HeaderName
          href="#overview"
          prefix=""
          onClick={(e) => {
            e.preventDefault()
            navigate("overview")
          }}
        >
          Hakimi
        </HeaderName>
        <HeaderGlobalBar>
          <HeaderGlobalAction aria-label="退出登录" onClick={logout}>
            <Logout size={20} />
          </HeaderGlobalAction>
        </HeaderGlobalBar>
      </Header>

      <SideNav
        aria-label="主导航"
        expanded={navExpanded}
        onOverlayClick={() => setNavExpanded(false)}
      >
        <SideNavItems>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <SideNavLink
                key={item.id}
                href={`#${item.id}`}
                renderIcon={Icon}
                isActive={tab === item.id}
                onClick={(e) => {
                  e.preventDefault()
                  navigate(item.id)
                }}
              >
                {item.label}
              </SideNavLink>
            )
          })}
          <SideNavDivider />
        </SideNavItems>
        <div className="hakimi-sidenav__footer">
          <span>Cloudflare Workers + D1</span>
          <Button kind="ghost" size="sm" renderIcon={Logout} onClick={logout}>
            退出登录
          </Button>
        </div>
      </SideNav>

      <Content className="hakimi-content">
        <div className="hakimi-viewport" key={tab}>
          {tab === "overview" && (
            <OverviewView key="overview" onNavigate={navigate} />
          )}
          {tab === "servers" && <ServersView key="servers" />}
          {tab === "users" && <UsersView key="users" />}
          {tab === "subs" && <SubsView key="subs" />}
          {tab === "settings" && <SettingsView key="settings" />}
        </div>
      </Content>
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
