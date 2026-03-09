import { useState, useEffect } from 'react'
import { C } from '../utils/colors'
import { useBiomarkerCatalog, useSaveBiomarkerPrefs } from '../hooks/useBiomarkerPrefs'
import type { BiomarkerGroup } from '../types'

interface Props {
  isOpen: boolean
  onClose: () => void
  selected: string[]
  onApply: (selected: string[]) => void
  isGT?: boolean
}

export default function BiomarkerSelector({ isOpen, onClose, selected, onApply, isGT }: Props) {
  const { data: catalog } = useBiomarkerCatalog()
  const save = useSaveBiomarkerPrefs()
  const [local, setLocal] = useState<string[]>(selected)

  useEffect(() => { setLocal(selected) }, [selected])

  if (!isOpen) return null

  const groups = (catalog ?? []).filter(g =>
    g.category !== 'GT-SPECIFIC' || isGT
  )

  const allItems = groups.flatMap(g => g.biomarkers.map(b => b.observation_description))

  const toggle = (desc: string) => {
    setLocal(prev => prev.includes(desc) ? prev.filter(d => d !== desc) : [...prev, desc])
  }

  const handleApply = () => {
    save.mutate(local)
    onApply(local)
    onClose()
  }

  const handleSelectAll = () => setLocal(allItems)
  const handleClear = () => setLocal([])
  const handleReset = () => {
    const defaults = groups.flatMap(g => g.biomarkers.filter(b => b.default_selected).map(b => b.observation_description))
    setLocal(defaults)
  }

  return (
    <>
      {/* Backdrop */}
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(0,0,0,0.4)' }} />

      {/* Panel */}
      <div style={{
        position: 'fixed', top: 60, right: 24, bottom: 24, zIndex: 201,
        width: 340, background: C.card,
        borderRadius: 12, border: `1px solid ${C.border}`,
        boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          padding: '16px 20px', borderBottom: `1px solid ${C.border}`,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>⚙️ Biomarker Selector</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: C.textDim, cursor: 'pointer', fontSize: 18, fontFamily: 'inherit' }}>✕</button>
        </div>

        {/* Quick actions */}
        <div style={{ padding: '10px 20px', borderBottom: `1px solid ${C.border}`, display: 'flex', gap: 8 }}>
          {[
            { label: 'Select All', fn: handleSelectAll },
            { label: 'Clear All', fn: handleClear },
            { label: 'Reset', fn: handleReset },
          ].map(btn => (
            <button key={btn.label} onClick={btn.fn} style={{
              padding: '4px 10px', borderRadius: 5, border: `1px solid ${C.border}`,
              background: 'transparent', color: C.textMid, fontSize: 11, cursor: 'pointer', fontFamily: 'inherit',
            }}>
              {btn.label}
            </button>
          ))}
          <span style={{ marginLeft: 'auto', fontSize: 11, color: C.textDim, alignSelf: 'center' }}>
            {local.length} selected
          </span>
        </div>

        {/* Scrollable list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 20px' }}>
          {groups.map(group => (
            <div key={group.category} style={{ marginBottom: 20 }}>
              <div style={{
                fontSize: 11, fontWeight: 700, color: C.textDim,
                textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8,
              }}>
                {group.category}
                {group.category === 'GT-SPECIFIC' && (
                  <span style={{ marginLeft: 6, fontSize: 10, color: C.purple, fontWeight: 600 }}>GT Only</span>
                )}
              </div>
              {group.biomarkers.map(bm => (
                <label
                  key={bm.observation_description}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '5px 8px', borderRadius: 6, cursor: 'pointer',
                    transition: 'background 0.1s',
                    background: local.includes(bm.observation_description) ? C.blueBg : 'transparent',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={local.includes(bm.observation_description)}
                    onChange={() => toggle(bm.observation_description)}
                    style={{ accentColor: C.blue, width: 13, height: 13 }}
                  />
                  <span style={{
                    fontSize: 12,
                    color: local.includes(bm.observation_description) ? C.text : C.textMid,
                  }}>
                    {bm.observation_description}
                  </span>
                </label>
              ))}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div style={{
          padding: '14px 20px', borderTop: `1px solid ${C.border}`,
          display: 'flex', gap: 10,
        }}>
          <button onClick={onClose} style={{
            flex: 1, padding: '9px', borderRadius: 8,
            border: `1px solid ${C.border}`, background: 'transparent',
            color: C.textMid, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit',
          }}>
            Cancel
          </button>
          <button onClick={handleApply} style={{
            flex: 2, padding: '9px', borderRadius: 8, border: 'none',
            background: `linear-gradient(135deg, ${C.blue}, #2478e0)`,
            color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
          }}>
            Apply Selection
          </button>
        </div>
      </div>
    </>
  )
}
