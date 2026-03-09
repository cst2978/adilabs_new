import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Login from './components/Login'
import Layout from './components/Layout'
import PatientOverview from './components/PatientOverview'
import PatientDetail from './components/PatientDetail'
import OrganDetailPage from './components/OrganDetailPage'
import LabAnalytics from './components/LabAnalytics'
import DiseaseProgression from './components/DiseaseProgression'
import BiomarkerIntelligence from './components/BiomarkerIntelligence'
import FunctionalAssessment from './components/FunctionalAssessment'
import GTTSafetyModule from './components/GTTSafetyModule'
import MedicationsScreen from './components/MedicationsScreen'
import VideoAIScreen from './components/VideoAIScreen'
import TimelineScreen from './components/TimelineScreen'
import DocumentsScreen from './components/DocumentsScreen'
import AIChatStandalone from './components/AIChatStandalone'
import OrganListScreen from './components/OrganListScreen'

function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#060A12', color: '#5A7094', fontSize: 14,
      }}>
        Loading…
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}

function W({ children }: { children: React.ReactNode }) {
  return <AuthGate><Layout>{children}</Layout></AuthGate>
}

function AppRoutes() {
  const { user } = useAuth()

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/patients" replace /> : <Login />} />

      {/* Patient list / registry */}
      <Route path="/patients" element={<W><PatientOverview /></W>} />

      {/* Command centre — patient detail */}
      <Route path="/patients/:id" element={<W><PatientDetail /></W>} />

      {/* Organ deep dives */}
      <Route path="/patients/:id/organs" element={<W><OrganListScreen /></W>} />
      <Route path="/patients/:id/organs/:organKey" element={<W><OrganDetailPage /></W>} />

      {/* Lab Analytics (kept for compatibility) */}
      <Route path="/labs" element={<W><LabAnalytics /></W>} />
      <Route path="/patients/:id/labs" element={<W><LabAnalytics /></W>} />

      {/* Disease Progression (kept for compatibility) */}
      <Route path="/disease" element={<W><DiseaseProgression /></W>} />
      <Route path="/patients/:id/disease" element={<W><DiseaseProgression /></W>} />

      {/* Biomarker Intelligence */}
      <Route path="/biomarker" element={<W><BiomarkerIntelligence /></W>} />
      <Route path="/patients/:id/biomarker" element={<W><BiomarkerIntelligence /></W>} />

      {/* Functional Assessment */}
      <Route path="/functional" element={<W><FunctionalAssessment /></W>} />
      <Route path="/patients/:id/functional" element={<W><FunctionalAssessment /></W>} />

      {/* GTT Safety Module */}
      <Route path="/patients/:id/safety" element={<W><GTTSafetyModule /></W>} />

      {/* Medications */}
      <Route path="/patients/:id/meds" element={<W><MedicationsScreen /></W>} />

      {/* Video AI */}
      <Route path="/patients/:id/video" element={<W><VideoAIScreen /></W>} />

      {/* Timeline */}
      <Route path="/patients/:id/timeline" element={<W><TimelineScreen /></W>} />

      {/* Documents */}
      <Route path="/patients/:id/docs" element={<W><DocumentsScreen /></W>} />

      {/* AI Chat */}
      <Route path="/patients/:id/chat" element={<W><AIChatStandalone /></W>} />

      <Route path="/" element={<Navigate to="/patients" replace />} />
      <Route path="*" element={<Navigate to="/patients" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
