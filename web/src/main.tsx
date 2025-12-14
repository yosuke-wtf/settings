import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import '../public/fonts/fonts.css'
import './config/api' // Initialisiere API-Konfiguration (axios defaults)
import App from './App.tsx'
import { initAntiDevTools } from './utils/antiDevTools'

// Anti-DevTools-Schutz initialisieren (nur in Production)
if (import.meta.env.PROD) {
  initAntiDevTools();
  // Optional: Text-Selektion deaktivieren (kann UX beeinträchtigen)
  // import { disableTextSelection } from './utils/antiDevTools';
  // disableTextSelection();
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
