# Fast Settings Discord Bot

Discord Bot für Fast Settings mit Willkommensnachrichten und Ticket-System.

## Features

- ✅ Willkommensnachrichten mit Embed (wie im Bild gezeigt)
- ✅ Ticket-System mit Dropdown-Menü (Shop, Support, Partner)
- ✅ Automatische Ticket-Namensgebung: `kategorie-username`
- ✅ Verify-Button mit konfigurierbarem Link
- ✅ Ticket-Transcript in HTML
- ✅ Automatischer Versand des Transcripts per DM
- ✅ Giveaway-System mit automatischer Gewinnerauswahl
- ✅ Logging-System für Tickets, Panel-Aktivitäten und Logins
- ✅ Anti-Links-System: Automatisches Timeouten bei Links

## Setup

1. **Dependencies installieren:**
```bash
cd dc-bot
npm install
```

2. **Umgebungsvariablen konfigurieren:**

Erstelle eine `.env` Datei im `dc-bot` Verzeichnis:

```env
# Discord Bot Token
DISCORD_BOT_TOKEN=dein_bot_token_hier

# Discord Guild ID (Server ID)
DISCORD_GUILD_ID=deine_server_id_hier

# Verify Link (wohin der Verify Button weiterleitet)
VERIFY_LINK=https://deine-webseite.com/verify

# Channel IDs
WELCOME_CHANNEL_ID=willkommens_channel_id
TICKET_CATEGORY_ID=ticket_kategorie_id
TICKET_CHANNEL_ID=ticket_channel_id

# Panel Link (für Button in Willkommensnachricht)
PANEL_LINK=https://deine-webseite.com/dashboard

# Log Channel IDs (für Logging-System)
TICKET_LOGS_CHANNEL_ID=ticket_logs_channel_id
PANEL_LOGS_CHANNEL_ID=panel_logs_channel_id
PANEL_LOGIN_LOGS_CHANNEL_ID=panel_login_logs_channel_id
GENERAL_LOGS_CHANNEL_ID=general_logs_channel_id

# Notifications Channel ID (für öffentliche Benachrichtigungen über neue Items)
NOTIFICATIONS_CHANNEL_ID=notifications_channel_id

# Log Server (für Panel-Logs von API)
LOG_SERVER_PORT=3002
LOG_SECRET=dein_log_secret_hier
```

3. **Bot erstellen und einrichten:**

- Gehe zu https://discord.com/developers/applications
- Erstelle eine neue Application
- Gehe zu "Bot" und klicke auf "Add Bot"
- Kopiere den Bot Token
- Aktiviere folgende Intents:
  - Server Members Intent
  - Message Content Intent
- Füge den Bot zu deinem Discord-Server hinzu
- Gib dem Bot folgende Berechtigungen:
  - View Channels
  - Send Messages
  - Manage Channels
  - Read Message History
  - Attach Files
  - Timeout Members (für Anti-Links-System)
  - Manage Messages (für Anti-Links-System)

4. **Bot starten:**

```bash
# Development (mit ts-node)
npm run dev

# Production (kompiliert und startet)
npm run build
npm start
```

## Verwendung

### Anti-Links-System

Das Anti-Links-System überwacht automatisch alle Nachrichten auf Discord-Links:

- **Automatische Erkennung**: Erkennt nur Discord-Links (discord.gg, discord.com, discordapp.com)
- **Automatisches Timeouten**: User werden für 1 Stunde getimeoutet, wenn sie einen Discord-Link senden
- **Nachricht wird gelöscht**: Die Nachricht mit dem Link wird automatisch entfernt
- **DM-Warnung**: Der User erhält eine Warnung per DM
- **Logging**: Alle Aktionen werden im General-Logs-Channel (`GENERAL_LOGS_CHANNEL_ID`) geloggt

**Ausnahmen:**
- Admins und Moderatoren (mit `ManageMessages` oder `Administrator` Berechtigung)
- Bestimmte Rollen können über Code konfiguriert werden
- Bestimmte Channels können über Code konfiguriert werden

**Hinweis:** Stelle sicher, dass der Bot die Berechtigung "Timeout Members" und "Manage Messages" hat!

### Willkommensnachricht

Wenn ein neues Mitglied dem Server beitritt, wird automatisch eine Willkommensnachricht im konfigurierten Channel gesendet mit:
- Willkommens-Embed mit Avatar
- Account-Alter
- Mitgliedsnummer
- Buttons für Panel, Leaks, Ticket
- Verify-Button

### Ticket-System

Benutzer können Tickets mit `/ticket` erstellen:
1. Benutzer führt `/ticket` aus
2. Wählt eine Kategorie aus dem Dropdown (Shop, Support, Partner)
3. Ein privater Channel wird erstellt mit dem Namen `kategorie-username`
4. Nur der Benutzer und Admins können den Channel sehen

### Ticket schließen

- Jedes Ticket hat einen "Ticket schließen" Button
- Beim Schließen wird ein HTML-Transcript erstellt
- Der Transcript wird per DM an den Ticket-Ersteller gesendet
- Der Channel wird nach 5 Sekunden gelöscht

## Ticket-Kategorien

- **Shop** (`shop`): Fragen zum Shop oder Bestellungen
- **Support** (`support`): Technischer Support oder Hilfe
- **Partner** (`partner`): Partner-Anfragen oder Kooperationen

## Transcript

Das Transcript wird als HTML-Datei erstellt und enthält:
- Ticket-Informationen (ID, Kategorie, Erstellungsdatum, etc.)
- Alle Nachrichten im Ticket
- Anhänge (als Links)
- Schönes, dunkles Design passend zu Discord

## Struktur

```
dc-bot/
├── src/
│   ├── index.ts                    # Haupt-Bot-Datei
│   ├── types/
│   │   └── index.ts                # TypeScript Typen und Interfaces
│   ├── config/
│   │   └── constants.ts             # Konstanten und Konfiguration
│   ├── systems/
│   │   ├── welcome.ts               # Willkommensnachricht-System
│   │   ├── ticket.ts                # Ticket-System Logik
│   │   ├── giveaway.ts              # Giveaway-System
│   │   └── antiLinks.ts             # Anti-Links-System
│   ├── commands/
│   │   └── ticket.ts               # Ticket Command Handler
│   ├── events/
│   │   ├── ready.ts                 # Ready Event Handler
│   │   ├── guildMemberAdd.ts       # Willkommensnachricht Event
│   │   ├── interactionCreate.ts    # Interaction Handler
│   │   └── messageCreate.ts        # Message Handler
│   └── utils/
│       └── transcript.ts            # Transcript-Generator
├── dist/                            # Kompilierte JavaScript-Dateien
├── transcripts/                     # Temporäre Transcript-Dateien
├── package.json
├── tsconfig.json
└── README.md
```

## Hinweise

- Die aktiven Tickets werden aktuell im Speicher gespeichert (nicht persistent)
- Für Produktion sollte eine Datenbank verwendet werden
- Transcript-Dateien werden nach dem Löschen des Channels entfernt
- Stelle sicher, dass der Bot die notwendigen Berechtigungen hat

