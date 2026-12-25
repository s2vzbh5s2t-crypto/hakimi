import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import {
  FluentProvider,
  createLightTheme,
  type BrandVariants,
  type Theme,
} from "@fluentui/react-components"

import "./index.css"
import App from "./App.tsx"

/** Microsoft 品牌蓝 #0078d4 的色阶（参考 microsoft.com 按钮与链接色） */
const brand: BrandVariants = {
  10: "#00275b",
  20: "#00316a",
  30: "#003b79",
  40: "#004588",
  50: "#005097",
  60: "#005aa6",
  70: "#0064b6",
  80: "#0078d4",
  90: "#1e88d9",
  100: "#3c98de",
  110: "#5aa8e3",
  120: "#78b7e8",
  130: "#96c7ed",
  140: "#b4d7f2",
  150: "#cfe4f9",
  160: "#e8f3fc",
}

const theme: Theme = {
  ...createLightTheme(brand),
  fontFamilyBase:
    '"Segoe UI Variable Text", "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif',
  borderRadiusMedium: "8px",
  borderRadiusLarge: "12px",
  borderRadiusXLarge: "16px",
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <FluentProvider theme={theme}>
      <App />
    </FluentProvider>
  </StrictMode>
)
