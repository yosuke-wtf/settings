# Fast Settings API

Discord OAuth API für Fast Settings.

## Setup

1. **Dependencies installieren:**
```bash
cd api
npm install
```

2. **Umgebungsvariablen konfigurieren:**

Erstelle eine `.env` Datei im `api` Verzeichnis:

```env
# Discord OAuth Konfiguration
DISCORD_CLIENT_ID=deine_discord_client_id
DISCORD_CLIENT_SECRET=dein_discord_client_secret

# Discord Bot Token (optional, aber empfohlen für Rollen)
# Erstelle einen Bot in deiner Discord Application und kopiere den Token
DISCORD_BOT_TOKEN=dein_bot_token

# Discord Guild ID (optional, für Rollen-Erkennung)
DISCORD_GUILD_ID=deine_server_id

# Session Secret (zufälliger String)
SESSION_SECRET=ein-zufaelliger-geheimer-string

# Frontend URL
FRONTEND_URL=http://localhost:5173

# Discord Redirect URI (muss in Discord Developer Portal eingetragen sein)
DISCORD_REDIRECT_URI=http://localhost:3001/api/auth/discord/callback

# Server Port
PORT=3001

# Environment
NODE_ENV=development

# MariaDB Datenbank Konfiguration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=dein_datenbank_passwort
DB_NAME=settings

# Log Server Konfiguration (für Panel-Logs)
LOG_SERVER_URL=http://localhost:3002
LOG_SECRET=dein_log_secret_hier

# Discord Invite URL (optional, für Discord-Widget auf Landing-Page)
DISCORD_INVITE_URL=https://discord.gg/dein-invite-link
```

3. **Discord Application erstellen:**

- Gehe zu https://discord.com/developers/applications
- Erstelle eine neue Application
- Gehe zu "OAuth2" → "General"
- Kopiere `Client ID` und `Client Secret`
- Füge unter "Redirects" hinzu: `http://localhost:3001/api/auth/discord/callback`
- Scopes: `identify`, `email`, `guilds` und `guilds.join` (für Rollen und automatisches Hinzufügen zum Server)

4. **Bot Token erstellen (für Rollen-Erkennung und automatisches Hinzufügen):**

- Gehe zu "Bot" in deiner Discord Application
- Klicke auf "Add Bot"
- Kopiere den "Token" (Bot Token)
- Füge den Bot zu deinem Discord Server hinzu
- Stelle sicher, dass der Bot die Berechtigung "Server Members Intent" hat (unter "Privileged Gateway Intents")
- **Wichtig für automatisches Hinzufügen:** Der Bot muss die Berechtigung "Create Instant Invite" haben (unter "OAuth2" → "URL Generator" oder direkt im Server unter Bot-Berechtigungen)

5. **MariaDB Datenbank einrichten:**

- Installiere MariaDB falls noch nicht vorhanden
- Erstelle die Datenbank manuell ODER führe das SQL-Script aus:
```bash
# Option 1: Manuell in MariaDB/MySQL
mysql -u root -p < api/sql/init.sql

# Option 2: Oder nur die Datenbank erstellen
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS settings CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```
- Die Tabellen werden automatisch beim ersten Start erstellt (falls sie nicht existieren)
- Trage die Datenbank-Zugangsdaten in die `.env` Datei ein:
```env
DB_NAME=settings
```

6. **Server starten:**
```bash
npm run dev
```

Der Server läuft dann auf `http://localhost:3001`

## API Endpoints

- `GET /api/auth/discord` - Startet Discord OAuth Flow
- `GET /api/auth/discord/callback` - Discord OAuth Callback
- `GET /api/auth/me` - Gibt aktuellen User zurück
- `POST /api/auth/logout` - Logout
- `GET /api/health` - Health Check

