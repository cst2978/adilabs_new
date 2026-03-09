import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { C } from '../utils/colors'

interface OrganDef {
  key: string
  icon: string
  name: string
  color: string
  score: number
  status: string
  labs: string[]
}

const ORGANS: OrganDef[] = [
  { key: 'liver',     icon: '🫀', name: 'Liver',       color: '#00D9A6', score: 76, status: 'Recovering', labs: ['AST','ALT','GGT','Bilirubin','Albumin'] },
  { key: 'cardiac',   icon: '❤️', name: 'Cardiac',     color: '#FF5A6E', score: 62, status: 'Watch',       labs: ['Troponin','BNP'] },
  { key: 'muscle',    icon: '💪', name: 'Muscle',       color: '#A57BFF', score: 88, status: 'Improving',  labs: ['CK'] },
  { key: 'bone',      icon: '🦴', name: 'Bone',         color: '#FF9F43', score: 45, status: 'At Risk',    labs: ['VitaminD'] },
  { key: 'immune',    icon: '🛡',  name: 'GTT-Immune',  color: '#3B8BF5', score: 0,  status: 'UNKNOWN',    labs: ['AAV_DNA','Tcell','AntiAAV'] },
  { key: 'endocrine', icon: '🧪', name: 'Endocrine',   color: '#A57BFF', score: 55, status: 'Unknown',    labs: ['HbA1C'] },
]

interface OrganCardProps {
  organ: OrganDef
  onClick: () => void
}

function OrganCard({ organ, onClick }: OrganCardProps) {
  const [hovered, setHovered] = useState(false)

  const cardStyle: React.CSSProperties = {
    background: '#0E1729',
    border: `1px solid ${hovered ? organ.color + '60' : '#1A2540'}`,
    borderRadius: 12,
    padding: 20,
    cursor: 'pointer',
    transition: 'all 0.2s',
    transform: hovered ? 'translateY(-2px)' : 'translateY(0)',
    boxShadow: hovered ? `0 4px 20px ${organ.color}20` : 'none',
  }

  const progressBarContainerStyle: React.CSSProperties = {
    height: 6,
    borderRadius: 3,
    background: '#1A2540',
    marginTop: 10,
    marginBottom: 12,
    overflow: 'hidden',
  }

  const progressBarFillStyle: React.CSSProperties = {
    height: '100%',
    borderRadius: 3,
    background: organ.color,
    width: `${organ.score}%`,
    transition: 'width 0.4s ease',
  }

  return (
    <div
      style={cardStyle}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Top row: icon + name */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <span style={{ fontSize: 32, lineHeight: 1 }}>{organ.icon}</span>
        <span style={{ fontSize: 14, fontWeight: 'bold', color: '#ffffff' }}>{organ.name}</span>
      </div>

      {/* Score + status */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 2 }}>
        <span style={{
          fontSize: 20,
          fontWeight: 'bold',
          color: organ.color,
          fontFamily: "'JetBrains Mono', 'Courier New', monospace",
        }}>
          {organ.score}/100
        </span>
        <span style={{ color: C.textDim, fontSize: 13 }}>·</span>
        <span style={{ fontSize: 12, color: organ.color }}>
          {organ.status}
        </span>
      </div>

      {/* Progress bar */}
      <div style={progressBarContainerStyle}>
        <div style={progressBarFillStyle} />
      </div>

      {/* Lab tags */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
        {organ.labs.map(lab => (
          <span
            key={lab}
            style={{
              fontSize: 11,
              color: C.textMid,
              background: '#1A2540',
              borderRadius: 4,
              padding: '2px 7px',
            }}
          >
            {lab}
          </span>
        ))}
      </div>
    </div>
  )
}

export default function OrganListScreen() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const summaryStats = [
    { label: '2 systems improving', color: C.green },
    { label: '2 systems at risk',   color: C.orange },
    { label: '1 system unknown',    color: C.red },
    { label: 'Total biomarkers: 12 tracked', color: C.blue },
  ]

  return (
    <div style={{
      minHeight: '100vh',
      background: C.bg,
      padding: '32px 40px',
      fontFamily: 'Inter, system-ui, sans-serif',
    }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.3px' }}>
          🫁 Organ Deep Dives
        </h1>
        <p style={{ margin: '6px 0 0', fontSize: 14, color: C.textMid }}>
          Select an organ system for detailed analysis
        </p>
      </div>

      {/* Summary stats row */}
      <div style={{
        display: 'flex',
        gap: 12,
        flexWrap: 'wrap',
        marginBottom: 28,
      }}>
        {summaryStats.map(stat => (
          <div
            key={stat.label}
            style={{
              background: stat.color + '12',
              border: `1px solid ${stat.color}30`,
              borderRadius: 8,
              padding: '8px 14px',
              fontSize: 13,
              color: stat.color,
              fontWeight: 500,
            }}
          >
            {stat.label}
          </div>
        ))}
      </div>

      {/* Organ grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 16,
      }}>
        {ORGANS.map(organ => (
          <OrganCard
            key={organ.key}
            organ={organ}
            onClick={() => navigate(`/patients/${id}/organs/${organ.key}`)}
          />
        ))}
      </div>
    </div>
  )
}
