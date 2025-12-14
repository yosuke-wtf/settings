import mariadb from 'mariadb';
import { config } from 'dotenv';

config();

// HINWEIS: Falls "auth_gssapi_client" Fehler auftreten, ändere den MariaDB User:
// ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'dein_passwort';
// ALTER USER 'root'@'%' IDENTIFIED WITH mysql_native_password BY 'dein_passwort';
// FLUSH PRIVILEGES;

const pool = mariadb.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '64tQNx26os',
  database: process.env.DB_NAME || 'settings',
  connectionLimit: Number(process.env.DB_POOL_LIMIT || 5),
  supportBigNumbers: true,
  bigNumberStrings: true,
  permitLocalInfile: true,
  connectTimeout: 10000,
  socketTimeout: 0
} as mariadb.PoolConfig);

export async function initializeGiveawayTables(): Promise<void> {
  let conn;
  try {
    conn = await pool.getConnection();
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
        INDEX idx_endTime (endTime)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS giveaway_participants (
        id INT AUTO_INCREMENT PRIMARY KEY,
        giveawayId VARCHAR(100) NOT NULL,
        userId VARCHAR(50) NOT NULL,
        joinedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_giveaway_participant (giveawayId, userId),
        INDEX idx_giveaway (giveawayId),
        CONSTRAINT fk_giveaway_participants_giveaway
          FOREIGN KEY (giveawayId) REFERENCES giveaways(id)
          ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  } catch (error) {
    console.error('❌ Fehler beim Initialisieren der Giveaway-Tabellen:', error);
    throw error;
  } finally {
    if (conn) conn.release();
  }
}

export default pool;


