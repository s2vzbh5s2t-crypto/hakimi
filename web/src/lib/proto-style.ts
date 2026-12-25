import type { BadgeProps } from "@fluentui/react-components"

export type ProtoBadgeColor = NonNullable<BadgeProps["color"]>

/** 协议 → Fluent Badge 配色 */
export function protoBadge(type: string): ProtoBadgeColor {
  if (type === "vless") return "brand"
  if (type === "vmess") return "warning"
  if (type === "trojan") return "important"
  if (type === "shadowsocks") return "informative"
  if (type === "hysteria" || type === "hysteria2") return "severe"
  if (type === "tuic") return "success"
  return "subtle"
}

/** 协议 → 堆叠条与图标底色（Fluent 2 调色板） */
export function protoColor(type: string): string {
  if (type === "vless") return "#0078d4"
  if (type === "vmess") return "#f7630c"
  if (type === "trojan") return "#8764b8"
  if (type === "shadowsocks") return "#038387"
  if (type === "hysteria" || type === "hysteria2") return "#d13438"
  if (type === "tuic") return "#107c10"
  return "#7a7574"
}

/** 协议 → Store 图标块渐变 */
export function protoGradient(type: string): string {
  if (type === "vless") return "linear-gradient(135deg, #0078d4 0%, #3ca6f4 100%)"
  if (type === "vmess") return "linear-gradient(135deg, #ea580c 0%, #fb923c 100%)"
  if (type === "trojan") return "linear-gradient(135deg, #744da9 0%, #a78bfa 100%)"
  if (type === "shadowsocks")
    return "linear-gradient(135deg, #038387 0%, #2dd4bf 100%)"
  if (type === "hysteria" || type === "hysteria2")
    return "linear-gradient(135deg, #c42b1c 0%, #f47264 100%)"
  if (type === "tuic") return "linear-gradient(135deg, #0f7b0f 0%, #4ade80 100%)"
  return "linear-gradient(135deg, #605e5c 0%, #a19f9d 100%)"
}

/** 协议 → 缩写标签 */
export function protoShort(type: string): string {
  if (type === "vless") return "VL"
  if (type === "vmess") return "VM"
  if (type === "trojan") return "TR"
  if (type === "shadowsocks") return "SS"
  if (type === "hysteria" || type === "hysteria2") return "HY"
  if (type === "tuic") return "TU"
  return type.slice(0, 2).toUpperCase()
}
