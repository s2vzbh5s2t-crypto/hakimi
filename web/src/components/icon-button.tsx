import { Button, Tooltip } from "@fluentui/react-components"
import type { FluentIcon } from "@fluentui/react-icons"

/** 图标按钮：subtle 外观 + Tooltip 提示，危险操作可标红 */
export function IconButton({
  icon: Icon,
  label,
  onClick,
  danger,
}: {
  icon: FluentIcon
  label: string
  onClick: () => void
  danger?: boolean
}) {
  return (
    <Tooltip content={label} relationship="description">
      <Button
        appearance="subtle"
        icon={<Icon />}
        aria-label={label}
        className={danger ? "hakimi-btn-danger-icon" : undefined}
        onClick={onClick}
      />
    </Tooltip>
  )
}
