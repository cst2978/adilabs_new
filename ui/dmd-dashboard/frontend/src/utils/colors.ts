/** Exact color palette from dmd_clinical_dashboard.jsx reference */
export const C = {
  bg: '#0b1120',
  nav: '#0e1525',
  card: '#111a2e',
  cardAlt: '#0d1628',
  border: '#1a2540',
  borderLight: '#243352',
  text: '#e1e7ef',
  textMid: '#8892a4',
  textDim: '#4e5a6e',
  blue: '#3b9eff',
  blueBg: '#152847',
  blueBorder: '#1e3d6e',
  cyan: '#00d4aa',
  red: '#ff4d4d',
  redBg: '#2d1425',
  orange: '#ff9f43',
  green: '#2ecc71',
  greenBg: '#122d1f',
  purple: '#a78bfa',
  amber: '#f0b429',
  line1: '#3b9eff',
  line2: '#ff9f43',
  line3: '#8892a4',
} as const

export type ColorKey = keyof typeof C

export function statusColor(status: string): string {
  if (status === 'RED' || status === 'High Risk' || status === 'critical') return C.red
  if (status === 'YELLOW' || status === 'Moderate' || status === 'warning') return C.orange
  return C.green
}

export function statusBg(status: string): string {
  if (status === 'RED' || status === 'High Risk') return C.redBg
  if (status === 'YELLOW' || status === 'Moderate') return '#2d1e08'
  return C.greenBg
}
