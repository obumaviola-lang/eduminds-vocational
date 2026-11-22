import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { getFirebaseApp, initFirebaseAppCheck } from './lib/firebase'

// Initialize Firebase Web App ("EduMinds Web") & App Check (Fraud Defense / reCAPTCHA Enterprise)
getFirebaseApp()
initFirebaseAppCheck()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
