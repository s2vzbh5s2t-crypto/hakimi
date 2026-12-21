import { useEffect, useState } from "react"
import { Button, TextArea, TextInput, Tile } from "@carbon/react"
import {
  Copy,
  Renew,
  Reset,
  Settings as SettingsIcon,
} from "@carbon/icons-react"
import { toast } from "@/components/toast"
import { api, type Settings } from "@/lib/api"
import { PageHeader } from "@/components/page-header"

export function SettingsView() {
  const [settings, setSettings] = useState<Settings | null>(null)
  const [subscribePath, setSubscribePath] = useState("")
  const [pullInterval, setPullInterval] = useState("60")
  const [pushInterval, setPushInterval] = useState("60")
  const [clashTemplate, setClashTemplate] = useState("")
  const [heroApi, setHeroApi] = useState("")

  async function load() {
    try {
      const s = await api<Settings>("/api/admin/settings")
      setSettings(s)
      setSubscribePath(s.subscribe_path)
      setPullInterval(String(s.pull_interval))
      setPushInterval(String(s.push_interval))
      setClashTemplate(s.clash_template)
      setHeroApi(s.hero_image_api)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }
  useEffect(() => {
    // 规则不允许 effect 直接同步调用含 setState 的函数，推迟到微任务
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

  async function saveHero() {
    try {
      await api("/api/admin/settings", {
        method: "PUT",
        body: { hero_image_api: heroApi },
      })
      toast.success("已保存")
      // 重新拉取，让输入框回显后端归一化后的值（留空会存默认地址）
      void Promise.resolve().then(load)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  return (
    <>
      <PageHeader
        icon={SettingsIcon}
        title="系统设置"
        description="通信密钥、订阅路径、轮询频率、首图接口与 Clash 模板。修改「订阅路径」或「轮询节奏」后记得点击保存按钮。"
      />

      <div className="hakimi-grid">
        {/* 通信密钥 */}
        <Tile className="hakimi-span-12 hakimi-tile">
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
              kind="tertiary"
              renderIcon={Copy}
              onClick={() =>
                navigator.clipboard
                  .writeText(settings?.server_token ?? "")
                  .then(() => toast.success("已复制"))
              }
            >
              复制
            </Button>
            <Button kind="danger" renderIcon={Renew} onClick={rotateToken}>
              轮换
            </Button>
          </div>
        </Tile>

        {/* 订阅路径 */}
        <Tile className="hakimi-span-6 hakimi-tile">
          <div>
            <h3 className="hakimi-card__title">订阅路径</h3>
            <p className="hakimi-muted">
              订阅链接形如 https://面板域名/&lt;订阅路径&gt;/&lt;token&gt;
            </p>
          </div>
          <div className="hakimi-path-row">
            <span className="hakimi-muted hakimi-mono">/</span>
            <TextInput
              id="subscribe-path"
              labelText="订阅路径"
              hideLabel
              className="hakimi-path-input"
              value={subscribePath}
              onChange={(e) => setSubscribePath(e.target.value)}
            />
            <span className="hakimi-muted hakimi-mono">/&lt;token&gt;</span>
          </div>
        </Tile>

        {/* 轮询节奏 */}
        <Tile className="hakimi-span-6 hakimi-tile">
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
              <TextInput
                id="pull-interval"
                type="number"
                labelText="pull_interval"
                min={30}
                value={pullInterval}
                onChange={(e) => setPullInterval(e.target.value)}
              />
            </div>
            <div className="hakimi-inline-form__narrow">
              <TextInput
                id="push-interval"
                type="number"
                labelText="push_interval"
                min={30}
                value={pushInterval}
                onChange={(e) => setPushInterval(e.target.value)}
              />
            </div>
            <Button kind="primary" onClick={saveGeneral}>
              保存基础设置
            </Button>
          </div>
        </Tile>

        {/* 首图接口 */}
        <Tile className="hakimi-span-12 hakimi-tile">
          <div>
            <h3 className="hakimi-card__title">首图接口</h3>
            <p className="hakimi-muted">
              总览页顶部横幅的数据源，填直接返回图片（image/*）的地址；留空恢复默认。保存后切到总览页生效。
            </p>
          </div>
          <div className="hakimi-inline-form">
            <div className="hakimi-inline-form__grow">
              <TextInput
                id="hero-api"
                labelText="首图接口地址"
                placeholder="https://…（留空用默认）"
                value={heroApi}
                onChange={(e) => setHeroApi(e.target.value)}
              />
            </div>
            <Button kind="primary" onClick={saveHero}>
              保存首图设置
            </Button>
            <Button
              kind="tertiary"
              renderIcon={Reset}
              onClick={() => setHeroApi("")}
            >
              恢复默认
            </Button>
          </div>
        </Tile>

        {/* mihomo template */}
        <Tile className="hakimi-span-12 hakimi-tile">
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
          <TextArea
            id="clash-template"
            labelText="模板 YAML"
            hideLabel
            rows={18}
            className="hakimi-template-area"
            spellCheck={false}
            value={clashTemplate}
            onChange={(e) => setClashTemplate(e.target.value)}
          />
          <div className="hakimi-inline-form">
            <Button kind="primary" onClick={saveTemplate}>
              保存模板
            </Button>
            <Button
              kind="tertiary"
              renderIcon={Reset}
              onClick={() =>
                setClashTemplate(settings?.clash_template_default ?? "")
              }
            >
              恢复默认
            </Button>
          </div>
        </Tile>
      </div>
    </>
  )
}
