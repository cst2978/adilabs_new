import React from 'react'
import { useParams } from 'react-router-dom'

// ── Color palette ──────────────────────────────────────────────────────────

const S = {
  bg:       '#060A12',
  card:     '#0E1729',
  border:   '#1A2540',
  green:    '#00D9A6',
  red:      '#FF5A6E',
  orange:   '#FF9F43',
  blue:     '#3B8BF5',
  purple:   '#A57BFF',
  pink:     '#E060A0',
  text:     '#E0E6EF',
  textMid:  '#8AA0C0',
  textDim:  '#5A7094',
} as const

// ── Types ──────────────────────────────────────────────────────────────────

interface MetricCard {
  label: string
  value: string
  sub: string
  color: string
}

interface TimelineEvent {
  date: string
  description: string
  borderColor: string
  bg: string
}

interface ConfoundItem {
  label: string
  detail: string
}

// ── Static data ────────────────────────────────────────────────────────────

const METRIC_CARDS: MetricCard[] = [
  {
    label: 'Current Regimen',
    value: 'Vamorolone 56mg',
    sub: 'daily · Since 3/15/24',
    color: S.pink,
  },
  {
    label: 'Previous Regimen',
    value: 'Prednisone 20→28→19.5mg',
    sub: 'Aug 2023 – Mar 2024',
    color: S.textMid,
  },
  {
    label: 'Cumulative Exposure',
    value: '~4,200mg',
    sub: 'prednisone-equivalent',
    color: S.orange,
  },
]

const TIMELINE: TimelineEvent[] = [
  {
    date: 'Pre-GTT',
    description: 'Prednisone 20mg baseline',
    borderColor: S.textDim,
    bg: '#0E1729',
  },
  {
    date: 'Aug 7, 2023',
    description: '↑ Prednisone to 28mg (immunosuppression protocol)',
    borderColor: S.orange,
    bg: '#FF9F4310',
  },
  {
    date: 'Oct 23, 2023',
    description: '↓ Prednisone to 19.5mg — ALT rebound at SL9',
    borderColor: S.red,
    bg: '#FF5A6E10',
  },
  {
    date: 'Mar 15, 2024',
    description: '→ Switched to Vamorolone 56mg (bone-sparing regimen)',
    borderColor: S.green,
    bg: '#00D9A610',
  },
]

const CONFOUNDERS: ConfoundItem[] = [
  {
    label: 'ALT elevation',
    detail: 'Muscle-origin (GGT normal) — NOT steroid hepatotoxicity',
  },
  {
    label: 'Bone risk',
    detail: 'Low density + no VitD — steroid-attributed ⚠️',
  },
  {
    label: 'Metabolic',
    detail: 'HbA1C, lipids never tested — monitoring gap',
  },
  {
    label: 'NSAA gain',
    detail: '+6 points while steroids ↓ — gene therapy attribution dominant',
  },
]

// ── Main component ─────────────────────────────────────────────────────────

export default function MedicationsScreen() {
  const { id } = useParams<{ id: string }>()

  return (
    <div
      style={{
        minHeight: '100vh',
        background: S.bg,
        padding: '28px 32px',
        fontFamily: "'Inter', 'Segoe UI', sans-serif",
        color: S.text,
      }}
    >
      {/* ── Header ── */}
      <div
        style={{
          marginBottom: 28,
          paddingBottom: 20,
          borderBottom: `1px solid ${S.border}`,
        }}
      >
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: S.text, letterSpacing: '-0.02em' }}>
          💊 Medications
        </h1>
        <p style={{ margin: '6px 0 0', fontSize: 13, color: S.textMid }}>
          Steroid Timeline &amp; Cumulative Exposure · Patient P-{id}
        </p>
      </div>

      {/* ── Metric cards (3-column) ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 16,
          marginBottom: 28,
        }}
      >
        {METRIC_CARDS.map(card => (
          <div
            key={card.label}
            style={{
              background: S.card,
              border: `1px solid ${S.border}`,
              borderTop: `3px solid ${card.color}`,
              borderRadius: 10,
              padding: '18px 20px',
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, color: S.textDim, letterSpacing: '0.08em', marginBottom: 10 }}>
              {card.label.toUpperCase()}
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: card.color, marginBottom: 4, letterSpacing: '-0.01em' }}>
              {card.value}
            </div>
            <div style={{ fontSize: 12, color: S.textMid }}>{card.sub}</div>
          </div>
        ))}
      </div>

      {/* ── Dose Timeline ── */}
      <div
        style={{
          background: S.card,
          border: `1px solid ${S.border}`,
          borderRadius: 10,
          padding: '20px 24px',
          marginBottom: 20,
        }}
      >
        <h2
          style={{
            margin: '0 0 18px',
            fontSize: 15,
            fontWeight: 700,
            color: S.text,
          }}
        >
          📋 Dose Timeline
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {TIMELINE.map((evt, i) => (
            <div
              key={i}
              style={{
                borderLeft: `4px solid ${evt.borderColor}`,
                background: evt.bg,
                borderRadius: '0 8px 8px 0',
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: 16,
              }}
            >
              <span
                style={{
                  minWidth: 100,
                  fontSize: 11,
                  fontWeight: 700,
                  color: evt.borderColor,
                  letterSpacing: '0.04em',
                  flexShrink: 0,
                }}
              >
                {evt.date}
              </span>
              <span style={{ fontSize: 13, color: S.text, lineHeight: 1.5 }}>{evt.description}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Confounder Analysis ── */}
      <div
        style={{
          background: S.card,
          border: `1px solid ${S.border}`,
          borderRadius: 10,
          padding: '20px 24px',
          marginBottom: 20,
        }}
      >
        <h2
          style={{
            margin: '0 0 16px',
            fontSize: 15,
            fontWeight: 700,
            color: S.text,
          }}
        >
          🔬 Steroid Confounder Analysis
        </h2>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 12,
          }}
        >
          {CONFOUNDERS.map(item => (
            <div
              key={item.label}
              style={{
                background: '#0A1220',
                border: `1px solid ${S.border}`,
                borderRadius: 8,
                padding: '12px 16px',
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: S.textDim,
                  letterSpacing: '0.08em',
                  marginBottom: 6,
                  textTransform: 'uppercase',
                }}
              >
                {item.label}
              </div>
              <div style={{ fontSize: 13, color: S.textMid, lineHeight: 1.55 }}>{item.detail}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── L2 Intelligence panel ── */}
      <div
        style={{
          borderLeft: `3px solid ${S.orange}`,
          background: '#111B2E',
          borderRadius: '0 10px 10px 0',
          padding: '14px 18px',
          marginBottom: 10,
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: S.orange,
            marginBottom: 6,
            letterSpacing: '0.06em',
          }}
        >
          L2 · PREDICTIVE INSIGHT
        </div>
        <div style={{ fontSize: 13, color: S.textMid, lineHeight: 1.65 }}>
          Cumulative prednisone exposure ~4,200mg-equivalent. Risk of adrenal suppression is low given the switch to
          Vamorolone. Vamorolone shows 60% less bone density reduction vs prednisone in pediatric DMD trials.
        </div>
      </div>

      {/* ── L3 Action panel ── */}
      <div
        style={{
          borderLeft: `3px solid ${S.purple}`,
          background: '#111B2E',
          borderRadius: '0 10px 10px 0',
          padding: '14px 18px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: 16,
        }}
      >
        <div style={{ flex: 1 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: S.purple,
              marginBottom: 6,
              letterSpacing: '0.06em',
            }}
          >
            L3 · AUTONOMOUS ACTION
          </div>
          <div style={{ fontSize: 13, color: S.textMid, lineHeight: 1.65 }}>
            Schedule bone metabolism panel (VitD, PTH, CTX). Order HbA1C + fasting glucose. Consider tapering
            Vamorolone to 40mg if NSAA sustains &gt;28 at next assessment.
          </div>
        </div>
        <button
          style={{
            flexShrink: 0,
            marginTop: 20,
            padding: '8px 18px',
            background: S.purple,
            color: '#000',
            fontWeight: 700,
            fontSize: 13,
            border: 'none',
            borderRadius: 7,
            cursor: 'pointer',
            letterSpacing: '0.04em',
            whiteSpace: 'nowrap',
          }}
        >
          Approve Orders
        </button>
      </div>
    </div>
  )
}
