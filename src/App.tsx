import { useCallback, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/services/auth/authContext'
import { NavigationDataProvider } from '@/hooks/useNavigationData'
import { AppShell } from '@/components/layout/AppShell'
import { AdminShell } from '@/components/layout/AdminShell'
import { DataStatePanel } from '@/components/common/DataStatePanel'
import { SplashScreen } from '@/components/common/SplashScreen'
import { HomePage } from '@/pages/HomePage'
import { NavigationPage } from '@/pages/NavigationPage'
import { RoutesPage } from '@/pages/RoutesPage'
import { AlertsPage } from '@/pages/AlertsPage'
import { AdminPage } from '@/pages/AdminPage'
import { LoginPage } from '@/pages/LoginPage'

function AuthenticatedRoutes() {
  const { user, activeRole, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <DataStatePanel
          type="loading"
          title="Opening NaviQ"
          message="Checking your session and loading harbour information..."
        />
      </div>
    )
  }

  if (!user || !activeRole) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  // Separate Admin session workspace
  if (activeRole === 'ADMIN') {
    return (
      <NavigationDataProvider>
        <AdminShell>
          <Routes>
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </AdminShell>
      </NavigationDataProvider>
    )
  }

  // Fisherman session workspace (SEN-07 status, location & controls live here)
  return (
    <NavigationDataProvider>
      <AppShell>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/map" element={<NavigationPage />} />
          <Route path="/routes" element={<RoutesPage />} />
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </NavigationDataProvider>
  )
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true)
  const handleSplashDone = useCallback(() => setShowSplash(false), [])

  return (
    <BrowserRouter>
      {showSplash && <SplashScreen onComplete={handleSplashDone} durationMs={2200} />}
      <AuthProvider>
        <AuthenticatedRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
