import { C } from '../../utils/colors'
import type { PatientDetail } from '../../types'

interface ProtocolItem {
  test: string
  organ: string
  frequency: string
  lastDate: string | null
  nextDate: string | null
  status: 'ON_TRACK' | 'DUE' | 'OVERDUE' | 'NEVER'
}

function addDays(date: Date, days: number): string {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}

function subDays(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString().split('T')[0]
}

function makeProtocol(isGT: boolean): ProtocolItem[] {
  const today = new Date()
  const items: ProtocolItem[] = [
    { test: 'CK / AST / ALT', organ: 'Muscle', frequency: 'Every 3 months', lastDate: subDays(55), nextDate: addDays(today, 35), status: 'ON_TRACK' },
    { test: 'Troponin + BNP', organ: 'Heart', frequency: 'Every 3 months', lastDate: subDays(55), nextDate: addDays(today, 35), status: 'ON_TRACK' },
    { test: 'NSAA Assessment', organ: 'Muscle', frequency: 'Every 6 months', lastDate: subDays(25), nextDate: addDays(today, 155), status: 'ON_TRACK' },
    { test: '6-Minute Walk Test', organ: 'Muscle', frequency: 'Every 6 months', lastDate: subDays(25), nextDate: addDays(today, 155), status: 'ON_TRACK' },
    { test: 'Vitamin D + Calcium', organ: 'Bone', frequency: 'Every 6 months', lastDate: subDays(80), nextDate: addDays(today, 100), status: 'ON_TRACK' },
    { test: 'HbA1c + Glucose', organ: 'Endocrine', frequency: 'Every 3 months', lastDate: subDays(60), nextDate: addDays(today, 30), status: 'ON_TRACK' },
    { test: 'Echocardiogram', organ: 'Heart', frequency: 'Every 6 months', lastDate: subDays(196), nextDate: addDays(today, -16), status: 'OVERDUE' },
    { test: 'DEXA Scan', organ: 'Bone', frequency: 'Annual', lastDate: subDays(235), nextDate: addDays(today, 130), status: 'ON_TRACK' },
    { test: 'Cystatin C / BUN', organ: 'Kidney', frequency: 'Every 6 months', lastDate: subDays(55), nextDate: addDays(today, 125), status: 'ON_TRACK' },
    { test: 'CBC (Hgb, WBC, Plt)', organ: 'Blood', frequency: 'Every 3 months', lastDate: subDays(60), nextDate: addDays(today, 30), status: 'ON_TRACK' },
    { test: 'Pulmonary Function Test', organ: 'Muscle', frequency: 'Every 6 months', lastDate: subDays(178), nextDate: addDays(today, 2), status: 'DUE' },
    { test: 'Cardiac MRI', organ: 'Heart', frequency: 'Annual', lastDate: subDays(478), nextDate: addDays(today, -113), status: 'OVERDUE' },
    { test: 'Neurology Consult', organ: 'Muscle', frequency: 'Annual', lastDate: subDays(155), nextDate: addDays(today, 210), status: 'ON_TRACK' },
    { test: 'GGT (Liver discriminator)', organ: 'Liver', frequency: 'Every 3 months', lastDate: subDays(55), nextDate: addDays(today, 35), status: 'ON_TRACK' },
    { test: 'Testosterone / FSH', organ: 'Endocrine', frequency: 'Every 6 months', lastDate: null, nextDate: null, status: 'NEVER' },
  ]

  if (isGT) {
    items.push(
      { test: 'T-cell Response Assay', organ: 'Immune', frequency: 'Weekly × 12 wk post-GT', lastDate: subDays(14), nextDate: addDays(today, 7), status: 'DUE' },
      { test: 'AAV Antibody Titer', organ: 'Immune', frequency: 'Every 3 months post-GT', lastDate: subDays(45), nextDate: addDays(today, 45), status: 'ON_TRACK' },
      { test: 'Dystrophin Expression Biopsy', organ: 'Muscle', frequency: 'Annual post-GT', lastDate: subDays(323), nextDate: addDays(today, 42), status: 'ON_TRACK' },
      { test: 'Post-GT LFT Panel', organ: 'Liver', frequency: 'Weekly × 12 wk post-GT', lastDate: subDays(14), nextDate: addDays(today, 7), status: 'DUE' },
    )
  }

  return items.sort((a, b) => {
    const order = { OVERDUE: 0, DUE: 1, NEVER: 2, ON_TRACK: 3 }
    return order[a.status] - order[b.status]
  })
}

const STATUS_STYLE: Record<string, { label: string; color: string }> = {
  OVERDUE:  { label: 'OVERDUE',  color: C.red },
  DUE:      { label: 'DUE',      color: C.orange },
  NEVER:    { label: 'NEVER DONE', color: C.textDim },
  ON_TRACK: { label: 'ON TRACK', color: C.green },
}

const ORGAN_COLOR: Record<string, string> = {
  Muscle: C.red, Heart: '#f43f5e', Bone: C.orange, Endocrine: C.purple,
  Kidney: C.cyan, Blood: C.green, Liver: C.amber, Immune: C.blue, 'Multi-Organ': C.textMid,
}

export default function ScheduleScreen({ patient, isGT }: { patient: PatientDetail; isGT: boolean }) {
  const protocol = makeProtocol(isGT)
  const overdue  = protocol.filter(p => p.status === 'OVERDUE').length
  const due      = protocol.filter(p => p.status === 'DUE').length
  const never    = protocol.filter(p => p.status === 'NEVER').length
  const onTrack  = protocol.filter(p => p.status === 'ON_TRACK').length

  return (
    <div>
      <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 16 }}>
        Monitoring Protocol — {patient.first_name} {patient.last_name}
      </div>

      {/* Summary chips */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 18, flexWrap: 'wrap' }}>
        {[
          { label: 'Overdue', count: overdue, color: C.red },
          { label: 'Due Now', count: due, color: C.orange },
          { label: 'Never Done', count: never, color: C.textDim },
          { label: 'On Track', count: onTrack, color: C.green },
        ].map(({ label, count, color }) => (
          <div key={label} style={{
            padding: '8px 16px', borderRadius: 8,
            background: color + '15', border: `1px solid ${color}40`,
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span style={{ fontSize: 18, fontWeight: 800, color }}>{count}</span>
            <span style={{ fontSize: 12, color }}>{label}</span>
          </div>
        ))}
      </div>

      {/* Protocol table */}
      <div style={{ background: C.card, borderRadius: 12, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 130px 115px 115px 100px' }}>
          {['Test / Assessment', 'Organ', 'Frequency', 'Last Done', 'Next Due', 'Status'].map(h => (
            <div key={h} style={{
              padding: '10px 16px', fontSize: 11, fontWeight: 700, color: C.textDim,
              textTransform: 'uppercase', letterSpacing: '0.5px',
              background: C.cardAlt, borderBottom: `1px solid ${C.border}`,
            }}>
              {h}
            </div>
          ))}

          {protocol.map((item, i) => {
            const st = STATUS_STYLE[item.status]
            const organColor = ORGAN_COLOR[item.organ] ?? C.textMid
            const rowBg = item.status === 'OVERDUE' ? C.red + '08' : item.status === 'DUE' ? C.orange + '08' : 'transparent'
            return (
              <>
                <div key={`n-${i}`} style={{ padding: '11px 16px', borderBottom: `1px solid ${C.border}`, background: rowBg, fontSize: 13, fontWeight: 500, color: C.text, display: 'flex', alignItems: 'center' }}>
                  {item.test}
                </div>
                <div key={`o-${i}`} style={{ padding: '11px 16px', borderBottom: `1px solid ${C.border}`, background: rowBg, display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 4, background: organColor + '20', color: organColor, fontWeight: 600 }}>{item.organ}</span>
                </div>
                <div key={`f-${i}`} style={{ padding: '11px 16px', borderBottom: `1px solid ${C.border}`, background: rowBg, fontSize: 11, color: C.textDim, display: 'flex', alignItems: 'center' }}>
                  {item.frequency}
                </div>
                <div key={`l-${i}`} style={{ padding: '11px 16px', borderBottom: `1px solid ${C.border}`, background: rowBg, fontSize: 12, color: C.textMid, display: 'flex', alignItems: 'center' }}>
                  {item.lastDate ?? '—'}
                </div>
                <div key={`nx-${i}`} style={{ padding: '11px 16px', borderBottom: `1px solid ${C.border}`, background: rowBg, fontSize: 12, color: item.status === 'OVERDUE' ? C.red : item.status === 'DUE' ? C.orange : C.textMid, fontWeight: item.status !== 'ON_TRACK' ? 700 : 400, display: 'flex', alignItems: 'center' }}>
                  {item.nextDate ?? '—'}
                </div>
                <div key={`s-${i}`} style={{ padding: '11px 16px', borderBottom: `1px solid ${C.border}`, background: rowBg, display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontSize: 10, padding: '3px 8px', borderRadius: 4, background: st.color + '20', color: st.color, fontWeight: 700 }}>{st.label}</span>
                </div>
              </>
            )
          })}
        </div>
      </div>
    </div>
  )
}
