import { useEffect, useState } from "react"
import {
  Button,
  Card,
  Field,
  Input,
  Switch,
  Textarea,
} from "@fluentui/react-components"
import {
  ArrowClockwiseRegular,
  CopyRegular,
  SettingsRegular,
  WeatherMoonRegular,
} from "@fluentui/react-icons"
import { toast } from "@/components/toast"
import { api, type Settings } from "@/lib/api"
import { useThemeMode } from "@/lib/theme"
import { PageHeader } from "@/components/page-header"

export function SettingsView() {
  const [settings, setSettings] = useState<Settings | null>(null)
  const [subscribePath, setSubscribePath] = useState("")
  const [pullInterval, setPullInterval] = useState("60")
  const [pushInterval, setPushInterval] = useState("60")
  const [clashTemplate, setClashTemplate] = useState("")
  const { mode, setMode } = useThemeMode()

  async function load() {
    try {
      const s = await api<Settings>("/api/admin/settings")
      setSettings(s)
      setSubscribePath(s.subscribe_path)
      setPullInterval(String(s.pull_interval))
      setPushInterval(String(s.push_interval))
      setClashTemplate(s.clash_template)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }
  useEffect(() => {
    void Promise.resolve().then(load)
  }, [])

  async function rotateToken() {
    if (!window.confirm("轮换后所有节点后端需同步更新 ApiKey，确认？")) return
    try {
      const d = await api<{ server_token: string }>(
        "/api/admin/settings/server-token/rotate",
        { method: "POST" }
      )
      setSettings((s) => (s ? { ...s, server_token: d.server_token } : s))
      toast.success("已轮换")
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  async function saveGeneral() {
    try {
      await api("/api/admin/settings", {
        method: "PUT",
        body: {
          subscribe_path: subscribePath,
          pull_interval: pullInterval,
          push_interval: pushInterval,
        },
      })
      toast.success("已保存")
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  async function saveTemplate() {
    try {
      await api("/api/admin/settings", {
        method: "PUT",
        body: { clash_template: clashTemplate },
      })
      toast.success("已保存")
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  return (
    <>
      <PageHeader
        icon={SettingsRegular}
        title="系统设置"
        description="外观主题、通信密钥、订阅路径、轮询频率与 Clash 下发模板。"
      />

      <div className="hakimi-grid">
        {/* 外观设置 */}
        <Card className="hakimi-span-12 hakimi-tile">
          <div className="hakimi-section-head">
            <div>
              <h3 className="hakimi-card__title hakimi-inline">
                <WeatherMoonRegular />
                外观主题
              </h3>
              <p className="hakimi-muted" style={{ margin: "0.2rem 0 0" }}>
                Windows 11 Fluent 2 浅色 / 深色纯色主题即时切换
              </p>
            </div>
            <Switch
              label={mode === "dark" ? "深色模式" : "浅色模式"}
              checked={mode === "dark"}
              onChange={(_e, data) =>
                setMode(data.checked ? "dark" : "light")
              }
            />
          </div>
        </Card>

        {/* 通信密钥 */}
        <Card className="hakimi-span-12 hakimi-tile">
          <div>
            <h3 className="hakimi-card__title">通信密钥（后端 ApiKey）</h3>
            <p className="hakimi-muted">
              节点后端（XrayR / soga 等）配置里的 ApiKey 填这个值
            </p>
          </div>
          <div className="hakimi-inline-form">
            <div className="hakimi-inset hakimi-code-row hakimi-inline-form__grow">
              <code className="hakimi-code">
                {settings?.server_token ?? "…"}
              </code>
            </div>
            <Button
              appearance="outline"
              icon={<CopyRegular />}
              onClick={() =>
                navigator.clipboard
                  .writeText(settings?.server_token ?? "")
                  .then(() => toast.success("已复制"))
              }
            >
              复制
            </Button>
            <Button
              appearance="primary"
              className="hakimi-btn-danger"
              icon={<ArrowClockwiseRegular />}
              onClick={rotateToken}
            >
              轮换
            </Button>
          </div>
        </Card>

        {/* 订阅路径 */}
        <Card className="hakimi-span-6 hakimi-tile">
          <div>
            <h3 className="hakimi-card__title">订阅路径</h3>
            <p className="hakimi-muted">
              订阅链接形如 https://面板域名/&lt;订阅路径&gt;/&lt;token&gt;
            </p>
          </div>
          <div className="hakimi-path-row">
            <span className="hakimi-muted hakimi-mono">/</span>
            <Input
              aria-label="订阅路径"
              className="hakimi-path-input"
              value={subscribePath}
              onChange={(e) => setSubscribePath(e.target.value)}
            />
            <span className="hakimi-muted hakimi-mono">/&lt;token&gt;</span>
          </div>
        </Card>

        {/* 轮询节奏 */}
        <Card className="hakimi-span-6 hakimi-tile">
          <div>
            <h3 className="hakimi-card__title">
              后端轮询节奏（下发 base_config）
            </h3>
            <p className="hakimi-muted">
              秒。调大可降低 Cloudflare 免费档请求消耗
            </p>
          </div>
          <div className="hakimi-inline-form">
            <div className="hakimi-inline-form__narrow">
              <Field label="pull_interval">
                <Input
                  type="number"
                  min={30}
                  value={pullInterval}
                  onChange={(e) => setPullInterval(e.target.value)}
                />
              </Field>
            </div>
            <div className="hakimi-inline-form__narrow">
              <Field label="push_interval">
                <Input
                  type="number"
                  min={30}
                  value={pushInterval}
                  onChange={(e) => setPushInterval(e.target.value)}
                />
              </Field>
            </div>
            <Button appearance="primary" onClick={saveGeneral}>
              保存基础设置
            </Button>
          </div>
        </Card>

        {/* mihomo template */}
        <Card className="hakimi-span-12 hakimi-tile">
          <div>
            <h3 className="hakimi-card__title">mihomo（Clash）下发模板</h3>
            <p className="hakimi-muted" style={{ lineHeight: 1.6 }}>
              普通 YAML 配置（Xboard
              同款语义，无需占位符）。渲染时自动：节点合并进{" "}
              <code className="hakimi-code-inline">proxies</code>
              、节点名追加进各策略组；策略组里写{" "}
              <code className="hakimi-code-inline">/正则/</code>{" "}
              条目可只放进匹配的节点（如{" "}
              <code className="hakimi-code-inline">/香港|HK/</code>
              ）；注入后为空的策略组自动移除。
            </p>
          </div>
          <Field label="模板 YAML">
            <Textarea
              rows={18}
              className="hakimi-template-area"
              spellCheck={false}
              value={clashTemplate}
              onChange={(e) => setClashTemplate(e.target.value)}
            />
          </Field>
          <div className="hakimi-inline-form">
            <Button appearance="primary" onClick={saveTemplate}>
              保存模板
            </Button>
            <Button
              appearance="outline"
              icon={<ArrowClockwiseRegular />}
              onClick={() =>
                setClashTemplate(settings?.clash_template_default ?? "")
              }
            >
              恢复默认
            </Button>
          </div>
        </Card>
      </div>
    </>
  )
}
