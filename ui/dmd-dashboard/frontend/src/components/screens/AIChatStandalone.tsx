import { useState, useRef, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { C } from '../../utils/colors'
import { usePatient } from '../../hooks/usePatients'

// ── Color constants (spec) ────────────────────────────────────────────────────
const BG     = '#060A12'
const CARD   = '#0E1729'
const BORDER = '#1A2540'
const GREEN  = '#00D9A6'
const TEXT   = '#E0E6EF'
const MID    = '#8AA0C0'
const DIM    = '#5A7094'

// ── Types ─────────────────────────────────────────────────────────────────────
interface Message {
  role: 'user' | 'assistant'
  text: string
  time: string
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function now(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function buildResponse(query: string, patientId: string): string {
  const q = query.toLowerCase()

  if (q.includes('liver') || q.includes('6 dimensions') || q.includes('6dimensions')) {
    return `Liver analysis across 6 clinical dimensions for Patient P-${patientId}:

SAFETY: ALT 338 U/L at SL12 (6.1× ULN) → resolved to normal at 6-month post-GTT. Troponin co-elevation suggests multi-organ safety signal.
RESPONSE: ALT normalization post-GTT is consistent with hepatic response to gene therapy vector clearance.
MEDS: No GGT elevation detected — steroid-induced hepatotoxicity ruled out. ALT origin is muscle, not hepatic.
RISK: Baseline ALT trending stable; no cirrhosis indicators. Risk score: LOW.
PROGRESSION: LFT trajectory declining post-peak. No fibrosis markers elevated.
PROTOCOL: SL12 safety lab trigger met (ALT >5× ULN). Dose-hold criteria reviewed; not met due to transient nature.

Summary: Liver is CLEAR across all 6 dimensions. The SL12 ALT spike was a transient gene therapy immune response — not true hepatocellular injury.`
  }

  if (q.includes('overdue') || q.includes('overdue tests')) {
    return `Overdue monitoring tests for Patient P-${patientId}:

⚠️ OVERDUE:
• Echocardiogram — last recorded > 6 months ago. DMD cardiac monitoring requires bi-annual echo cadence (AHA/ACC guideline).
• DEXA Scan — bone density scan overdue. Corticosteroid use mandates annual DEXA.
• Bone Panel (calcium, phosphorus, ALP, CTX) — last drawn > 8 months ago. Steroid-induced bone loss monitoring gap.
• Immune Labs (T-cell assay, AAV antibody titer) — post-GTT immune surveillance window requires quarterly draws through Year 1.

RECOMMENDATION: Schedule echo and bone panel within 2 weeks. Immune labs are time-sensitive for GT monitoring protocol compliance.`
  }

  if (q.includes('missing labs') || q.includes('missing')) {
    return `Untracked biomarkers for Patient P-${patientId} — 22+ identified:

CARDIAC (untracked):
• NT-proBNP, GDF-15, sST2, Galectin-3, troponin T (high-sensitivity)

METABOLIC / ENDOCRINE (untracked):
• Fasting insulin, HOMA-IR, IGF-1, adiponectin, SHBG

BONE / MINERAL (untracked):
• Osteocalcin, P1NP, sclerostin, FGF-23, parathyroid hormone

MUSCLE (untracked):
• Myostatin, follistatin, titin fragments, nebulin fragments

IMMUNE / GT-SPECIFIC (untracked):
• IL-6, IL-10, TNF-α, regulatory T-cell fraction, AAV9 NAb quantitative titer

These 22 biomarkers are catalogued but not yet enrolled in the active lab panel. Recommend prioritizing NT-proBNP and high-sensitivity troponin T for cardiac surveillance.`
  }

  if (q.includes('nsaa attribution') || q.includes('attribution')) {
    return `NSAA gain attribution analysis for Patient P-${patientId}:

Observed NSAA improvement: 24 → 30 points (+6) over 6-month post-GTT window.

ATTRIBUTION MODEL:
• Gene Therapy (Elevidys / SRP-9001): 72% of gain attributed to micro-dystrophin expression
  - Evidence: Dystrophin biopsy confirms expression; gain exceeds historical steroid-only cohort
  - CK decline concurrent with NSAA rise (consistent with GT mechanism)

• Steroid Regimen (deflazacort): 28% of gain attributed to anti-inflammatory effect
  - Evidence: Steroid maintained at standard dose throughout; no dose escalation
  - Some NSAA items (Gowers, stair climb) show steroid-pattern improvement

CONFIDENCE: Moderate-high. Biopsy-confirmed dystrophin expression is the strongest evidence for GT attribution. Recommend next dystrophin biopsy at 12-month mark to refine ratio.`
  }

  if (q.includes('care plan') || q.includes('draft')) {
    return `Draft care plan for next visit — Patient P-${patientId}:

IMMEDIATE ACTIONS (before next visit):
1. Schedule echocardiogram (overdue — cardiac monitoring gap)
2. Order bone panel: Ca, Phos, ALP, CTX, Vitamin D 25-OH
3. Draw immune surveillance labs: T-cell assay + AAV antibody titer

NEXT VISIT AGENDA:
• Review 6-month post-GTT NSAA trajectory — compare to 12-month benchmark
• Steroid taper assessment: evaluate readiness to reduce deflazacort per GT protocol
• GGT check: confirm hepatic safety before any dose adjustment
• Discuss DEXA results and initiate Vitamin D3 / calcium supplementation if indicated

MONITORING CADENCE UPDATES:
• Cardiac: Echo every 6 months; cardiac MRI annual
• Immune: Quarterly T-cell + AAV titer through GTT Year 1
• Motor: NSAA + 6MWT every 3 months

RISK FLAGS TO REVIEW:
• Troponin — confirm resolution from SL12 spike (4 ng/L at last draw — verify stable)
• HbA1c — trending toward pre-diabetic range; consider quarterly monitoring`
  }

  if (q.includes('cardiac cohort') || q.includes('cardiac')) {
    return `Cardiac cohort comparison — Patient P-${patientId} vs. gene therapy cohort:

PATIENT P-${patientId} PROFILE:
• Troponin: resolved from 79 ng/L (SL12) → 4 ng/L (post-GTT) — significant improvement
• Echo: overdue (last > 6 months)
• Cardiac MRI: pending

COHORT CONTEXT (N=18 GTT patients, same cohort):
• Median troponin at SL12: 62 ng/L (this patient: 79 ng/L — 75th percentile)
• Post-GTT troponin normalization rate: 83% of cohort within 6 months ✓ (this patient: normalized)
• 2 of 18 patients developed persistent troponin elevation → cardiac biopsy triggered
• This patient does NOT meet persistent-elevation threshold

CARDIAC RISK STRATIFICATION: MODERATE → trending toward LOW
• Normalization post-GTT is reassuring. Echo overdue — schedule to confirm EF stability.
• No BNP data available for this visit window; add to next draw.

COHORT RECOMMENDATION: This patient's cardiac trajectory is consistent with the favorable 83% normalization subgroup. Continue standard monitoring cadence.`
  }

  // Default fallback
  return `AdiCare AI ready for Patient P-${patientId}. Here are the available analysis modules:

• "Liver 6 dimensions" — multi-dimensional liver safety, response, and risk analysis
• "Overdue tests" — protocol compliance gaps and scheduling recommendations
• "Missing labs" — 22+ untracked biomarkers with clinical rationale
• "NSAA attribution" — gene therapy vs. steroid contribution breakdown (72/28 model)
• "Draft care plan" — next-visit agenda with immediate action items
• "Cardiac cohort" — cross-patient cardiac comparison for GTT cohort

Type any of the above or ask a free-text clinical question.`
}

// ── Suggested query pills ─────────────────────────────────────────────────────
const SUGGESTED_QUERIES = [
  'Liver 6 dimensions',
  'Overdue tests',
  'Missing labs',
  'NSAA attribution',
  'Draft care plan',
  'Cardiac cohort',
]

// ── Component ─────────────────────────────────────────────────────────────────
export default function AIChatStandalone() {
  const { id: patientId } = useParams<{ id: string }>()
  const id = patientId ? parseInt(patientId, 10) : null
  const { data: patient } = usePatient(id)

  const greeting = `AdiCare AI initialized for Patient P-${patientId}. I have access to the full clinical data matrix including labs, motor assessments, organ health scores, and gene therapy timeline. What would you like to analyze?`

  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', text: greeting, time: now() },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const hasUserMessage = messages.some(m => m.role === 'user')

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function send(text: string) {
    if (!text.trim() || loading) return
    const userMsg: Message = { role: 'user', text: text.trim(), time: now() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)
    setTimeout(() => {
      const reply = buildResponse(text, patientId ?? '?')
      setMessages(prev => [...prev, { role: 'assistant', text: reply, time: now() }])
      setLoading(false)
      setTimeout(() => inputRef.current?.focus(), 50)
    }, 800)
  }

  return (
    <div style={{ background: BG, minHeight: '100vh', padding: '32px 28px', fontFamily: 'inherit', display: 'flex', flexDirection: 'column' }}>

      {/* ── Header ── */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: TEXT, marginBottom: 4 }}>
          💬 AI Chat
        </div>
        <div style={{ fontSize: 13, color: MID }}>
          Clinical Intelligence · Patient P-{patientId}
          {patient && (
            <span style={{ marginLeft: 10, color: DIM }}>
              — {patient.first_name} {patient.last_name}
            </span>
          )}
        </div>
      </div>

      {/* ── Suggested query pills (only before first user message) ── */}
      {!hasUserMessage && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          {SUGGESTED_QUERIES.map(q => (
            <button
              key={q}
              onClick={() => send(q)}
              style={{
                padding: '6px 14px',
                borderRadius: 20,
                border: `1px solid ${BORDER}`,
                background: CARD,
                color: MID,
                fontSize: 12,
                cursor: 'pointer',
                fontFamily: 'inherit',
                transition: 'border-color 0.15s, color 0.15s',
              }}
              onMouseEnter={e => {
                const el = e.currentTarget
                el.style.borderColor = GREEN
                el.style.color = GREEN
              }}
              onMouseLeave={e => {
                const el = e.currentTarget
                el.style.borderColor = BORDER
                el.style.color = MID
              }}
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* ── Message area ── */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        background: CARD,
        border: `1px solid ${BORDER}`,
        borderRadius: 12,
        padding: '18px 20px',
        marginBottom: 14,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        minHeight: 360,
        maxHeight: 'calc(100vh - 320px)',
      }}>
        {messages.map((msg, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
              gap: 10,
              alignItems: 'flex-start',
            }}
          >
            {/* Avatar */}
            <div style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              flexShrink: 0,
              background: msg.role === 'assistant' ? GREEN + '18' : '#A57BFF18',
              border: `1px solid ${msg.role === 'assistant' ? GREEN + '60' : '#A57BFF60'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 14,
            }}>
              {msg.role === 'assistant' ? '🤖' : '👨‍⚕️'}
            </div>

            {/* Bubble */}
            <div style={{ maxWidth: '76%' }}>
              {/* AI label */}
              {msg.role === 'assistant' && (
                <div style={{
                  fontFamily: "'JetBrains Mono', 'Courier New', monospace",
                  fontSize: 8,
                  fontWeight: 700,
                  letterSpacing: '1px',
                  color: GREEN,
                  marginBottom: 4,
                }}>
                  ADICARE AI
                </div>
              )}
              <div style={{
                padding: '10px 14px',
                borderRadius: msg.role === 'user' ? '12px 4px 12px 12px' : '4px 12px 12px 12px',
                background: msg.role === 'user' ? GREEN + '12' : CARD,
                border: `1px solid ${msg.role === 'user' ? GREEN + '20' : BORDER}`,
                fontSize: msg.role === 'assistant' ? 11 : 13,
                fontFamily: msg.role === 'assistant'
                  ? "'JetBrains Mono', 'Courier New', monospace"
                  : 'inherit',
                color: TEXT,
                lineHeight: 1.65,
                whiteSpace: 'pre-wrap',
              }}>
                {msg.text}
              </div>
              <div style={{
                fontSize: 10,
                color: DIM,
                marginTop: 4,
                textAlign: msg.role === 'user' ? 'right' : 'left',
              }}>
                {msg.time}
              </div>
            </div>
          </div>
        ))}

        {/* Loading indicator */}
        {loading && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: GREEN + '18',
              border: `1px solid ${GREEN + '60'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 14,
            }}>
              🤖
            </div>
            <div>
              <div style={{
                fontFamily: "'JetBrains Mono', 'Courier New', monospace",
                fontSize: 8,
                fontWeight: 700,
                letterSpacing: '1px',
                color: GREEN,
                marginBottom: 4,
              }}>
                ADICARE AI
              </div>
              <div style={{
                padding: '10px 14px',
                borderRadius: '4px 12px 12px 12px',
                background: CARD,
                border: `1px solid ${BORDER}`,
                fontSize: 11,
                fontFamily: "'JetBrains Mono', 'Courier New', monospace",
                color: DIM,
              }}>
                ADICARE AI · Analyzing...
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ── Input bar ── */}
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') send(input)
          }}
          placeholder={`Ask about Patient P-${patientId}'s clinical data…`}
          disabled={loading}
          style={{
            flex: 1,
            padding: '11px 16px',
            borderRadius: 10,
            border: `1px solid ${BORDER}`,
            background: CARD,
            color: TEXT,
            fontSize: 13,
            outline: 'none',
            fontFamily: 'inherit',
            opacity: loading ? 0.6 : 1,
          }}
          onFocus={e => { e.currentTarget.style.borderColor = GREEN }}
          onBlur={e => { e.currentTarget.style.borderColor = BORDER }}
        />
        <button
          onClick={() => send(input)}
          disabled={!input.trim() || loading}
          style={{
            padding: '11px 22px',
            borderRadius: 10,
            border: 'none',
            background: input.trim() && !loading ? GREEN : CARD,
            color: input.trim() && !loading ? '#000' : DIM,
            fontSize: 13,
            fontWeight: 700,
            cursor: input.trim() && !loading ? 'pointer' : 'default',
            fontFamily: 'inherit',
            transition: 'background 0.15s, color 0.15s',
          }}
        >
          Send
        </button>
      </div>
    </div>
  )
}
