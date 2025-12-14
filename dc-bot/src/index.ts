import { Client, GatewayIntentBits, TextChannel } from 'discord.js';
import { config } from 'dotenv';
import express from 'express';
import { handleReady } from './events/ready';
import { handleGuildMemberAdd } from './events/guildMemberAdd';
import { handleGuildMemberUpdate } from './events/guildMemberUpdate';
import { handlePresenceUpdate } from './events/presenceUpdate';
import { handleInteractionCreate } from './events/interactionCreate';
import { handleMessageCreate } from './events/messageCreate';
import { TicketSystem } from './systems/ticket';
import { GiveawaySystem } from './systems/giveaway';
import { AntiLinksSystem } from './systems/antiLinks';
import { logger } from './utils/logger';

config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildPresences
  ]
});

// Ticket-System initialisieren
const ticketSystem = new TicketSystem();

// Giveaway-System initialisieren
const giveawaySystem = new GiveawaySystem();

// Anti-Links-System initialisieren
const antiLinksSystem = new AntiLinksSystem();

// Setze Channel-Getter für Giveaway-System
giveawaySystem.setChannelGetter(async (channelId: string) => {
  const channel = await client.channels.fetch(channelId);
  return channel as TextChannel | null;
});

// Logger initialisieren
logger.setClient(client);
logger.setConfig({
  ticketLogsChannelId: process.env.TICKET_LOGS_CHANNEL_ID,
  panelLogsChannelId: process.env.PANEL_LOGS_CHANNEL_ID,
  panelLoginLogsChannelId: process.env.PANEL_LOGIN_LOGS_CHANNEL_ID,
  generalLogsChannelId: process.env.GENERAL_LOGS_CHANNEL_ID,
  notificationsChannelId: process.env.NOTIFICATIONS_CHANNEL_ID
});

// HTTP Server für Panel-Logs
const logServer = express();
logServer.use(express.json());

// Middleware für Authentifizierung (optional - kann mit Secret erweitert werden)
const LOG_SECRET = process.env.LOG_SECRET || 'your-secret-key';

logServer.post('/api/logs/panel/item-created', async (req: any, res: any) => {
  try {
    const { secret, itemName, category, subCategory, userId, username } = req.body;
    
    if (secret !== LOG_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    await logger.logPanelItemCreated(itemName, category, subCategory, userId, username);
    res.json({ success: true });
  } catch (error) {
    console.error('Fehler beim Loggen der Item-Erstellung:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

logServer.post('/api/logs/panel/item-deleted', async (req: any, res: any) => {
  try {
    const { secret, itemName, itemId, category, userId, username } = req.body;
    
    if (secret !== LOG_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    await logger.logPanelItemDeleted(itemName, itemId, category, userId, username);
    res.json({ success: true });
  } catch (error) {
    console.error('Fehler beim Loggen der Item-Löschung:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

logServer.post('/api/logs/panel/login', async (req: any, res: any) => {
  try {
    const { secret, userId, username, discriminator, avatar } = req.body;
    
    if (secret !== LOG_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    await logger.logPanelLogin(userId, username, discriminator, avatar);
    res.json({ success: true });
  } catch (error) {
    console.error('Fehler beim Loggen des Panel-Logins:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

logServer.post('/api/logs/panel/update-created', async (req: any, res: any) => {
  try {
    const { secret, updateId, version, date, type, title, description, userId, username } = req.body;
    
    if (secret !== LOG_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    await logger.logUpdateCreated(updateId, version, date, type, title, description, userId, username);
    res.json({ success: true });
  } catch (error) {
    console.error('Fehler beim Loggen der Update-Erstellung:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

logServer.post('/api/logs/panel/item-notification', async (req: any, res: any) => {
  try {
    const { secret, itemName, category, subCategory, preview, previewType, description, createdBy, panelUrl } = req.body;
    
    if (secret !== LOG_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    await logger.logNewItemNotification(
      itemName,
      category,
      subCategory,
      preview,
      previewType,
      description,
      createdBy,
      panelUrl
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Fehler beim Senden der Item-Benachrichtigung:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

logServer.post('/api/logs/panel/report-created', async (req: any, res: any) => {
  try {
    const { secret, reportId, itemId, itemName, reportType, description, reportedBy, username } = req.body;
    
    if (secret !== LOG_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    await logger.logReportCreated(
      reportId,
      itemId,
      itemName,
      reportType,
      description,
      reportedBy,
      username
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Fehler beim Loggen der Report-Erstellung:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

logServer.post('/api/logs/panel/blacklist', async (req: any, res: any) => {
  try {
    const { secret, action, userId, username, discriminator, reason, addedBy, addedByUsername, removedBy, removedByUsername } = req.body;
    
    if (secret !== LOG_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    await logger.logBlacklistAction(
      action,
      userId,
      username,
      discriminator,
      reason,
      addedBy,
      addedByUsername,
      removedBy,
      removedByUsername
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Fehler beim Loggen der Blacklist-Aktion:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Blacklist Action Endpoint (für sofortiges Bannen/Kicken und DM senden)
logServer.post('/api/blacklist/action', async (req: any, res: any) => {
  try {
    const { secret, action, userId, reason } = req.body;
    
    if (secret !== LOG_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (action !== 'ban' && action !== 'kick') {
      return res.status(400).json({ error: 'Ungültige Aktion. Erlaubt: ban, kick' });
    }

    if (!userId) {
      return res.status(400).json({ error: 'userId ist erforderlich' });
    }

    // Finde den User in allen Guilds
    const guilds = client.guilds.cache;
    let actionTaken = false;

    for (const guild of guilds.values()) {
      try {
        const member = await guild.members.fetch(userId).catch(() => null);
        if (!member) continue;

        // Sende DM mit Embed
        const { EmbedBuilder } = await import('discord.js');
        const embed = new EmbedBuilder()
          .setColor(0xFF3333)
          .setTitle('🚫 Du wurdest geblacklistet')
          .setDescription('Du wurdest vom Bot-System geblacklistet und kannst nicht mehr auf den Server zugreifen.')
          .addFields(
            {
              name: '📄 Grund',
              value: reason || 'Kein Grund angegeben',
              inline: false
            },
            {
              name: '🏠 Server',
              value: guild.name,
              inline: false
            }
          )
          .setTimestamp()
          .setFooter({ text: 'Fast Settings Bot' });

        try {
          await member.user.send({ embeds: [embed] });
        } catch (dmError) {
          // User hat DMs deaktiviert - ignorieren
        }

        // Führe Aktion aus
        if (action === 'ban') {
          try {
            await member.ban({ reason: `Blacklisted: ${reason || 'Kein Grund angegeben'}` });
            console.log(`🚫 User ${member.user.username} (${userId}) wurde von ${guild.name} gebannt (Blacklist)`);
            actionTaken = true;
          } catch (banError) {
            // Falls Ban fehlschlägt, versuche zu kicken
            try {
              await member.kick(`Blacklisted: ${reason || 'Kein Grund angegeben'}`);
              console.log(`🚫 User ${member.user.username} (${userId}) wurde von ${guild.name} entfernt (Blacklist)`);
              actionTaken = true;
            } catch (kickError) {
              console.error(`Fehler beim Kicken von ${member.user.username} von ${guild.name}:`, kickError);
            }
          }
        } else if (action === 'kick') {
          try {
            await member.kick(`Blacklisted: ${reason || 'Kein Grund angegeben'}`);
            console.log(`🚫 User ${member.user.username} (${userId}) wurde von ${guild.name} entfernt (Blacklist)`);
            actionTaken = true;
          } catch (kickError) {
            console.error(`Fehler beim Kicken von ${member.user.username} von ${guild.name}:`, kickError);
          }
        }
      } catch (error) {
        console.error(`Fehler beim Verarbeiten von User ${userId} in Guild ${guild.name}:`, error);
      }
    }

    res.json({ success: true, actionTaken });
  } catch (error) {
    console.error('Fehler bei Blacklist-Aktion:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Blacklist Unban Endpoint (für automatisches Entbannen beim Entfernen von der Blacklist)
logServer.post('/api/blacklist/unban', async (req: any, res: any) => {
  try {
    const { secret, userId } = req.body;
    
    if (secret !== LOG_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!userId) {
      return res.status(400).json({ error: 'userId ist erforderlich' });
    }

    // Finde den User in allen Guilds und entbanne ihn
    const guilds = client.guilds.cache;
    let unbanCount = 0;

    for (const guild of guilds.values()) {
      try {
        // Prüfe ob User gebannt ist
        const banList = await guild.bans.fetch().catch(() => null);
        if (!banList) continue;

        const bannedUser = banList.find(ban => ban.user.id === userId);
        if (bannedUser) {
          // Entbanne User
          await guild.bans.remove(userId, 'Von Blacklist entfernt - automatisches Entbannen');
          console.log(`✅ User ${bannedUser.user.username} (${userId}) wurde von ${guild.name} entbannt (Blacklist entfernt)`);
          unbanCount++;

          // Versuche DM zu senden
          try {
            const { EmbedBuilder } = await import('discord.js');
            const embed = new EmbedBuilder()
              .setColor(0x00FF00)
              .setTitle('✅ Du wurdest entbannt')
              .setDescription(`Du wurdest von der Blacklist entfernt und kannst wieder dem Server ${guild.name} beitreten.`)
              .setTimestamp()
              .setFooter({ text: 'Fast Settings Bot' });

            await bannedUser.user.send({ embeds: [embed] });
          } catch (dmError) {
            // User hat DMs deaktiviert - ignorieren
          }
        }
      } catch (error) {
        console.error(`Fehler beim Entbannen von User ${userId} in Guild ${guild.name}:`, error);
      }
    }

    res.json({ success: true, unbanCount });
  } catch (error) {
    console.error('Fehler bei Blacklist-Unban:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

logServer.get('/health', (req: any, res: any) => {
  try {
    const secret = req.query.secret || req.headers['x-log-secret'];
    if (secret !== LOG_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    res.json({
      status: 'ok',
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Fehler beim Health-Check:', error);
    res.status(500).json({ status: 'error' });
  }
});

// Emojis Endpoint - Hole alle Emojis von Servern, auf denen der Bot ist
logServer.get('/api/emojis', async (req: any, res: any) => {
  try {
    const secret = req.headers['x-bot-secret'] || req.query.secret;
    if (secret !== LOG_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const emojis: any[] = [];

    // Iteriere über alle Guilds, auf denen der Bot ist
    for (const guild of client.guilds.cache.values()) {
      try {
        // Hole alle Emojis vom Guild
        const guildEmojis = await guild.emojis.fetch();
        
        for (const emoji of guildEmojis.values()) {
          if (emoji.available !== false) { // Nur verfügbare Emojis
            emojis.push({
              id: emoji.id,
              name: emoji.name,
              animated: emoji.animated || false,
              url: emoji.url,
              guildName: guild.name,
              guildId: guild.id
            });
          }
        }
      } catch (guildError: any) {
        console.error(`Fehler beim Holen der Emojis von ${guild.name}:`, guildError.message);
        continue;
      }
    }

    res.json({ emojis });
  } catch (error: any) {
    console.error('Fehler bei Emojis-Endpoint:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

const LOG_SERVER_PORT = process.env.LOG_SERVER_PORT || 3002;
logServer.listen(LOG_SERVER_PORT, () => {
  console.log(`📝 Log-Server läuft auf Port ${LOG_SERVER_PORT}`);
});

// Events
client.once('ready', () => {
  handleReady(client, ticketSystem);
});

client.on('guildMemberAdd', (member) => {
  handleGuildMemberAdd(member, client);
});

client.on('guildMemberUpdate', (oldMember: any, newMember: any) => {
  handleGuildMemberUpdate(oldMember, newMember, client).catch((error: any) => {
    console.error('Fehler beim Verarbeiten von guildMemberUpdate:', error);
  });
});

client.on('presenceUpdate', (oldPresence, newPresence) => {
  handlePresenceUpdate(oldPresence, newPresence, client).catch((error: any) => {
    console.error('Fehler beim Verarbeiten von presenceUpdate:', error);
  });
});

client.on('interactionCreate', (interaction) => {
  handleInteractionCreate(interaction, ticketSystem, giveawaySystem, client);
});

client.on('messageCreate', async (message) => {
  handleMessageCreate(message, ticketSystem);
  // Prüfe auf Links und timeout bei Bedarf
  await antiLinksSystem.checkMessage(message);
});

// Login
const token = process.env.DISCORD_BOT_TOKEN;
if (!token) {
  console.error('❌ DISCORD_BOT_TOKEN nicht gesetzt!');
  process.exit(1);
}

client.login(token).catch(error => {
  console.error('❌ Fehler beim Einloggen:', error);
  process.exit(1);
});
