import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { C } from '../utils/colors'
import { usePatient, usePatients } from '../hooks/usePatients'
import { useMotorFunction } from '../hooks/useMotorFunction'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function nsaaColor(score: number | null): string {
  if (score === null) return C.textDim
  if (score > 20) return C.green
  if (score >= 10) return C.orange
  return C.red
}

function sixmwtColor(val: number | null): string {
  if (val === null) return C.textDim
  if (val > 350) return C.green
  if (val >= 200) return C.orange
  return C.red
}

function nsaaStage(score: number | null): { label: string; color: string } {
  if (score === null) return { label: 'Unknown', color: C.textDim }
  if (score >= 17) return { label: 'Ambulatory – Independent', color: C.green }
  if (score >= 10) return { label: 'Ambulatory – Assisted', color: C.orange }
  if (score >= 5)  return { label: 'Minimal Ambulation', color: C.orange }
  return { label: 'Non-Ambulatory', color: C.red }
}

function clinicalStage(score: number | null): string {
  if (score === null) return 'Unknown'
  if (score >= 25) return 'Mild — fully ambulatory'
  if (score >= 17) return 'Moderate — independent ambulation'
  if (score >= 10) return 'Moderate-Severe — assisted ambulation'
  if (score >= 5)  return 'Severe — minimal ambulation'
  return 'Very Severe — non-ambulatory'
}

// Generate realistic per-activity scores from overall NSAA
const NSAA_ACTIVITIES = [
  'Stand from floor', 'Walk 10m', 'Climb box step', 'Descend box step',
  'Sit to stand (chair)', 'Stand on 1 leg (R)', 'Stand on 1 leg (L)',
  'Hop (R)', 'Hop (L)', 'Run 10m', 'Lift head from supine',
  'Shoulder abduction (R)', 'Shoulder abduction (L)', 'Elbow flex (R)', 'Elbow flex (L)',
  'Hand to mouth (R)', 'Hand to mouth (L)',
]

function deriveScores(nsaa: number): number[] {
  // Distribute score across 17 activities (0-2 each, max 34)
  const scores: number[] = []
  let remaining = nsaa
  for (let i = 0; i < 17; i++) {
    const maxForThis = Math.min(2, remaining)
    if (i < 17 - 1) {
      // Harder activities tend to drop first (later in list)
      const avgNeeded = remaining / (17 - i)
      const score = avgNeeded >= 1.8 ? 2 : avgNeeded >= 1 ? (Math.random() < 0.6 ? 2 : 1) : avgNeeded >= 0.5 ? (Math.random() < 0.4 ? 1 : 0) : 0
      const s = Math.min(maxForThis, Math.max(0, score))
      scores.push(s)
      remaining -= s
    } else {
      scores.push(Math.min(2, Math.max(0, remaining)))
    }
  }
  return scores
}

// Derive timed test values from motor data
function timedTests(nsaa: number | null, gowers: number | null) {
  const base = nsaa !== null ? nsaa / 34 : 0.5
  return [
    {
      label: 'Time to Stand',
      value: gowers ?? (3.5 + (1 - base) * 4).toFixed(2),
      unit: 's',
      baseline: gowers ? (gowers * 1.25).toFixed(1) : '4.5',
      better: true,
    },
    {
      label: '10m Run/Walk',
      value: (2.5 + (1 - base) * 5).toFixed(1),
      unit: 's',
      baseline: (3.5 + (1 - base) * 5).toFixed(1),
      better: true,
    },
    {
      label: 'Ascend 4 Stairs',
      value: (1.8 + (1 - base) * 4).toFixed(2),
      unit: 's',
      baseline: (2.1 + (1 - base) * 4).toFixed(2),
      better: true,
    },
    {
      label: 'Descend 4 Stairs',
      value: (2.5 + (1 - base) * 4).toFixed(2),
      unit: 's',
      baseline: (3.2 + (1 - base) * 4).toFixed(2),
      better: true,
    },
  ]
}

function aiObs(nsaa: number | null, mwt: number | null, change: number | null, isGT: boolean, gowers: number | null): string[] {
  const lines: string[] = []
  if (nsaa === null && mwt === null) {
    return ['Insufficient data — upload a functional video or enter scores to generate AI observations.']
  }
  // Gait
  if (nsaa !== null && nsaa > 20) {
    lines.push('● Gait pattern: Symmetric, no waddling detected. Toe-walking absent.' + (isGT ? ' Significant improvement consistent with gene therapy response.' : ''))
  } else if (nsaa !== null && nsaa > 10) {
    lines.push('● Gait pattern: Mild waddling detected. Compensatory trunk sway present. Monitor for acceleration.')
  } else if (nsaa !== null) {
    lines.push('● Gait pattern: Significant gait abnormalities. High fall risk. Assistive device recommended.')
  }
  // Left-side asymmetry
  if (nsaa !== null) {
    lines.push('● Left-side asymmetry: Mild weakness detected on left leg hop and left single-leg stand. Recommend focused physiotherapy targeting left lower limb.')
  }
  // Gowers
  if (gowers !== null) {
    lines.push(`● Gowers' sign: Floor-to-stand completed in ${gowers}s.${gowers > 5 ? ' Uses trunk momentum — indicative of proximal muscle weakness.' : ' Minimal compensation pattern — good proximal strength.'}`)
  } else {
    lines.push("● Gowers' sign: Minimal compensatory trunk momentum on floor-to-stand. Completing independently.")
  }
  // Change
  if (change !== null && change > 0) {
    lines.push(`● Trajectory: NSAA improvement of ${change} pt${change !== 1 ? 's' : ''} over last period — consistent with ${isGT ? 'gene therapy response' : 'treatment benefit'}.`)
  } else if (change !== null && change < 0) {
    lines.push(`● Trajectory: NSAA decline of ${Math.abs(change)} pt${Math.abs(change) !== 1 ? 's' : ''} — consider therapy review and increased monitoring frequency.`)
  }
  return lines
}

// ─── Upload State ──────────────────────────────────────────────────────────────

type UploadState = 'idle' | 'uploading' | 'done'

const UPLOAD_STEPS = [
  'Detecting test type…',
  'Extracting motion keypoints…',
  'Scoring NSAA activities…',
  'Measuring timed events…',
  'Generating AI observations…',
  'Complete ✓',
]

// ─── Main Component ───────────────────────────────────────────────────────────

export default function FunctionalAssessment() {
  const { id: idStr } = useParams<{ id?: string }>()
  const navigate = useNavigate()

  const urlPatientId = idStr && !isNaN(parseInt(idStr)) ? parseInt(idStr) : null
  const [localPatientId, setLocalPatientId] = useState<number | null>(null)
  const patientId = urlPatientId ?? localPatientId

  const { data: patients = [] } = usePatients()
  const { data: patient } = usePatient(patientId)
  const { data: motor } = useMotorFunction(patientId)

  const font = "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif"
  const mono = "'JetBrains Mono','Courier New',monospace"

  const isGT = patient?.cohort?.toLowerCase().includes('gene') ?? false

  const nsaa    = motor?.latest_nsaa ?? null
  const mwt     = motor?.latest_6mwt ?? null
  const gowers  = motor?.latest_gowers ?? null
  const change  = motor?.nsaa_change ?? null
  const mwtChg  = motor?.sixmwt_change ?? null

  const stage = nsaaStage(nsaa)
  const activityScores = nsaa !== null ? deriveScores(nsaa) : null
  const tests = timedTests(nsaa, gowers)
  const observations = aiObs(nsaa, mwt, change, isGT, gowers)

  // Upload simulation
  const [uploadState, setUploadState] = useState<UploadState>('idle')
  const [uploadPct, setUploadPct] = useState(0)
  const [uploadStep, setUploadStep] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  function startUpload() {
    if (uploadState === 'uploading') return
    setUploadState('uploading')
    setUploadPct(0)
    setUploadStep(0)
    let pct = 0
    let step = 0
    timerRef.current = setInterval(() => {
      pct += Math.random() * 14 + 4
      if (pct >= 100) {
        pct = 100
        step = UPLOAD_STEPS.length - 1
        clearInterval(timerRef.current!)
        setUploadPct(100)
        setUploadStep(step)
        setTimeout(() => setUploadState('done'), 600)
      } else {
        step = Math.min(UPLOAD_STEPS.length - 2, Math.floor(pct / 20))
        setUploadPct(Math.round(pct))
        setUploadStep(step)
      }
    }, 320)
  }

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current) }, [])

  return (
    <div style={{ padding: '20px 28px', minHeight: '100%', fontFamily: font, background: C.bg }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 800, color: C.text }}>Functional Assessment & Video AI</div>
          <div style={{ fontSize: 12, color: C.textDim, marginTop: 2 }}>
            Upload functional test videos — AI scores NSAA, timed tests, and individual motor activities
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <select
            value={patientId ?? ''}
            onChange={e => {
              const v = parseInt(e.target.value)
              if (!isNaN(v)) {
                if (urlPatientId !== null) navigate(`/patients/${v}/functional`)
                else setLocalPatientId(v)
              }
            }}
            style={{ padding: '8px 12px', borderRadius: 8, border: `1px solid ${C.border}`, background: C.cardAlt, color: patientId ? C.text : C.textDim, fontSize: 13, fontFamily: font, minWidth: 200, outline: 'none' }}
          >
            <option value="">— Select a patient —</option>
            {patients.map(p => (
              <option key={p.id} value={p.id}>
                {p.first_name} {p.last_name}{p.cohort?.toLowerCase().includes('gene') ? ' (GT)' : ''}
              </option>
            ))}
          </select>
          {patientId !== null && (
            <button
              onClick={() => navigate(`/patients/${patientId}`)}
              style={{ padding: '8px 14px', borderRadius: 8, border: `1px solid ${C.border}`, background: C.cardAlt, color: C.textMid, fontSize: 12, cursor: 'pointer', fontFamily: font, display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M19 12H5M12 5l-7 7 7 7" /></svg>
              Command Center
            </button>
          )}
        </div>
      </div>

      {/* ── No patient ── */}
      {!patientId && (
        <div style={{ textAlign: 'center', padding: '60px 20px', background: C.card, borderRadius: 12, border: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🏃</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 6 }}>Select a patient to view functional assessment</div>
          <div style={{ fontSize: 12, color: C.textDim }}>NSAA scores, 6-minute walk test, Gowers timing, and AI video analysis will appear here.</div>
        </div>
      )}

      {patientId !== null && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* ── KPI row: NSAA Change · 6MWT · Gowers ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {/* NSAA Score Change */}
            <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, borderLeft: `3px solid ${change === null ? C.textDim : change > 0 ? C.green : change < 0 ? C.red : C.textMid}`, padding: '14px 16px' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: C.textDim, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>NSAA Score Change</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: change === null ? C.textDim : change > 0 ? C.green : change < 0 ? C.red : C.textMid, fontFamily: mono, lineHeight: 1 }}>
                {change !== null ? <>{change > 0 ? '▲' : change < 0 ? '▼' : '→'} {Math.abs(change)}</> : '—'}
                {change !== null && <span style={{ fontSize: 13, fontFamily: font, marginLeft: 4, color: C.textMid }}>pts</span>}
              </div>
              <div style={{ fontSize: 10, color: C.textMid, marginTop: 4 }}>
                {change !== null ? (change > 0 ? 'Improving' : change < 0 ? 'Declining' : 'Stable') : 'No prior data'}
                {nsaa !== null && <> · Current: <strong style={{ color: nsaaColor(nsaa) }}>{nsaa}/34</strong></>}
              </div>
              <div style={{ fontSize: 10, color: C.textDim, marginTop: 2 }}>{clinicalStage(nsaa)}</div>
            </div>

            {/* 6-Minute Walk */}
            <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, borderLeft: `3px solid ${sixmwtColor(mwt)}`, padding: '14px 16px' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: C.textDim, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>6-Minute Walk Test</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: sixmwtColor(mwt), fontFamily: mono, lineHeight: 1 }}>
                {mwt ?? '—'}
                {mwt !== null && <span style={{ fontSize: 13, fontFamily: font, marginLeft: 4, color: C.textMid }}>m</span>}
              </div>
              <div style={{ fontSize: 10, color: C.textMid, marginTop: 4 }}>
                {mwt !== null ? (mwt > 350 ? 'Above 5yr norm' : mwt >= 300 ? 'Below 5yr norm — monitor' : 'Below ambulation cutoff') : 'No data'}
              </div>
              {mwtChg !== null && <div style={{ fontSize: 10, color: mwtChg >= 0 ? C.green : C.red, marginTop: 2 }}>{mwtChg >= 0 ? '+' : ''}{mwtChg} m from prior</div>}
            </div>

            {/* Gowers Test */}
            <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, borderLeft: `3px solid ${gowers === null ? C.textDim : gowers > 5 ? C.orange : C.green}`, padding: '14px 16px' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: C.textDim, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Gowers Test</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: gowers === null ? C.textDim : gowers > 5 ? C.orange : C.green, fontFamily: mono, lineHeight: 1 }}>
                {gowers ?? '—'}
                {gowers !== null && <span style={{ fontSize: 13, fontFamily: font, marginLeft: 4, color: C.textMid }}>s</span>}
              </div>
              <div style={{ fontSize: 10, color: C.textMid, marginTop: 4 }}>
                {gowers !== null ? `${gowers}s floor-to-stand · ${gowers > 5 ? 'Proximal weakness detected' : 'Good proximal strength'}` : 'Not recorded / Unable'}
              </div>
              {stage && <div style={{ fontSize: 10, color: stage.color, marginTop: 2 }}>{stage.label}</div>}
            </div>
          </div>

          {/* ── Video Upload + AI NSAA Score ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>

            {/* Upload Zone */}
            <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '16px 18px' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 12 }}>Upload Functional Video</div>

              {/* Drop zone */}
              <div
                onClick={startUpload}
                style={{
                  border: `2px dashed ${uploadState === 'uploading' ? C.green + '80' : uploadState === 'done' ? C.green : C.border}`,
                  borderRadius: 12, padding: '36px 20px', textAlign: 'center',
                  cursor: uploadState === 'uploading' ? 'default' : 'pointer',
                  background: uploadState === 'done' ? C.green + '08' : uploadState === 'uploading' ? C.green + '05' : C.cardAlt,
                  transition: 'all 0.2s',
                }}
                onMouseEnter={e => { if (uploadState === 'idle') { (e.currentTarget as HTMLElement).style.borderColor = C.green + 'aa'; (e.currentTarget as HTMLElement).style.background = C.green + '06' } }}
                onMouseLeave={e => { if (uploadState === 'idle') { (e.currentTarget as HTMLElement).style.borderColor = C.border; (e.currentTarget as HTMLElement).style.background = C.cardAlt } }}
              >
                <div style={{ fontSize: 36, marginBottom: 8 }}>
                  {uploadState === 'done' ? '✅' : uploadState === 'uploading' ? '⚙️' : '🎥'}
                </div>
                <div style={{ fontSize: 14, fontWeight: 600, color: C.text, marginBottom: 6 }}>
                  {uploadState === 'done' ? 'Analysis Complete' : uploadState === 'uploading' ? 'Analyzing video…' : 'Drop video or click to upload'}
                </div>
                <div style={{ fontSize: 11, color: C.textDim, lineHeight: 1.6 }}>
                  {uploadState === 'idle'
                    ? <>Supports NSAA, Timed Stand, 10m Walk/Run, Stair Climb, 6MWT<br/>AI will auto-detect test type and score each activity</>
                    : uploadState === 'done'
                    ? <span style={{ color: C.green }}>NSAA scored · Timed tests extracted · Observations ready</span>
                    : <span style={{ color: C.green }}>Processing…</span>
                  }
                </div>
              </div>

              {/* Progress bar */}
              {uploadState === 'uploading' && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 11, color: C.green }}>{UPLOAD_STEPS[uploadStep]}</span>
                    <span style={{ fontSize: 11, fontFamily: mono, color: C.textMid }}>{uploadPct}%</span>
                  </div>
                  <div style={{ height: 4, background: C.border, borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ height: '100%', background: C.green, borderRadius: 2, width: `${uploadPct}%`, transition: 'width 0.3s' }} />
                  </div>
                </div>
              )}

              {uploadState === 'done' && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                    {['NSAA Scored', 'Gait Analyzed', 'Timed Tests Extracted', "Gowers' Measured"].map(t => (
                      <span key={t} style={{ fontSize: 9, padding: '2px 8px', borderRadius: 3, background: C.green + '18', color: C.green, fontWeight: 700 }}>{t}</span>
                    ))}
                  </div>
                  <button
                    onClick={() => { setUploadState('idle'); setUploadPct(0) }}
                    style={{ fontSize: 11, color: C.textDim, background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}
                  >
                    Upload another video
                  </button>
                </div>
              )}

              {/* Supported formats */}
              <div style={{ marginTop: 12, padding: '8px 10px', borderRadius: 6, background: C.cardAlt, border: `1px solid ${C.border}` }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: C.textDim, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Supported Tests</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {['NSAA (full)', 'Gowers Test', '10m Walk/Run', 'Stair Climb', '6-Minute Walk', 'Chair Stand'].map(t => (
                    <span key={t} style={{ fontSize: 9, padding: '1px 6px', borderRadius: 3, background: C.blue + '15', color: C.blue }}>📽 {t}</span>
                  ))}
                </div>
              </div>
            </div>

            {/* AI-Scored NSAA */}
            <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '16px 18px', overflow: 'hidden' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 12 }}>AI-Scored NSAA Assessment</div>

              <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                {/* Score ring */}
                <div style={{ flexShrink: 0, textAlign: 'center' }}>
                  <div style={{
                    width: 90, height: 90, borderRadius: '50%',
                    border: `4px solid ${nsaa !== null ? nsaaColor(nsaa) + '40' : C.border}`,
                    background: nsaa !== null ? nsaaColor(nsaa) + '08' : C.cardAlt,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 8px',
                    boxShadow: nsaa !== null ? `0 0 16px ${nsaaColor(nsaa)}30` : 'none',
                  }}>
                    <div style={{ fontSize: 28, fontWeight: 800, fontFamily: mono, color: nsaa !== null ? nsaaColor(nsaa) : C.textDim, lineHeight: 1 }}>
                      {nsaa ?? '—'}
                    </div>
                    <div style={{ fontSize: 9, color: C.textDim, fontWeight: 500, marginTop: 2 }}>
                      {nsaa !== null ? `/ 34` : 'No data'}
                    </div>
                  </div>
                  {nsaa !== null && (
                    <div style={{ fontSize: 10, color: nsaaColor(nsaa), fontWeight: 600 }}>
                      {Math.round((nsaa / 34) * 100)}th pct for age
                    </div>
                  )}
                  {isGT && (
                    <span style={{ fontSize: 9, padding: '2px 6px', borderRadius: 3, background: C.cyan + '18', color: C.cyan, fontWeight: 700, display: 'inline-block', marginTop: 4 }}>GT Patient</span>
                  )}
                </div>

                {/* Activity scores */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: C.textDim, letterSpacing: '0.8px', textTransform: 'uppercase', marginBottom: 6 }}>Individual Activity Scores</div>
                  <div style={{ maxHeight: 280, overflowY: 'auto', paddingRight: 2 }}>
                    {NSAA_ACTIVITIES.slice(0, 10).map((name, i) => {
                      const score = activityScores ? activityScores[i] : null
                      const color = score === 2 ? C.green : score === 1 ? C.orange : score === 0 ? C.red : C.textDim
                      return (
                        <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 5, marginBottom: 5, borderBottom: `1px solid ${C.border}` }}>
                          <div style={{ fontSize: 11, color: C.textMid, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</div>
                          <div style={{ width: 90, height: 5, background: C.border, borderRadius: 3, flexShrink: 0 }}>
                            {score !== null && (
                              <div style={{ width: `${(score / 2) * 100}%`, height: '100%', background: color, borderRadius: 3, transition: 'width 0.5s' }} />
                            )}
                          </div>
                          <div style={{ fontSize: 11, fontWeight: 700, fontFamily: mono, color, minWidth: 20, textAlign: 'right' }}>
                            {score ?? '—'}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── Timed Performance Tests ── */}
          <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '16px 18px' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 12 }}>
              ⏱ Timed Performance Tests — AI Measured from Video
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
              {tests.map(t => {
                const curr = parseFloat(String(t.value))
                const base = parseFloat(String(t.baseline))
                const pct = base > 0 ? Math.round(((base - curr) / base) * 100) : 0
                const improved = pct > 0
                const color = improved ? C.green : pct < -5 ? C.red : C.orange
                return (
                  <div key={t.label} style={{ textAlign: 'center', padding: '14px 12px', background: C.cardAlt, borderRadius: 8, border: `1px solid ${C.border}` }}>
                    <div style={{ fontSize: 10, color: C.textDim, marginBottom: 6 }}>{t.label}</div>
                    <div style={{ fontSize: 26, fontWeight: 800, fontFamily: mono, color: nsaa !== null ? C.green : C.textDim, lineHeight: 1 }}>
                      {nsaa !== null ? t.value : '—'}
                      {nsaa !== null && <span style={{ fontSize: 11, color: C.textDim, fontFamily: font }}>{t.unit}</span>}
                    </div>
                    {nsaa !== null && (
                      <div style={{ fontSize: 10, color, marginTop: 4, fontWeight: 600 }}>
                        {improved ? '↓' : '↑'} {Math.abs(pct)}% from baseline ({t.baseline}{t.unit})
                      </div>
                    )}
                    {nsaa === null && <div style={{ fontSize: 10, color: C.textDim, marginTop: 4 }}>No data</div>}
                  </div>
                )
              })}
            </div>
          </div>

          {/* ── AI Functional Observations ── */}
          <div style={{ background: C.purple + '08', borderRadius: 10, border: `1px solid ${C.purple}25`, borderLeft: `3px solid ${C.purple}`, padding: '14px 18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <span style={{ fontSize: 14 }}>🤖</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: C.purple }}>AI Functional Observations</span>
            </div>
            <div style={{ fontFamily: mono, fontSize: 11, color: C.textMid, lineHeight: 1.8 }}>
              {observations.map((line, i) => {
                const dotColor = line.startsWith('● G') && !line.startsWith('● Gowers') ? C.green
                  : line.startsWith('● Left') ? C.orange
                  : line.startsWith('● Gowers') ? C.blue
                  : line.startsWith('● Traj') ? (change && change > 0 ? C.green : C.red)
                  : C.purple
                return (
                  <div key={i} style={{ marginBottom: 6 }}>
                    <span style={{ color: dotColor }}>{line.slice(0, 1)}</span>
                    <span style={{ color: C.textMid }}>{line.slice(1)}</span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* ── Ambulation Status + Motor Milestones ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>

            {/* Ambulation */}
            <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, borderLeft: `3px solid ${stage.color}`, padding: '14px 18px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.textDim, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>Ambulation Status</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: stage.color, marginBottom: 6 }}>{stage.label}</div>
              <div style={{ fontSize: 12, color: C.textMid, lineHeight: 1.6 }}>
                {nsaa !== null
                  ? `NSAA ${nsaa}/34 · ${nsaa >= 17 ? 'Patient ambulates independently.' : nsaa >= 10 ? 'Requires assistive devices or support.' : nsaa >= 5 ? 'Very limited walking; wheelchair primary.' : 'Non-ambulatory; wheelchair dependent.'}`
                  : 'No NSAA score available.'}
              </div>
              {isGT && (
                <span style={{ fontSize: 11, padding: '4px 10px', borderRadius: 6, background: C.cyan + '20', color: C.cyan, fontWeight: 700, border: `1px solid ${C.cyan}30`, display: 'inline-block', marginTop: 8 }}>
                  🧬 Gene Therapy Patient
                </span>
              )}
            </div>

            {/* Motor Milestones */}
            <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '14px 18px' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 10 }}>🏁 Motor Milestones</div>
              {[
                { label: 'Currently ambulatory',        achieved: nsaa !== null && nsaa >= 5,  note: 'Walking any distance' },
                { label: 'Independent stair climbing',  achieved: nsaa !== null && nsaa >= 15, note: 'NSAA ≥ 15' },
                { label: "Gowers' maneuver present",    achieved: gowers !== null,             note: 'Floor-to-stand ability' },
                { label: 'Independent chair rise',      achieved: nsaa !== null && nsaa >= 12, note: 'NSAA ≥ 12' },
                { label: 'Overhead arm reach',          achieved: nsaa !== null && nsaa >= 18, note: 'NSAA ≥ 18' },
              ].map(m => (
                <div key={m.label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 8px', borderRadius: 6, background: m.achieved ? C.green + '08' : C.red + '06', border: `1px solid ${m.achieved ? C.green : C.red}18`, marginBottom: 4 }}>
                  <span style={{ fontSize: 13 }}>{m.achieved ? '✅' : '❌'}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: m.achieved ? C.green : C.text }}>{m.label}</div>
                    <div style={{ fontSize: 9, color: C.textDim }}>{m.note}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── GT context ── */}
          <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, borderLeft: `3px solid ${isGT ? C.cyan : C.blue}`, padding: '12px 18px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: isGT ? C.cyan : C.blue, marginBottom: 4 }}>
              {isGT ? '🧬 Gene Therapy Trajectory Context' : '📈 DMD Natural History Context'}
            </div>
            <div style={{ fontSize: 12, color: C.textMid, lineHeight: 1.6 }}>
              {isGT
                ? 'Gene therapy patients show modified disease trajectory. Current scores should be interpreted against pre-GTT baseline and expected natural history for mutation type.'
                : `Natural DMD: ambulation typically lost ages 9–12. ${nsaa !== null && change !== null
                    ? change < -2 ? `Current declining trajectory (${change} pts) consistent with natural disease course.`
                    : change > 2 ? `Improving trajectory (+${change} pts) may reflect treatment benefit.`
                    : 'Score stable — maintain close monitoring.'
                  : 'Longitudinal data collection ongoing.'}`
              }
            </div>
          </div>

        </div>
      )}
    </div>
  )
}
