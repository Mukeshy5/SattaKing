import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useSession } from './hooks/data'
import { Busy } from './components/UI'
import Shell from './layouts/Shell'
import Auth from './pages/Auth'
import PublicSite from './pages/PublicSite'
import History from './pages/History'
import { Profile, Notifications, Logs } from './pages/Account'
import { Cities, City } from './user/Cities'
import Manage from './admin/Manage'
import Users from './admin/Users'

const Dashboard = lazy(() => import('./pages/Dashboard'))

export default function App() {
  const { me } = useSession()
  const { pathname } = useLocation()
  const admin = me?.role === 'admin'
  const home = admin ? '/admin/dashboard' : '/dashboard'
  if (pathname === '/' || (!me && ['/login', '/register'].includes(pathname))) {
    return <PublicSite />
  }
  if (!me) return <Routes>
    <Route path="/results" element={<Navigate to="/?view=history" replace />} />
    <Route path="/cities" element={<Navigate to="/?view=cities" replace />} />
    <Route path="/admin/login" element={<Auth key="admin" admin />} />
    <Route path="/admin/*" element={<Navigate to="/admin/login" replace />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
  return <Shell><Suspense fallback={<Busy/>}><Routes>
    <Route path={home} element={<Dashboard/>} />
    {admin ? <>
      <Route path="/admin/cities" element={<Manage />} />
      <Route path="/admin/games" element={<Manage games />} />
      <Route path="/admin/results" element={<History results />} />
      <Route path="/admin/users" element={<Users />} />
      <Route path="/admin/users/:id" element={<Profile />} />
      <Route path="/admin/notifications" element={<Notifications />} />
      <Route path="/admin/activity-logs" element={<Logs />} />
      <Route path="/admin/settings" element={<Profile />} />
    </> : <>
      <Route path="/cities" element={<Cities />} />
      <Route path="/city/:id" element={<City />} />
      <Route path="/predictions" element={<History />} />
      <Route path="/results" element={<History results />} />
      <Route path="/notifications" element={<Notifications />} />
      <Route path="/profile" element={<Profile />} />
    </>}
    <Route path="*" element={<Navigate to={home} replace />} />
  </Routes></Suspense></Shell>
}
