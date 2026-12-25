import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"
import { HakimiThemeProvider } from "./lib/theme.tsx"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HakimiThemeProvider>
      <App />
    </HakimiThemeProvider>
  </StrictMode>
)
