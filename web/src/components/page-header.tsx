import type { ReactNode } from "react"
import type { FluentIcon } from "@fluentui/react-icons"

export function PageHeader({
  icon: Icon,
  title,
  description,
  actions,
}: {
  icon: FluentIcon
  title: string
  description: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="hakimi-page-header">
      <div className="hakimi-page-header__main">
        <span className="hakimi-page-header__icon">
          <Icon />
        </span>
        <div>
          <h1 className="hakimi-page-title">{title}</h1>
          <p className="hakimi-page-desc">{description}</p>
        </div>
      </div>
      {actions && <div className="hakimi-page-header__actions">{actions}</div>}
    </div>
  )
}

export function SectionTitle({
  icon: Icon,
  title,
  action,
}: {
  icon: FluentIcon
  title: string
  action?: ReactNode
}) {
  return (
    <div className="hakimi-section-head">
      <div className="hakimi-section-title">
        <Icon />
        <span>{title}</span>
      </div>
      {action}
    </div>
  )
}
