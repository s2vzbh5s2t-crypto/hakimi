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

/** 协议 → Store 图标块纯色（无渐变） */
export function protoGradient(type: string): string {
  return protoColor(type)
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
