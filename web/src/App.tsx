import { useEffect, useState } from "react"
import {
  Avatar,
  Button,
  Menu,
  MenuDivider,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  SearchBox,
  Spinner,
  Tooltip,
} from "@fluentui/react-components"
import {
  HomeFilled,
  HomeRegular,
  NavigationRegular,
  PeopleFilled,
  PeopleRegular,
  RssFilled,
  RssRegular,
  ServerFilled,
  ServerRegular,
  SettingsFilled,
  SettingsRegular,
  SignOutRegular,
  WandRegular,
  WeatherMoonRegular,
  WeatherSunnyRegular,
} from "@fluentui/react-icons"
import type { FluentIcon } from "@fluentui/react-icons"
import { api } from "@/lib/api"
import { useThemeMode } from "@/lib/theme"
import { ToastHost } from "@/components/toast"
import { AuthView } from "@/views/auth"
import { OverviewView } from "@/views/overview"
import { ServersView } from "@/views/servers"
import { UsersView } from "@/views/users"
import { SubsView } from "@/views/subs"
import { SettingsView } from "@/views/settings"

type Stage = "loading" | "auth" | "main"
export type TabId = "overview" | "servers" | "users" | "subs" | "settings"

type NavItem = {
  id: TabId
  label: string
  icon: FluentIcon
  activeIcon: FluentIcon
  searchPlaceholder: string
}

const PRIMARY_NAV: NavItem[] = [
  {
    id: "overview",
    label: "主页",
    icon: HomeRegular,
    activeIcon: HomeFilled,
    searchPlaceholder: "搜索节点、协议或标签…",
  },
  {
    id: "servers",
    label: "节点",
    icon: ServerRegular,
    activeIcon: ServerFilled,
    searchPlaceholder: "搜索节点名称、地址或标签…",
  },
  {
    id: "users",
    label: "凭据",
    icon: PeopleRegular,
    activeIcon: PeopleFilled,
    searchPlaceholder: "搜索凭据备注或 UUID…",
  },
  {
    id: "subs",
    label: "订阅",
    icon: RssRegular,
    activeIcon: RssFilled,
    searchPlaceholder: "搜索订阅名称或筛选词…",
  },
]

const SETTINGS_NAV: NavItem = {
  id: "settings",
  label: "设置",
  icon: SettingsRegular,
  activeIcon: SettingsFilled,
  searchPlaceholder: "搜索设置项或节点…",
}

const ALL_NAV = [...PRIMARY_NAV, SETTINGS_NAV]

function Panel() {
  const [stage, setStage] = useState<Stage>("loading")
  const [configured, setConfigured] = useState(false)
  const [tab, setTab] = useState<TabId>("overview")
  const [searchQuery, setSearchQuery] = useState("")
  const [isDesktop, setIsDesktop] = useState(
    () => window.matchMedia("(min-width: 62.02rem)").matches
  )
  const [navExpanded, setNavExpanded] = useState(false)
  const { mode, toggleMode } = useThemeMode()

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
    const mq = window.matchMedia("(min-width: 62.02rem)")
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
    if (next !== tab) setSearchQuery("")
  }

  if (stage === "loading") {
    return (
      <div className="hakimi-center-screen">
        <span className="hakimi-auth__logo">
          <WandRegular />
        </span>
        <Spinner label="正在加载 Hakimi…" labelPosition="below" />
      </div>
    )
  }

  if (stage === "auth") {
    return (
      <AuthView configured={configured} onAuthed={() => setStage("main")} />
    )
  }

  const currentNav = ALL_NAV.find((n) => n.id === tab) ?? PRIMARY_NAV[0]
  const themeLabel = mode === "dark" ? "切换到浅色模式" : "切换到深色模式"

  return (
    <div className="store-shell">
      {/* Windows 11 Microsoft Store 左侧窄图标导航栏 */}
      <aside className="store-rail" aria-label="侧边导航">
        <Tooltip content="Hakimi 节点中枢" relationship="label" positioning="after">
          <button
            type="button"
            className="store-rail__brand"
            aria-label="返回主页"
            onClick={() => navigate("overview")}
          >
            <WandRegular />
          </button>
        </Tooltip>

        <nav className="store-rail__nav" aria-label="主导航">
          {PRIMARY_NAV.map((item) => {
            const isActive = tab === item.id
            const Icon = isActive ? item.activeIcon : item.icon
            return (
              <button
                key={item.id}
                type="button"
                className={`store-rail-btn${isActive ? " is-active" : ""}`}
                aria-current={isActive ? "page" : undefined}
                onClick={() => navigate(item.id)}
              >
                <Icon />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="store-rail__footer">
          <button
            type="button"
            className={`store-rail-btn${tab === "settings" ? " is-active" : ""}`}
            aria-current={tab === "settings" ? "page" : undefined}
            onClick={() => navigate("settings")}
          >
            {tab === "settings" ? (
              <SettingsFilled />
            ) : (
              <SettingsRegular />
            )}
            <span>{SETTINGS_NAV.label}</span>
          </button>
        </div>
      </aside>

      {/* 移动端抽屉 */}
      {navExpanded && (
        <div
          className="store-drawer-backdrop"
          onClick={() => setNavExpanded(false)}
        />
      )}
      <nav
        className={`store-drawer${navExpanded ? " is-open" : ""}`}
        aria-label="主导航"
        aria-hidden={!isDesktop && !navExpanded}
      >
        <div className="store-drawer__head">
          <span
            className="store-rail__brand"
            style={{ margin: 0, width: "2.25rem", height: "2.25rem" }}
          >
            <WandRegular />
          </span>
          <span>Hakimi</span>
        </div>

        {ALL_NAV.map((item) => {
          const isActive = tab === item.id
          const Icon = isActive ? item.activeIcon : item.icon
          return (
            <button
              key={item.id}
              type="button"
              className={`store-rail-btn${isActive ? " is-active" : ""}`}
              aria-current={isActive ? "page" : undefined}
              onClick={() => navigate(item.id)}
            >
              <Icon />
              <span>{item.label}</span>
            </button>
          )
        })}

        <div className="store-drawer__footer">
          <Button
            appearance="subtle"
            icon={
              mode === "dark" ? (
                <WeatherSunnyRegular />
              ) : (
                <WeatherMoonRegular />
              )
            }
            onClick={toggleMode}
            style={{ justifyContent: "flex-start" }}
          >
            {themeLabel}
          </Button>
          <Button
            appearance="subtle"
            icon={<SignOutRegular />}
            onClick={logout}
            style={{ justifyContent: "flex-start" }}
          >
            退出登录
          </Button>
        </div>
      </nav>

      {/* 右侧主内容列 */}
      <div className="store-main-col">
        <header className="store-topbar">
          <div className="store-topbar__left">
            {!isDesktop && (
              <Button
                appearance="subtle"
                className="store-menu-btn"
                icon={<NavigationRegular />}
                aria-label={navExpanded ? "关闭菜单" : "打开菜单"}
                onClick={() => setNavExpanded((v) => !v)}
              />
            )}
            <span className="store-topbar__title">Hakimi</span>
            <span className="store-topbar__crumb">/ {currentNav.label}</span>
          </div>

          <div className="store-topbar__search">
            <SearchBox
              className="store-searchbox"
              appearance="outline"
              size="medium"
              placeholder={currentNav.searchPlaceholder}
              value={searchQuery}
              onChange={(_e, data) => {
                setSearchQuery(data.value)
                if (
                  data.value.trim() &&
                  (tab === "overview" || tab === "settings")
                ) {
                  setTab("servers")
                }
              }}
            />
          </div>

          <div className="store-topbar__right">
            <Tooltip content={themeLabel} relationship="label">
              <Button
                appearance="subtle"
                shape="circular"
                icon={
                  mode === "dark" ? (
                    <WeatherSunnyRegular />
                  ) : (
                    <WeatherMoonRegular />
                  )
                }
                aria-label={themeLabel}
                onClick={toggleMode}
              />
            </Tooltip>

            <Menu positioning="below-end">
              <MenuTrigger disableButtonEnhancement>
                <Button
                  appearance="subtle"
                  shape="circular"
                  aria-label="账户菜单"
                  style={{ padding: 2, minWidth: "auto" }}
                >
                  <Avatar name="Admin" color="brand" size={28} />
                </Button>
              </MenuTrigger>
              <MenuPopover>
                <MenuList>
                  <MenuItem
                    icon={<SettingsRegular />}
                    onClick={() => navigate("settings")}
                  >
                    系统设置
                  </MenuItem>
                  <MenuItem
                    icon={
                      mode === "dark" ? (
                        <WeatherSunnyRegular />
                      ) : (
                        <WeatherMoonRegular />
                      )
                    }
                    onClick={toggleMode}
                  >
                    {themeLabel}
                  </MenuItem>
                  <MenuDivider />
                  <MenuItem icon={<SignOutRegular />} onClick={logout}>
                    退出登录
                  </MenuItem>
                </MenuList>
              </MenuPopover>
            </Menu>
          </div>
        </header>

        <main className="hakimi-content">
          <div className="hakimi-viewport" key={tab}>
            {tab === "overview" && (
              <OverviewView key="overview" onNavigate={navigate} />
            )}
            {tab === "servers" && (
              <ServersView key="servers" query={searchQuery} />
            )}
            {tab === "users" && <UsersView key="users" query={searchQuery} />}
            {tab === "subs" && <SubsView key="subs" query={searchQuery} />}
            {tab === "settings" && <SettingsView key="settings" />}
          </div>
        </main>
      </div>
    </div>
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
