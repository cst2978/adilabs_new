import { C, statusColor } from '../utils/colors'

interface Props {
  status: string   // 'RED' | 'YELLOW' | 'GREEN' | 'High Risk' | 'Moderate' | 'Stable'
  label?: string
  small?: boolean
}

export default function AlertBadge({ status, label, small }: Props) {
  const hex = statusColor(status)
  const text = label ?? (
    status === 'RED' || status === 'High Risk' ? '▲ High Risk'
    : status === 'YELLOW' || status === 'Moderate' ? '● Moderate'
    : '● Stable'
  )
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      padding: small ? '2px 7px' : '3px 10px',
      borderRadius: 5,
      fontSize: small ? 11 : 12,
      fontWeight: 700,
      background: hex + '1a',
      color: hex,
      border: `1px solid ${hex}30`,
    }}>
      {text}
    </span>
  )
}
