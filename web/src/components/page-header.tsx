import type { ReactNode } from "react"
import type { CarbonIconType } from "@carbon/icons-react"

export function PageHeader({
  icon: Icon,
  title,
  description,
  actions,
}: {
  icon: CarbonIconType
  title: string
  description: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="hakimi-page-header">
      <div className="hakimi-page-header__main">
        <span className="hakimi-page-header__icon">
          <Icon size={24} />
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
  icon: CarbonIconType
  title: string
  action?: ReactNode
}) {
  return (
    <div className="hakimi-section-head">
      <div className="hakimi-section-title">
        <Icon size={16} />
        <span>{title}</span>
      </div>
      {action}
    </div>
  )
}
