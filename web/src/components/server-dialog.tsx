import { useState } from "react"
import {
  Checkbox,
  Modal,
  Select,
  SelectItem,
  TextInput,
  Toggle,
} from "@carbon/react"
import { toast } from "@/components/toast"
import { api, type Server } from "@/lib/api"
import {
  defaultProtoForm,
  formFromSettings,
  settingsFromForm,
  type ProtoForm,
} from "@/lib/protocol"

const TYPES = [
  "vless",
  "vmess",
  "trojan",
  "shadowsocks",
  "hysteria",
  "tuic",
] as const

function FormSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="hakimi-form-section">
      <h4 className="hakimi-form-section__title">{title}</h4>
      {children}
    </section>
  )
}

function Text({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
}) {
  return (
    <TextInput
      id={id}
      labelText={label}
      type={type}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}

function SelectField({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  options: [string, string][]
}) {
  return (
    <Select
      id={id}
      labelText={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map(([v, l]) => (
        <SelectItem key={v} value={v} text={l} />
      ))}
    </Select>
  )
}

export function ServerDialog({
  editing,
  open,
  onOpenChange,
  onSaved,
}: {
  editing: Server | null
  open: boolean
  onOpenChange: (v: boolean) => void
  onSaved: () => void
}) {
  const [name, setName] = useState(editing?.name ?? "")
  const [type, setType] = useState<string>(editing?.type ?? "vless")
  const [host, setHost] = useState(editing?.host ?? "")
  const [port, setPort] = useState(editing?.port ?? "")
  const [serverPort, setServerPort] = useState(
    editing ? String(editing.server_port) : ""
  )
  const [tags, setTags] = useState((editing?.tags ?? []).join(","))
  const [proto, setProto] = useState<ProtoForm>(() =>
    editing ? formFromSettings(editing.protocol_settings) : defaultProtoForm()
  )
  const [busy, setBusy] = useState(false)

  const set = (patch: Partial<ProtoForm>) =>
    setProto((p) => ({ ...p, ...patch }))
  const isStreamType = type === "vless" || type === "vmess" || type === "trojan"

  async function save() {
    setBusy(true)
    try {
      const payload = {
        name,
        type,
        host,
        port,
        server_port: Number(serverPort || 0),
        tags: tags
          .split(/[,，]+/)
          .map((t) => t.trim())
          .filter(Boolean),
        protocol_settings: settingsFromForm(
          type,
          proto,
          editing?.protocol_settings ?? {}
        ),
      }
      if (editing)
        await api(`/api/admin/servers/${editing.id}`, {
          method: "PUT",
          body: payload,
        })
      else await api("/api/admin/servers", { method: "POST", body: payload })
      toast.success("已保存")
      onOpenChange(false)
      onSaved()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      size="lg"
      hasScrollingContent
      modalHeading={editing ? `编辑节点 #${editing.id}` : "新建节点"}
      primaryButtonText="保存"
      secondaryButtonText="取消"
      primaryButtonDisabled={busy}
      onRequestClose={() => onOpenChange(false)}
      onSecondarySubmit={() => onOpenChange(false)}
      onRequestSubmit={save}
    >
      <div className="hakimi-form">
        {/* 基本信息 */}
        <FormSection title="基本信息">
          <div className="hakimi-form-grid">
            <Text
              id="srv-name"
              label="名称"
              value={name}
              onChange={setName}
              placeholder="香港-01"
            />
            <SelectField
              id="srv-type"
              label="类型"
              value={type}
              onChange={setType}
              options={TYPES.map((t) => [t, t] as [string, string])}
            />
            <Text
              id="srv-host"
              label="地址 host"
              value={host}
              onChange={setHost}
              placeholder="hk.example.com"
            />
            <Text
              id="srv-port"
              label="客户端端口 port（可填 1000-2000 动态）"
              value={port}
              onChange={setPort}
              placeholder="443"
            />
            <Text
              id="srv-server-port"
              label="服务端口 server_port"
              value={serverPort}
              onChange={setServerPort}
              placeholder="8443"
              type="number"
            />
            <Text
              id="srv-tags"
              label="标签（逗号分隔）"
              value={tags}
              onChange={setTags}
              placeholder="香港,IEPL"
            />
          </div>
        </FormSection>

        {/* 传输层 + TLS（vless / vmess / trojan） */}
        {isStreamType && (
          <FormSection title="传输层与安全">
            <div className="hakimi-form-grid">
              <SelectField
                id="srv-network"
                label="传输协议"
                value={proto.network}
                onChange={(v) => set({ network: v })}
                options={[
                  ["tcp", "TCP"],
                  ["ws", "WebSocket"],
                  ["grpc", "gRPC"],
                  ["h2", "HTTP/2"],
                ]}
              />
              {type === "vless" && (
                <SelectField
                  id="srv-flow"
                  label="Flow（XTLS-Vision 才填）"
                  value={proto.flow}
                  onChange={(v) => set({ flow: v })}
                  options={[
                    ["none", "无"],
                    ["xtls-rprx-vision", "xtls-rprx-vision"],
                  ]}
                />
              )}
            </div>

            {proto.network === "ws" && (
              <div className="hakimi-form-grid">
                <Text
                  id="srv-ws-path"
                  label="WS path"
                  value={proto.wsPath}
                  onChange={(v) => set({ wsPath: v })}
                  placeholder="/ws"
                />
                <Text
                  id="srv-ws-host"
                  label="WS Host（伪装域名）"
                  value={proto.wsHost}
                  onChange={(v) => set({ wsHost: v })}
                  placeholder="example.com"
                />
              </div>
            )}
            {proto.network === "grpc" && (
              <Text
                id="srv-grpc-service"
                label="gRPC serviceName"
                value={proto.grpcService}
                onChange={(v) => set({ grpcService: v })}
                placeholder="grpc"
              />
            )}
            {proto.network === "h2" && (
              <div className="hakimi-form-grid">
                <Text
                  id="srv-h2-path"
                  label="H2 path"
                  value={proto.h2Path}
                  onChange={(v) => set({ h2Path: v })}
                  placeholder="/"
                />
                <Text
                  id="srv-h2-host"
                  label="H2 Host"
                  value={proto.h2Host}
                  onChange={(v) => set({ h2Host: v })}
                  placeholder="example.com"
                />
              </div>
            )}

            <div className="hakimi-form-grid">
              <SelectField
                id="srv-tls-mode"
                label="TLS 模式"
                value={String(proto.tlsMode)}
                onChange={(v) => set({ tlsMode: Number(v) })}
                options={[
                  ["0", "无"],
                  ["1", "TLS"],
                  ["2", "Reality"],
                ]}
              />
              <Text
                id="srv-sni"
                label="SNI / server_name"
                value={proto.sni}
                onChange={(v) => set({ sni: v })}
                placeholder="example.com"
              />
            </div>

            {proto.tlsMode === 1 && (
              <Checkbox
                id="srv-allow-insecure"
                labelText="允许不安全证书（allow_insecure）"
                checked={proto.allowInsecure}
                onChange={(_e, { checked }) => set({ allowInsecure: checked })}
              />
            )}

            {proto.tlsMode === 2 && (
              <div className="hakimi-form-grid">
                <Text
                  id="srv-reality-server-names"
                  label="Reality serverNames（逗号分隔）"
                  value={proto.realityServerNames}
                  onChange={(v) => set({ realityServerNames: v })}
                  placeholder="example.com"
                />
                <Text
                  id="srv-reality-dest"
                  label="Reality dest（目标:端口）"
                  value={proto.realityDest}
                  onChange={(v) => set({ realityDest: v })}
                  placeholder="example.com:443"
                />
                <Text
                  id="srv-reality-private-key"
                  label="PrivateKey"
                  value={proto.realityPrivateKey}
                  onChange={(v) => set({ realityPrivateKey: v })}
                />
                <Text
                  id="srv-reality-public-key"
                  label="PublicKey"
                  value={proto.realityPublicKey}
                  onChange={(v) => set({ realityPublicKey: v })}
                />
                <Text
                  id="srv-reality-short-id"
                  label="ShortId"
                  value={proto.realityShortId}
                  onChange={(v) => set({ realityShortId: v })}
                />
              </div>
            )}
          </FormSection>
        )}

        {/* Shadowsocks */}
        {type === "shadowsocks" && (
          <FormSection title="Shadowsocks 配置">
            <div className="hakimi-form-grid">
              <SelectField
                id="srv-ss-cipher"
                label="加密方式"
                value={proto.cipher}
                onChange={(v) => set({ cipher: v })}
                options={[
                  ["aes-128-gcm", "aes-128-gcm"],
                  ["aes-256-gcm", "aes-256-gcm"],
                  ["chacha20-ietf-poly1305", "chacha20-ietf-poly1305"],
                  ["2022-blake3-aes-128-gcm", "2022-blake3-aes-128-gcm"],
                  ["2022-blake3-aes-256-gcm", "2022-blake3-aes-256-gcm"],
                ]}
              />
              <SelectField
                id="srv-ss-plugin"
                label="插件"
                value={proto.ssPlugin}
                onChange={(v) => set({ ssPlugin: v })}
                options={[
                  ["none", "无"],
                  ["obfs", "Simple Obfs（obfs）"],
                  ["v2ray-plugin", "v2ray-plugin"],
                  ["shadow-tls", "shadow-tls"],
                  ["restls", "restls"],
                ]}
              />
            </div>

            {proto.ssPlugin === "obfs" && (
              <div className="hakimi-form-grid">
                <SelectField
                  id="srv-obfs-mode"
                  label="混淆模式"
                  value={proto.obfsMode}
                  onChange={(v) => set({ obfsMode: v })}
                  options={[
                    ["http", "http"],
                    ["tls", "tls"],
                  ]}
                />
                <Text
                  id="srv-obfs-host"
                  label="混淆主机 obfs-host"
                  value={proto.obfsHost}
                  onChange={(v) => set({ obfsHost: v })}
                  placeholder="www.example.com"
                />
              </div>
            )}
            {proto.ssPlugin === "v2ray-plugin" && (
              <>
                <div className="hakimi-form-grid">
                  <SelectField
                    id="srv-v2-mode"
                    label="模式"
                    value={proto.v2Mode}
                    onChange={(v) => set({ v2Mode: v })}
                    options={[["websocket", "websocket"]]}
                  />
                  <Text
                    id="srv-v2-host"
                    label="Host"
                    value={proto.v2Host}
                    onChange={(v) => set({ v2Host: v })}
                    placeholder="example.com"
                  />
                  <Text
                    id="srv-v2-path"
                    label="Path"
                    value={proto.v2Path}
                    onChange={(v) => set({ v2Path: v })}
                    placeholder="/"
                  />
                </div>
                <Toggle
                  id="srv-v2-tls"
                  labelText="TLS"
                  labelA="关"
                  labelB="开"
                  toggled={proto.v2Tls}
                  onToggle={(checked) => set({ v2Tls: checked })}
                />
              </>
            )}
            {proto.ssPlugin === "shadow-tls" && (
              <div className="hakimi-form-grid hakimi-form-grid--3">
                <Text
                  id="srv-st-host"
                  label="Host"
                  value={proto.stHost}
                  onChange={(v) => set({ stHost: v })}
                />
                <Text
                  id="srv-st-password"
                  label="Password"
                  value={proto.stPassword}
                  onChange={(v) => set({ stPassword: v })}
                />
                <Text
                  id="srv-st-version"
                  label="Version"
                  value={proto.stVersion}
                  onChange={(v) => set({ stVersion: v })}
                />
              </div>
            )}
            {proto.ssPlugin === "restls" && (
              <div className="hakimi-form-grid hakimi-form-grid--3">
                <Text
                  id="srv-rs-host"
                  label="Host"
                  value={proto.rsHost}
                  onChange={(v) => set({ rsHost: v })}
                />
                <Text
                  id="srv-rs-password"
                  label="Password"
                  value={proto.rsPassword}
                  onChange={(v) => set({ rsPassword: v })}
                />
                <Text
                  id="srv-rs-script"
                  label="restls-script"
                  value={proto.rsScript}
                  onChange={(v) => set({ rsScript: v })}
                />
              </div>
            )}
          </FormSection>
        )}

        {/* Hysteria */}
        {type === "hysteria" && (
          <FormSection title="Hysteria 配置">
            <div className="hakimi-form-grid hakimi-form-grid--3">
              <SelectField
                id="srv-hy-version"
                label="版本"
                value={String(proto.hyVersion)}
                onChange={(v) => set({ hyVersion: Number(v) })}
                options={[
                  ["2", "Hysteria 2"],
                  ["1", "Hysteria 1"],
                ]}
              />
              <Text
                id="srv-hy-sni"
                label="SNI / server_name"
                value={proto.hySni}
                onChange={(v) => set({ hySni: v })}
                placeholder="example.com"
              />
              <SelectField
                id="srv-hy-obfs-type"
                label="混淆类型"
                value={proto.obfsType}
                onChange={(v) => set({ obfsType: v })}
                options={[["salamander", "salamander"]]}
              />
            </div>
            <div className="hakimi-form-grid hakimi-form-grid--3">
              <Text
                id="srv-hy-up"
                label="上行带宽（Mbps）"
                value={proto.upMbps}
                onChange={(v) => set({ upMbps: v })}
                type="number"
              />
              <Text
                id="srv-hy-down"
                label="下行带宽（Mbps）"
                value={proto.downMbps}
                onChange={(v) => set({ downMbps: v })}
                type="number"
              />
              <Text
                id="srv-hy-obfs-password"
                label="混淆密码 obfs-password"
                value={proto.obfsPassword}
                onChange={(v) => set({ obfsPassword: v })}
              />
            </div>
            <Toggle
              id="srv-hy-obfs-open"
              labelText="启用混淆（obfs）"
              labelA="关"
              labelB="开"
              toggled={proto.obfsOpen}
              onToggle={(checked) => set({ obfsOpen: checked })}
            />
          </FormSection>
        )}

        {/* TUIC */}
        {type === "tuic" && (
          <FormSection title="TUIC 配置">
            <div className="hakimi-form-grid hakimi-form-grid--3">
              <SelectField
                id="srv-tuic-version"
                label="版本"
                value={String(proto.tuicVersion)}
                onChange={(v) => set({ tuicVersion: Number(v) })}
                options={[["5", "TUIC v5"]]}
              />
              <Text
                id="srv-tuic-sni"
                label="SNI / server_name"
                value={proto.tuicSni}
                onChange={(v) => set({ tuicSni: v })}
                placeholder="example.com"
              />
              <SelectField
                id="srv-tuic-congestion"
                label="拥塞控制"
                value={proto.congestion}
                onChange={(v) => set({ congestion: v })}
                options={[
                  ["bbr", "bbr"],
                  ["cubic", "cubic"],
                ]}
              />
            </div>
          </FormSection>
        )}
      </div>
    </Modal>
  )
}
