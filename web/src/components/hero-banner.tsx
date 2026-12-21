import { useState } from "react"
import { Button, SkeletonPlaceholder, Tile } from "@carbon/react"
import { Renew } from "@carbon/icons-react"

/** 设置页未加载时的兜底默认值（与后端 DEFAULT_HERO_API 一致） */
const DEFAULT_HERO_API = "https://www.loliapi.com/acg/?size=1920x600"

export function HeroBanner({
  api,
  className,
}: {
  /** 设置页配置的首图接口（直接返回图片的地址），空则用默认 */
  api?: string
  className?: string
}) {
  const endpoint = api?.trim() || DEFAULT_HERO_API
  const [src, setSrc] = useState(endpoint)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [prevEndpoint, setPrevEndpoint] = useState(endpoint)

  // 设置页改了接口 → 换源重新加载（渲染期同步状态，React 官方推荐写法）
  if (prevEndpoint !== endpoint) {
    setPrevEndpoint(endpoint)
    setSrc(endpoint)
    setStatus("loading")
  }

  // 图站挂了就整块隐藏，不影响面板本体
  if (status === "error") return null

  function refresh() {
    setStatus("loading")
    const sep = endpoint.includes("?") ? "&" : "?"
    setSrc(`${endpoint}${sep}t=${Date.now()}`)
  }

  return (
    <Tile className={className ? `hakimi-hero ${className}` : "hakimi-hero"}>
      {status === "loading" && (
        <SkeletonPlaceholder className="hakimi-hero__skeleton" />
      )}
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        className={
          status === "loading"
            ? "hakimi-hero__img is-loading"
            : "hakimi-hero__img"
        }
        onLoad={() => setStatus("ready")}
        onError={() => setStatus("error")}
      />
      <div className="hakimi-hero__actions">
        <Button kind="secondary" size="sm" renderIcon={Renew} onClick={refresh}>
          换一张
        </Button>
      </div>
    </Tile>
  )
}
