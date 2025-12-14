-- Test-Partner hinzufügen
USE settings;

INSERT INTO partners (name, description, discord, createdBy) 
VALUES (
  'Test Partner',
  '["Dies ist ein Test-Partner", "Zweite Zeile der Beschreibung", "Dritte Zeile"]',
  'discord.gg/test-partner',
  'test_user_123'
);

SELECT 'Test-Partner erfolgreich hinzugefügt!' AS Status;

