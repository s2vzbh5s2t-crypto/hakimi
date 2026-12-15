import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Copy,
  RefreshCw,
  RotateCcw,
  Settings as SettingsIcon,
} from "lucide-react"
import { api, type Settings } from "@/lib/api"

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
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* 1. Header */}
      <div className="nb-card flex flex-col justify-between gap-4 p-5 lg:col-span-4">
        <div className="flex items-start gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-base border-2 border-border bg-main text-main-foreground shadow-shadow">
            <SettingsIcon className="size-5" />
          </span>
          <div>
            <h2 className="font-heading text-xl tracking-tight">系统设置</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              通信密钥、订阅路径、轮询频率、首图接口与 Clash 模板
            </p>
          </div>
        </div>
        <div className="nb-inset px-3.5 py-2.5 text-xs text-muted-foreground">
          修改「订阅路径」或「轮询节奏」后记得点击右侧的保存按钮。
        </div>
      </div>

      {/* 2. Backend ApiKey */}
      <div className="nb-card flex flex-col justify-between gap-4 p-5 lg:col-span-8">
        <div>
          <h3 className="font-heading text-base tracking-tight">
            通信密钥（后端 ApiKey）
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            节点后端（XrayR / soga 等）配置里的 ApiKey 填这个值
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <code className="nb-inset min-w-48 flex-1 px-4 py-3 font-mono text-xs break-all text-foreground">
            {settings?.server_token ?? "…"}
          </code>
          <Button
            variant="tonal"
            className="cursor-pointer"
            onClick={() =>
              navigator.clipboard
                .writeText(settings?.server_token ?? "")
                .then(() => toast.success("已复制"))
            }
          >
            <Copy /> 复制
          </Button>
          <Button
            variant="destructive"
            className="cursor-pointer"
            onClick={rotateToken}
          >
            <RefreshCw /> 轮换
          </Button>
        </div>
      </div>

      {/* 3. Subscribe path */}
      <div className="nb-card flex flex-col justify-between gap-4 p-5 lg:col-span-5">
        <div>
          <h3 className="font-heading text-base tracking-tight">订阅路径</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            订阅链接形如 https://面板域名/&lt;订阅路径&gt;/&lt;token&gt;
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-muted-foreground">/</span>
          <Input
            className="max-w-44 font-mono"
            value={subscribePath}
            onChange={(e) => setSubscribePath(e.target.value)}
          />
          <span className="font-mono text-sm text-muted-foreground">
            /&lt;token&gt;
          </span>
        </div>
      </div>

      {/* 4. Polling intervals */}
      <div className="nb-card flex flex-col justify-between gap-4 p-5 lg:col-span-7">
        <div>
          <h3 className="font-heading text-base tracking-tight">
            后端轮询节奏（下发 base_config）
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            秒。调大可降低 Cloudflare 免费档请求消耗
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">pull_interval</Label>
            <Input
              type="number"
              min={30}
              className="max-w-32 tabular-nums"
              value={pullInterval}
              onChange={(e) => setPullInterval(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">push_interval</Label>
            <Input
              type="number"
              min={30}
              className="max-w-32 tabular-nums"
              value={pushInterval}
              onChange={(e) => setPushInterval(e.target.value)}
            />
          </div>
          <Button className="cursor-pointer" onClick={saveGeneral}>
            保存基础设置
          </Button>
        </div>
      </div>

      {/* 5. Hero image API */}
      <div className="nb-card flex flex-col justify-between gap-4 p-5 lg:col-span-12">
        <div>
          <h3 className="font-heading text-base tracking-tight">首图接口</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            总览页顶部横幅的数据源，填直接返回图片（image/*
            ）的地址；留空恢复默认。保存后切到总览页生效。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Input
            className="min-w-72 flex-1 font-mono text-xs"
            placeholder="https://…（留空用默认）"
            value={heroApi}
            onChange={(e) => setHeroApi(e.target.value)}
          />
          <Button className="cursor-pointer" onClick={saveHero}>
            保存首图设置
          </Button>
          <Button
            variant="outline"
            className="cursor-pointer"
            onClick={() => setHeroApi("")}
          >
            <RotateCcw /> 恢复默认
          </Button>
        </div>
      </div>

      {/* 6. mihomo template */}
      <div className="nb-card flex flex-col gap-4 p-5 lg:col-span-12">
        <div>
          <h3 className="font-heading text-base tracking-tight">
            mihomo（Clash）下发模板
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            普通 YAML 配置（Xboard
            同款语义，无需占位符）。渲染时自动：节点合并进{" "}
            <code className="rounded-base border border-border bg-background px-1.5 py-0.5 font-mono text-[11px]">
              proxies
            </code>
            、节点名追加进各策略组；策略组里写{" "}
            <code className="rounded-base border border-border bg-background px-1.5 py-0.5 font-mono text-[11px]">
              /正则/
            </code>{" "}
            条目可只放进匹配的节点（如{" "}
            <code className="rounded-base border border-border bg-background px-1.5 py-0.5 font-mono text-[11px]">
              /香港|HK/
            </code>
            ）；注入后为空的策略组自动移除。
          </p>
        </div>
        <Textarea
          className="min-h-96 font-mono text-xs leading-relaxed"
          spellCheck={false}
          value={clashTemplate}
          onChange={(e) => setClashTemplate(e.target.value)}
        />
        <div className="flex flex-wrap gap-2.5">
          <Button className="cursor-pointer" onClick={saveTemplate}>
            保存模板
          </Button>
          <Button
            variant="outline"
            className="cursor-pointer"
            onClick={() =>
              setClashTemplate(settings?.clash_template_default ?? "")
            }
          >
            <RotateCcw /> 恢复默认
          </Button>
        </div>
      </div>
    </div>
  )
}
