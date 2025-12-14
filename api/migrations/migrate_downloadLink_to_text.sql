-- Migration: Ändere downloadLink von VARCHAR(500) zu TEXT
-- Dies ermöglicht das Speichern von mehreren Download-Links pro Item

ALTER TABLE items MODIFY COLUMN downloadLink TEXT;

