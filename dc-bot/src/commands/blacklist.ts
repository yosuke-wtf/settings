import { ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import axios from 'axios';
import { config } from 'dotenv';

// Lade .env Datei explizit
config();

// Funktion um Secret zu holen (zur Laufzeit, nicht beim Import)
function getBotSecret(): string {
  return process.env.BOT_SECRET || process.env.LOG_SECRET || 'your-secret-key';
}

function getApiUrl(): string {
  return process.env.API_URL || 'http://localhost:3001';
}

// Debug: Zeige geladenen Secret (beim ersten Aufruf)
let debugLogged = false;
function logDebugInfo() {
  if (debugLogged) return;
  debugLogged = true;
  
  const botSecret = getBotSecret();
  const maskedSecret = botSecret.length > 6 
    ? `${botSecret.substring(0, 3)}...${botSecret.substring(botSecret.length - 3)}`
    : '***';
  console.log(`[Blacklist] BOT_SECRET geladen: ${maskedSecret} (Länge: ${botSecret.length})`);
  console.log(`[Blacklist] BOT_SECRET env: ${process.env.BOT_SECRET ? 'gesetzt (' + process.env.BOT_SECRET.substring(0, 3) + '...)' : 'nicht gesetzt'}`);
  console.log(`[Blacklist] LOG_SECRET env: ${process.env.LOG_SECRET ? 'gesetzt (' + process.env.LOG_SECRET.substring(0, 3) + '...)' : 'nicht gesetzt'}`);
  const usedSecret = botSecret === process.env.BOT_SECRET ? 'BOT_SECRET' : botSecret === process.env.LOG_SECRET ? 'LOG_SECRET' : 'Fallback (your-secret-key)';
  console.log(`[Blacklist] Verwendeter Secret: ${usedSecret}`);
}

export async function handleBlacklistAddCommand(interaction: ChatInputCommandInteraction): Promise<void> {
  // Debug Info beim ersten Aufruf
  logDebugInfo();
  
  if (!interaction.guild || !interaction.member) {
    await interaction.reply({
      content: '❌ Dieser Command kann nur auf einem Server verwendet werden!',
      ephemeral: true
    });
    return;
  }

  // Prüfe Berechtigung (Bot Access Rolle)
  const member = interaction.member as any;
  const hasBotAccess = member.roles?.cache?.some((role: any) => {
    const roleName = role.name.toLowerCase().trim();
    return (roleName.includes('bot') && roleName.includes('access')) || roleName === 'owner';
  });

  if (!hasBotAccess && !member.permissions?.has(PermissionFlagsBits.Administrator)) {
    await interaction.reply({
      content: '❌ Du hast keine Berechtigung, diesen Command zu verwenden! Du brauchst die "Bot Access" Rolle oder Administrator-Berechtigung.',
      ephemeral: true
    });
    return;
  }

  const user = interaction.options.getUser('user', true);
  const reason = interaction.options.getString('grund') || null;

  try {
    // Hole User-Informationen
    const username = user.username;
    const discriminator = user.discriminator || '0';
    const avatar = user.avatar;

    // Hole Secrets zur Laufzeit
    const botSecret = getBotSecret();
    const apiUrl = getApiUrl();

    // Debug: Zeige was gesendet wird
    console.log(`[Blacklist Add] Sende Request an ${apiUrl}/api/blacklist/bot/add`);
    console.log(`[Blacklist Add] Secret im Header: ${botSecret.substring(0, 3)}...${botSecret.substring(botSecret.length - 3)} (Länge: ${botSecret.length})`);
    
    // Rufe API-Endpoint auf (mit Bot Secret)
    const response = await axios.post(
      `${apiUrl}/api/blacklist/bot/add`,
      {
        userId: user.id,
        username: username,
        discriminator: discriminator,
        avatar: avatar,
        reason: reason,
        addedBy: interaction.user.id,
        addedByUsername: interaction.user.tag,
        secret: botSecret
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-bot-secret': botSecret
        }
      }
    );

    if (response.data.success) {
      const embed = new EmbedBuilder()
        .setColor(0xFF3333)
        .setTitle('🚫 User zur Blacklist hinzugefügt')
        .setDescription(`${user.tag} wurde erfolgreich zur Blacklist hinzugefügt.`)
        .addFields(
          {
            name: '👤 User',
            value: `${user.tag} (${user.id})`,
            inline: false
          },
          {
            name: '📄 Grund',
            value: reason || 'Kein Grund angegeben',
            inline: false
          },
          {
            name: '👤 Hinzugefügt von',
            value: `${interaction.user.tag}`,
            inline: false
          }
        )
        .setTimestamp()
        .setFooter({ text: 'Fast Settings Bot' });

      await interaction.reply({
        embeds: [embed],
        ephemeral: false
      });
    }
  } catch (error: any) {
    console.error('Fehler beim Hinzufügen zur Blacklist:', error);
    
    if (error.response?.status === 400 && error.response?.data?.error?.includes('bereits auf der Blacklist')) {
      await interaction.reply({
        content: `❌ ${user.tag} ist bereits auf der Blacklist!`,
        ephemeral: true
      });
    } else if (error.response?.status === 401) {
      await interaction.reply({
        content: '❌ Unauthorized! Bot Secret ist falsch konfiguriert.',
        ephemeral: true
      });
    } else {
      await interaction.reply({
        content: '❌ Fehler beim Hinzufügen zur Blacklist!',
        ephemeral: true
      });
    }
  }
}

export async function handleBlacklistRemoveCommand(interaction: ChatInputCommandInteraction): Promise<void> {
  // Debug Info beim ersten Aufruf
  logDebugInfo();
  
  if (!interaction.guild || !interaction.member) {
    await interaction.reply({
      content: '❌ Dieser Command kann nur auf einem Server verwendet werden!',
      ephemeral: true
    });
    return;
  }

  // Prüfe Berechtigung (Bot Access Rolle)
  const member = interaction.member as any;
  const hasBotAccess = member.roles?.cache?.some((role: any) => {
    const roleName = role.name.toLowerCase().trim();
    return (roleName.includes('bot') && roleName.includes('access')) || roleName === 'owner';
  });

  if (!hasBotAccess && !member.permissions?.has(PermissionFlagsBits.Administrator)) {
    await interaction.reply({
      content: '❌ Du hast keine Berechtigung, diesen Command zu verwenden! Du brauchst die "Bot Access" Rolle oder Administrator-Berechtigung.',
      ephemeral: true
    });
    return;
  }

  const user = interaction.options.getUser('user', true);

  try {
    // Hole Secrets zur Laufzeit
    const botSecret = getBotSecret();
    const apiUrl = getApiUrl();
    
    // Rufe API-Endpoint auf (mit Bot Secret)
    const response = await axios.delete(
      `${apiUrl}/api/blacklist/bot/remove/${user.id}`,
      {
        headers: {
          'Content-Type': 'application/json',
          'x-bot-secret': botSecret
        },
        data: {
          secret: botSecret,
          removedBy: interaction.user.id,
          removedByUsername: interaction.user.tag
        }
      }
    );

    if (response.data.success) {
      const embed = new EmbedBuilder()
        .setColor(0x00FF00)
        .setTitle('✅ User von Blacklist entfernt')
        .setDescription(`${user.tag} wurde erfolgreich von der Blacklist entfernt.`)
        .addFields(
          {
            name: '👤 User',
            value: `${user.tag} (${user.id})`,
            inline: false
          },
          {
            name: '👤 Entfernt von',
            value: `${interaction.user.tag}`,
            inline: false
          }
        )
        .setTimestamp()
        .setFooter({ text: 'Fast Settings Bot' });

      await interaction.reply({
        embeds: [embed],
        ephemeral: false
      });
    }
  } catch (error: any) {
    console.error('Fehler beim Entfernen von der Blacklist:', error);
    
    if (error.response?.status === 404) {
      await interaction.reply({
        content: `❌ ${user.tag} ist nicht auf der Blacklist!`,
        ephemeral: true
      });
    } else if (error.response?.status === 401) {
      await interaction.reply({
        content: '❌ Unauthorized! Bot Secret ist falsch konfiguriert.',
        ephemeral: true
      });
    } else {
      await interaction.reply({
        content: '❌ Fehler beim Entfernen von der Blacklist!',
        ephemeral: true
      });
    }
  }
}

