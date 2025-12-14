import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import "./App.scss";
import LandingPage from "./components/pages/LandingPage";
import Dashboard from "./components/pages/Dashboard";
import Account from "./components/pages/Account";
import Partner from "./components/pages/Partner";
import StatusPage from "./components/pages/StatusPage";
import axios, { getApiUrl } from "./config/api";

// Component to handle auth redirects and page titles
const AuthCheck: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();

  useEffect(() => {
    // Setze Seitentitel basierend auf Route
    const titleMap: { [key: string]: string } = {
      '/': 'Fast Settings',
      '/dashboard': 'Fast Settings | Dashboard',
      '/account': 'Fast Settings | Account',
      '/partner': 'Fast Settings | Partner',
      '/statistics': 'Fast Settings | Statistiken',
      '/status': 'Fast Settings | Status'
    };

    const pageTitle = titleMap[location.pathname] || 'Fast Settings';
    document.title = pageTitle;
  }, [location]);

  useEffect(() => {
    // Prüfe Auth Status wenn auf Dashboard, Account oder Partner
    if (location.pathname === '/dashboard' || location.pathname === '/account' || location.pathname === '/partner') {
      axios.get('/api/auth/me', { withCredentials: true })
        .then((response) => {
          // Prüfe ob authentifiziert
          if (!response.data.authenticated) {
            // Nicht eingeloggt - weiterleiten zu Discord
            window.location.href = getApiUrl('/api/auth/discord');
          }
        })
        .catch(() => {
          // Fehler oder nicht eingeloggt - weiterleiten zu Discord
          window.location.href = getApiUrl('/api/auth/discord');
        });
    }
  }, [location]);

  return <>{children}</>;
};

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthCheck>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/account" element={<Account />} />
          <Route path="/partner" element={<Partner />} />
          <Route path="/statistics" element={<Dashboard />} />
          <Route path="/status" element={<StatusPage />} />
        </Routes>
      </AuthCheck>
    </BrowserRouter>
  );
};

export default App;