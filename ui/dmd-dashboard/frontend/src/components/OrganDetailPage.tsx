import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { C } from '../utils/colors'
import { usePatient } from '../hooks/usePatients'
import { useTiles } from '../hooks/useLabResults'
import { useMotorFunction } from '../hooks/useMotorFunction'
import { getOrganScores } from '../utils/organScores'
import type { OrganKey } from '../utils/organScores'
import { steroidTimeline } from '../utils/steroidTimeline'
import OrganDeepDive from './OrganDeepDive'

const ORGAN_KEYS: OrganKey[] = ['muscle', 'liver', 'heart', 'bone', 'kidney', 'blood', 'endocrine', 'immune']

const ORGAN_EMOJI: Record<OrganKey, string> = {
  muscle: '💪', liver: '🫀', heart: '❤️', bone: '🦴',
  kidney: '🫘', blood: '🩸', endocrine: '🧪', immune: '🛡️',
}

function calcAge(dob: string): number {
  const d = new Date(dob)
  const now = new Date()
  let age = now.getFullYear() - d.getFullYear()
  if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) age--
  return age
}

export default function OrganDetailPage() {
  const { id: idStr, organKey: organParam } = useParams<{ id: string; organKey: string }>()
  const navigate = useNavigate()
  const patientId = idStr && !isNaN(parseInt(idStr, 10)) ? parseInt(idStr, 10) : null
  const organKey = ORGAN_KEYS.includes(organParam as OrganKey) ? (organParam as OrganKey) : null

  const { data: patient, isLoading } = usePatient(patientId)
  const { data: tiles = [] } = useTiles(patientId, '3M')
  const { data: motor } = useMotorFunction(patientId)

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: C.textDim, fontSize: 14 }}>
        Loading…
      </div>
    )
  }

  if (!patient || !organKey) {
    return (
      <div style={{ padding: 40, color: C.red, fontSize: 14 }}>
        Not found.{' '}
        <span onClick={() => navigate(-1)} style={{ color: C.blue, cursor: 'pointer' }}>Go back</span>
      </div>
    )
  }

  const isGT = patient.cohort?.toLowerCase().includes('gene') ?? false
  const nsaa = motor?.latest_nsaa ?? null
  const organs = getOrganScores(tiles, nsaa, isGT)
  const timeline = steroidTimeline(tiles, nsaa, isGT)
  const organ = organs.find(o => o.key === organKey)!
  const age = patient.date_of_birth ? calcAge(patient.date_of_birth) : null

  const font = "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif"

  return (
    <div style={{ padding: '20px 32px', minHeight: '100%', fontFamily: font }}>

      {/* ── Breadcrumb ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16, fontSize: 12, color: C.textDim }}>
        <span
          onClick={() => navigate('/patients')}
          style={{ cursor: 'pointer', color: C.blue }}
        >
          Patients
        </span>
        <span>/</span>
        <span
          onClick={() => navigate(`/patients/${patientId}`)}
          style={{ cursor: 'pointer', color: C.blue }}
        >
          {patient.first_name} {patient.last_name}
        </span>
        <span>/</span>
        <span style={{ color: organ.color, fontWeight: 600 }}>
          {ORGAN_EMOJI[organKey]} {organ.label} Analysis
        </span>
      </div>

      {/* ── Patient + Organ header ── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: 20, flexWrap: 'wrap', gap: 12,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {/* Back button */}
          <button
            onClick={() => navigate(`/patients/${patientId}`)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '8px 14px', borderRadius: 8,
              border: `1px solid ${C.border}`, background: C.card,
              color: C.textMid, fontSize: 12, fontWeight: 600,
              cursor: 'pointer', fontFamily: font,
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M19 12H5M12 5l-7 7 7 7"/>
            </svg>
            Command Center
          </button>

          {/* Organ icon + name */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 48, height: 48, borderRadius: 12,
              background: organ.color + '20', border: `2px solid ${organ.color}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22,
            }}>
              {ORGAN_EMOJI[organKey]}
            </div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: C.text }}>{organ.label} Analysis</div>
              <div style={{ fontSize: 12, color: C.textDim, marginTop: 1 }}>
                {patient.first_name} {patient.last_name} · {age != null ? `${age}yr` : '—'} · {patient.chart_id ?? '—'}
                {isGT && <span style={{ color: C.purple, marginLeft: 8, fontWeight: 600 }}>GENE THERAPY</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Organ score + status */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{
            padding: '8px 16px', borderRadius: 10,
            background: organ.color + '18', border: `1px solid ${organ.color}40`,
            textAlign: 'center',
          }}>
            <div style={{ fontSize: 24, fontWeight: 800, color: organ.color, fontFamily: 'monospace' }}>{organ.score}</div>
            <div style={{ fontSize: 9, color: C.textDim, fontWeight: 600, letterSpacing: '0.5px' }}>/100 SCORE</div>
          </div>
          <div style={{ padding: '8px 14px', borderRadius: 10, background: C.card, border: `1px solid ${C.border}` }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: organ.score >= 80 ? C.green : organ.score >= 55 ? C.orange : C.red }}>
              {organ.score >= 80 ? 'Stable' : organ.score >= 65 ? 'Watch' : organ.score >= 45 ? 'At Risk' : 'Critical'}
            </div>
            <div style={{ fontSize: 9, color: C.textDim, marginTop: 1 }}>Status</div>
          </div>
        </div>

        {/* Organ switcher — navigate to other organs */}
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {organs.filter(o => o.key !== organKey).map(o => (
            <button
              key={o.key}
              onClick={() => navigate(`/patients/${patientId}/organs/${o.key}`)}
              style={{
                padding: '5px 10px', borderRadius: 7,
                border: `1px solid ${C.border}`, background: C.cardAlt,
                color: C.textDim, fontSize: 11, cursor: 'pointer', fontFamily: font,
                display: 'flex', alignItems: 'center', gap: 4,
              }}
            >
              <span>{ORGAN_EMOJI[o.key]}</span>
              <span style={{ color: o.color, fontWeight: 600 }}>{o.score}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Full-width OrganDeepDive ── */}
      <div style={{
        background: C.card, borderRadius: 14,
        border: `1px solid ${organ.color}30`,
        padding: '20px 24px',
      }}>
        <OrganDeepDive
          organ={organ}
          tiles={tiles}
          nsaa={nsaa}
          isGT={isGT}
          timeline={timeline}
          onClose={() => navigate(`/patients/${patientId}`)}
          fullPage
        />
      </div>
    </div>
  )
}
