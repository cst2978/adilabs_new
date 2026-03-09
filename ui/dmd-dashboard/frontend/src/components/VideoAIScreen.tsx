import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { C } from '../utils/colors'

// ─── Constants ────────────────────────────────────────────────────────────────

const BG      = '#060A12'
const CARD    = '#0E1729'
const BORDER  = '#1A2540'
const GREEN   = '#00D9A6'
const RED     = '#FF5A6E'
const ORANGE  = '#FF9F43'
const BLUE    = '#3B8BF5'
const PURPLE  = '#A57BFF'
const PINK    = '#E060A0'
const TEXT    = '#E0E6EF'
const TEXT_MID = '#8AA0C0'
const TEXT_DIM = '#5A7094'

// ─── Types ────────────────────────────────────────────────────────────────────

type UploadState = 'idle' | 'uploading' | 'done'

// ─── Activity Data ────────────────────────────────────────────────────────────

const ACTIVITIES = [
  { name: 'Sit-to-Stand',       score: 2, max: 2 },
  { name: 'Walk 10m',           score: 2, max: 2 },
  { name: 'Stair Climb',        score: 1, max: 2 },
  { name: 'Stand 1-Leg (L)',    score: 1, max: 2 },
  { name: 'Hop (L)',            score: 1, max: 2 },
  { name: 'Run 10m',            score: 2, max: 2 },
]

const TIMED = [
  { label: 'Time to Stand', value: '2.97s', trend: '↓20% faster', color: GREEN },
  { label: '10m Run/Walk',  value: '3.5s',  trend: '↓17% faster', color: GREEN },
  { label: 'Ascend Stairs', value: '3.1s',  trend: '↓15% faster', color: GREEN },
  { label: 'Descend Stairs',value: '2.8s',  trend: '↓12% faster', color: GREEN },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function activityColor(score: number): string {
  if (score === 2) return GREEN
  if (score === 1) return ORANGE
  return RED
}

function activityBg(score: number): string {
  if (score === 2) return GREEN + '1A'
  if (score === 1) return ORANGE + '1A'
  return RED + '1A'
}

// ─── SVG Score Ring ───────────────────────────────────────────────────────────

function ScoreRing() {
  const r = 36
  const circumference = 2 * Math.PI * r // ≈ 226.2
  const score = 30
  const total = 34
  const filled = (score / total) * circumference
  const font = "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif"
  const mono = "'JetBrains Mono','Courier New',monospace"

  return (
    <div style={{ textAlign: 'center', flexShrink: 0 }}>
      <div style={{ position: 'relative', width: 90, height: 90, margin: '0 auto 8px' }}>
        <svg width={90} height={90} style={{ position: 'absolute', top: 0, left: 0 }}>
          {/* Track */}
          <circle
            cx={45} cy={45} r={r}
            fill="none"
            stroke={GREEN + '20'}
            strokeWidth={7}
          />
          {/* Progress */}
          <circle
            cx={45} cy={45} r={r}
            fill="none"
            stroke={GREEN}
            strokeWidth={7}
            strokeLinecap="round"
            strokeDasharray={`${filled} ${circumference - filled}`}
            strokeDashoffset={circumference / 4}
            style={{ filter: `drop-shadow(0 0 6px ${GREEN}90)` }}
          />
        </svg>
        {/* Center text */}
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ fontSize: 22, fontWeight: 800, color: GREEN, fontFamily: mono, lineHeight: 1 }}>30</span>
          <span style={{ fontSize: 9, color: TEXT_DIM, fontFamily: font }}>/34</span>
        </div>
      </div>
      <div style={{ fontSize: 10, color: GREEN, fontWeight: 600 }}>88th %ile</div>
      <span style={{ fontSize: 9, padding: '2px 7px', borderRadius: 3, background: PURPLE + '20', color: PURPLE, fontWeight: 700, display: 'inline-block', marginTop: 6, letterSpacing: '0.5px' }}>AI SCORED</span>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function VideoAIScreen() {
  const { id: patientId } = useParams<{ id?: string }>()

  const font = "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif"
  const mono = "'JetBrains Mono','Courier New',monospace"

  // Upload state
  const [uploadState, setUploadState] = useState<UploadState>('idle')
  const [uploadPct, setUploadPct]     = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const timerRef     = useRef<ReturnType<typeof setInterval> | null>(null)

  function triggerUpload() {
    if (uploadState !== 'idle') return
    fileInputRef.current?.click()
    setTimeout(() => startUpload(), 300)
  }

  function startUpload() {
    if (uploadState === 'uploading') return
    setUploadState('uploading')
    setUploadPct(0)
    let pct = 0
    // Animate progress to 100% over ~3 seconds
    timerRef.current = setInterval(() => {
      pct += 100 / (3000 / 150) // ~150ms tick → ~3s total
      if (pct >= 100) {
        pct = 100
        clearInterval(timerRef.current!)
        setUploadPct(100)
        setTimeout(() => setUploadState('done'), 400)
      } else {
        setUploadPct(Math.round(pct))
      }
    }, 150)
  }

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current) }, [])

  return (
    <div style={{ padding: '20px 28px', minHeight: '100%', fontFamily: font, background: BG }}>

      {/* ── Header ── */}
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontSize: 20, fontWeight: 800, color: TEXT }}>🎥 NSAA Video Assessment</div>
        <div style={{ fontSize: 12, color: TEXT_DIM, marginTop: 2 }}>
          AI-scored functional video analysis · Patient {patientId ? `P-${patientId}` : '—'}
        </div>
      </div>

      {/* ── 2-column grid ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>

        {/* ══════════════════════════════════════════════════════
            LEFT PANEL — AI-Scored NSAA Assessment
        ══════════════════════════════════════════════════════ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ background: CARD, borderRadius: 12, border: `1px solid ${BORDER}`, padding: '18px 20px' }}>

            {/* Panel header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: TEXT }}>AI-Scored NSAA Assessment</div>
              <span style={{ fontSize: 9, padding: '3px 8px', borderRadius: 3, background: PURPLE + '20', color: PURPLE, fontWeight: 700, letterSpacing: '0.6px' }}>AI SCORED</span>
            </div>

            {/* Score ring + activity table row */}
            <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start' }}>
              <ScoreRing />

              {/* Activity breakdown */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: TEXT_DIM, letterSpacing: '0.8px', textTransform: 'uppercase', marginBottom: 8 }}>Activity Breakdown</div>
                {ACTIVITIES.map(act => {
                  const color = activityColor(act.score)
                  const bg    = activityBg(act.score)
                  return (
                    <div key={act.name} style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      paddingBottom: 6, marginBottom: 6,
                      borderBottom: `1px solid ${BORDER}`,
                    }}>
                      {/* Name */}
                      <div style={{ fontSize: 11, color: TEXT_MID, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {act.name}
                      </div>
                      {/* Score badge */}
                      <span style={{
                        fontSize: 9, fontWeight: 700, fontFamily: mono,
                        padding: '1px 6px', borderRadius: 3,
                        background: bg, color: color, flexShrink: 0,
                      }}>
                        {act.score}/{act.max}
                      </span>
                      {/* Mini progress bar */}
                      <div style={{ width: 56, height: 5, background: BORDER, borderRadius: 3, flexShrink: 0 }}>
                        <div style={{
                          width: `${(act.score / act.max) * 100}%`,
                          height: '100%', background: color, borderRadius: 3,
                          transition: 'width 0.4s',
                        }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Timed tests mini-grid (2×2) */}
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: TEXT_DIM, letterSpacing: '0.8px', textTransform: 'uppercase', marginBottom: 8 }}>Timed Performance Tests</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {TIMED.map(t => (
                  <div key={t.label} style={{
                    background: BG, borderRadius: 8, border: `1px solid ${BORDER}`,
                    padding: '10px 12px', textAlign: 'center',
                  }}>
                    <div style={{ fontSize: 9, color: TEXT_DIM, marginBottom: 4 }}>{t.label}</div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: GREEN, fontFamily: mono, lineHeight: 1 }}>{t.value}</div>
                    <div style={{ fontSize: 9, color: GREEN, marginTop: 4, fontWeight: 600 }}>{t.trend}</div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* ══════════════════════════════════════════════════════
            RIGHT PANEL — Upload + Provider Notes
        ══════════════════════════════════════════════════════ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

          {/* Upload zone card */}
          <div style={{ background: CARD, borderRadius: 12, border: `1px solid ${BORDER}`, padding: '18px 20px' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: TEXT, marginBottom: 12 }}>Video Upload</div>

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".mp4,.mov,.avi"
              style={{ display: 'none' }}
              onChange={() => { /* handled via triggerUpload simulation */ }}
            />

            {/* Drop zone */}
            {uploadState === 'idle' && (
              <div
                onClick={triggerUpload}
                style={{
                  border: `2px dashed ${BORDER}`,
                  borderRadius: 10, padding: '32px 20px', textAlign: 'center',
                  cursor: 'pointer', background: BG, transition: 'all 0.2s',
                }}
                onMouseEnter={e => {
                  const el = e.currentTarget as HTMLElement
                  el.style.borderColor = GREEN + 'aa'
                  el.style.background  = GREEN + '06'
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget as HTMLElement
                  el.style.borderColor = BORDER
                  el.style.background  = BG
                }}
              >
                <div style={{ fontSize: 48, marginBottom: 10 }}>🎥</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: TEXT, marginBottom: 6 }}>Drop video or click to upload</div>
                <div style={{ fontSize: 11, color: TEXT_DIM }}>.mp4 · .mov · .avi</div>
              </div>
            )}

            {/* Uploading state */}
            {uploadState === 'uploading' && (
              <div style={{ border: `2px dashed ${GREEN + '60'}`, borderRadius: 10, padding: '24px 20px', textAlign: 'center', background: GREEN + '05' }}>
                <div style={{ fontSize: 11, color: GREEN, marginBottom: 10, fontWeight: 600 }}>Analyzing gait patterns…</div>
                <div style={{ height: 6, background: BORDER, borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', background: GREEN, borderRadius: 3,
                    width: `${uploadPct}%`, transition: 'width 0.15s linear',
                  }} />
                </div>
                <div style={{ fontSize: 10, color: TEXT_DIM, marginTop: 6, fontFamily: mono }}>{uploadPct}%</div>
              </div>
            )}

            {/* Done state */}
            {uploadState === 'done' && (
              <div style={{ border: `2px solid ${GREEN + '40'}`, borderRadius: 10, padding: '20px', textAlign: 'center', background: GREEN + '06' }}>
                <div style={{ fontSize: 28, marginBottom: 6 }}>✅</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: GREEN, marginBottom: 10 }}>Analysis complete</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 10 }}>
                  {['NSAA Scored', 'Gait Analyzed', 'Timed Tests', "Gowers' Measured"].map(tag => (
                    <span key={tag} style={{ fontSize: 9, padding: '2px 8px', borderRadius: 3, background: GREEN + '18', color: GREEN, fontWeight: 700 }}>{tag}</span>
                  ))}
                </div>
                <button
                  onClick={() => { setUploadState('idle'); setUploadPct(0) }}
                  style={{ fontSize: 11, color: TEXT_DIM, background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', padding: 0, fontFamily: font }}
                >
                  Upload another video
                </button>
              </div>
            )}
          </div>

          {/* Provider Annotations */}
          <div style={{ background: CARD, borderRadius: 12, border: `1px solid ${BORDER}`, padding: '18px 20px' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: TEXT, marginBottom: 12 }}>Provider Annotations</div>

            {/* Dr. Castro */}
            <div style={{ borderLeft: `3px solid ${BLUE}`, paddingLeft: 12, marginBottom: 12 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: BLUE, marginBottom: 3 }}>Dr. Castro (Neurology)</div>
              <div style={{ fontSize: 12, color: TEXT_MID, lineHeight: 1.6 }}>
                Compensatory arm use during sit-to-stand. Mild Gowers' pattern emerging.
              </div>
            </div>

            {/* PT */}
            <div style={{ borderLeft: `3px solid ${PINK}`, paddingLeft: 12, marginBottom: 12 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: PINK, marginBottom: 3 }}>PT (Physical Therapy)</div>
              <div style={{ fontSize: 12, color: TEXT_MID, lineHeight: 1.6 }}>
                Left-side asymmetry worsening. Recommend update to home exercise plan.
              </div>
            </div>

            {/* AI Analysis */}
            <div style={{ borderLeft: `3px solid ${PURPLE}`, paddingLeft: 12 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: PURPLE, marginBottom: 3 }}>🤖 AI Analysis</div>
              <div style={{ fontSize: 12, color: TEXT_MID, lineHeight: 1.6 }}>
                14% slower transition vs Jan assessment. Step symmetry 0.82 — declining trend.
              </div>
            </div>
          </div>

          {/* L2 — AI Insight */}
          <div style={{ background: PURPLE + '08', borderRadius: 10, border: `1px solid ${PURPLE}25`, borderLeft: `3px solid ${PURPLE}`, padding: '14px 16px' }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: PURPLE, textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 6 }}>L2 · AI Insight</div>
            <div style={{ fontSize: 12, color: TEXT_MID, lineHeight: 1.7 }}>
              Gowers' pattern detected in sit-to-stand. Based on current L-side asymmetry trajectory (0.82→0.79 over 3 months), full Gowers' emergence predicted in ~6 months if left-side weakness continues.
            </div>
          </div>

          {/* L3 — Recommended Action */}
          <div style={{ background: GREEN + '06', borderRadius: 10, border: `1px solid ${GREEN}25`, borderLeft: `3px solid ${GREEN}`, padding: '14px 16px' }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: GREEN, textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 6 }}>L3 · Recommended Action</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ fontSize: 12, color: TEXT_MID, lineHeight: 1.7, flex: 1 }}>
                Auto-flag for PT review next week. Enable home video auto-scoring program.
              </div>
              <button style={{
                padding: '7px 14px', borderRadius: 7,
                background: GREEN, color: '#000',
                fontWeight: 700, fontSize: 11,
                border: 'none', cursor: 'pointer',
                fontFamily: font, flexShrink: 0,
                boxShadow: `0 0 12px ${GREEN}40`,
              }}>
                Enable
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
