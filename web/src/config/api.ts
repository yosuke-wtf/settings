import axios from 'axios';

// API Base URL - wird basierend auf der Umgebung gesetzt
// WICHTIG: Diese Funktion wird zur Build-Zeit ausgewertet!
const getApiBaseUrl = (): string => {
  // Wenn explizit gesetzt, verwende das
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  
  // In Development: verwende relative URLs (Vite Proxy)
  if (import.meta.env.MODE === 'development' || import.meta.env.DEV) {
    return '';
  }
  
  // In Production: verwende API-Subdomain (HTTPS über Cloudflare)
  return 'https://api.fastsettings.de';
};

// Zur Build-Zeit ausgewertet - könnte leer sein!
let API_BASE_URL = getApiBaseUrl();

// Zur Laufzeit prüfen und korrigieren falls nötig
if (typeof window !== 'undefined') {
  // Wenn wir nicht auf localhost sind und API_BASE_URL leer ist, setze Production URL
  if (!API_BASE_URL && window.location.hostname !== 'localhost' && !window.location.hostname.includes('127.0.0.1')) {
    API_BASE_URL = 'https://api.fastsettings.de';
  }
}

// Setze globale axios defaults
axios.defaults.baseURL = API_BASE_URL;
axios.defaults.withCredentials = true;

// Hilfsfunktion für vollständige API-URLs (z.B. für window.location.href)
export const getApiUrl = (path: string): string => {
  // Zur Laufzeit: Prüfe ob wir in Production sind
  const isProduction = typeof window !== 'undefined' && 
    window.location.hostname !== 'localhost' && 
    !window.location.hostname.includes('127.0.0.1') &&
    window.location.hostname.includes('fastsettings.de');
  
  // Wenn API_BASE_URL gesetzt ist, verwende vollständige URL
  if (API_BASE_URL && API_BASE_URL.trim() !== '') {
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;
    const fullUrl = `${API_BASE_URL}/${cleanPath}`;
    // Using API_BASE_URL
    return fullUrl;
  }
  
  // Fallback: In Production IMMER API-Subdomain verwenden
  if (isProduction) {
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;
    const fullUrl = `https://api.fastsettings.de/${cleanPath}`;
    // Production Fallback
    return fullUrl;
  }
  
  // In Development: relative URL
  // Development - relative URL
  return path;
};

export default axios;

