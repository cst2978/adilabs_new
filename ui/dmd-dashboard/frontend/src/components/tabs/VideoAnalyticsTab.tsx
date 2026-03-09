import { C } from '../../utils/colors'

export default function VideoAnalyticsTab() {
  return (
    <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: '60px 40px', textAlign: 'center' }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>🎥</div>
      <div style={{ fontSize: 17, fontWeight: 700, color: C.text, marginBottom: 8 }}>Video Analytics</div>
      <p style={{ color: C.textDim, maxWidth: 480, margin: '0 auto 24px', lineHeight: 1.6, fontSize: 13 }}>
        Upload and analyze gait videos, movement assessments, and functional recordings with AI-powered motion tracking and automated scoring algorithms.
      </p>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        {['Gait Analysis', 'Sit-to-Stand', 'Timed Up & Go', 'Movement Scoring'].map(feat => (
          <div key={feat} style={{
            padding: '8px 16px', borderRadius: 8,
            border: `1px solid ${C.border}`, background: C.cardAlt,
            fontSize: 12, color: C.textDim,
          }}>
            {feat}
          </div>
        ))}
      </div>
      <div style={{ marginTop: 24, fontSize: 11, color: C.textDim }}>Module under active development</div>
    </div>
  )
}
