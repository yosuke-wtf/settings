import express from 'express';
import session from 'express-session';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool, { initializeDatabase } from './database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// CORS Konfiguration - erlaube sowohl localhost als auch Produktions-URL
// Cloudflare stellt HTTPS bereit, daher HTTPS-Origins
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
  'https://fastsettings.de',
  'http://fastsettings.de', // Fallback
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    // Erlaube Requests ohne Origin (z.B. Postman, mobile Apps)
    if (!origin) return callback(null, true);
    
    // Prüfe ob Origin in der erlaubten Liste ist
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      // In Development: erlaube alle localhost Varianten
      if (process.env.NODE_ENV !== 'production' && origin.includes('localhost')) {
        callback(null, true);
      } else if (process.env.NODE_ENV === 'production' && origin.includes('fastsettings.de')) {
        // In Production: erlaube alle fastsettings.de Subdomains
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    }
  },
  credentials: true
}));

// Middleware: Alte Session-Cookies löschen, wenn mehrere vorhanden sind
// WICHTIG: Muss VOR der Session-Middleware sein!
app.use((req, res, next) => {
  // Wenn mehrere connect.sid Cookies vorhanden sind, nur das neueste behalten
  if (req.headers.cookie) {
    const cookies = req.headers.cookie.split(';').map(c => c.trim());
    const sessionCookies = cookies.filter(c => c.startsWith('connect.sid='));
    
    if (sessionCookies.length > 1) {
      // Nur das letzte (neueste) Cookie behalten
      const latestCookie = sessionCookies[sessionCookies.length - 1];
      const otherCookies = cookies.filter(c => !c.startsWith('connect.sid='));
      req.headers.cookie = [...otherCookies, latestCookie].join('; ');
    }
  }
  next();
});

// Session Konfiguration
// WICHTIG: Cookie-Domain wird NICHT gesetzt, damit Session für localhost:3001 funktioniert
// Wenn Request über api.fastsettings.de kommt (über IIS/ARR), funktioniert die Session auch ohne Domain
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-this',
  name: 'connect.sid', // Expliziter Cookie-Name
  resave: true, // WICHTIG: Session immer speichern, auch wenn unverändert
  saveUninitialized: true, // WICHTIG: Session auch speichern, wenn leer
  rolling: true, // Cookie bei jedem Request erneuern
  cookie: {
    secure: process.env.NODE_ENV === 'production', // HTTPS über Cloudflare
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000, // 24 Stunden
    // KEINE Domain setzen, damit Cookie für localhost:3001 funktioniert
    // Wenn Request über api.fastsettings.de kommt, funktioniert die Session auch ohne Domain
    domain: undefined,
    sameSite: 'lax' // Erlaube Cookies bei Cross-Site-Requests (für OAuth)
  }
}));

// Trust Proxy - wichtig für Cloudflare/Reverse Proxy
app.set('trust proxy', true);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Erstelle Uploads-Verzeichnis falls es nicht existiert
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer-Konfiguration für File-Uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `item-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 500 * 1024 * 1024 // 500MB Limit
  }
});

// Discord OAuth Konfiguration
const DISCORD_CLIENT_ID = process.env.DISCORD_CLIENT_ID;
const DISCORD_CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET;
// Discord Redirect URI - dynamisch basierend auf Environment
const getDiscordRedirectUri = (req) => {
  // Wenn explizit in .env gesetzt, verwende das
  if (process.env.DISCORD_REDIRECT_URI) {
    return process.env.DISCORD_REDIRECT_URI;
  }
  
  // Prüfe ob Request von localhost kommt
  const origin = req.get('origin') || req.get('referer') || '';
  const isLocalhost = origin.includes('localhost') || origin.includes('127.0.0.1') || 
                      req.hostname === 'localhost' || req.hostname === '127.0.0.1';
  
  // In Development oder bei localhost: verwende localhost Redirect URI
  if (process.env.NODE_ENV !== 'production' || isLocalhost) {
    return `http://localhost:${PORT}/api/auth/discord/callback`;
  }
  
  // In Production: verwende API-URL (Subdomain) - HTTPS über Cloudflare
  // Wenn explizit API_URL gesetzt, verwende das
  if (process.env.API_URL) {
    // Stelle sicher, dass es HTTPS ist
    const apiUrl = process.env.API_URL.startsWith('http') 
      ? process.env.API_URL 
      : `https://${process.env.API_URL}`;
    return `${apiUrl}/api/auth/discord/callback`;
  }
  
  // Fallback: Verwende api.fastsettings.de (HTTPS über Cloudflare)
  // WICHTIG: Immer HTTPS verwenden, da Cloudflare HTTPS bereitstellt
  return 'https://api.fastsettings.de/api/auth/discord/callback';
};
const DISCORD_GUILD_ID = process.env.DISCORD_GUILD_ID; // Optional: Discord Server ID für Rollen
const DISCORD_BOT_TOKEN = process.env.DISCORD_BOT_TOKEN; // Bot Token für Member-API
// Frontend URL - in Production sollte es HTTPS sein (Cloudflare)
const FRONTEND_URL = process.env.FRONTEND_URL || (process.env.NODE_ENV === 'production' ? 'https://fastsettings.de' : 'http://localhost:5173');
const LOG_SERVER_URL = process.env.LOG_SERVER_URL || 'http://localhost:3002';
const LOG_SECRET = process.env.LOG_SECRET || 'your-secret-key';

// Active Visitors Tracking
const activeVisitors = new Map(); // Map<visitorId, { lastSeen: timestamp, sessionId: string }>
const VISITOR_TIMEOUT = 30000; // 30 Sekunden - Besucher gilt als aktiv wenn er sich in den letzten 30 Sekunden bewegt hat

// Middleware um aktive Besucher zu tracken
app.use((req, res, next) => {
  // Nur für GET-Requests tracken (nicht für API-Calls)
  if (req.method === 'GET' && !req.path.startsWith('/api/')) {
    // Verwende Session-ID als eindeutigen Identifier
    const visitorId = req.sessionID || req.ip + (req.headers['user-agent'] || '');
    
    // Nur tracken wenn es eine echte Session ist oder ein neuer Besucher
    if (req.sessionID || !activeVisitors.has(visitorId)) {
      activeVisitors.set(visitorId, { 
        lastSeen: Date.now(),
        sessionId: req.sessionID || null
      });
    } else {
      // Update lastSeen für bestehende Besucher
      const visitor = activeVisitors.get(visitorId);
      if (visitor) {
        visitor.lastSeen = Date.now();
      }
    }
  }
  
  // Cleanup alte Einträge (nur alle 5 Sekunden, nicht bei jedem Request)
  if (Math.random() < 0.1) { // ~10% der Requests
    const now = Date.now();
    for (const [id, data] of activeVisitors.entries()) {
      if (now - data.lastSeen > VISITOR_TIMEOUT) {
        activeVisitors.delete(id);
      }
    }
  }
  
  next();
});

// Funktion um alle User-Rollen zu holen
const getUserRoles = async (userId, accessToken) => {
  const allRoles = [];
  const allRoleIds = [];
  let isOwner = false;
  
  // Wenn Guild ID vorhanden, hole echte Discord-Rollen
  if (DISCORD_GUILD_ID) {
    try {
      let memberResponse;
      
      // Versuche zuerst mit Bot Token (wenn vorhanden)
      if (DISCORD_BOT_TOKEN) {
        memberResponse = await axios.get(
          `https://discord.com/api/guilds/${DISCORD_GUILD_ID}/members/${userId}`,
          {
            headers: {
              Authorization: `Bot ${DISCORD_BOT_TOKEN}`
            }
          }
        );
      } 
      // Fallback: Versuche mit OAuth Access Token (User muss Mitglied sein)
      else if (accessToken) {
        memberResponse = await axios.get(
          `https://discord.com/api/users/@me/guilds/${DISCORD_GUILD_ID}/member`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`
            }
          }
        );
      }
      
      if (memberResponse && memberResponse.data) {
        const member = memberResponse.data;
        
        // ZUERST: Hole Guild Info um Owner zu prüfen (höchste Priorität)
        try {
          const guildResponse = await axios.get(
            `https://discord.com/api/guilds/${DISCORD_GUILD_ID}`,
            {
              headers: DISCORD_BOT_TOKEN ? {
                Authorization: `Bot ${DISCORD_BOT_TOKEN}`
              } : {
                Authorization: `Bearer ${accessToken}`
              }
            }
          );
          
          // Prüfe ob User der Owner ist (höchste Priorität)
          if (guildResponse.data.owner_id === userId) {
            isOwner = true;
            allRoles.push('Owner');
          }
        } catch (guildError) {
          // Fehler beim Abrufen der Guild-Info
        }
        
        // Dann: Prüfe Rollen
        if (member.roles && member.roles.length > 0) {
          // Hole alle Rollen des Servers
          const rolesResponse = await axios.get(
            `https://discord.com/api/guilds/${DISCORD_GUILD_ID}/roles`,
            {
              headers: DISCORD_BOT_TOKEN ? {
                Authorization: `Bot ${DISCORD_BOT_TOKEN}`
              } : {
                Authorization: `Bearer ${accessToken}`
              }
            }
          );
          
          const guildRoles = rolesResponse.data;
          // Filtere Rollen: Ignoriere Rollen mit "." oder "*" im Namen
          const userRoles = guildRoles
            .filter(role => member.roles.includes(role.id))
            .filter(role => {
              const roleName = role.name.trim();
              // Ignoriere Rollen die nur "." oder "*" sind oder diese Zeichen enthalten
              return roleName !== '.' && roleName !== '*' && !roleName.includes('.') && !roleName.includes('*');
            });
          
          // Sortiere nach Position (höchste zuerst)
          userRoles.sort((a, b) => b.position - a.position);
          
          // Füge alle Rollen-Namen und IDs hinzu
          for (const role of userRoles) {
            const roleName = role.name;
            const roleId = String(role.id); // Konvertiere zu String für Vergleich
            // Füge nur hinzu, wenn nicht bereits "Owner" (wenn Owner bereits durch owner_id gesetzt wurde)
            if (!isOwner || roleName.toLowerCase() !== 'owner') {
              allRoles.push(roleName);
              allRoleIds.push(roleId);
            }
          }
        }
      }
    } catch (error) {
      // Fehler beim Abrufen der User-Rollen
    }
  }
  
  // Wenn keine Rollen gefunden wurden, gib Standard-Rolle zurück
  if (allRoles.length === 0) {
    return { roles: ['User'], mainRole: 'User', roleIds: [] };
  }
  
  // Bestimme Haupt-Rolle basierend auf Priorität
  let mainRole = allRoles[0];
  for (const role of allRoles) {
    const roleNameLower = role.toLowerCase();
    if (roleNameLower.includes('owner')) {
      mainRole = 'Owner';
      break;
    }
    if (roleNameLower.includes('admin')) {
      mainRole = 'Admin';
      break;
    }
    if (roleNameLower.includes('vip') || roleNameLower.includes('premium')) {
      mainRole = 'VIP';
      break;
    }
    if (roleNameLower.includes('mod') || roleNameLower.includes('moderator')) {
      mainRole = 'Moderator';
      break;
    }
  }
  
  return { roles: allRoles, mainRole, roleIds: allRoleIds };
};

// Kompatibilitäts-Funktion für bestehenden Code
const getUserRole = async (userId, accessToken) => {
  const result = await getUserRoles(userId, accessToken);
  return result.mainRole;
};

// Discord OAuth Start - leitet zu Discord weiter
app.get('/api/auth/discord', (req, res) => {
  const state = Math.random().toString(36).substring(7);
  req.session.oauthState = state;
  
  // Speichere die verwendete Redirect URI in der Session für später
  const redirectUri = getDiscordRedirectUri(req);
  req.session.redirectUri = redirectUri;
  
  // WICHTIG: Session explizit speichern, bevor Redirect
  req.session.save((err) => {
    if (err) {
      return res.status(500).json({ error: 'Session-Fehler' });
    }
    
    // Füge guilds und guilds.join scope hinzu wenn Guild ID vorhanden ist
    const scopes = DISCORD_GUILD_ID 
      ? 'identify%20email%20guilds%20guilds.join' 
      : 'identify%20email';
    
    const discordAuthUrl = `https://discord.com/api/oauth2/authorize?` +
      `client_id=${DISCORD_CLIENT_ID}&` +
      `redirect_uri=${encodeURIComponent(redirectUri)}&` +
      `response_type=code&` +
      `scope=${scopes}&` +
      `state=${state}`;
    
    // Weiterleitung zu Discord
    res.redirect(discordAuthUrl);
  });
});

// Discord OAuth Callback
app.get('/api/auth/discord/callback', async (req, res) => {
  const { code, state } = req.query;
  
  // State Verification
  if (state !== req.session.oauthState) {
    return res.redirect(`${FRONTEND_URL}?error=invalid_state`);
  }
  
  if (!code) {
    return res.redirect(`${FRONTEND_URL}?error=no_code`);
  }
  
  try {
    // Verwende die Redirect URI aus der Session, oder Fallback auf lokale URI
    const redirectUri = req.session.redirectUri || getDiscordRedirectUri(req);
    
    // Token Exchange
    const tokenResponse = await axios.post('https://discord.com/api/oauth2/token', 
      new URLSearchParams({
        client_id: DISCORD_CLIENT_ID,
        client_secret: DISCORD_CLIENT_SECRET,
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: redirectUri
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );
    
    const { access_token, token_type } = tokenResponse.data;
    
    // User Info abrufen
    const userResponse = await axios.get('https://discord.com/api/users/@me', {
      headers: {
        Authorization: `${token_type} ${access_token}`
      }
    });
    
    const user = userResponse.data;
    
    // Füge User automatisch zum Discord-Server hinzu (wenn Guild ID und Bot Token vorhanden)
    if (DISCORD_GUILD_ID && DISCORD_BOT_TOKEN) {
      try {
        // Prüfe zuerst ob User bereits auf dem Server ist
        try {
          await axios.get(
            `https://discord.com/api/guilds/${DISCORD_GUILD_ID}/members/${user.id}`,
            {
              headers: {
                Authorization: `Bot ${DISCORD_BOT_TOKEN}`
              }
            }
          );
          // User ist bereits auf dem Server, nichts zu tun
        } catch (checkError) {
          // User ist nicht auf dem Server (404), füge ihn hinzu
          if (checkError.response?.status === 404) {
            await axios.put(
              `https://discord.com/api/guilds/${DISCORD_GUILD_ID}/members/${user.id}`,
              {
                access_token: access_token
              },
              {
                headers: {
                  Authorization: `Bot ${DISCORD_BOT_TOKEN}`,
                  'Content-Type': 'application/json'
                }
              }
            );
          }
        }
      } catch (addError) {
        // Fehler beim Hinzufügen (z.B. Bot hat keine Berechtigung oder User hat bereits eine Einladung abgelehnt)
        // Weiter mit der Session-Erstellung trotzdem
      }
    }
    
    // User-Rollen bestimmen
    const userRolesData = await getUserRoles(user.id, access_token);
    
    // Session speichern
    req.session.user = {
      id: user.id,
      username: user.username,
      discriminator: user.discriminator,
      avatar: user.avatar,
      role: userRolesData.mainRole,
      roles: userRolesData.roles
    };
    req.session.accessToken = access_token;
    
    // Sende Login-Log an Bot
    try {
      await axios.post(`${LOG_SERVER_URL}/api/logs/panel/login`, {
        secret: LOG_SECRET,
        userId: user.id,
        username: user.username,
        discriminator: user.discriminator,
        avatar: user.avatar
      });
    } catch (logError) {
      // Fehler beim Senden des Login-Logs
    }
    
    // Weiterleitung zum Frontend
    res.redirect(`${FRONTEND_URL}/dashboard`);
    
  } catch (error) {
    res.redirect(`${FRONTEND_URL}?error=oauth_failed`);
  }
});

// User Status prüfen
app.get('/api/auth/me', async (req, res) => {
  if (req.session.user) {
    // Prüfe ob User auf der Blacklist steht
    let conn;
    try {
      conn = await pool.getConnection();
      const blacklistCheck = await conn.query(
        'SELECT * FROM blacklist WHERE userId = ?',
        [req.session.user.id]
      );
      
      if (blacklistCheck.length > 0) {
        // User ist auf der Blacklist - zerstöre Session und lehne Zugriff ab
        req.session.destroy(() => {});
        return res.status(403).json({ 
          authenticated: false, 
          blacklisted: true,
          message: 'Du bist von dieser Plattform gesperrt.' 
        });
      }
    } catch (error) {
      // Fehler bei Blacklist-Prüfung
    } finally {
      if (conn) conn.release();
    }
    
    // Aktualisiere Rollen falls Access Token vorhanden
    if (req.session.accessToken) {
      try {
        const userRolesData = await getUserRoles(req.session.user.id, req.session.accessToken);
        req.session.user.role = userRolesData.mainRole;
        req.session.user.roles = userRolesData.roles;
        req.session.user.roleIds = userRolesData.roleIds || [];
      } catch (error) {
        // Fehler beim Aktualisieren der User-Rollen
      }
    }
    res.json({ user: req.session.user, authenticated: true });
  } else {
    res.status(401).json({ authenticated: false });
  }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Logout failed' });
    }
    res.json({ success: true });
  });
});

// Partner Endpoints
app.get('/api/partners', async (req, res) => {
  let conn;
  try {
    conn = await pool.getConnection();
    
    const rows = await conn.query('SELECT * FROM partners ORDER BY createdAt DESC');
    
    // Konvertiere DATETIME zu ISO String und description von JSON zu Array/String
    const partners = rows.map(row => {
      let description = row.description;
      // Wenn description ein JSON-String ist, parse es
      try {
        description = JSON.parse(description);
      } catch (e) {
        // Wenn es kein JSON ist, bleibt es als String
      }
      
      return {
        ...row,
        id: String(row.id),
        description: description,
        logo: row.logo || null,
        createdAt: row.createdAt ? row.createdAt.toISOString() : null
      };
    });
    
    res.json(partners);
  } catch (error) {
    res.status(500).json({ error: 'Fehler beim Laden der Partner' });
  } finally {
    if (conn) conn.release();
  }
});

app.post('/api/partners', async (req, res) => {
  let conn;
  try {
    // Prüfe ob Benutzer eingeloggt ist
    if (!req.session.user?.id) {
      return res.status(401).json({ error: 'Nicht authentifiziert' });
    }

    const userId = req.session.user.id;
    
    const userRolesData = await getUserRoles(userId, req.session.accessToken);
    const userRoles = userRolesData.roles || [];
    const userRoleIds = userRolesData.roleIds || [];

    // Prüfe ob Benutzer Partner-Rolle hat (anhand der Rollen-ID)
    const PARTNER_ROLE_ID = '1440443461625970720';
    const hasPartnerRole = userRoleIds.includes(PARTNER_ROLE_ID);
    
    if (!hasPartnerRole) {
      return res.status(403).json({ 
        error: 'Keine Berechtigung. Du benötigst die Partner-Rolle, um Partner hinzuzufügen.',
        requiredRole: 'Partner'
      });
    }

    const { name, description, discord, logo } = req.body;

    // Validierung
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Name ist erforderlich' });
    }
    
    // Prüfe ob Beschreibung vorhanden und nicht leer ist
    if (!description || (Array.isArray(description) && description.length === 0) || (typeof description === 'string' && !description.trim())) {
      return res.status(400).json({ error: 'Beschreibung ist erforderlich' });
    }

    // Beschreibung als JSON speichern (Array oder String)
    const descriptionJson = Array.isArray(description) 
      ? JSON.stringify(description) 
      : JSON.stringify([description]);

    conn = await pool.getConnection();
    
    // Neuen Partner in Datenbank einfügen (mit Logo-Feld)
    const result = await conn.query(
      `INSERT INTO partners (name, description, discord, logo, createdBy) 
       VALUES (?, ?, ?, ?, ?)`,
      [
        name.trim(),
        descriptionJson,
        discord ? discord.trim() : null,
        logo ? logo.trim() : null,
        userId
      ]
    );
    
    // Neuen Partner abrufen
    const [newPartner] = await conn.query('SELECT * FROM partners WHERE id = ?', [result.insertId]);
    
    // Beschreibung parsen
    let descriptionParsed;
    try {
      descriptionParsed = JSON.parse(newPartner.description);
    } catch (e) {
      descriptionParsed = newPartner.description;
    }
    
    const partner = {
      ...newPartner,
      id: String(newPartner.id),
      description: descriptionParsed,
      createdAt: newPartner.createdAt ? newPartner.createdAt.toISOString() : null
    };

    res.status(201).json(partner);
  } catch (error) {
    console.error('Fehler beim Erstellen des Partners:', error);
    res.status(500).json({ 
      error: 'Fehler beim Erstellen des Partners',
      details: process.env.NODE_ENV !== 'production' ? error.message : undefined
    });
  } finally {
    if (conn) conn.release();
  }
});

// DELETE Partner
app.delete('/api/partners/:id', async (req, res) => {
  let conn;
  try {
    // Prüfe ob Benutzer eingeloggt ist
    if (!req.session.user?.id) {
      return res.status(401).json({ error: 'Nicht authentifiziert' });
    }

    const userId = req.session.user.id;
    
    // Prüfe ob Benutzer Partner-Rolle hat (anhand der Rollen-ID)
    const userRolesData = await getUserRoles(userId, req.session.accessToken);
    const userRoleIds = userRolesData.roleIds || [];
    
    const PARTNER_ROLE_ID = '1440443461625970720';
    const hasPartnerRole = userRoleIds.includes(PARTNER_ROLE_ID);
    
    if (!hasPartnerRole) {
      return res.status(403).json({ 
        error: 'Keine Berechtigung. Du benötigst die Partner-Rolle, um Partner zu löschen.',
        requiredRole: 'Partner'
      });
    }
    
    const partnerId = parseInt(req.params.id);

    conn = await pool.getConnection();
    
    // Prüfe ob Partner existiert
    const [existingPartner] = await conn.query('SELECT id FROM partners WHERE id = ?', [partnerId]);
    
    if (!existingPartner) {
      return res.status(404).json({ error: 'Partner nicht gefunden' });
    }

    // Lösche Partner
    await conn.query('DELETE FROM partners WHERE id = ?', [partnerId]);

    res.status(200).json({ message: 'Partner erfolgreich gelöscht' });
  } catch (error) {
    res.status(500).json({ error: 'Fehler beim Löschen des Partners' });
  } finally {
    if (conn) conn.release();
  }
});

// GET Items
app.get('/api/items', async (req, res) => {
  let conn;
  try {
    const { category, subCategory, mainCategory } = req.query;
    
    conn = await pool.getConnection();
    
    let query = 'SELECT * FROM items WHERE 1=1';
    const params = [];
    
    // Filter nach Kategorie
    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }
    
    // Filter nach Unterkategorie
    // "Alle" zeigt alle Items (kein Filter)
    // "Neu Hinzugefügt" zeigt Items der letzten 7 Tage
    if (subCategory && subCategory !== 'Alle') {
      if (subCategory === 'Neu Hinzugefügt') {
        // Items der letzten 7 Tage
        query += ' AND createdAt >= DATE_SUB(NOW(), INTERVAL 7 DAY)';
      } else {
        // Spezifische Unterkategorie
        query += ' AND subCategory = ?';
        params.push(subCategory);
      }
    }
    
    // Filter nach mainCategory (headshot/bodyshot)
    // Für waffenskins, mods, reshade: Items müssen unterschiedlich sein in headshot und bodyshot
    if (mainCategory && (category === 'waffenskins' || category === 'mods' || category === 'reshade')) {
      // Für waffenskins, mods, reshade: Zeige Items mit dieser mainCategory ODER ohne mainCategory (für Rückwärtskompatibilität)
      // Items ohne mainCategory werden sowohl bei headshot als auch bodyshot angezeigt
      query += ' AND (mainCategory = ? OR mainCategory IS NULL)';
      params.push(mainCategory);
    } else if (mainCategory && category !== 'waffenskins' && category !== 'mods' && category !== 'reshade') {
      // Für andere Kategorien: Zeige alle Items unabhängig von mainCategory
      // (mainCategory wird hier ignoriert)
    }
    
    query += ' ORDER BY createdAt DESC';
    
    const rows = await conn.query(query, params);
    
    // Konvertiere DATETIME zu ISO String
    const items = rows.map(row => ({
      ...row,
      id: String(row.id),
      createdAt: row.createdAt.toISOString()
    }));
    
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: 'Fehler beim Laden der Items' });
  } finally {
    if (conn) conn.release();
  }
});

// PUT Items (Update)
app.put('/api/items/:id', async (req, res) => {
  let conn;
  try {
    // Prüfe ob Benutzer eingeloggt ist
    if (!req.session.user?.id) {
      return res.status(401).json({ error: 'Nicht authentifiziert' });
    }

    const userId = req.session.user.id;
    const itemId = parseInt(req.params.id);

    if (isNaN(itemId)) {
      return res.status(400).json({ error: 'Ungültige Item-ID' });
    }

    conn = await pool.getConnection();
    
    // Prüfe ob Item existiert und hole Info für Berechtigungsprüfung
    const itemResult = await conn.query('SELECT name, category, createdBy FROM items WHERE id = ?', [itemId]);
    
    if (!itemResult || itemResult.length === 0) {
      return res.status(404).json({ error: 'Item nicht gefunden' });
    }
    
    const itemToUpdate = itemResult[0];
    
    // Prüfe ob Benutzer die richtige Rolle hat
    const userRolesData = await getUserRoles(userId, req.session.accessToken);
    const userRoles = userRolesData.roles || [];
    const userRoleIds = userRolesData.roleIds || [];
    
    // Für User Leaks: Prüfe auf spezifische Role ID UND ob Benutzer der Ersteller ist
    if (itemToUpdate.category === 'userleaks') {
      const USER_LEAKS_ROLE_ID = '1440440404083474534';
      const hasUserLeaksRole = userRoleIds.includes(USER_LEAKS_ROLE_ID);
      const isItemCreator = String(itemToUpdate.createdBy) === String(userId);
      
      if (!hasUserLeaksRole) {
        return res.status(403).json({ error: 'Keine Berechtigung. Du benötigst die User Leaks Rolle, um Items zu bearbeiten.' });
      }
      
      if (!isItemCreator) {
        return res.status(403).json({ error: 'Keine Berechtigung. Du kannst nur deine eigenen Items bearbeiten.' });
      }
    } else {
      // Für andere Kategorien: Prüfe Bot Access Rolle
      const hasBotAccessRole = userRoles.some(role => {
        const roleLower = role.toLowerCase().trim();
        return (roleLower.includes('bot') && roleLower.includes('acces')) || 
               (roleLower.includes('bot') && roleLower.includes('access'));
      });
      
      if (!hasBotAccessRole) {
        return res.status(403).json({ error: 'Keine Berechtigung. Bot Access Rolle erforderlich.' });
      }
    }

    const { name, description, category, subCategory, preview, previewType, downloadLink, mainCategory } = req.body;

    // Validierung
    if (!name || !description || !category || !subCategory || !preview || !previewType) {
      return res.status(400).json({ error: 'Name, Beschreibung, Kategorie, Unterkategorie, Preview und Preview-Typ sind erforderlich' });
    }

    // Validiere previewType
    if (previewType !== 'image' && previewType !== 'video') {
      return res.status(400).json({ error: 'Preview-Typ muss "image" oder "video" sein' });
    }

    // Für waffenskins, mods, reshade: mainCategory ist erforderlich
    if ((category === 'waffenskins' || category === 'mods' || category === 'reshade') && !mainCategory) {
      return res.status(400).json({ error: 'mainCategory ist für waffenskins, mods und reshade erforderlich' });
    }

    // Aktualisiere Item
    await conn.query(
      `UPDATE items 
       SET name = ?, description = ?, category = ?, subCategory = ?, preview = ?, previewType = ?, downloadLink = ?, mainCategory = ?
       WHERE id = ?`,
      [
        name.trim(),
        description.trim(),
        category,
        subCategory,
        preview.trim(),
        previewType,
        downloadLink ? downloadLink.trim() : null,
        mainCategory || null,
        itemId
      ]
    );

    // Hole aktualisiertes Item
    const [updatedItem] = await conn.query('SELECT * FROM items WHERE id = ?', [itemId]);
    
    // Konvertiere DATETIME zu ISO String
    const item = {
      ...updatedItem,
      id: String(updatedItem.id),
      createdAt: updatedItem.createdAt.toISOString()
    };

    // Sende Log an Bot
    try {
      await axios.post(`${LOG_SERVER_URL}/api/logs/panel/item-updated`, {
        secret: LOG_SECRET,
        itemName: name,
        itemId: String(itemId),
        category: category,
        subCategory: subCategory,
        userId: userId,
        username: req.session.user.username
      }, {
        timeout: 5000
      });
    } catch (logError) {
      console.error('Fehler beim Senden des Item-Updated-Logs:', logError.message);
    }

    res.status(200).json(item);
  } catch (error) {
    console.error('Fehler beim Bearbeiten des Items:', error);
    res.status(500).json({ 
      error: 'Fehler beim Bearbeiten des Items',
      details: process.env.NODE_ENV !== 'production' ? error.message : undefined
    });
  } finally {
    if (conn) conn.release();
  }
});

// DELETE Items
app.delete('/api/items/:id', async (req, res) => {
  let conn;
  try {
    // Prüfe ob Benutzer eingeloggt ist
    if (!req.session.user?.id) {
      return res.status(401).json({ error: 'Nicht authentifiziert' });
    }

    const userId = req.session.user.id;
    const itemId = parseInt(req.params.id);

    if (isNaN(itemId)) {
      return res.status(400).json({ error: 'Ungültige Item-ID' });
    }

    conn = await pool.getConnection();
    
    // Prüfe ob Item existiert und hole Info für Log
    const itemResult = await conn.query('SELECT name, category, createdBy FROM items WHERE id = ?', [itemId]);
    
    if (!itemResult || itemResult.length === 0) {
      return res.status(404).json({ error: 'Item nicht gefunden' });
    }
    
    const itemToDelete = itemResult[0];
    
    // Prüfe ob Benutzer die richtige Rolle hat
    const userRolesData = await getUserRoles(userId, req.session.accessToken);
    const userRoles = userRolesData.roles || [];
    const userRoleIds = userRolesData.roleIds || [];
    
    // Für User Leaks: Prüfe auf spezifische Role ID UND ob Benutzer der Ersteller ist
    if (itemToDelete.category === 'userleaks') {
      const USER_LEAKS_ROLE_ID = '1440440404083474534';
      const hasUserLeaksRole = userRoleIds.includes(USER_LEAKS_ROLE_ID);
      // Konvertiere beide zu Strings für Vergleich (createdBy könnte String oder Number sein)
      const isItemCreator = String(itemToDelete.createdBy) === String(userId);
      
      if (!hasUserLeaksRole) {
        return res.status(403).json({ error: 'Keine Berechtigung. Du benötigst die User Leaks Rolle, um Items zu löschen.' });
      }
      
      if (!isItemCreator) {
        return res.status(403).json({ error: 'Keine Berechtigung. Du kannst nur deine eigenen Items löschen.' });
      }
    } else {
      // Für andere Kategorien: Prüfe Bot Access Rolle
      const hasBotAccessRole = userRoles.some(role => {
        const roleLower = role.toLowerCase().trim();
        return (roleLower.includes('bot') && roleLower.includes('acces')) || 
               (roleLower.includes('bot') && roleLower.includes('access'));
      });
      
      if (!hasBotAccessRole) {
        return res.status(403).json({ error: 'Keine Berechtigung. Bot Access Rolle erforderlich.' });
      }
    }
    
    // Lösche Item
    await conn.query('DELETE FROM items WHERE id = ?', [itemId]);

    // Sende Log an Bot
    try {
      const logResponse = await axios.post(`${LOG_SERVER_URL}/api/logs/panel/item-deleted`, {
        secret: LOG_SECRET,
        itemName: itemToDelete.name,
        itemId: String(itemId),
        category: itemToDelete.category,
        userId: userId,
        username: req.session.user.username
      }, {
        timeout: 5000 // 5 Sekunden Timeout
      });
    } catch (logError) {
      // Fehler beim Senden des Item-Deleted-Logs
      console.error('Fehler beim Senden des Item-Deleted-Logs:', logError.message);
    }

    res.status(200).json({ message: 'Item erfolgreich gelöscht' });
  } catch (error) {
    console.error('Fehler beim Löschen des Items:', error);
    res.status(500).json({ 
      error: 'Fehler beim Löschen des Items',
      details: process.env.NODE_ENV !== 'production' ? error.message : undefined
    });
  } finally {
    if (conn) conn.release();
  }
});

// POST Items
app.post('/api/items', async (req, res) => {
  let conn;
  try {
    // Prüfe ob Request vom Bot kommt (über Header) - case-insensitive
    const botSecret = req.headers['x-bot-secret'] || req.headers['X-Bot-Secret'];
    const botUserId = req.headers['x-bot-user-id'] || req.headers['X-Bot-User-Id'];
    const botUsername = req.headers['x-bot-username'] || req.headers['X-Bot-Username'];
    
    let finalUserId;
    let finalUsername;
    
    if (botSecret && botSecret === LOG_SECRET) {
      // Bot-Request: Verwende Bot-User-ID
      finalUserId = botUserId || 'bot';
      finalUsername = botUsername || 'Bot';
    } else {
      // Normale Session-basierte Authentifizierung
      if (!req.session.user?.id) {
        return res.status(401).json({ error: 'Nicht authentifiziert' });
      }

      const userId = req.session.user.id;
      
      // Hole Kategorie aus Request Body
      const { category } = req.body;
      
      // Prüfe ob Benutzer die richtige Rolle hat
      const userRolesData = await getUserRoles(userId, req.session.accessToken);
      const userRoles = userRolesData.roles || [];
      const userRoleIds = userRolesData.roleIds || [];
      
      // Für User Leaks: Prüfe auf spezifische Role ID
      if (category === 'userleaks') {
        const USER_LEAKS_ROLE_ID = '1440440404083474534';
        const hasUserLeaksRole = userRoleIds.includes(USER_LEAKS_ROLE_ID);
        
        if (!hasUserLeaksRole) {
          return res.status(403).json({ error: 'Keine Berechtigung. Du benötigst die User Leaks Rolle, um Items hinzuzufügen.' });
        }
      } else {
        // Für andere Kategorien: Prüfe Bot Access Rolle
        const hasBotAccessRole = userRoles.some(role => {
          const roleLower = role.toLowerCase().trim();
          return (roleLower.includes('bot') && roleLower.includes('acces')) || 
                 (roleLower.includes('bot') && roleLower.includes('access'));
        });
        
        if (!hasBotAccessRole) {
          return res.status(403).json({ error: 'Keine Berechtigung. Bot Access Rolle erforderlich.' });
        }
      }
      
      finalUserId = userId;
      finalUsername = req.session.user.username;
    }

    const { name, description, category, subCategory, preview, previewType, downloadLink, mainCategory } = req.body;

    // Validierung
    if (!name || !description || !category || !subCategory || !preview || !previewType) {
      return res.status(400).json({ error: 'Name, Beschreibung, Kategorie, Unterkategorie, Preview und Preview-Typ sind erforderlich' });
    }

    // Validiere previewType
    if (previewType !== 'image' && previewType !== 'video') {
      return res.status(400).json({ error: 'Preview-Typ muss "image" oder "video" sein' });
    }

    // Für waffenskins, mods, reshade: mainCategory ist erforderlich
    if ((category === 'waffenskins' || category === 'mods' || category === 'reshade') && !mainCategory) {
      return res.status(400).json({ error: 'mainCategory ist für waffenskins, mods und reshade erforderlich' });
    }

    conn = await pool.getConnection();
    
    // Neues Item in Datenbank einfügen
    const result = await conn.query(
      `INSERT INTO items (name, description, category, subCategory, preview, previewType, downloadLink, mainCategory, createdBy) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        description.trim(),
        category,
        subCategory,
        preview.trim(),
        previewType,
        downloadLink ? downloadLink.trim() : null,
        mainCategory || null,
        finalUserId
      ]
    );
    
    // Neues Item abrufen
    const [newItem] = await conn.query('SELECT * FROM items WHERE id = ?', [result.insertId]);
    
    // Konvertiere DATETIME zu ISO String
    const item = {
      ...newItem,
      id: String(newItem.id),
      createdAt: newItem.createdAt.toISOString()
    };

    // Sende Log an Bot (Panel Logs)
    try {
      await axios.post(`${LOG_SERVER_URL}/api/logs/panel/item-created`, {
        secret: LOG_SECRET,
        itemName: name,
        category: category,
        subCategory: subCategory,
        userId: finalUserId,
        username: finalUsername
      });
    } catch (logError) {
      // Fehler beim Senden des Item-Created-Logs
    }

    // Sende öffentliche Benachrichtigung an Discord
    try {
      await axios.post(`${LOG_SERVER_URL}/api/logs/panel/item-notification`, {
        secret: LOG_SECRET,
        itemName: name,
        category: category,
        subCategory: subCategory,
        preview: preview.trim(),
        previewType: previewType,
        description: description.trim(),
        createdBy: finalUsername,
        panelUrl: FRONTEND_URL
      }, {
        timeout: 5000
      });
    } catch (notificationError) {
      // Weiter mit der Antwort trotz Benachrichtigungs-Fehler
    }

    // Automatisch Update-Eintrag erstellen
    const categoryLabels = {
      nves: 'NVE',
      mods: 'Mod',
      soundpacks: 'Soundpack',
      citizen: 'Citizen'
    };
    const updateTitle = `Neues ${categoryLabels[category] || 'Item'}: ${name}`;
    const updateDescription = description.length > 400 ? `${description.slice(0, 400)}...` : description;
    const updateDate = new Date().toISOString().split('T')[0];

    try {
      const updateResult = await conn.query(
        `INSERT INTO updates (version, date, type, title, description, createdBy)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          `${category.toUpperCase()}-${result.insertId}`,
          updateDate,
          'feature',
          updateTitle,
          updateDescription,
          finalUsername
        ]
      );

      try {
        await axios.post(`${LOG_SERVER_URL}/api/logs/panel/update-created`, {
          secret: LOG_SECRET,
          updateId: updateResult.insertId,
          version: `${category.toUpperCase()}-${result.insertId}`,
          date: updateDate,
          type: 'feature',
          title: updateTitle,
          description: updateDescription,
          userId: req.session.user.id,
          username: req.session.user.username
        }, {
          timeout: 5000
        });
      } catch (updateLogError) {
        // Fehler beim Senden des Update-Logs
      }
    } catch (updateError) {
      // Fehler beim Erstellen des Update-Eintrags
    }

    res.status(201).json(item);
  } catch (error) {
    console.error('Fehler beim Erstellen des Items:', error);
    const errorMessage = error.message || 'Fehler beim Erstellen des Items';
    res.status(500).json({ error: errorMessage });
  } finally {
    if (conn) conn.release();
  }
});

// Discord Server Info Endpoint
app.get('/api/discord/info', async (req, res) => {
  try {
    if (!DISCORD_GUILD_ID || !DISCORD_BOT_TOKEN) {
      return res.json({
        success: false,
        memberCount: 0,
        onlineCount: 0,
        serverName: 'Discord Server',
        serverIcon: null,
        inviteUrl: null
      });
    }

    // Hole Guild-Informationen mit with_counts Parameter für approximate counts
    const guildResponse = await axios.get(
      `https://discord.com/api/guilds/${DISCORD_GUILD_ID}?with_counts=true`,
      {
        headers: {
          Authorization: `Bot ${DISCORD_BOT_TOKEN}`
        }
      }
    );

    const guild = guildResponse.data;

    // Hole Booster-Anzahl (Rollen mit "Booster" im Namen)
    let boosterCount = 0;
    try {
      const rolesResponse = await axios.get(
        `https://discord.com/api/guilds/${DISCORD_GUILD_ID}/roles`,
        {
          headers: {
            Authorization: `Bot ${DISCORD_BOT_TOKEN}`
          }
        }
      );

      const roles = rolesResponse.data;
      // Finde Booster-Rolle
      const boosterRole = roles.find((role) => 
        role.name.toLowerCase().includes('booster') || 
        role.name.toLowerCase().includes('boost')
      );

      if (boosterRole) {
        // Hole alle Members mit dieser Rolle
        const membersResponse = await axios.get(
          `https://discord.com/api/guilds/${DISCORD_GUILD_ID}/members?limit=1000`,
          {
            headers: {
              Authorization: `Bot ${DISCORD_BOT_TOKEN}`
            }
          }
        );

        // Zähle Members mit Booster-Rolle
        const members = membersResponse.data;
        boosterCount = members.filter((member) => 
          member.roles && member.roles.includes(boosterRole.id)
        ).length;

        // Wenn mehr als 1000 Members, müssen wir paginieren
        // Für jetzt nehmen wir die erste Seite
      }
    } catch (error) {
      // Fallback: Versuche über Guild Premium Subscription Count
      boosterCount = guild.premium_subscription_count || 0;
    }

    res.json({
      success: true,
      memberCount: guild.approximate_member_count || guild.member_count || 0,
      onlineCount: guild.approximate_presence_count || 0,
      boosterCount: boosterCount,
      serverName: guild.name || 'Discord Server',
      serverIcon: guild.icon ? `https://cdn.discordapp.com/icons/${DISCORD_GUILD_ID}/${guild.icon}.png` : null,
      inviteUrl: process.env.DISCORD_INVITE_URL || null
    });
  } catch (error) {
    res.json({
      success: false,
      memberCount: 0,
      onlineCount: 0,
      serverName: 'Discord Server',
      serverIcon: null,
      inviteUrl: null,
      error: error.response?.status === 404 ? 'Server nicht gefunden' : 'Fehler beim Laden'
    });
  }
});

// Report System
app.post('/api/reports', async (req, res) => {
  let conn;
  try {
    const { itemId, reportType, description } = req.body;
    const userId = req.session.user?.id || 'anonymous';
    const username = req.session.user?.username || 'Unbekannt';

    if (!reportType || !description) {
      return res.status(400).json({ error: 'reportType und description sind erforderlich' });
    }

    conn = await pool.getConnection();
    
    // Hole Item-Name für Logging
    let itemName = 'Unbekannt';
    if (itemId) {
      try {
        const [item] = await conn.query('SELECT name FROM items WHERE id = ?', [itemId]);
        if (item) {
          itemName = item.name;
        }
      } catch (itemError) {
        // Fehler beim Abrufen des Item-Namens
      }
    }
    
    const result = await conn.query(
      `INSERT INTO reports (itemId, reportType, description, reportedBy) 
       VALUES (?, ?, ?, ?)`,
      [itemId || null, reportType, description, userId]
    );

    // Sende Report-Log an Discord Bot
    try {
      await axios.post(`${LOG_SERVER_URL}/api/logs/panel/report-created`, {
        secret: LOG_SECRET,
        reportId: result.insertId,
        itemId: itemId || null,
        itemName: itemName,
        reportType: reportType,
        description: description,
        reportedBy: userId,
        username: username
      }, {
        timeout: 5000
      });
    } catch (logError) {
      // Weiter mit der Antwort trotz Log-Fehler
    }

    res.json({ success: true, message: 'Report erfolgreich eingereicht' });
  } catch (error) {
    res.status(500).json({ error: 'Fehler beim Erstellen des Reports' });
  } finally {
    if (conn) conn.release();
  }
});

// GET Reports (für Bot mit Secret)
app.get('/api/reports/bot', async (req, res) => {
  let conn;
  try {
    // Prüfe Bot Secret (case-insensitive)
    const botSecret = req.headers['x-bot-secret'] || req.headers['X-Bot-Secret'];
    if (!botSecret || botSecret !== LOG_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    conn = await pool.getConnection();
    const reports = await conn.query(
      `SELECT r.*, i.name as itemName 
       FROM reports r 
       LEFT JOIN items i ON r.itemId = i.id 
       ORDER BY r.createdAt DESC 
       LIMIT 100`
    );
    
    // Konvertiere DATETIME zu ISO String
    const formattedReports = reports.map(report => ({
      ...report,
      id: String(report.id),
      createdAt: report.createdAt ? report.createdAt.toISOString() : null,
      resolvedAt: report.resolvedAt ? report.resolvedAt.toISOString() : null
    }));
    
    // Cache-Header setzen, um Caching zu verhindern
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    
    res.json(formattedReports);
  } catch (error) {
    res.status(500).json({ error: 'Fehler beim Abrufen der Reports' });
  } finally {
    if (conn) conn.release();
  }
});

app.get('/api/reports', async (req, res) => {
  let conn;
  try {
    // Prüfe ob Benutzer eingeloggt ist
    if (!req.session.user?.id) {
      return res.status(401).json({ error: 'Nicht authentifiziert' });
    }

    // Prüfe Team Rolle (Owner, Admin, Supporter, Manager) - erweitert für Teamler
    const userRoles = req.session.user.roles || [];
    const hasTeamRole = userRoles.some(role => {
      const roleLower = role.toLowerCase().trim();
      return roleLower === 'owner' || roleLower === 'admin' || roleLower === 'supporter' || roleLower === 'manager';
    });

    if (!hasTeamRole) {
      return res.status(403).json({ error: 'Keine Berechtigung' });
    }

    conn = await pool.getConnection();
    const reports = await conn.query(
      `SELECT r.*, i.name as itemName, i.createdBy as itemCreatedBy
       FROM reports r 
       LEFT JOIN items i ON r.itemId = i.id 
       ORDER BY r.createdAt DESC 
       LIMIT 100`
    );
    
    // Konvertiere DATETIME zu ISO String
    const formattedReports = reports.map(report => ({
      ...report,
      id: String(report.id),
      createdAt: report.createdAt ? report.createdAt.toISOString() : null,
      resolvedAt: report.resolvedAt ? report.resolvedAt.toISOString() : null
    }));
    
    // Cache-Header setzen, um Caching zu verhindern
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    
    res.json(formattedReports);
  } catch (error) {
    res.status(500).json({ error: 'Fehler beim Abrufen der Reports' });
  } finally {
    if (conn) conn.release();
  }
});

// DELETE Report
app.delete('/api/reports/:id', async (req, res) => {
  let conn;
  try {
    // Prüfe ob Benutzer eingeloggt ist
    if (!req.session.user?.id) {
      return res.status(401).json({ error: 'Nicht authentifiziert' });
    }

    // Prüfe Team Rolle (Owner, Admin, Supporter, Manager)
    const userRoles = req.session.user.roles || [];
    const hasTeamRole = userRoles.some(role => {
      const roleLower = role.toLowerCase().trim();
      return roleLower === 'owner' || roleLower === 'admin' || roleLower === 'supporter' || roleLower === 'manager';
    });

    if (!hasTeamRole) {
      return res.status(403).json({ error: 'Keine Berechtigung' });
    }

    const reportId = parseInt(req.params.id);
    if (isNaN(reportId)) {
      return res.status(400).json({ error: 'Ungültige Report-ID' });
    }

    conn = await pool.getConnection();
    
    // Prüfe ob Report existiert
    const [report] = await conn.query('SELECT * FROM reports WHERE id = ?', [reportId]);
    if (!report) {
      return res.status(404).json({ error: 'Report nicht gefunden' });
    }

    // Lösche Report
    await conn.query('DELETE FROM reports WHERE id = ?', [reportId]);

    // Logge zur Discord
    try {
      await axios.post(`${LOG_SERVER_URL}/api/logs/panel/report-deleted`, {
        secret: LOG_SECRET,
        reportId: reportId,
        deletedBy: req.session.user.id,
        username: req.session.user.username
      }, {
        timeout: 5000
      });
    } catch (logError) {
      // Weiter mit der Antwort trotz Log-Fehler
    }

    res.json({ success: true, message: 'Report erfolgreich gelöscht' });
  } catch (error) {
    res.status(500).json({ error: 'Fehler beim Löschen des Reports' });
  } finally {
    if (conn) conn.release();
  }
});

// GET Updates
app.get('/api/updates', async (req, res) => {
  let conn;
  try {
    conn = await pool.getConnection();
    const updates = await conn.query(
      `SELECT * FROM updates ORDER BY date DESC, createdAt DESC LIMIT 100`
    );
    
    // Konvertiere DATE zu ISO String
    const formattedUpdates = updates.map(update => ({
      ...update,
      id: String(update.id),
      date: update.date.toISOString().split('T')[0],
      createdAt: update.createdAt ? update.createdAt.toISOString() : null
    }));
    
    res.json(formattedUpdates);
  } catch (error) {
    res.status(500).json({ error: 'Fehler beim Abrufen der Updates' });
  } finally {
    if (conn) conn.release();
  }
});

// POST Updates (nur für Bot Access)
app.post('/api/updates', async (req, res) => {
  let conn;
  try {
    // Prüfe ob Benutzer eingeloggt ist
    if (!req.session.user?.id) {
      return res.status(401).json({ error: 'Nicht authentifiziert' });
    }

    // Prüfe Bot Access Rolle
    const userRoles = req.session.user.roles || [];
    const hasBotAccess = userRoles.some(role => {
      const roleLower = role.toLowerCase().trim();
      return (roleLower.includes('bot') && roleLower.includes('acces')) || 
             (roleLower.includes('bot') && roleLower.includes('access')) ||
             roleLower === 'owner';
    });

    if (!hasBotAccess) {
      return res.status(403).json({ error: 'Keine Berechtigung' });
    }

    const { version, date, type, title, description } = req.body;

    // Validierung
    if (!version || !date || !type || !title || !description) {
      return res.status(400).json({ error: 'Alle Felder sind erforderlich' });
    }

    if (!['feature', 'fix', 'improvement'].includes(type)) {
      return res.status(400).json({ error: 'Ungültiger Typ' });
    }

    conn = await pool.getConnection();
    const result = await conn.query(
      `INSERT INTO updates (version, date, type, title, description, createdBy) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [version, date, type, title, description, req.session.user.username]
    );

    // Sende Update-Log an Discord Bot
    try {
      await axios.post(`${LOG_SERVER_URL}/api/logs/panel/update-created`, {
        secret: LOG_SECRET,
        updateId: result.insertId,
        version,
        date,
        type,
        title,
        description,
        userId: req.session.user.id,
        username: req.session.user.username
      }, {
        timeout: 5000
      });
    } catch (logError) {
      // Weiter mit der Antwort trotz Log-Fehler
    }

    res.status(201).json({ 
      id: result.insertId,
      message: 'Update erfolgreich erstellt' 
    });
  } catch (error) {
    res.status(500).json({ error: 'Fehler beim Erstellen des Updates' });
  } finally {
    if (conn) conn.release();
  }
});

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/status', async (req, res) => {
  const status = {
    api: {
      status: 'online',
      responseTime: 0,
      lastChecked: new Date().toISOString()
    },
    database: {
      status: 'unknown',
      responseTime: null,
      error: null
    },
    discordBot: {
      status: 'unknown',
      responseTime: null,
      error: null
    }
  };

  const apiStart = Date.now();
  status.api.responseTime = Date.now() - apiStart;

  let conn;
  const dbStart = Date.now();
  try {
    conn = await pool.getConnection();
    await conn.query('SELECT 1');
    status.database.status = 'online';
    status.database.responseTime = Date.now() - dbStart;
  } catch (error) {
    status.database.status = 'offline';
    status.database.error = error.message || 'Datenbankfehler';
  } finally {
    if (conn) conn.release();
  }

  if (LOG_SERVER_URL) {
    const botStart = Date.now();
    try {
      await axios.get(`${LOG_SERVER_URL}/health`, {
        params: { secret: LOG_SECRET },
        timeout: 4000
      });
      status.discordBot.status = 'online';
      status.discordBot.responseTime = Date.now() - botStart;
    } catch (error) {
      status.discordBot.status = 'offline';
      status.discordBot.error = error.message || 'Keine Verbindung zum Log-Server';
    }
  } else {
    status.discordBot.status = 'unknown';
    status.discordBot.error = 'LOG_SERVER_URL nicht konfiguriert';
  }

  res.json(status);
});

// Discord User Info Endpoint (für Blacklist)
app.get('/api/discord/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (!DISCORD_BOT_TOKEN) {
      return res.status(500).json({ error: 'Discord Bot Token nicht konfiguriert' });
    }

    // Hole User-Informationen von Discord API
    const userResponse = await axios.get(
      `https://discord.com/api/users/${userId}`,
      {
        headers: {
          Authorization: `Bot ${DISCORD_BOT_TOKEN}`
        }
      }
    );

    const user = userResponse.data;
    
    res.json({
      userId: user.id,
      username: user.username,
      discriminator: user.discriminator || '0',
      avatar: user.avatar || null
    });
  } catch (error) {
    if (error.response?.status === 404) {
      return res.status(404).json({ error: 'User nicht gefunden' });
    }
    res.status(500).json({ error: 'Fehler beim Abrufen der User-Informationen' });
  }
});

// Team Members Endpoint (Owner, Admin, Supporter)
app.get('/api/discord/team', async (req, res) => {
  try {
    if (!DISCORD_GUILD_ID || !DISCORD_BOT_TOKEN) {
      return res.json({
        success: false,
        members: []
      });
    }

    // Hole alle Rollen des Servers
    const rolesResponse = await axios.get(
      `https://discord.com/api/guilds/${DISCORD_GUILD_ID}/roles`,
      {
        headers: {
          Authorization: `Bot ${DISCORD_BOT_TOKEN}`
        }
      }
    );

    const allRoles = rolesResponse.data;
    
    // Finde Owner, Admin, Manager und Supporter Rollen (case-insensitive)
    const targetRoleNames = ['owner', 'admin', 'manager', 'supporter'];
    const targetRoles = allRoles.filter(role => {
      const roleNameLower = role.name.toLowerCase();
      return targetRoleNames.some(targetName => roleNameLower.includes(targetName));
    });

    if (targetRoles.length === 0) {
      return res.json({
        success: true,
        members: []
      });
    }

    const targetRoleIds = targetRoles.map(role => role.id);
    
    // Hole alle Members des Servers (mit Pagination)
    let allMembers = [];
    let after = null;
    let hasMore = true;

    while (hasMore) {
      const membersUrl = `https://discord.com/api/guilds/${DISCORD_GUILD_ID}/members?limit=1000${after ? `&after=${after}` : ''}`;
      const membersResponse = await axios.get(membersUrl, {
        headers: {
          Authorization: `Bot ${DISCORD_BOT_TOKEN}`
        }
      });

      const members = membersResponse.data;
      allMembers = allMembers.concat(members);
      
      if (members.length < 1000) {
        hasMore = false;
      } else {
        after = members[members.length - 1].user.id;
      }
    }

    // Filtere Members mit den gewünschten Rollen
    const teamMembers = allMembers
      .filter(member => {
        if (!member.roles || member.roles.length === 0) return false;
        return member.roles.some(roleId => targetRoleIds.includes(roleId));
      })
      .map(member => {
        // Finde die höchste Rolle (Owner > Admin > Manager > Supporter)
        const memberRoles = allRoles.filter(role => 
          member.roles.includes(role.id) && targetRoleIds.includes(role.id)
        );
        
        // Sortiere nach Priorität: Owner > Manager > Admin > Supporter
        memberRoles.sort((a, b) => {
          const aName = a.name.toLowerCase();
          const bName = b.name.toLowerCase();
          const priority = { 'owner': 4, 'manager': 3, 'admin': 2, 'supporter': 1 };
          
          let aPriority = 0;
          let bPriority = 0;
          
          if (aName.includes('owner')) aPriority = priority.owner;
          else if (aName.includes('manager')) aPriority = priority.manager;
          else if (aName.includes('admin')) aPriority = priority.admin;
          else if (aName.includes('supporter')) aPriority = priority.supporter;
          
          if (bName.includes('owner')) bPriority = priority.owner;
          else if (bName.includes('manager')) bPriority = priority.manager;
          else if (bName.includes('admin')) bPriority = priority.admin;
          else if (bName.includes('supporter')) bPriority = priority.supporter;
          
          return bPriority - aPriority;
        });

        const mainRole = memberRoles[0];
        let roleName = 'Owner';
        
        if (mainRole) {
          const roleNameLower = mainRole.name.toLowerCase();
          if (roleNameLower.includes('owner')) roleName = 'Owner';
          else if (roleNameLower.includes('manager')) roleName = 'Manager';
          else if (roleNameLower.includes('admin')) roleName = 'Admin';
          else if (roleNameLower.includes('supporter')) roleName = 'Supporter';
        }

        // Prüfe ob User der Server-Owner ist (optional, wird später verwendet falls nötig)

        return {
          id: member.user.id,
          username: member.user.username,
          discriminator: member.user.discriminator || '0',
          avatar: member.user.avatar 
            ? `https://cdn.discordapp.com/avatars/${member.user.id}/${member.user.avatar}.png?size=256`
            : `https://cdn.discordapp.com/embed/avatars/${parseInt(member.user.discriminator || '0') % 5}.png`,
          role: roleName
        };
      });

    // Entferne Duplikate (falls jemand mehrere Rollen hat)
    const uniqueMembers = [];
    const seenIds = new Set();
    for (const member of teamMembers) {
      if (!seenIds.has(member.id)) {
        seenIds.add(member.id);
        uniqueMembers.push(member);
      }
    }

    // Sortiere: Owner zuerst, dann Manager, dann Admin, dann Supporter
    uniqueMembers.sort((a, b) => {
      const priority = { 'Owner': 4, 'Manager': 3, 'Admin': 2, 'Supporter': 1 };
      return (priority[b.role] || 0) - (priority[a.role] || 0);
    });

    res.json({
      success: true,
      members: uniqueMembers
    });
  } catch (error) {
    res.json({
      success: false,
      members: []
    });
  }
});

// Blacklist Check Endpoint (für Discord Bot)
app.get('/api/blacklist/check/:userId', async (req, res) => {
  let conn;
  try {
    const { userId } = req.params;
    const botSecret = req.headers['x-bot-secret'] || req.query.secret;
    const expectedSecret = process.env.BOT_SECRET || process.env.LOG_SECRET || 'your-secret-key';
    
    // Prüfe Bot Secret (optional, für zusätzliche Sicherheit)
    if (botSecret && botSecret !== expectedSecret) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    conn = await pool.getConnection();
    const blacklistEntry = await conn.query(
      'SELECT * FROM blacklist WHERE userId = ?',
      [userId]
    );
    
    res.json({ 
      blacklisted: blacklistEntry.length > 0,
      entry: blacklistEntry.length > 0 ? {
        ...blacklistEntry[0],
        id: String(blacklistEntry[0].id),
        createdAt: blacklistEntry[0].createdAt ? blacklistEntry[0].createdAt.toISOString() : null
      } : null
    });
  } catch (error) {
    res.status(500).json({ error: 'Fehler bei Blacklist-Prüfung' });
  } finally {
    if (conn) conn.release();
  }
});

// Blacklist Add Endpoint (für Discord Bot mit Secret)
app.post('/api/blacklist/bot/add', async (req, res) => {
  let conn;
  try {
    const botSecret = req.headers['x-bot-secret'] || req.body.secret;
    const expectedSecret = process.env.BOT_SECRET || process.env.LOG_SECRET || 'your-secret-key';
    
    // Debug Log (immer aktivieren für Troubleshooting)
    const receivedMasked = botSecret && botSecret.length > 6 
      ? `${botSecret.substring(0, 3)}...${botSecret.substring(botSecret.length - 3)}`
      : (botSecret || 'undefined');
    // Prüfe Bot Secret
    if (!botSecret || botSecret !== expectedSecret) {
      return res.status(401).json({ 
        error: 'Unauthorized',
        debug: process.env.NODE_ENV !== 'production' ? {
          receivedLength: botSecret?.length || 0,
          expectedLength: expectedSecret.length,
          receivedStart: botSecret?.substring(0, 3) || 'none',
          expectedStart: expectedSecret.substring(0, 3)
        } : undefined
      });
    }

    const { userId, username, discriminator, avatar, reason, addedBy, addedByUsername } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'userId ist erforderlich' });
    }

    // Wenn username nicht vorhanden ist, versuche es von Discord zu holen
    let finalUsername = username;
    let finalDiscriminator = discriminator;
    let finalAvatar = avatar;

    if (!finalUsername && DISCORD_BOT_TOKEN) {
      try {
        const userResponse = await axios.get(
          `https://discord.com/api/users/${userId}`,
          {
            headers: {
              Authorization: `Bot ${DISCORD_BOT_TOKEN}`
            }
          }
        );
        const user = userResponse.data;
        finalUsername = user.username;
        finalDiscriminator = user.discriminator || '0';
        finalAvatar = user.avatar || null;
      } catch (error) {
        // Fehler beim Abrufen der User-Informationen
        return res.status(400).json({ error: 'User nicht gefunden. Bitte überprüfe die User ID.' });
      }
    }

    if (!finalUsername) {
      return res.status(400).json({ error: 'username ist erforderlich' });
    }

    conn = await pool.getConnection();
    
    // Prüfe ob User bereits auf der Blacklist ist
    const existing = await conn.query(
      'SELECT * FROM blacklist WHERE userId = ?',
      [userId]
    );

    if (existing.length > 0) {
      return res.status(400).json({ error: 'User ist bereits auf der Blacklist' });
    }

    // Füge User zur Blacklist hinzu
    await conn.query(
      `INSERT INTO blacklist (userId, username, discriminator, avatar, reason, addedBy) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, finalUsername, finalDiscriminator || null, finalAvatar || null, reason || null, addedBy || null]
    );

    // Logge zur Discord
    try {
      await axios.post(`${LOG_SERVER_URL}/api/logs/panel/blacklist`, {
        secret: LOG_SECRET,
        action: 'added',
        userId: userId,
        username: finalUsername,
        discriminator: finalDiscriminator,
        reason: reason,
        addedBy: addedBy,
        addedByUsername: addedByUsername
      });
    } catch (logError) {
      // Fehler beim Senden des Blacklist-Logs
    }

    // Rufe Bot-Endpoint auf, um User sofort zu bannen/kicken und DM zu senden
    try {
      const botAction = req.body.action || 'ban'; // 'ban' oder 'kick'
      await axios.post(`${LOG_SERVER_URL}/api/blacklist/action`, {
        secret: LOG_SECRET,
        action: botAction,
        userId: userId,
        reason: reason
      }, {
        timeout: 10000
      });
    } catch (botError) {
      // Fehler beim Aufrufen des Bot-Endpoints für Blacklist-Aktion
    }

    res.json({ success: true, message: 'User wurde zur Blacklist hinzugefügt' });
  } catch (error) {
    // Fehler beim Hinzufügen zur Blacklist
    res.status(500).json({ error: 'Fehler beim Hinzufügen zur Blacklist' });
  } finally {
    if (conn) conn.release();
  }
});

// Blacklist Remove Endpoint (für Discord Bot mit Secret)
app.delete('/api/blacklist/bot/remove/:userId', async (req, res) => {
  let conn;
  try {
    const botSecret = req.headers['x-bot-secret'] || req.body.secret;
    const expectedSecret = process.env.BOT_SECRET || process.env.LOG_SECRET || 'your-secret-key';
    
    // Prüfe Bot Secret
    if (!botSecret || botSecret !== expectedSecret) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { userId } = req.params;
    const { removedBy, removedByUsername } = req.body;

    conn = await pool.getConnection();
    
    // Hole Blacklist-Eintrag vor dem Löschen für Logging
    const blacklistEntry = await conn.query(
      'SELECT * FROM blacklist WHERE userId = ?',
      [userId]
    );

    if (blacklistEntry.length === 0) {
      return res.status(404).json({ error: 'User ist nicht auf der Blacklist' });
    }

    // Entferne User von der Blacklist
    await conn.query(
      'DELETE FROM blacklist WHERE userId = ?',
      [userId]
    );

    // Logge zur Discord
    try {
      await axios.post(`${LOG_SERVER_URL}/api/logs/panel/blacklist`, {
        secret: LOG_SECRET,
        action: 'removed',
        userId: userId,
        username: blacklistEntry[0].username,
        discriminator: blacklistEntry[0].discriminator,
        removedBy: removedBy,
        removedByUsername: removedByUsername
      });
    } catch (logError) {
      // Fehler beim Senden des Blacklist-Logs
    }

    // Rufe Bot-Endpoint auf, um User automatisch zu entbannen
    try {
      await axios.post(`${LOG_SERVER_URL}/api/blacklist/unban`, {
        secret: LOG_SECRET,
        userId: userId
      }, {
        timeout: 10000
      });
    } catch (unbanError) {
      // Fehler beim Aufrufen des Bot-Endpoints für Unban
      // Fehler nicht weitergeben, da Blacklist-Eintrag bereits entfernt wurde
    }

    res.json({ success: true, message: 'User wurde von der Blacklist entfernt' });
  } catch (error) {
    // Fehler beim Entfernen von der Blacklist
    res.status(500).json({ error: 'Fehler beim Entfernen von der Blacklist' });
  } finally {
    if (conn) conn.release();
  }
});

// Blacklist Endpoints
app.get('/api/blacklist', async (req, res) => {
  let conn;
  try {
    // Prüfe ob Benutzer eingeloggt ist
    if (!req.session.user?.id) {
      return res.status(401).json({ error: 'Nicht authentifiziert' });
    }

    // Prüfe Bot Access Rolle
    const userRoles = req.session.user.roles || [];
    const hasBotAccess = userRoles.some(role => {
      const roleLower = role.toLowerCase().trim();
      return (roleLower.includes('bot') && roleLower.includes('acces')) || 
             (roleLower.includes('bot') && roleLower.includes('access')) ||
             roleLower === 'owner';
    });

    if (!hasBotAccess) {
      return res.status(403).json({ error: 'Keine Berechtigung' });
    }

    conn = await pool.getConnection();
    const blacklist = await conn.query(
      'SELECT * FROM blacklist ORDER BY createdAt DESC'
    );
    
    // Konvertiere DATETIME zu ISO String
    const formattedBlacklist = blacklist.map(entry => ({
      ...entry,
      id: String(entry.id),
      createdAt: entry.createdAt ? entry.createdAt.toISOString() : null
    }));
    
    res.json(formattedBlacklist);
  } catch (error) {
    res.status(500).json({ error: 'Fehler beim Abrufen der Blacklist' });
  } finally {
    if (conn) conn.release();
  }
});

app.post('/api/blacklist', async (req, res) => {
  let conn;
  try {
    // Prüfe ob Benutzer eingeloggt ist
    if (!req.session.user?.id) {
      return res.status(401).json({ error: 'Nicht authentifiziert' });
    }

    // Prüfe Bot Access Rolle
    const userRoles = req.session.user.roles || [];
    const hasBotAccess = userRoles.some(role => {
      const roleLower = role.toLowerCase().trim();
      return (roleLower.includes('bot') && roleLower.includes('acces')) || 
             (roleLower.includes('bot') && roleLower.includes('access')) ||
             roleLower === 'owner';
    });

    if (!hasBotAccess) {
      return res.status(403).json({ error: 'Keine Berechtigung' });
    }

    const { userId, username, discriminator, avatar, reason } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'userId ist erforderlich' });
    }

    // Wenn username nicht vorhanden ist, versuche es von Discord zu holen
    let finalUsername = username;
    let finalDiscriminator = discriminator;
    let finalAvatar = avatar;

    if (!finalUsername && DISCORD_BOT_TOKEN) {
      try {
        const userResponse = await axios.get(
          `https://discord.com/api/users/${userId}`,
          {
            headers: {
              Authorization: `Bot ${DISCORD_BOT_TOKEN}`
            }
          }
        );
        const user = userResponse.data;
        finalUsername = user.username;
        finalDiscriminator = user.discriminator || '0';
        finalAvatar = user.avatar || null;
      } catch (error) {
        // Fehler beim Abrufen der User-Informationen
        return res.status(400).json({ error: 'User nicht gefunden. Bitte überprüfe die User ID.' });
      }
    }

    if (!finalUsername) {
      return res.status(400).json({ error: 'username ist erforderlich' });
    }

    conn = await pool.getConnection();
    
    // Prüfe ob User bereits auf der Blacklist ist
    const existing = await conn.query(
      'SELECT * FROM blacklist WHERE userId = ?',
      [userId]
    );

    if (existing.length > 0) {
      return res.status(400).json({ error: 'User ist bereits auf der Blacklist' });
    }

    // Füge User zur Blacklist hinzu
    await conn.query(
      `INSERT INTO blacklist (userId, username, discriminator, avatar, reason, addedBy) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, finalUsername, finalDiscriminator || null, finalAvatar || null, reason || null, req.session.user.id]
    );

    // Logge zur Discord
    try {
      await axios.post(`${LOG_SERVER_URL}/api/logs/panel/blacklist`, {
        secret: LOG_SECRET,
        action: 'added',
        userId: userId,
        username: finalUsername,
        discriminator: finalDiscriminator,
        reason: reason,
        addedBy: req.session.user.id,
        addedByUsername: req.session.user.username
      });
    } catch (logError) {
      // Fehler beim Senden des Blacklist-Logs
    }

    // Rufe Bot-Endpoint auf, um User sofort zu bannen/kicken und DM zu senden
    try {
      const botAction = req.body.action || 'ban'; // 'ban' oder 'kick'
      await axios.post(`${LOG_SERVER_URL}/api/blacklist/action`, {
        secret: LOG_SECRET,
        action: botAction,
        userId: userId,
        reason: reason
      }, {
        timeout: 10000
      });
    } catch (botError) {
      // Fehler nicht weitergeben, da Blacklist-Eintrag bereits erstellt wurde
    }

    res.json({ success: true, message: 'User wurde zur Blacklist hinzugefügt' });
  } catch (error) {
    // Fehler beim Hinzufügen zur Blacklist
    res.status(500).json({ error: 'Fehler beim Hinzufügen zur Blacklist' });
  } finally {
    if (conn) conn.release();
  }
});

app.delete('/api/blacklist/:userId', async (req, res) => {
  let conn;
  try {
    // Prüfe ob Benutzer eingeloggt ist
    if (!req.session.user?.id) {
      return res.status(401).json({ error: 'Nicht authentifiziert' });
    }

    // Prüfe Bot Access Rolle
    const userRoles = req.session.user.roles || [];
    const hasBotAccess = userRoles.some(role => {
      const roleLower = role.toLowerCase().trim();
      return (roleLower.includes('bot') && roleLower.includes('acces')) || 
             (roleLower.includes('bot') && roleLower.includes('access')) ||
             roleLower === 'owner';
    });

    if (!hasBotAccess) {
      return res.status(403).json({ error: 'Keine Berechtigung' });
    }

    const { userId } = req.params;

    conn = await pool.getConnection();
    
    // Hole Blacklist-Eintrag vor dem Löschen für Logging
    const blacklistEntry = await conn.query(
      'SELECT * FROM blacklist WHERE userId = ?',
      [userId]
    );

    if (blacklistEntry.length === 0) {
      return res.status(404).json({ error: 'User ist nicht auf der Blacklist' });
    }

    // Entferne User von der Blacklist
    await conn.query(
      'DELETE FROM blacklist WHERE userId = ?',
      [userId]
    );

    // Logge zur Discord
    try {
      await axios.post(`${LOG_SERVER_URL}/api/logs/panel/blacklist`, {
        secret: LOG_SECRET,
        action: 'removed',
        userId: userId,
        username: blacklistEntry[0].username,
        discriminator: blacklistEntry[0].discriminator,
        removedBy: req.session.user.id,
        removedByUsername: req.session.user.username
      });
    } catch (logError) {
      // Fehler beim Senden des Blacklist-Logs
    }

    // Rufe Bot-Endpoint auf, um User automatisch zu entbannen
    try {
      await axios.post(`${LOG_SERVER_URL}/api/blacklist/unban`, {
        secret: LOG_SECRET,
        userId: userId
      }, {
        timeout: 10000
      });
    } catch (unbanError) {
      // Fehler beim Aufrufen des Bot-Endpoints für Unban
      // Fehler nicht weitergeben, da Blacklist-Eintrag bereits entfernt wurde
    }

    res.json({ success: true, message: 'User wurde von der Blacklist entfernt' });
  } catch (error) {
    // Fehler beim Entfernen von der Blacklist
    res.status(500).json({ error: 'Fehler beim Entfernen von der Blacklist' });
  } finally {
    if (conn) conn.release();
  }
});

// Active Visitors Endpoint
app.get('/api/visitors/active', (req, res) => {
  // Cleanup alte Einträge
  const now = Date.now();
  let cleanedCount = 0;
  for (const [id, data] of activeVisitors.entries()) {
    if (now - data.lastSeen > VISITOR_TIMEOUT) {
      activeVisitors.delete(id);
      cleanedCount++;
    }
  }
  
  const activeCount = activeVisitors.size;
  
  
  res.json({ count: activeCount });
});

// Chat Endpoints
app.get('/api/chat/messages', async (req, res) => {
  let conn;
  try {
    // Prüfe ob Benutzer eingeloggt ist
    if (!req.session.user?.id) {
      return res.status(401).json({ error: 'Nicht authentifiziert' });
    }

    conn = await pool.getConnection();
    const messages = await conn.query(
      `SELECT * FROM chat_messages 
       ORDER BY createdAt DESC 
       LIMIT 100`
    );
    
    // Für jede Nachricht: Hole aktuellen Display-Name aus Discord (falls vorhanden)
    const messagesWithDisplayNames = await Promise.all(messages.map(async (msg) => {
      let displayName = msg.displayName || msg.username;
      
      // Versuche aktuellen Display-Name aus Discord zu holen (falls Bot Token vorhanden)
      if (DISCORD_BOT_TOKEN && msg.userId) {
        try {
          // Hole User-Daten direkt (enthält global_name)
          const userResponse = await axios.get(
            `https://discord.com/api/users/${msg.userId}`,
            {
              headers: {
                Authorization: `Bot ${DISCORD_BOT_TOKEN}`
              }
            }
          );
          
          if (userResponse.data) {
            // Verwende global_name (globaler Display-Name), nicht Server-Nickname
            if (userResponse.data.global_name && userResponse.data.global_name.trim() !== '') {
              displayName = userResponse.data.global_name;
            } else {
              // Kein global_name gesetzt, verwende Username
              displayName = userResponse.data.username || msg.username;
            }
          }
        } catch (error) {
        }
      }
      
      return {
        ...msg,
        id: String(msg.id),
        createdAt: msg.createdAt ? msg.createdAt.toISOString() : null,
        displayName: displayName
      };
    }));
    
    // Sortiere aufsteigend für Anzeige
    const formattedMessages = messagesWithDisplayNames.reverse();
    
    res.json(formattedMessages);
  } catch (error) {
    res.status(500).json({ error: 'Fehler beim Abrufen der Chat-Nachrichten' });
  } finally {
    if (conn) conn.release();
  }
});

app.post('/api/chat/messages', async (req, res) => {
  let conn;
  try {
    // Prüfe ob Benutzer eingeloggt ist
    if (!req.session.user?.id) {
      return res.status(401).json({ error: 'Nicht authentifiziert' });
    }

    const { message } = req.body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({ error: 'Nachricht darf nicht leer sein' });
    }

    if (message.length > 1000) {
      return res.status(400).json({ error: 'Nachricht darf maximal 1000 Zeichen lang sein' });
    }

  // Discord-Invite-Links blockieren
  const inviteRegex = /(https?:\/\/)?(www\.)?(discord\.gg|discord(app)?\.com\/invite|[\w-]+\.gg)\//i;
  if (inviteRegex.test(message)) {
    return res.status(400).json({ error: 'Discord-Invite-Links sind im Global Chat nicht erlaubt' });
  }

    // Hole globalen Display-Name aus Discord API
    let displayName = req.session.user.username; // Fallback auf Username
    if (DISCORD_BOT_TOKEN) {
      try {
        // Hole User-Daten direkt (enthält global_name)
        const userResponse = await axios.get(
          `https://discord.com/api/users/${req.session.user.id}`,
          {
            headers: {
              Authorization: `Bot ${DISCORD_BOT_TOKEN}`
            }
          }
        );
        
        if (userResponse.data) {
          // Verwende global_name (globaler Display-Name), nicht Server-Nickname
          if (userResponse.data.global_name && userResponse.data.global_name.trim() !== '') {
            displayName = userResponse.data.global_name;
          } else {
            // Kein global_name gesetzt, verwende Username
            displayName = userResponse.data.username || req.session.user.username;
          }
          
        }
      } catch (error) {
        // Fehler beim Holen des Display-Names - verwende Username
      }
    }

    conn = await pool.getConnection();
    const result = await conn.query(
      `INSERT INTO chat_messages (userId, username, discriminator, avatar, displayName, message) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.session.user.id,
        req.session.user.username,
        req.session.user.discriminator,
        req.session.user.avatar,
        displayName,
        message.trim()
      ]
    );

    // Hole die erstellte Nachricht zurück
    const newMessage = await conn.query(
      `SELECT * FROM chat_messages WHERE id = ?`,
      [result.insertId]
    );

    const formattedMessage = {
      ...newMessage[0],
      id: String(newMessage[0].id),
      createdAt: newMessage[0].createdAt ? newMessage[0].createdAt.toISOString() : null
    };

    res.json(formattedMessage);
  } catch (error) {
    res.status(500).json({ error: 'Fehler beim Erstellen der Chat-Nachricht' });
  } finally {
    if (conn) conn.release();
  }
});

// Standard Emojis Endpoint
app.get('/api/chat/emojis', async (req, res) => {
  try {
    // Prüfe ob Benutzer eingeloggt ist
    if (!req.session.user?.id) {
      return res.status(401).json({ error: 'Nicht authentifiziert' });
    }

    // Standard-Emojis (häufig verwendete) - gruppiert nach Kategorien
    const standardEmojis = {
      'Smileys & Emotion': ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '🥵', '🥶', '😵', '🤯', '🤠', '🥳', '😎', '🤓', '🧐'],
      'People & Body': ['👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💪', '🦾', '🦿', '🦵', '🦶', '👂', '🦻', '👃'],
      'Animals & Nature': ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐽', '🐸', '🐵', '🙈', '🙉', '🙊', '🐔', '🐧', '🐦', '🐤', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞', '🐜', '🦟', '🦗', '🕷️', '🦂', '🐢', '🐍', '🦎', '🦖', '🦕', '🐙', '🦑', '🦐', '🦞', '🦀', '🐡', '🐠', '🐟', '🐬', '🐳', '🐋', '🦈', '🐊', '🐅', '🐆', '🦓', '🦍', '🦧', '🐘', '🦛', '🦏', '🐪', '🐫', '🦒', '🦘', '🦬', '🐃', '🐂', '🐄', '🐎', '🐖', '🐏', '🐑', '🦙', '🐐', '🦌', '🐕', '🐩', '🦮', '🐕‍🦺', '🐈', '🐈‍⬛', '🪶', '🦅', '🦆', '🦢', '🦩', '🦚', '🦜', '🐓', '🦃', '🦤', '🪶', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞', '🐜', '🦟', '🦗', '🕷️', '🦂', '🐢', '🐍', '🦎', '🦖', '🦕', '🐙', '🦑', '🦐', '🦞', '🦀', '🐡', '🐠', '🐟', '🐬', '🐳', '🐋', '🦈', '🐊', '🐅', '🐆', '🦓', '🦍', '🦧', '🐘', '🦛', '🦏', '🐪', '🐫', '🦒', '🦘', '🦬', '🐃', '🐂', '🐄', '🐎', '🐖', '🐏', '🐑', '🦙', '🐐', '🦌', '🐕', '🐩', '🦮', '🐕‍🦺', '🐈', '🐈‍⬛'],
      'Food & Drink': ['🍏', '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🍈', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍅', '🍆', '🥑', '🥦', '🥬', '🥒', '🌶️', '🌽', '🥕', '🥔', '🍠', '🥐', '🥯', '🍞', '🥖', '🥨', '🧀', '🥚', '🍳', '🥞', '🥓', '🥩', '🍗', '🍖', '🦴', '🌭', '🍔', '🍟', '🍕', '🥪', '🥙', '🌮', '🌯', '🥗', '🥘', '🥫', '🍝', '🍜', '🍲', '🍛', '🍣', '🍱', '🥟', '🦪', '🍤', '🍙', '🍚', '🍘', '🍥', '🥠', '🥮', '🍢', '🍡', '🍧', '🍨', '🍦', '🥧', '🧁', '🍰', '🎂', '🍮', '🍭', '🍬', '🍫', '🍿', '🍩', '🍪', '🌰', '🥜', '🍯', '🥛', '🍼', '☕️', '🍵', '🧃', '🥤', '🍶', '🍺', '🍻', '🥂', '🍷', '🥃', '🍸', '🍹', '🧉', '🍾', '🧊'],
      'Travel & Places': ['🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🛻', '🚚', '🚛', '🚜', '🏍️', '🛵', '🚲', '🛴', '🛹', '🛼', '🚁', '🛸', '✈️', '🛩️', '🛫', '🛬', '🪂', '💺', '🚀', '🚤', '⛵️', '🛥️', '🛳️', '⛴️', '🚢', '⚓️', '⛽️', '🚧', '🚦', '🚥', '🗺️', '🗿', '🗽', '🗼', '🏰', '🏯', '🏟️', '🎡', '🎢', '🎠', '⛲️', '⛱️', '🏖️', '🏝️', '🏜️', '🌋', '⛰️', '🏔️', '🗻', '🏕️', '⛺️', '🏠', '🏡', '🏘️', '🏚️', '🏗️', '🏭', '🏢', '🏬', '🏣', '🏤', '🏥', '🏦', '🏨', '🏪', '🏫', '🏩', '💒', '🏛️', '⛪️', '🕌', '🛕', '🕍', '⛩️', '🕋', '⛲️', '⛱️', '🏖️', '🏝️', '🏜️', '🌋', '⛰️', '🏔️', '🗻', '🏕️', '⛺️', '🏠', '🏡', '🏘️', '🏚️', '🏗️', '🏭', '🏢', '🏬', '🏣', '🏤', '🏥', '🏦', '🏨', '🏪', '🏫', '🏩', '💒', '🏛️', '⛪️', '🕌', '🛕', '🕍', '⛩️', '🕋'],
      'Activities': ['⚽️', '🏀', '🏈', '⚾️', '🥎', '🎾', '🏐', '🏉', '🥏', '🎱', '🏓', '🏸', '🏒', '🏑', '🥍', '🏏', '🥅', '⛳️', '🏹', '🎣', '🥊', '🥋', '🎽', '🛹', '🛷', '⛸️', '🥌', '🎿', '⛷️', '🏂', '🪂', '🏋️', '🤼', '🤸', '🤺', '⛹️', '🤾', '🏌️', '🏇', '🧘', '🏄', '🏊', '🚣', '🧗', '🚵', '🚴', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️', '🏵️', '🎗️', '🎫', '🎟️', '🎪', '🤹', '🎭', '🩰', '🎨', '🎬', '🎤', '🎧', '🎼', '🎹', '🥁', '🎷', '🎺', '🎸', '🪕', '🎻', '🎲', '♟️', '🎯', '🎳', '🎮', '🎰', '🧩'],
      'Objects': ['⌚️', '📱', '📲', '💻', '⌨️', '🖥️', '🖨️', '🖱️', '🖲️', '🕹️', '🗜️', '💾', '💿', '📀', '📼', '📷', '📸', '📹', '🎥', '📽️', '🎞️', '📞', '☎️', '📟', '📠', '📺', '📻', '🎙️', '🎚️', '🎛️', '🧭', '⏱️', '⏲️', '⏰', '🕰️', '⌛', '⏳', '📡', '🔋', '🔌', '💡', '🔦', '🕯️', '🧯', '🛢️', '💸', '💵', '💴', '💶', '💷', '💰', '💳', '💎', '⚖️', '🧰', '🪛', '🔧', '🔨', '⚒️', '🛠️', '⛏️', '🪚', '🔩', '⚙️', '🪤', '🧱', '⛓️', '🧲', '🔫', '💣', '🧨', '🪓', '🔪', '🗡️', '⚔️', '🛡️', '🚬', '⚰️', '🪦', '⚱️', '🏺', '🔮', '📿', '🧿', '💈', '⚗️', '🔭', '🔬', '🕳️', '🩹', '🩺', '💊', '💉', '🩸', '🧬', '🦠', '🧫', '🧪', '🌡️', '🧹', '🪠', '🧺', '🧻', '🚽', '🚰', '🚿', '🛁', '🛀', '🧼', '🪥', '🧴', '🧷', '🧴', '🧽', '🪣', '🧯', '🛒'],
      'Symbols': ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '☮️', '✝️', '☪️', '🕉️', '☸️', '✡️', '🔯', '🕎', '☯️', '☦️', '🛐', '⛎', '♈️', '♉️', '♊️', '♋️', '♌️', '♍️', '♎️', '♏️', '♐️', '♑️', '♒️', '♓️', '🆔', '⚛️', '🉑', '☢️', '☣️', '📴', '📳', '🈶', '🈚️', '🈸', '🈺', '🈷️', '✴️', '🆚', '💮', '🉐', '㊙️', '㊗️', '🈴', '🈵', '🈹', '🈲', '🅰️', '🅱️', '🆎', '🆑', '🅾️', '🆘', '❌', '⭕️', '🛑', '⛔️', '📛', '🚫', '💯', '💢', '♨️', '🚷', '🚯', '🚳', '🚱', '🔞', '📵', '🚭', '❗️', '❕', '❓', '❔', '‼️', '⁉️', '🔅', '🔆', '〽️', '⚡️', '💫', '✅', '☑️', '✔️', '❌', '❎', '➖', '➕', '➗', '✖️', '💠', '➰', '➿', '〰️', '🔱', '🔰', '♻️', '🔶', '🔷', '🔸', '🔹', '🔺', '🔻', '💮', '🉐', '㊙️', '㊗️', '🈴', '🈵', '🈹', '🈲', '🅰️', '🅱️', '🆎', '🆑', '🅾️', '🆘', '❌', '⭕️', '🛑', '⛔️', '📛', '🚫', '💯', '💢', '♨️', '🚷', '🚯', '🚳', '🚱', '🔞', '📵', '🚭'],
      'Flags': ['🏳️', '🏴', '🏁', '🚩', '🏳️‍🌈', '🏳️‍⚧️', '🇺🇳', '🇦🇫', '🇦🇽', '🇦🇱', '🇩🇿', '🇦🇸', '🇦🇩', '🇦🇴', '🇦🇮', '🇦🇶', '🇦🇬', '🇦🇷', '🇦🇲', '🇦🇼', '🇦🇺', '🇦🇹', '🇦🇿', '🇧🇸', '🇧🇭', '🇧🇩', '🇧🇧', '🇧🇾', '🇧🇪', '🇧🇿', '🇧🇯', '🇧🇲', '🇧🇹', '🇧🇴', '🇧🇦', '🇧🇼', '🇧🇷', '🇮🇴', '🇻🇬', '🇧🇳', '🇧🇬', '🇧🇫', '🇧🇮', '🇰🇭', '🇨🇲', '🇨🇦', '🇮🇶', '🇮🇷', '🇮🇪', '🇮🇲', '🇮🇱', '🇮🇹', '🇯🇲', '🇯🇵', '🇯🇪', '🇯🇴', '🇰🇿', '🇰🇪', '🇰🇮', '🇰🇼', '🇰🇬', '🇱🇦', '🇱🇻', '🇱🇧', '🇱🇸', '🇱🇷', '🇱🇾', '🇱🇮', '🇱🇹', '🇱🇺', '🇲🇴', '🇲🇰', '🇲🇬', '🇲🇼', '🇲🇾', '🇲🇻', '🇲🇱', '🇲🇹', '🇲🇭', '🇲🇶', '🇲🇷', '🇲🇺', '🇾🇹', '🇲🇽', '🇫🇲', '🇲🇩', '🇲🇨', '🇲🇳', '🇲🇪', '🇲🇸', '🇲🇦', '🇲🇿', '🇲🇲', '🇳🇦', '🇳🇷', '🇳🇵', '🇳🇱', '🇳🇨', '🇳🇿', '🇳🇮', '🇳🇪', '🇳🇬', '🇳🇺', '🇳🇫', '🇰🇵', '🇲🇵', '🇳🇴', '🇴🇲', '🇵🇰', '🇵🇼', '🇵🇸', '🇵🇦', '🇵🇬', '🇵🇾', '🇵🇪', '🇵🇭', '🇵🇳', '🇵🇱', '🇵🇹', '🇵🇷', '🇶🇦', '🇷🇪', '🇷🇴', '🇷🇺', '🇷🇼', '🇼🇸', '🇸🇲', '🇸🇹', '🇸🇦', '🇸🇳', '🇷🇸', '🇸🇨', '🇸🇱', '🇸🇬', '🇸🇽', '🇸🇰', '🇸🇮', '🇬🇸', '🇸🇧', '🇸🇴', '🇿🇦', '🇰🇷', '🇸🇸', '🇪🇸', '🇱🇰', '🇧🇱', '🇸🇭', '🇰🇳', '🇱🇨', '🇵🇲', '🇻🇨', '🇸🇩', '🇸🇷', '🇸🇪', '🇨🇭', '🇸🇾', '🇹🇼', '🇹🇯', '🇹🇿', '🇹🇭', '🇹🇱', '🇹🇬', '🇹🇰', '🇹🇴', '🇹🇹', '🇹🇳', '🇹🇷', '🇹🇲', '🇹🇨', '🇹🇻', '🇺🇬', '🇺🇦', '🇦🇪', '🇬🇧', '🇺🇸', '🇺🇾', '🇺🇿', '🇻🇺', '🇻🇦', '🇻🇪', '🇻🇳', '🇼🇫', '🇪🇭', '🇾🇪', '🇿🇲', '🇿🇼']
    };

    res.json({ standardEmojis });
  } catch (error) {
    res.status(500).json({ error: 'Fehler beim Holen der Emojis' });
  }
});

// Chat User Profile Endpoint
app.get('/api/chat/user/:userId', async (req, res) => {
  try {
    // Prüfe ob Benutzer eingeloggt ist
    if (!req.session.user?.id) {
      return res.status(401).json({ error: 'Nicht authentifiziert' });
    }

    const { userId } = req.params;

    // Hole globalen Display-Name für aktuellen User
    let currentUserDisplayName = req.session.user.username;
    if (DISCORD_BOT_TOKEN) {
      try {
        const userResponse = await axios.get(
          `https://discord.com/api/users/${req.session.user.id}`,
          {
            headers: {
              Authorization: `Bot ${DISCORD_BOT_TOKEN}`
            }
          }
        );
        
        if (userResponse.data) {
          // Verwende global_name (globaler Display-Name), nicht Server-Nickname
          if (userResponse.data.global_name && userResponse.data.global_name.trim() !== '') {
            currentUserDisplayName = userResponse.data.global_name;
          } else {
            currentUserDisplayName = userResponse.data.username || req.session.user.username;
          }
        }
      } catch (error) {
        // Fehler beim Holen des Display-Names - verwende Username
      }
    }

    // Hole User-Info aus der Session (falls es der aktuelle User ist)
    if (req.session.user.id === userId) {
      return res.json({
        userId: req.session.user.id,
        username: req.session.user.username,
        discriminator: req.session.user.discriminator,
        avatar: req.session.user.avatar,
        displayName: currentUserDisplayName,
        role: req.session.user.role || 'User',
        roles: req.session.user.roles || ['User'],
        roleIds: req.session.user.roleIds || []
      });
    }

    // Für andere User: Hole aus der Datenbank (Chat-Messages) und versuche Rolle zu finden
    let conn;
    try {
      conn = await pool.getConnection();
      const messages = await conn.query(
        `SELECT DISTINCT userId, username, discriminator, avatar, displayName 
         FROM chat_messages 
         WHERE userId = ? 
         ORDER BY createdAt DESC 
         LIMIT 1`,
        [userId]
      );

      if (messages.length === 0) {
        return res.status(404).json({ error: 'User nicht gefunden' });
      }

      // Versuche User-Rolle und globalen Display-Name aus Discord API zu holen (falls Bot Token vorhanden)
      let userRole = 'User';
      let userRoles = ['User'];
      let displayName = messages[0].displayName || messages[0].username;
      
      if (DISCORD_BOT_TOKEN) {
        try {
          // Hole globalen Display-Name direkt über User-API
          const userResponse = await axios.get(
            `https://discord.com/api/users/${userId}`,
            {
              headers: {
                Authorization: `Bot ${DISCORD_BOT_TOKEN}`
              }
            }
          );
          
          if (userResponse.data) {
            // Verwende global_name (globaler Display-Name), nicht Server-Nickname
            if (userResponse.data.global_name && userResponse.data.global_name.trim() !== '') {
              displayName = userResponse.data.global_name;
            } else {
              displayName = userResponse.data.username || messages[0].username;
            }
          }
          
          // Hole Rollen (benötigt Guild-API)
          if (DISCORD_GUILD_ID) {
            try {
              const userRolesData = await getUserRoles(userId, null);
              userRole = userRolesData.mainRole || 'User';
              userRoles = userRolesData.roles || ['User'];
            } catch (roleError) {
              // Fehler beim Holen der Rolle - verwende Standard
            }
          }
        } catch (userError) {
          // Fehler beim Holen des Display-Names - verwende gespeicherten Wert
        }
      }

      res.json({
        userId: messages[0].userId,
        username: messages[0].username,
        discriminator: messages[0].discriminator,
        avatar: messages[0].avatar,
        displayName: displayName,
        role: userRole,
        roles: userRoles
      });
    } finally {
      if (conn) conn.release();
    }
  } catch (error) {
    res.status(500).json({ error: 'Fehler beim Abrufen der User-Info' });
  }
});

// POST Download-Tracking
app.post('/api/items/:id/download', async (req, res) => {
  let conn;
  try {
    const itemId = parseInt(req.params.id);
    
    if (isNaN(itemId)) {
      return res.status(400).json({ error: 'Ungültige Item-ID' });
    }

    // Prüfe ob Benutzer eingeloggt ist (Member-Rolle erforderlich)
    if (!req.session.user?.id) {
      return res.status(401).json({ error: 'Nicht authentifiziert. Du musst eingeloggt sein, um Downloads zu tätigen.' });
    }

    const userId = req.session.user.id;
    
    // Prüfe Member-Rolle
    const userRolesData = await getUserRoles(userId, req.session.accessToken);
    const userRoles = userRolesData.roles || [];
    
    // Prüfe ob User Member-Rolle hat (case-insensitive)
    const hasMemberRole = userRoles.some(role => {
      const roleLower = role.toLowerCase().trim();
      return roleLower === 'member' || roleLower.includes('member');
    });
    
    if (!hasMemberRole) {
      return res.status(403).json({ 
        error: 'Keine Berechtigung. Du benötigst die Member-Rolle, um Downloads zu tätigen.',
        requiredRole: 'Member'
      });
    }

    conn = await pool.getConnection();
    
    // Prüfe ob Item existiert und hole Kategorie
    const [item] = await conn.query('SELECT id, category FROM items WHERE id = ?', [itemId]);
    
    if (!item) {
      return res.status(404).json({ error: 'Item nicht gefunden' });
    }

    // Prüfe Booster-Berechtigung für Booster-Items
    if (item.category === 'booster') {
      const hasBoosterRole = userRoles.some(role => {
        const roleLower = role.toLowerCase().trim();
        return roleLower.includes('booster') || roleLower.includes('boost');
      });
      
      if (!hasBoosterRole) {
        return res.status(403).json({ 
          error: 'Keine Berechtigung. Du benötigst die Booster-Rolle, um Booster-Items herunterzuladen.',
          requiredRole: 'Booster'
        });
      }
    }

    // Track Download
    const username = req.session.user.username;
    
    await conn.query(
      `INSERT INTO downloads (itemId, userId, username) VALUES (?, ?, ?)`,
      [itemId, userId, username]
    );

    res.json({ success: true, message: 'Download getrackt' });
  } catch (error) {
    res.status(500).json({ error: 'Fehler beim Tracken des Downloads' });
  } finally {
    if (conn) conn.release();
  }
});

// GET Statistiken
app.get('/api/stats', async (req, res) => {
  let conn;
  try {
    conn = await pool.getConnection();
    
    // Hole alle Statistiken
    const [totalItemsResult] = await conn.query('SELECT COUNT(*) as count FROM items');
    const totalItems = totalItemsResult.count || 0;
    
    const [totalDownloadsResult] = await conn.query('SELECT COUNT(*) as count FROM downloads');
    const totalDownloads = totalDownloadsResult.count || 0;
    
    // Items nach Kategorie
    const categoryStats = await conn.query(`
      SELECT category, COUNT(*) as count 
      FROM items 
      GROUP BY category
    `);
    
    const itemsByCategory = {
      nves: 0,
      mods: 0,
      soundpacks: 0,
      citizen: 0,
      reshade: 0,
      waffenskins: 0,
      booster: 0,
      userleaks: 0,
      programme: 0,
      other: 0,
      cutting: 0
    };
    
    categoryStats.forEach((row) => {
      const category = row.category.toLowerCase();
      if (itemsByCategory.hasOwnProperty(category)) {
        itemsByCategory[category] = row.count;
      }
    });
    
    // Discord Mitglieder (falls verfügbar)
    let totalUsers = 0;
    try {
      const discordResponse = await axios.get(`https://discord.com/api/guilds/${DISCORD_GUILD_ID}`, {
        headers: {
          'Authorization': `Bot ${DISCORD_BOT_TOKEN}`
        }
      });
      totalUsers = discordResponse.data.approximate_member_count || 0;
    } catch (discordError) {
      // Discord-Info optional, ignoriere Fehler
    }

    res.json({
      totalItems,
      totalDownloads,
      totalUsers,
      itemsByCategory
    });
  } catch (error) {
    res.status(500).json({ error: 'Fehler beim Abrufen der Statistiken' });
  } finally {
    if (conn) conn.release();
  }
});

// File Upload Endpoint (für Bot)
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    // Prüfe Bot Secret (case-insensitive)
    const botSecret = req.headers['x-bot-secret'] || req.headers['X-Bot-Secret'];
    let isAuthorized = false;
    
    if (botSecret && botSecret === LOG_SECRET) {
      // Bot-Request ist autorisiert
      isAuthorized = true;
    } else {
      // Prüfe Session-basierte Authentifizierung
      if (!req.session.user?.id) {
        // Lösche hochgeladene Datei
        if (req.file) {
          try {
            fs.unlinkSync(req.file.path);
          } catch (e) {}
        }
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const userId = req.session.user.id;
      const userRolesData = await getUserRoles(userId, req.session.accessToken);
      const userRoleIds = userRolesData.roleIds || [];
      
      // Prüfe ob Benutzer Partner-Rolle hat
      const PARTNER_ROLE_ID = '1440443461625970720';
      const hasPartnerRole = userRoleIds.includes(PARTNER_ROLE_ID);
      
      // Prüfe auch Bot Access Rolle (für andere Uploads)
      const userRoles = userRolesData.roles || [];
      const hasBotAccessRole = userRoles.some(role => {
        const roleLower = role.toLowerCase().trim();
        return (roleLower.includes('bot') && roleLower.includes('acces')) || 
               (roleLower.includes('bot') && roleLower.includes('access'));
      });
      
      if (hasPartnerRole || hasBotAccessRole) {
        isAuthorized = true;
      }
    }
    
    if (!isAuthorized) {
      // Lösche hochgeladene Datei
      if (req.file) {
        try {
          fs.unlinkSync(req.file.path);
        } catch (e) {}
      }
      return res.status(403).json({ error: 'Keine Berechtigung. Du benötigst die Partner-Rolle oder Bot Access Rolle.' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Keine Datei hochgeladen' });
    }

    // Erstelle Download-URL
    const apiBaseUrl = process.env.API_URL || (process.env.NODE_ENV === 'production' ? 'https://api.fastsettings.de' : `http://localhost:${PORT}`);
    const downloadUrl = `${apiBaseUrl}/api/download/${path.basename(req.file.filename)}`;

    res.json({
      success: true,
      filename: req.file.filename,
      originalName: req.file.originalname,
      size: req.file.size,
      downloadUrl: downloadUrl
    });
  } catch (error) {
    // Lösche hochgeladene Datei bei Fehler
    if (req.file) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (e) {}
    }
    res.status(500).json({ error: 'Fehler beim Hochladen der Datei' });
  }
});

// File Download Endpoint
app.get('/api/download/:filename', (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(uploadsDir, filename);

    // Sicherheitsprüfung: Verhindere Path Traversal
    if (!filePath.startsWith(uploadsDir)) {
      return res.status(400).json({ error: 'Ungültiger Dateiname' });
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Datei nicht gefunden' });
    }

    res.download(filePath, (err) => {
      if (err) {
        // Prüfe ob die Antwort bereits gesendet wurde
        if (!res.headersSent) {
          res.status(500).json({ error: 'Fehler beim Herunterladen der Datei' });
        }
      }
    });
  } catch (error) {
    // Prüfe ob die Antwort bereits gesendet wurde
    if (!res.headersSent) {
      res.status(500).json({ error: 'Fehler beim Herunterladen der Datei' });
    }
  }
});

// Server starten
(async () => {
  try {
    // Datenbank initialisieren
    await initializeDatabase();
    
    app.listen(PORT, () => {
      // Server gestartet
    });
  } catch (error) {
    process.exit(1);
  }
})();

