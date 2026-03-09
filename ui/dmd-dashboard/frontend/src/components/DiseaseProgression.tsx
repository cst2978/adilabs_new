import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { C } from '../utils/colors'
import { usePatient, usePatients } from '../hooks/usePatients'
import { useTiles } from '../hooks/useLabResults'
import { labVal } from '../utils/organScores'

// ─── Types ────────────────────────────────────────────────────────────────────

type TrackStatus = 'TRACKED' | 'PARTIAL' | 'NOT_TRACKED' | 'GTT_SPECIFIC'

interface LabEntry {
  name: string
  ref: string
  status: TrackStatus
  note?: string
  orgs: string[]
  dims: string[]
}

interface Category {
  key: string
  icon: string
  label: string
  color: string
  labs: LabEntry[]
  gtOnly?: boolean
}

// ─── Dimension colors ─────────────────────────────────────────────────────────

const DIM_COLORS: Record<string, string> = {
  Safety: C.red,
  Response: C.green,
  Progression: C.blue,
  Meds: C.purple,
  Risk: C.orange,
  Differentiator: C.cyan,
  Protocol: C.textMid,
}

// ─── Lab catalog (27+ biomarkers, 8 categories) ───────────────────────────────

const CATEGORIES: Category[] = [
  {
    key: 'liver',
    icon: '🫀',
    label: 'Liver / Hepatic',
    color: C.orange,
    labs: [
      { name: 'AST',           ref: '10–40 U/L',      status: 'TRACKED',     orgs: ['Liver', 'Muscle'],  dims: ['Safety', 'Response', 'Meds'] },
      { name: 'ALT',           ref: '7–56 U/L',       status: 'TRACKED',     orgs: ['Liver', 'Muscle'],  dims: ['Safety', 'Response', 'Progression', 'Meds', 'Risk'], note: 'THE most important safety lab' },
      { name: 'GGT',           ref: '0–30 U/L',       status: 'TRACKED',     orgs: ['Liver'],            dims: ['Safety', 'Differentiator', 'Risk'], note: 'THE DIFFERENTIATOR' },
      { name: 'Bilirubin',     ref: '0.1–1.2 mg/dL',  status: 'PARTIAL',     orgs: ['Liver'],            dims: ['Safety', 'Risk', 'Progression'] },
      { name: 'ALP',           ref: '44–147 U/L',      status: 'NOT_TRACKED', orgs: ['Liver', 'Bone'],    dims: ['Safety', 'Meds'] },
      { name: 'Albumin',       ref: '3.5–5.5 g/dL',   status: 'NOT_TRACKED', orgs: ['Liver', 'Kidney'],  dims: ['Progression', 'Risk'] },
      { name: 'Total Protein', ref: '6–8.3 g/dL',     status: 'NOT_TRACKED', orgs: ['Liver'],            dims: ['Progression'] },
      { name: 'PT/INR',        ref: 'PT 11–13.5 s',   status: 'PARTIAL',     orgs: ['Liver'],            dims: ['Safety', 'Risk'] },
    ],
  },
  {
    key: 'cardiac',
    icon: '❤️',
    label: 'Cardiac',
    color: C.red,
    labs: [
      { name: 'Troponin', ref: '0–14 ng/L',    status: 'TRACKED',     orgs: ['Cardiac', 'Immune'], dims: ['Safety', 'Risk'] },
      { name: 'BNP',      ref: '<100 pg/mL',   status: 'NOT_TRACKED', orgs: ['Cardiac'],           dims: ['Progression', 'Safety'] },
      { name: 'CK',       ref: '22–198 U/L',   status: 'PARTIAL',     orgs: ['Muscle', 'Cardiac'], dims: ['Progression', 'Response', 'Safety'], note: 'Sparse data' },
    ],
  },
  {
    key: 'muscle',
    icon: '💪',
    label: 'Muscle',
    color: C.blue,
    labs: [
      { name: 'CK',          ref: '22–198 U/L',    status: 'PARTIAL',     orgs: ['Muscle', 'Cardiac'], dims: ['Progression', 'Response', 'Safety'] },
      { name: 'Lactic Acid', ref: '0.5–2.2 mmol/L',status: 'NOT_TRACKED', orgs: ['Muscle'],            dims: ['Progression', 'Risk'] },
    ],
  },
  {
    key: 'bone',
    icon: '🦴',
    label: 'Bone / Mineral',
    color: C.cyan,
    labs: [
      { name: 'Vitamin D',  ref: '30–100 ng/mL', status: 'PARTIAL',     orgs: ['Bone'],          dims: ['Meds', 'Risk', 'Protocol'], note: 'Only 1 value' },
      { name: 'Calcium',    ref: '8.5–10.5 mg/dL',status: 'NOT_TRACKED',orgs: ['Bone', 'Cardiac'],dims: ['Meds', 'Safety'] },
      { name: 'Phosphorus', ref: '3.4–7.0 mg/dL', status: 'NOT_TRACKED', orgs: ['Bone'],          dims: ['Meds', 'Risk'] },
      { name: 'PTH',        ref: '15–65 pg/mL',   status: 'NOT_TRACKED', orgs: ['Bone'],          dims: ['Risk', 'Progression'] },
      { name: 'CTX',        ref: 'varies',         status: 'NOT_TRACKED', orgs: ['Bone'],          dims: ['Risk', 'Progression'] },
      { name: 'ALP (bone)', ref: '<200 U/L',       status: 'NOT_TRACKED', orgs: ['Bone', 'Liver'], dims: ['Safety', 'Meds'] },
      { name: 'Magnesium',  ref: '1.7–2.2 mg/dL', status: 'NOT_TRACKED', orgs: ['Bone'],          dims: ['Safety', 'Risk'] },
    ],
  },
  {
    key: 'renal',
    icon: '🫘',
    label: 'Renal',
    color: C.green,
    labs: [
      { name: 'Cystatin C',      ref: 'eGFR >90',    status: 'NOT_TRACKED', orgs: ['Kidney'],   dims: ['Safety', 'Progression', 'Meds'], note: 'CRITICAL: standard creatinine unreliable in DMD' },
      { name: 'BUN/Creatinine',  ref: 'BUN 7–20 mg/dL', status: 'NOT_TRACKED', orgs: ['Kidney'], dims: ['Meds', 'Safety'] },
      { name: 'Urine Calcium',   ref: 'varies',      status: 'NOT_TRACKED', orgs: ['Kidney', 'Bone'], dims: ['Risk', 'Meds'] },
    ],
  },
  {
    key: 'endocrine',
    icon: '🧪',
    label: 'Endocrine / Metabolic',
    color: C.purple,
    labs: [
      { name: 'HbA1C',       ref: '<5.7%',          status: 'NOT_TRACKED', orgs: ['Endocrine'], dims: ['Meds', 'Risk', 'Progression'] },
      { name: 'Insulin',     ref: '2–25 µIU/mL',    status: 'NOT_TRACKED', orgs: ['Endocrine'], dims: ['Meds', 'Risk'] },
      { name: 'Glucose',     ref: '70–100 mg/dL',   status: 'NOT_TRACKED', orgs: ['Endocrine'], dims: ['Meds', 'Safety'] },
      { name: 'Testosterone',ref: 'Age-dependent',  status: 'NOT_TRACKED', orgs: ['Endocrine'], dims: ['Meds', 'Risk', 'Progression'] },
      { name: 'FSH',         ref: 'Age-dependent',  status: 'NOT_TRACKED', orgs: ['Endocrine'], dims: ['Meds', 'Risk'] },
      { name: 'TSH/T4',      ref: '0.5–4.5 mIU/L', status: 'NOT_TRACKED', orgs: ['Endocrine'], dims: ['Meds', 'Risk'] },
      { name: 'Lipid Panel', ref: 'TC <200 mg/dL',  status: 'NOT_TRACKED', orgs: ['Endocrine', 'Cardiac'], dims: ['Meds', 'Risk'] },
    ],
  },
  {
    key: 'hematology',
    icon: '🩸',
    label: 'Hematology',
    color: C.cyan,
    labs: [
      { name: 'CBC/Platelets', ref: 'PLT 150–400 K/uL', status: 'TRACKED',     orgs: ['Heme', 'Immune'], dims: ['Risk', 'Meds', 'Safety'] },
      { name: 'Vitamin B12',   ref: '200–900 pg/mL',    status: 'NOT_TRACKED', orgs: ['Heme'],           dims: ['Meds'] },
    ],
  },
  {
    key: 'immune',
    icon: '🛡️',
    label: 'GTT-Specific Immune',
    color: C.purple,
    gtOnly: true,
    labs: [
      { name: 'AAV Vector DNA',       ref: 'Undetectable',  status: 'GTT_SPECIFIC', orgs: ['Immune', 'GT'], dims: ['Response', 'Safety'] },
      { name: 'T-cell Response',      ref: 'Negative',      status: 'GTT_SPECIFIC', orgs: ['Immune', 'GT'], dims: ['Safety', 'Risk'] },
      { name: 'Anti-AAV Antibodies',  ref: 'Low/Absent',    status: 'GTT_SPECIFIC', orgs: ['Immune', 'GT'], dims: ['Safety', 'Response'] },
      { name: 'Complement C3/C4 + LDH', ref: 'C3: 90–180 mg/dL', status: 'GTT_SPECIFIC', orgs: ['Immune'], dims: ['Safety', 'Risk'] },
    ],
  },
]

// ─── Status badge config ──────────────────────────────────────────────────────

const STATUS_CFG: Record<TrackStatus, { label: string; color: string; bg: string }> = {
  TRACKED:      { label: '✓ TRACKED',     color: C.green,   bg: C.green   + '18' },
  PARTIAL:      { label: 'PARTIAL',       color: C.orange,  bg: C.orange  + '20' },
  NOT_TRACKED:  { label: '❌ NOT TRACKED', color: C.red,     bg: C.red     + '15' },
  GTT_SPECIFIC: { label: '🧬 GTT-SPECIFIC',color: C.cyan,    bg: C.cyan    + '18' },
}

// ─── Lab name → labVal key mapping ────────────────────────────────────────────
// Maps display names to the keys used in TileData

const LAB_TILE_KEYS: Record<string, string> = {
  'AST': 'AST',
  'ALT': 'ALT',
  'GGT': 'GGT',
  'Bilirubin': 'Bilirubin',
  'Troponin': 'Troponin',
  'CK': 'CK',
  'Vitamin D': 'Vit D',
  'Calcium': 'Calcium',
  'CBC/Platelets': 'Platelets',
  'Cystatin C': 'Cystatin C',
  'HbA1C': 'HbA1c',
  'Glucose': 'Glucose',
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function DiseaseProgression() {
  const { id: idStr } = useParams<{ id?: string }>()
  const navigate = useNavigate()

  const urlPatientId = idStr && !isNaN(parseInt(idStr)) ? parseInt(idStr) : null
  const [localPatientId, setLocalPatientId] = useState<number | null>(null)
  const patientId = urlPatientId ?? localPatientId

  const { data: patients = [] } = usePatients()
  const { data: patient } = usePatient(patientId)
  const { data: tiles = [] } = useTiles(patientId, '3M')

  const isGT = patient?.cohort?.toLowerCase().includes('gene') ?? false

  const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set(['liver']))

  const font = "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif"

  const toggleCat = (key: string) => {
    setExpandedCats(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  // Summary stats
  let tracked = 0, partial = 0, notTracked = 0, gttSpecific = 0
  CATEGORIES.forEach(cat => {
    if (cat.gtOnly && !isGT) return
    cat.labs.forEach(lab => {
      if (lab.status === 'TRACKED') tracked++
      else if (lab.status === 'PARTIAL') partial++
      else if (lab.status === 'NOT_TRACKED') notTracked++
      else if (lab.status === 'GTT_SPECIFIC') gttSpecific++
    })
  })

  const visibleCats = CATEGORIES.filter(c => !c.gtOnly || isGT)

  return (
    <div style={{ padding: '20px 28px', minHeight: '100%', fontFamily: font, background: C.bg }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 800, color: C.text }}>Disease Progression</div>
          <div style={{ fontSize: 12, color: C.textDim, marginTop: 2 }}>
            27+ biomarkers · 8 organ categories · complete tracking status
          </div>
        </div>

        {/* Patient selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <select
            value={patientId ?? ''}
            onChange={e => {
              const v = parseInt(e.target.value)
              if (!isNaN(v)) {
                if (urlPatientId !== null) navigate(`/patients/${v}/disease`)
                else setLocalPatientId(v)
              }
            }}
            style={{
              padding: '8px 12px', borderRadius: 8, border: `1px solid ${C.border}`,
              background: C.cardAlt, color: patientId ? C.text : C.textDim,
              fontSize: 13, fontFamily: font, minWidth: 200, outline: 'none',
            }}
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
              style={{
                padding: '8px 14px', borderRadius: 8, border: `1px solid ${C.border}`,
                background: C.cardAlt, color: C.textMid, fontSize: 12,
                cursor: 'pointer', fontFamily: font, display: 'flex', alignItems: 'center', gap: 6,
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M19 12H5M12 5l-7 7 7 7" />
              </svg>
              Command Center
            </button>
          )}
        </div>
      </div>

      {/* ── Summary stats row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 18 }}>
        {[
          { label: 'Tracked',      value: tracked,      color: C.green,  bg: C.green  + '12' },
          { label: 'Partial',      value: partial,      color: C.orange, bg: C.orange + '15' },
          { label: 'Not Tracked',  value: notTracked,   color: C.red,    bg: C.red    + '12' },
          { label: 'GTT-Specific', value: gttSpecific,  color: C.cyan,   bg: C.cyan   + '12' },
        ].map(card => (
          <div key={card.label} style={{
            background: card.bg, border: `1px solid ${card.color}30`, borderRadius: 10,
            padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: card.color, lineHeight: 1 }}>
              {card.value}
            </div>
            <div style={{ fontSize: 12, fontWeight: 600, color: card.color }}>{card.label}</div>
          </div>
        ))}
      </div>

      {/* ── Category cards ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {visibleCats.map(cat => {
          const expanded = expandedCats.has(cat.key)
          return (
            <div key={cat.key} style={{
              background: C.card, borderRadius: 10,
              border: `1px solid ${C.border}`,
              borderLeft: `3px solid ${cat.color}`,
              overflow: 'hidden',
            }}>
              {/* Category header */}
              <button
                onClick={() => toggleCat(cat.key)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center',
                  justifyContent: 'space-between', padding: '12px 16px',
                  background: cat.color + '0a', border: 'none',
                  borderBottom: expanded ? `1px solid ${C.border}` : 'none',
                  cursor: 'pointer', fontFamily: font,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 18 }}>{cat.icon}</span>
                  <span style={{ fontSize: 14, fontWeight: 700, color: C.text }}>{cat.label}</span>
                  <span style={{
                    fontSize: 10, padding: '2px 8px', borderRadius: 4,
                    background: cat.color + '22', color: cat.color, fontWeight: 700,
                  }}>
                    {cat.labs.length} labs
                  </span>
                  {cat.gtOnly && (
                    <span style={{
                      fontSize: 10, padding: '2px 8px', borderRadius: 4,
                      background: C.cyan + '20', color: C.cyan, fontWeight: 700,
                    }}>
                      GTT Only
                    </span>
                  )}
                </div>
                <span style={{ color: C.textDim, fontSize: 16, fontWeight: 700 }}>
                  {expanded ? '▾' : '▸'}
                </span>
              </button>

              {/* Category body */}
              {expanded && (
                <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {cat.labs.map(lab => {
                    const cfg = STATUS_CFG[lab.status]
                    const tileKey = LAB_TILE_KEYS[lab.name]
                    const currentVal = (patientId && tileKey && lab.status === 'TRACKED')
                      ? labVal(tiles, tileKey)
                      : null

                    return (
                      <div key={lab.name} style={{
                        background: C.cardAlt, borderRadius: 8,
                        border: `1px solid ${C.border}`,
                        padding: '8px 12px',
                      }}>
                        {/* Main row */}
                        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                          {/* Lab name */}
                          <span style={{ fontSize: 13, fontWeight: 700, color: C.text, minWidth: 130 }}>
                            {lab.name}
                          </span>

                          {/* Ref range */}
                          <span style={{
                            fontSize: 10, color: C.textDim,
                            fontFamily: "'JetBrains Mono','Courier New',monospace",
                          }}>
                            {lab.ref}
                          </span>

                          {/* Organ tags */}
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {lab.orgs.map(o => (
                              <span key={o} style={{
                                fontSize: 9, padding: '1px 6px', borderRadius: 3,
                                background: C.blue + '18', color: C.blue, fontWeight: 600,
                              }}>
                                {o}
                              </span>
                            ))}
                          </div>

                          {/* Dimension tags */}
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {lab.dims.map(d => (
                              <span key={d} style={{
                                fontSize: 9, padding: '1px 6px', borderRadius: 3,
                                background: (DIM_COLORS[d] ?? C.textDim) + '18',
                                color: DIM_COLORS[d] ?? C.textDim, fontWeight: 600,
                              }}>
                                {d}
                              </span>
                            ))}
                          </div>

                          {/* Spacer */}
                          <div style={{ flex: 1 }} />

                          {/* Current value (if patient selected + tracked) */}
                          {currentVal !== null && (
                            <span style={{
                              fontSize: 13, fontWeight: 700, color: C.green,
                              fontFamily: "'JetBrains Mono','Courier New',monospace",
                              marginRight: 8,
                            }}>
                              {typeof currentVal === 'number' && currentVal % 1 !== 0
                                ? currentVal.toFixed(1)
                                : currentVal}
                            </span>
                          )}

                          {/* Status badge */}
                          <span style={{
                            fontSize: 10, padding: '2px 8px', borderRadius: 4,
                            background: cfg.bg, color: cfg.color, fontWeight: 700,
                            whiteSpace: 'nowrap',
                          }}>
                            {cfg.label}
                          </span>
                        </div>

                        {/* Clinical note */}
                        {lab.note && (
                          <div style={{
                            marginTop: 4, fontSize: 10, color: C.textMid,
                            fontStyle: 'italic', paddingLeft: 4,
                          }}>
                            {lab.note}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* ── No patient placeholder ── */}
      {!patientId && (
        <div style={{
          marginTop: 24, textAlign: 'center', padding: '40px 20px',
          background: C.card, borderRadius: 12, border: `1px solid ${C.border}`,
        }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>🧬</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 6 }}>
            Select a patient to view current lab values
          </div>
          <div style={{ fontSize: 12, color: C.textDim }}>
            Tracking status and catalogue are visible for all patients.
            Select a patient above to overlay their current results.
          </div>
        </div>
      )}
    </div>
  )
}
