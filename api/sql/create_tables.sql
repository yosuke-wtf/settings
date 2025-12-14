-- Verwende die Datenbank
USE settings;

-- Items Tabelle
CREATE TABLE IF NOT EXISTS items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(50) NOT NULL,
  subCategory VARCHAR(100) NOT NULL,
  preview VARCHAR(500) NOT NULL,
  previewType ENUM('image', 'video') NOT NULL,
  downloadLink VARCHAR(500),
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  createdBy VARCHAR(100) NOT NULL,
  INDEX idx_category (category),
  INDEX idx_subCategory (subCategory),
  INDEX idx_createdAt (createdAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Partners Tabelle
CREATE TABLE IF NOT EXISTS partners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  discord VARCHAR(255),
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  createdBy VARCHAR(100),
  INDEX idx_createdAt (createdAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Giveaways Tabelle
CREATE TABLE IF NOT EXISTS giveaways (
  id VARCHAR(100) PRIMARY KEY,
  channelId VARCHAR(50) NOT NULL,
  messageId VARCHAR(50) NOT NULL,
  prize VARCHAR(255) NOT NULL,
  winners INT NOT NULL,
  endTime DATETIME NOT NULL,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  createdBy VARCHAR(50) NOT NULL,
  ended TINYINT(1) DEFAULT 0,
  INDEX idx_channel (channelId),
  INDEX idx_endTime (endTime),
  INDEX idx_ended (ended)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Giveaway Participants Tabelle
CREATE TABLE IF NOT EXISTS giveaway_participants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  giveawayId VARCHAR(100) NOT NULL,
  userId VARCHAR(50) NOT NULL,
  joinedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_giveaway_participant (giveawayId, userId),
  INDEX idx_giveaway (giveawayId),
  INDEX idx_userId (userId),
  CONSTRAINT fk_giveaway_participants_giveaway
    FOREIGN KEY (giveawayId) REFERENCES giveaways(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

