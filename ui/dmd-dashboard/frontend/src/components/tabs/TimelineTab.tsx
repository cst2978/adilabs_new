import { C } from '../../utils/colors'
import type { PatientDetail, MotorSummary } from '../../types'

interface Props {
  patient: PatientDetail
  motor: MotorSummary | undefined
}

export default function TimelineTab({ patient, motor }: Props) {
  const isGT = patient.cohort?.toLowerCase().includes('gene') ?? false

  // Build synthetic timeline events from known data
  const events: { date: string; type: string; icon: string; color: string; label: string; detail?: string }[] = []

  if (isGT && patient.gene_therapy_start_date) {
    events.push({
      date: patient.gene_therapy_start_date,
      type: 'Gene Therapy',
      icon: '💉',
      color: C.purple,
      label: `Gene Therapy Initiated — ${patient.gene_therapy_product ?? 'GT Product'}`,
      detail: `Week ${patient.gene_therapy_week ?? 1} of treatment`,
    })
  }

  // Motor test events
  for (const t of (motor?.history ?? []).slice(0, 8)) {
    events.push({
      date: t.observation_date,
      type: 'Motor Test',
      icon: '🏃',
      color: C.blue,
      label: `${t.attribute}: ${t.value ?? '—'}`,
      detail: t.value1_data ? `${t.value1_data} ${t.value1_unit ?? ''}` : undefined,
    })
  }

  // Sort by date descending
  events.sort((a, b) => b.date.localeCompare(a.date))

  return (
    <div>
      <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 16 }}>Clinical Timeline</div>

      {events.length === 0 ? (
        <div style={{
          background: C.card, borderRadius: 10, border: `1px solid ${C.border}`,
          padding: '60px 40px', textAlign: 'center',
        }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📅</div>
          <div style={{ fontSize: 17, fontWeight: 700, color: C.text }}>Clinical Timeline</div>
          <p style={{ color: C.textDim, marginTop: 8, maxWidth: 440, margin: '8px auto 0' }}>
            Chronological view of all clinical events, lab visits, motor function tests, gene therapy doses, and hospitalizations.
          </p>
        </div>
      ) : (
        <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '20px 24px' }}>
          <div style={{ position: 'relative' }}>
            {/* Timeline line */}
            <div style={{
              position: 'absolute', left: 20, top: 0, bottom: 0,
              width: 2, background: C.border,
            }} />

            {events.map((ev, i) => (
              <div key={i} style={{ display: 'flex', gap: 16, marginBottom: 20, position: 'relative' }}>
                {/* Circle */}
                <div style={{
                  width: 40, height: 40, borderRadius: '50%',
                  background: ev.color + '20',
                  border: `2px solid ${ev.color}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0, zIndex: 1, fontSize: 16,
                }}>
                  {ev.icon}
                </div>

                {/* Content */}
                <div style={{ flex: 1, paddingTop: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{ev.label}</div>
                      {ev.detail && <div style={{ fontSize: 11, color: C.textDim, marginTop: 2 }}>{ev.detail}</div>}
                    </div>
                    <div style={{ fontSize: 11, color: C.textDim, flexShrink: 0, marginLeft: 12 }}>{ev.date}</div>
                  </div>
                  <span style={{
                    fontSize: 10, padding: '1px 7px', borderRadius: 4, marginTop: 5, display: 'inline-block',
                    background: ev.color + '15', color: ev.color, fontWeight: 600,
                  }}>
                    {ev.type}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
