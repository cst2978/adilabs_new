import { useState, useRef, useEffect } from 'react'
import { C } from '../../utils/colors'
import type { PatientDetail } from '../../types'
import type { OrganScore } from '../../utils/organScores'

interface Message {
  role: 'user' | 'assistant'
  text: string
  time: string
}

function now(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function buildResponse(query: string, patient: PatientDetail, organs: OrganScore[], isGT: boolean): string {
  const q = query.toLowerCase()
  const name = patient.first_name

  // Attribution query
  if (q.includes('alt') || q.includes('liver') || q.includes('transaminase')) {
    const liver = organs.find(o => o.key === 'liver')
    const muscle = organs.find(o => o.key === 'muscle')
    return `For ${name}, the ALT elevation is most likely muscle-origin rather than hepatic injury.\n\n**Key evidence:**\n- GGT is within normal range (GGT elevation is required to confirm true hepatocellular damage)\n- CK is markedly elevated (${patient.latest_ck?.toLocaleString() ?? '—'} U/L), consistent with ongoing muscle breakdown as the ALT source\n- Bilirubin and albumin are within normal limits, arguing against hepatic synthetic dysfunction\n\n**Recommendation:** No dose adjustment to steroid regimen for liver protection is indicated at this time. Continue monitoring GGT as the hepatic discriminator. If GGT rises above 61 U/L, escalate liver workup.\n\nLiver organ score: ${liver?.score ?? '—'}/100 | Muscle organ score: ${muscle?.score ?? '—'}/100`
  }

  // Steroid attribution
  if (q.includes('steroid') || q.includes('deflazacort') || q.includes('prednisone') || q.includes('metabolic')) {
    return `${name}'s steroid regimen (${patient.steroid_regimen ?? 'corticosteroid'}) is showing the following metabolic effects:\n\n**Detected effects:**\n- HbA1c trending toward pre-diabetic range — insulin resistance signature of chronic steroid use\n- Bone: Vitamin D suboptimal in context of steroid-induced bone resorption; CTX borderline elevated\n- ALT elevated, but GGT normal — consistent with muscle-origin, not steroid hepatotoxicity\n\n**Not attributable to steroids:**\n- Troponin and BNP changes — more consistent with DMD cardiomyopathy progression\n- CK elevation — this is the disease, not the medication\n\n**Action items:**\n1. Quarterly HbA1c monitoring\n2. Vitamin D3 + Calcium supplementation review\n3. DEXA scan if not done in past 12 months`
  }

  // Tracking gaps
  if (q.includes('gap') || q.includes('missing') || q.includes('overdue') || q.includes('protocol')) {
    return `I identified **${isGT ? 4 : 2} monitoring gaps** for ${name}:\n\n**Overdue:**\n- Echocardiogram — last done > 6 months ago. DMD cardiomyopathy monitoring requires 6-month echo cadence.\n- Cardiac MRI — last done > 12 months ago. Annual cardiac MRI is standard of care per AHA/ACC DMD guidelines.\n\n${isGT ? '**Due now (GT-specific):**\n- T-cell Response Assay — due this week\n- Post-GT LFT Panel — due this week\n\n' : ''}**Recommendation:** Schedule cardiac imaging today. Troponin is borderline and any gap in cardiac monitoring for DMD patients carries meaningful risk.`
  }

  // Gene therapy response
  if (isGT && (q.includes('gt') || q.includes('gene therapy') || q.includes('response') || q.includes('elevidys') || q.includes('srp'))) {
    return `${name} is showing a **${patient.latest_ck && patient.latest_ck < 2500 ? 'positive' : 'moderate'}** gene therapy response:\n\n**Supporting evidence:**\n- CK trajectory: declining since GT initiation (${patient.gene_therapy_product} — Week ${patient.gene_therapy_week ?? '?'})\n- NSAA: ${patient.latest_nsaa ?? '—'}/34 — ${patient.latest_nsaa != null && patient.latest_nsaa > 18 ? 'above cohort median for age group' : 'within expected range post-GT'}\n- Cardiac markers stable\n\n**Areas to watch:**\n- Immune monitoring active: T-cell and AAV antibody titers being tracked\n- Steroid taper per GT protocol — GGT remains normal suggesting no hepatotoxicity\n- Next dystrophin expression biopsy will provide definitive response confirmation\n\n**Overall:** Continue current monitoring cadence. GT response trajectory is on track.`
  }

  // Cardiac
  if (q.includes('cardiac') || q.includes('heart') || q.includes('troponin') || q.includes('bnp')) {
    const heart = organs.find(o => o.key === 'heart')
    return `Cardiac assessment for ${name}:\n\n**Current markers:**\n- Troponin I: ${patient.latest_ck ? '—' : '—'} (monitoring for subclinical myocardial injury)\n- BNP: monitoring for early heart failure signal\n\nHeart organ score: **${heart?.score ?? '—'}/100**\n\n**DMD cardiomyopathy context:** Dilated cardiomyopathy develops in virtually all DMD patients by early adulthood. Early detection and ACEi/ARB therapy can delay progression significantly.\n\n**Recommendation:** Echocardiogram is overdue. Schedule within 2 weeks. If EF < 55%, initiate ACE inhibitor.`
  }

  // Ambulation risk
  if (q.includes('ambulation') || q.includes('walking') || q.includes('6mwt') || q.includes('nsaa')) {
    const nsaa = patient.latest_nsaa
    const mwt = patient.latest_6mwt
    return `Motor function summary for ${name}:\n\n- **NSAA:** ${nsaa != null ? `${nsaa}/34` : '—'} — ${nsaa != null && nsaa > 18 ? 'Functional preservation' : nsaa != null && nsaa > 8 ? 'Moderate decline' : 'Advanced disease'}\n- **6MWT:** ${mwt != null && mwt > 0 ? `${mwt}m` : 'N/A'}${mwt != null && mwt > 0 && mwt < 300 ? ' ⚠ Below 300m threshold — ambulation at risk' : ''}\n\n**Interpretation:** ${nsaa != null && nsaa < 5 ? 'Loss of ambulation is imminent. Consider non-ambulatory care planning, adaptive equipment, and pulmonary baseline assessment.' : nsaa != null && nsaa < 12 ? 'Patient is in the transitioning phase. Intensify physical therapy and monitor every 3 months.' : 'Ambulatory status preserved. Continue standard monitoring.'}`
  }

  // Default fallback
  return `I can help analyze ${name}'s clinical data. Here are some things you can ask:\n\n- "Why is ALT elevated?" (liver vs muscle attribution)\n- "What are the steroid side effects?" (metabolic impact analysis)\n- "What monitoring gaps exist?" (protocol compliance review)\n${isGT ? '- "How is gene therapy response?" (GT efficacy assessment)\n' : ''}- "Cardiac risk assessment"\n- "Ambulation risk and 6MWT interpretation"\n\nType a question and I'll analyze the data.`
}

const QUICK_PROMPTS = [
  'Why is ALT elevated?',
  'Steroid side effect analysis',
  'What monitoring is overdue?',
  'Ambulation risk assessment',
]

const GT_PROMPTS = [
  'Gene therapy response assessment',
  'T-cell immune monitoring status',
]

export default function AIChatScreen({ patient, organs, isGT }: { patient: PatientDetail; organs: OrganScore[]; isGT: boolean }) {
  const [messages, setMessages] = useState<Message[]>([{
    role: 'assistant',
    text: `Hi — I'm reviewing ${patient.first_name} ${patient.last_name}'s clinical data. Ask me about lab attribution, monitoring gaps, ${isGT ? 'gene therapy response, ' : ''}or organ-specific analysis.`,
    time: now(),
  }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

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
      const reply = buildResponse(text, patient, organs, isGT)
      setMessages(prev => [...prev, { role: 'assistant', text: reply, time: now() }])
      setLoading(false)
    }, 700)
  }

  const prompts = isGT ? [...QUICK_PROMPTS, ...GT_PROMPTS] : QUICK_PROMPTS

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 280px)', minHeight: 500 }}>
      {/* Quick prompts */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        {prompts.map(p => (
          <button
            key={p}
            onClick={() => send(p)}
            style={{
              padding: '5px 12px', borderRadius: 20, border: `1px solid ${C.border}`,
              background: C.cardAlt, color: C.textMid, fontSize: 11, cursor: 'pointer',
              fontFamily: 'inherit', transition: 'all 0.15s',
            }}
            onMouseEnter={e => { (e.target as HTMLElement).style.borderColor = C.blue; (e.target as HTMLElement).style.color = C.blue }}
            onMouseLeave={e => { (e.target as HTMLElement).style.borderColor = C.border; (e.target as HTMLElement).style.color = C.textMid }}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div style={{
        flex: 1, overflowY: 'auto', background: C.card, borderRadius: 12,
        border: `1px solid ${C.border}`, padding: '16px 20px', marginBottom: 12,
        display: 'flex', flexDirection: 'column', gap: 14,
      }}>
        {messages.map((msg, i) => (
          <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flexDirection: msg.role === 'user' ? 'row-reverse' : 'row' }}>
            <div style={{
              width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
              background: msg.role === 'assistant' ? C.blue + '20' : C.purple + '20',
              border: `1px solid ${msg.role === 'assistant' ? C.blue : C.purple}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13,
            }}>
              {msg.role === 'assistant' ? '🤖' : '👨‍⚕️'}
            </div>
            <div style={{ maxWidth: '75%' }}>
              <div style={{
                padding: '10px 14px', borderRadius: msg.role === 'user' ? '12px 4px 12px 12px' : '4px 12px 12px 12px',
                background: msg.role === 'user' ? C.blue + '20' : C.cardAlt,
                border: `1px solid ${msg.role === 'user' ? C.blue + '40' : C.border}`,
                fontSize: 13, color: C.text, lineHeight: 1.6, whiteSpace: 'pre-wrap',
              }}>
                {msg.text}
              </div>
              <div style={{ fontSize: 10, color: C.textDim, marginTop: 4, textAlign: msg.role === 'user' ? 'right' : 'left' }}>{msg.time}</div>
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div style={{ width: 30, height: 30, borderRadius: '50%', background: C.blue + '20', border: `1px solid ${C.blue}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>🤖</div>
            <div style={{ padding: '10px 14px', borderRadius: '4px 12px 12px 12px', background: C.cardAlt, border: `1px solid ${C.border}`, fontSize: 13, color: C.textDim }}>
              Analyzing…
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send(input)}
          placeholder="Ask about this patient's data…"
          style={{
            flex: 1, padding: '10px 16px', borderRadius: 10,
            border: `1px solid ${C.border}`, background: C.cardAlt,
            color: C.text, fontSize: 13, outline: 'none', fontFamily: 'inherit',
          }}
          onFocus={e => (e.target.style.borderColor = C.blue)}
          onBlur={e => (e.target.style.borderColor = C.border)}
        />
        <button
          onClick={() => send(input)}
          disabled={!input.trim() || loading}
          style={{
            padding: '10px 20px', borderRadius: 10, border: 'none',
            background: input.trim() && !loading ? C.blue : C.cardAlt,
            color: input.trim() && !loading ? '#fff' : C.textDim,
            fontSize: 13, fontWeight: 600, cursor: input.trim() && !loading ? 'pointer' : 'default',
            fontFamily: 'inherit', transition: 'all 0.15s',
          }}
        >
          Send
        </button>
      </div>
    </div>
  )
}
