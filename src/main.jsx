import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/bricolage-grotesque/latin-800.css'
import '@fontsource/instrument-sans/latin-400.css'
import '@fontsource/instrument-sans/latin-500.css'
import '@fontsource/instrument-sans/latin-700.css'
import App from './App.jsx'
import Auth from './Auth.jsx'
import { currentUser, endSession } from './auth.js'
import './styles.css'

function Root() {
  const [user, setUser] = useState(currentUser)
  const logout = () => {
    endSession()
    setUser(null)
  }
  return user ? <App key={user.id} user={user} onLogout={logout} /> : <Auth onLogin={setUser} />
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
)
