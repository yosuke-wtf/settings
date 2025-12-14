import mariadb from 'mariadb';
import dotenv from 'dotenv';

dotenv.config();

// Datenbankverbindungspool erstellen
const pool = mariadb.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'settings',
  connectionLimit: 5
});

// Tabellen erstellen falls sie nicht existieren
export async function initializeDatabase() {
  let conn;
  try {
    conn = await pool.getConnection();
    
    // Items Tabelle
    await conn.query(`
      CREATE TABLE IF NOT EXISTS items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        category VARCHAR(50) NOT NULL,
        subCategory VARCHAR(100) NOT NULL,
        preview VARCHAR(500) NOT NULL,
        previewType ENUM('image', 'video') NOT NULL,
        downloadLink TEXT,
        mainCategory VARCHAR(50),
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        createdBy VARCHAR(100) NOT NULL,
        INDEX idx_category (category),
        INDEX idx_subCategory (subCategory),
        INDEX idx_mainCategory (mainCategory)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    // Ändere downloadLink von VARCHAR(500) zu TEXT falls nötig (für bestehende Installationen)
    try {
      await conn.query(`ALTER TABLE items MODIFY COLUMN downloadLink TEXT`);
    } catch (error) {
      // Spalte existiert bereits oder ist bereits TEXT, ignoriere Fehler
    }
    
    // Füge mainCategory Spalte hinzu falls sie nicht existiert (für bestehende Installationen)
    try {
      await conn.query(`ALTER TABLE items ADD COLUMN mainCategory VARCHAR(50) AFTER downloadLink`);
      await conn.query(`ALTER TABLE items ADD INDEX idx_mainCategory (mainCategory)`);
    } catch (error) {
      // Spalte existiert bereits, ignoriere Fehler
    }
    
    // Partners Tabelle
    await conn.query(`
      CREATE TABLE IF NOT EXISTS partners (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        discord VARCHAR(255),
        logo VARCHAR(500),
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        createdBy VARCHAR(100)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    // Füge logo Spalte hinzu falls sie nicht existiert (für bestehende Installationen)
    try {
      await conn.query(`ALTER TABLE partners ADD COLUMN logo VARCHAR(500) AFTER discord`);
    } catch (error) {
      // Spalte existiert bereits, ignoriere Fehler
    }
    
    // Reports Tabelle
    await conn.query(`
      CREATE TABLE IF NOT EXISTS reports (
        id INT AUTO_INCREMENT PRIMARY KEY,
        itemId INT,
        reportType ENUM('expired_link', 'broken_link', 'wrong_content', 'other') NOT NULL,
        description TEXT NOT NULL,
        reportedBy VARCHAR(100),
        status ENUM('pending', 'resolved', 'rejected') DEFAULT 'pending',
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        resolvedAt DATETIME NULL,
        FOREIGN KEY (itemId) REFERENCES items(id) ON DELETE SET NULL,
        INDEX idx_status (status),
        INDEX idx_itemId (itemId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    // Updates Tabelle
    await conn.query(`
      CREATE TABLE IF NOT EXISTS updates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        version VARCHAR(50) NOT NULL,
        date DATE NOT NULL,
        type ENUM('feature', 'fix', 'improvement') NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        createdBy VARCHAR(100) NOT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_date (date),
        INDEX idx_type (type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    // Blacklist Tabelle
    await conn.query(`
      CREATE TABLE IF NOT EXISTS blacklist (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId VARCHAR(100) NOT NULL UNIQUE,
        username VARCHAR(255) NOT NULL,
        discriminator VARCHAR(10),
        avatar VARCHAR(255),
        reason TEXT,
        addedBy VARCHAR(100) NOT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_userId (userId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    // Chat Messages Tabelle
    await conn.query(`
      CREATE TABLE IF NOT EXISTS chat_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId VARCHAR(100) NOT NULL,
        username VARCHAR(255) NOT NULL,
        discriminator VARCHAR(10),
        avatar VARCHAR(255),
        displayName VARCHAR(255),
        message TEXT NOT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_createdAt (createdAt),
        INDEX idx_userId (userId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    // Füge displayName Spalte hinzu falls sie nicht existiert (für bestehende Installationen)
    try {
      await conn.query(`ALTER TABLE chat_messages ADD COLUMN displayName VARCHAR(255) AFTER avatar`);
    } catch (error) {
      // Spalte existiert bereits, ignoriere Fehler
    }
    
    // Giveaways Tabelle
    await conn.query(`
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
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    // Giveaway Participants Tabelle
    await conn.query(`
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
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    // Downloads Tabelle für Download-Tracking
    await conn.query(`
      CREATE TABLE IF NOT EXISTS downloads (
        id INT AUTO_INCREMENT PRIMARY KEY,
        itemId INT NOT NULL,
        userId VARCHAR(100),
        username VARCHAR(255),
        downloadedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_itemId (itemId),
        INDEX idx_downloadedAt (downloadedAt),
        INDEX idx_userId (userId),
        CONSTRAINT fk_downloads_item
          FOREIGN KEY (itemId) REFERENCES items(id)
          ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
  } catch (error) {
    throw error;
  } finally {
    if (conn) conn.release();
  }
}

export default pool;
