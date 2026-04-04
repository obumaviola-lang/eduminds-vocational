import { useEffect, useState } from 'react'
import './App.css'
import Dashboard from './components/Dashboard'
import Login from './components/Login'
import { clearStoredToken, decodeRoleFromToken, getStoredToken } from './lib/auth'

function App() {
  const [token, setToken] = useState<string | null>(null)
  const [role, setRole] = useState('Unknown')

  useEffect(() => {
    const storedToken = getStoredToken()
    if (!storedToken) {
      return
    }

    setToken(storedToken)
    setRole(decodeRoleFromToken(storedToken))
  }, [])

  function handleLoginSuccess(nextToken: string) {
    setToken(nextToken)
    setRole(decodeRoleFromToken(nextToken))
  }

  function handleLogout() {
    clearStoredToken()
    setToken(null)
    setRole('Unknown')
  }

  return (
    <main className="app-shell">
      {token ? (
        <Dashboard role={role} onLogout={handleLogout} />
      ) : (
        <Login onLoginSuccess={handleLoginSuccess} />
      )}
    </main>
  )
}

export default App
