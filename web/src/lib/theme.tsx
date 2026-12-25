import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import {
  FluentProvider,
  createDarkTheme,
  createLightTheme,
  type BrandVariants,
  type Theme,
} from "@fluentui/react-components"

export type ThemeMode = "light" | "dark"

/** Windows 11 / Microsoft Store Fluent 2 品牌蓝阶 */
const storeBrand: BrandVariants = {
  10: "#001b36",
  20: "#002b54",
  30: "#003970",
  40: "#00478a",
  50: "#0055a5",
  60: "#0063bf",
  70: "#0067c0",
  80: "#0078d4",
  90: "#1a86d9",
  100: "#3595df",
  110: "#4da3e4",
  120: "#67b2ea",
  130: "#82c1ef",
  140: "#9ed0f4",
  150: "#bce0f8",
  160: "#dceefc",
}

const FONT_BASE =
  '"Segoe UI Variable Text", "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif'

const FONT_DISPLAY =
  '"Segoe UI Variable Display", "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif'

export const lightTheme: Theme = {
  ...createLightTheme(storeBrand),
  fontFamilyBase: FONT_BASE,
  colorNeutralBackground1: "#ffffff",
  colorNeutralBackground2: "#fbfbfb",
  colorNeutralBackground3: "#f3f3f3",
  colorNeutralBackground4: "#ededed",
  colorNeutralStroke1: "rgba(0, 0, 0, 0.14)",
  colorNeutralStroke2: "rgba(0, 0, 0, 0.06)",
  borderRadiusMedium: "6px",
  borderRadiusLarge: "8px",
  borderRadiusXLarge: "12px",
}

export const darkTheme: Theme = {
  ...createDarkTheme(storeBrand),
  fontFamilyBase: FONT_BASE,
  colorNeutralBackground1: "#2c2c2c",
  colorNeutralBackground2: "#262626",
  colorNeutralBackground3: "#202020",
  colorNeutralBackground4: "#1b1b1b",
  colorNeutralStroke1: "rgba(255, 255, 255, 0.14)",
  colorNeutralStroke2: "rgba(255, 255, 255, 0.075)",
  colorBrandBackground: "#4cc2ff",
  colorBrandBackgroundHover: "#47b1e8",
  colorBrandBackgroundPressed: "#42a1d2",
  colorBrandForeground1: "#60cdff",
  colorBrandForeground2: "#7dd6ff",
  colorBrandForegroundOnLight: "#0067c0",
  colorNeutralForegroundOnBrand: "#001a2c",
  borderRadiusMedium: "6px",
  borderRadiusLarge: "8px",
  borderRadiusXLarge: "12px",
}

export { FONT_DISPLAY }

const STORAGE_KEY = "hakimi-theme-mode"

function readInitialMode(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === "light" || saved === "dark") return saved
    if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
      return "dark"
    }
  } catch {
    // ignore storage errors
  }
  return "light"
}

type ThemeContextValue = {
  mode: ThemeMode
  toggleMode: () => void
  setMode: (mode: ThemeMode) => void
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: "light",
  toggleMode: () => {},
  setMode: () => {},
})

export function useThemeMode() {
  return useContext(ThemeContext)
}

export function HakimiThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(readInitialMode)

  useEffect(() => {
    document.documentElement.dataset.theme = mode
    try {
      window.localStorage.setItem(STORAGE_KEY, mode)
    } catch {
      // ignore storage errors
    }
  }, [mode])

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      setMode: setModeState,
      toggleMode: () => setModeState((m) => (m === "light" ? "dark" : "light")),
    }),
    [mode]
  )

  return (
    <ThemeContext.Provider value={value}>
      <FluentProvider
        theme={mode === "dark" ? darkTheme : lightTheme}
        style={{ background: "transparent", minHeight: "100vh" }}
      >
        {children}
      </FluentProvider>
    </ThemeContext.Provider>
  )
}
