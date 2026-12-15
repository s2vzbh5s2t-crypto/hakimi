import { useState } from "react"
import { RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "cn"

/** 首图接口：直连返回图片（image/webp），size 指定宽高 */
const HERO_API = "https://www.loliapi.com/acg/?size=1920x600"

export function HeroBanner({ className }: { className?: string }) {
  const [src, setSrc] = useState(HERO_API)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")

  // 图站挂了就整块隐藏，不影响面板本体
  if (status === "error") return null

  function refresh() {
    setStatus("loading")
    setSrc(`${HERO_API}&t=${Date.now()}`)
  }

  return (
    <div className={cn("nb-card relative overflow-hidden", className)}>
      {status === "loading" && (
        <div aria-hidden className="h-44 animate-pulse bg-main/15 sm:h-60" />
      )}
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        className={cn(
          "h-44 w-full object-cover object-center sm:h-60",
          status === "loading" && "hidden"
        )}
        onLoad={() => setStatus("ready")}
        onError={() => setStatus("error")}
      />
      <div className="absolute top-3 right-3">
        <Button variant="tonal" size="sm" onClick={refresh}>
          <RefreshCw />
          换一张
        </Button>
      </div>
    </div>
  )
}
