import { C } from '../utils/colors'
import type { TimeRange } from '../types'

interface Props {
  value: TimeRange
  onChange: (v: TimeRange) => void
}

const OPTIONS: TimeRange[] = ['1W', '1M', '3M', '6M', '1Y']

export default function TimeFilter({ value, onChange }: Props) {
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
      {OPTIONS.map(opt => {
        const active = opt === value
        return (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            style={{
              padding: '4px 12px',
              borderRadius: 5,
              border: `1px solid ${active ? C.blueBorder : C.border}`,
              background: active ? C.blueBg : 'transparent',
              color: active ? C.blue : C.textDim,
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'inherit',
              transition: 'all 0.15s',
            }}
          >
            {opt}
          </button>
        )
      })}
    </div>
  )
}
