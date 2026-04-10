import { useState, useCallback } from 'react'
import Navbar         from '../view/layouts/Navbar.jsx'
import Toast          from '../view/components/Toast.jsx'
import AuthPage       from '../view/pages/AuthPage.jsx'
import DashboardPage  from '../view/pages/DashboardPage.jsx'
import MyArticlesPage from '../view/pages/MyArticlesPage.jsx'
import FriendsPage    from '../view/pages/FriendsPage.jsx'

export default function App() {
  const [user, setUser]       = useState(null)
  const [token, setToken]     = useState(null)
  const [page, setPage]       = useState('dashboard')
  const [toast, setToast]     = useState(null)
  const [refresh, setRefresh] = useState(0)

  const notify = useCallback((text, type = 'success') => {
    setToast({ text, type })
  }, [])

  const handleLogin = (u, t) => {
    setUser(u)
    setToken(t)
    setPage('dashboard')
    setToast({ text: `Bienvenue, ${u.fullName} !`, type: 'success' })
  }

  const handleLogout = () => {
    setUser(null)
    setToken(null)
    setPage('dashboard')
    setToast(null)
  }

  const doRefresh = () => setRefresh(r => r + 1)

  // ── Non connecté ──
  if (!user) return <AuthPage onLogin={handleLogin} />

  // ── Connecté ──
  return (
    <>
      <Navbar
        user={user}
        currentPage={page}
        onNavigate={setPage}
        onLogout={handleLogout}
        pendingCount={0}
      />

      <main>
        {page === 'dashboard' && (
          <DashboardPage
            token={token}
            user={user}
            notify={notify}
            refreshKey={refresh}
          />
        )}
        {page === 'articles' && (
          <MyArticlesPage
            token={token}
            notify={notify}
          />
        )}
        {page === 'friends' && (
          <FriendsPage
            token={token}
            notify={notify}
            onRefresh={doRefresh}
          />
        )}
      </main>

      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </>
  )
}