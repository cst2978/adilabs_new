import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { C } from '../utils/colors'

export default function Login() {
  const { login, isLoading } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const font = "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif"

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      await login(email, password)
      navigate('/patients')
    } catch (err: unknown) {
      setError((err as Error).message || 'Login failed')
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: `radial-gradient(ellipse at 30% 20%, #111d35 0%, ${C.bg} 70%)`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: font,
    }}>
      <div style={{
        width: 380,
        padding: 40,
        background: C.card,
        borderRadius: 16,
        border: `1px solid ${C.border}`,
        boxShadow: '0 32px 64px rgba(0,0,0,0.5)',
      }}>
        {/* Logo + title */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 12,
            background: `linear-gradient(135deg, ${C.blue}, ${C.cyan})`,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            marginBottom: 14,
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5">
              <path d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h1 style={{ color: C.text, fontSize: 22, fontWeight: 700, margin: '0 0 4px' }}>
            DMD Clinical Hub
          </h1>
          <p style={{ color: C.textDim, fontSize: 13, margin: 0 }}>Enterprise Intelligence Platform</p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Email */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 12, color: C.textMid, marginBottom: 5, fontWeight: 600 }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="dr.jane@neurocenter.org"
              required
              style={{
                width: '100%', padding: '10px 14px', borderRadius: 8,
                border: `1px solid ${C.border}`, background: C.bg,
                color: C.text, fontSize: 13, outline: 'none', boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: 8 }}>
            <label style={{ display: 'block', fontSize: 12, color: C.textMid, marginBottom: 5, fontWeight: 600 }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              style={{
                width: '100%', padding: '10px 14px', borderRadius: 8,
                border: `1px solid ${C.border}`, background: C.bg,
                color: C.text, fontSize: 13, outline: 'none', boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Remember / Forgot */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: C.textDim, cursor: 'pointer' }}>
              <input type="checkbox" style={{ accentColor: C.blue }} />
              Remember me
            </label>
            <button type="button" style={{ background: 'none', border: 'none', color: C.blue, fontSize: 12, cursor: 'pointer', fontFamily: font }}>
              Forgot password?
            </button>
          </div>

          {error && (
            <div style={{
              padding: '10px 14px', borderRadius: 8, background: C.redBg,
              border: `1px solid ${C.red}40`, color: '#ff9090', fontSize: 13, marginBottom: 14,
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: '100%', padding: 11, borderRadius: 8, border: 'none',
              background: isLoading ? C.border : `linear-gradient(135deg, ${C.blue}, #2478e0)`,
              color: '#fff', fontSize: 14, fontWeight: 700, cursor: isLoading ? 'not-allowed' : 'pointer',
              fontFamily: font, transition: 'opacity 0.15s',
            }}
          >
            {isLoading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <p style={{ textAlign: 'center', color: C.textDim, fontSize: 11, marginTop: 20 }}>
          Powered by Snowflake · HIPAA Compliant
        </p>

        {/* Demo hint */}
        <p style={{ textAlign: 'center', color: C.textDim, fontSize: 11, marginTop: 6 }}>
          Demo: any doctor email + password "demo"
        </p>
      </div>
    </div>
  )
}
