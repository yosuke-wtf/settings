# SQL Scripts für die Datenbank "settings"

Dieses Verzeichnis enthält SQL-Scripts für die Einrichtung und Verwaltung der Datenbank.

## Scripts

### `init.sql`
**Vollständiges Initialisierungs-Script** - Erstellt die Datenbank und alle Tabellen.
```bash
mysql -u root -p < api/sql/init.sql
```

### `create_database.sql`
Erstellt nur die Datenbank "settings".
```bash
mysql -u root -p < api/sql/create_database.sql
```

### `create_tables.sql`
Erstellt nur die Tabellen (setzt voraus, dass die Datenbank bereits existiert).
```bash
mysql -u root -p < api/sql/create_tables.sql
```

### `drop_tables.sql`
**VORSICHT:** Löscht alle Tabellen und damit alle Daten!
```bash
mysql -u root -p < api/sql/drop_tables.sql
```

### `insert_test_partner.sql`
Fügt einen Test-Partner hinzu (nur für Entwicklung/Testing).
```bash
mysql -u root -p < api/sql/insert_test_partner.sql
```

## Tabellen-Struktur

### `items`
Speichert alle Dashboard-Items (NVEs, Mods, Soundpacks).

Felder:
- `id` - Auto-Increment Primary Key
- `name` - Name des Items
- `description` - Beschreibung
- `category` - Kategorie (nves, mods, soundpacks)
- `subCategory` - Unterkategorie
- `preview` - Preview-URL (Bild oder Video)
- `previewType` - Typ (image oder video)
- `downloadLink` - Download-Link (optional)
- `createdAt` - Erstellungsdatum
- `createdBy` - Discord User ID des Erstellers

### `partners`
Speichert alle Partner.

Felder:
- `id` - Auto-Increment Primary Key
- `name` - Name des Partners
- `description` - Beschreibung (als JSON gespeichert, kann Array oder String sein)
- `discord` - Discord-Link (optional)
- `createdAt` - Erstellungsdatum
- `createdBy` - Discord User ID des Erstellers

## Verwendung

1. **Erste Einrichtung:**
```bash
mysql -u root -p < api/sql/init.sql
```

2. **Nur Tabellen neu erstellen (wenn Datenbank bereits existiert):**
```bash
mysql -u root -p < api/sql/create_tables.sql
```

3. **Alles löschen und neu starten:**
```bash
mysql -u root -p < api/sql/drop_tables.sql
mysql -u root -p < api/sql/create_tables.sql
```

