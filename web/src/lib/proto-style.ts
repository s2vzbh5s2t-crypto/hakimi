export type ProtoTagType = "blue" | "purple" | "magenta" | "teal" | "gray"

/** 协议 → Carbon Tag 配色 */
export function protoTag(type: string): ProtoTagType {
  if (type === "vless") return "blue"
  if (type === "trojan") return "purple"
  if (type === "hysteria") return "magenta"
  if (type === "tuic") return "teal"
  return "gray"
}

/** 协议 → 堆叠条颜色（Carbon 调色板） */
export function protoColor(type: string): string {
  if (type === "vless") return "#0f62fe"
  if (type === "trojan") return "#8a3ffc"
  if (type === "hysteria") return "#ee5396"
  if (type === "tuic") return "#009d9a"
  return "#8d8d8d"
}
