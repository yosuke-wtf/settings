import { TextChannel, EmbedBuilder, Client, GuildMember, User, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

export enum LogType {
  TICKET_CLOSED = 'ticket_closed',
  PANEL_ITEM_CREATED = 'panel_item_created',
  PANEL_ITEM_DELETED = 'panel_item_deleted',
  PANEL_LOGIN = 'panel_login',
  GENERAL = 'general'
}

interface LogConfig {
  ticketLogsChannelId?: string;
  panelLogsChannelId?: string;
  panelLoginLogsChannelId?: string;
  generalLogsChannelId?: string;
  notificationsChannelId?: string;
}

class Logger {
  private client: Client | null = null;
  private config: LogConfig = {};

  setClient(client: Client): void {
    this.client = client;
  }

  setConfig(config: LogConfig): void {
    this.config = config;
  }

  private async getChannel(channelId: string | undefined): Promise<TextChannel | null> {
    if (!channelId || !this.client) return null;
    
    try {
      const channel = await this.client.channels.fetch(channelId);
      return channel as TextChannel | null;
    } catch (error) {
      console.error(`Fehler beim Abrufen des Log-Channels ${channelId}:`, error);
      return null;
    }
  }

  async logTicketClosed(
    ticketId: string,
    category: string,
    userId: string,
    username: string,
    closedBy: string,
    closedByUsername: string,
    messageCount: number,
    duration: number // in Minuten
  ): Promise<void> {
    const channel = await this.getChannel(this.config.ticketLogsChannelId);
    if (!channel) return;

    const embed = new EmbedBuilder()
      .setColor('#FF3333')
      .setTitle('🎫 Ticket geschlossen')
      .addFields(
        {
          name: '📋 Ticket ID',
          value: `\`${ticketId}\``,
          inline: true
        },
        {
          name: '🏷️ Kategorie',
          value: category.toUpperCase(),
          inline: true
        },
        {
          name: '👤 Erstellt von',
          value: `<@${userId}> (${username})`,
          inline: false
        },
        {
          name: '🔒 Geschlossen von',
          value: `<@${closedBy}> (${closedByUsername})`,
          inline: false
        },
        {
          name: '💬 Nachrichten',
          value: `${messageCount}`,
          inline: true
        },
        {
          name: '⏱️ Dauer',
          value: `${duration} Minuten`,
          inline: true
        }
      )
      .setTimestamp();

    await channel.send({ embeds: [embed] });
  }

  async logPanelItemCreated(
    itemName: string,
    category: string,
    subCategory: string,
    userId: string,
    username: string
  ): Promise<void> {
    const channel = await this.getChannel(this.config.panelLogsChannelId);
    if (!channel) return;

    const embed = new EmbedBuilder()
      .setColor('#00FF00')
      .setTitle('➕ Item erstellt')
      .addFields(
        {
          name: '📝 Name',
          value: itemName,
          inline: false
        },
        {
          name: '🏷️ Kategorie',
          value: category.toUpperCase(),
          inline: true
        },
        {
          name: '📂 Unterkategorie',
          value: subCategory,
          inline: true
        },
        {
          name: '👤 Erstellt von',
          value: `<@${userId}> (${username})`,
          inline: false
        }
      )
      .setTimestamp();

    await channel.send({ embeds: [embed] });
  }

  async logPanelItemDeleted(
    itemName: string,
    itemId: string,
    category: string,
    userId: string,
    username: string
  ): Promise<void> {
    const channel = await this.getChannel(this.config.panelLogsChannelId);
    if (!channel) {
      console.warn('⚠️ Panel Logs Channel nicht konfiguriert für Item-Löschung');
      return;
    }

    const embed = new EmbedBuilder()
      .setColor('#FF3333')
      .setTitle('🗑️ Item gelöscht')
      .addFields(
        {
          name: '📝 Name',
          value: itemName,
          inline: false
        },
        {
          name: '🆔 ID',
          value: `\`${itemId}\``,
          inline: true
        },
        {
          name: '🏷️ Kategorie',
          value: category.toUpperCase(),
          inline: true
        },
        {
          name: '👤 Gelöscht von',
          value: `<@${userId}> (${username})`,
          inline: false
        }
      )
      .setTimestamp();

    await channel.send({ embeds: [embed] });
  }

  async logPanelLogin(
    userId: string,
    username: string,
    discriminator: string,
    avatar: string | null
  ): Promise<void> {
    const channel = await this.getChannel(this.config.panelLoginLogsChannelId);
    if (!channel) {
      console.warn('⚠️ Panel Login Logs Channel nicht konfiguriert');
      return;
    }

    const avatarURL = avatar 
      ? `https://cdn.discordapp.com/avatars/${userId}/${avatar}.png`
      : `https://cdn.discordapp.com/embed/avatars/${parseInt(discriminator) % 5}.png`;

    const embed = new EmbedBuilder()
      .setColor('#5865F2')
      .setTitle('🔐 Panel Login')
      .setThumbnail(avatarURL)
      .addFields(
        {
          name: '👤 Benutzer',
          value: `<@${userId}>`,
          inline: false
        },
        {
          name: '📛 Username',
          value: `${username}#${discriminator}`,
          inline: true
        },
        {
          name: '🆔 User ID',
          value: `\`${userId}\``,
          inline: true
        }
      )
      .setTimestamp();

    await channel.send({ embeds: [embed] });
  }

  async logGeneral(
    title: string,
    description: string,
    color: string = '#FF3333',
    fields?: Array<{ name: string; value: string; inline?: boolean }>
  ): Promise<void> {
    const channel = await this.getChannel(this.config.generalLogsChannelId);
    if (!channel) return;

    const embed = new EmbedBuilder()
      .setColor(color as any)
      .setTitle(title)
      .setDescription(description)
      .setTimestamp();

    if (fields) {
      embed.addFields(fields);
    }

    await channel.send({ embeds: [embed] });
  }

  async logUpdateCreated(
    updateId: string,
    version: string,
    date: string,
    type: string,
    title: string,
    description: string,
    userId: string,
    username: string
  ): Promise<void> {
    const channel = await this.getChannel(this.config.generalLogsChannelId);
    if (!channel) {
      console.warn('⚠️ General Logs Channel nicht konfiguriert für Updates');
      return;
    }

    const typeEmojis: { [key: string]: string } = {
      feature: '🚀',
      fix: '🐛',
      improvement: '⭐'
    };

    const typeLabels: { [key: string]: string } = {
      feature: 'Neue Funktion',
      fix: 'Bug Fix',
      improvement: 'Verbesserung'
    };

    const typeColors: { [key: string]: number } = {
      feature: 0x00FF00, // Grün
      fix: 0xFF3333,    // Rot
      improvement: 0xFFD700 // Gold
    };

    const embed = new EmbedBuilder()
      .setColor(typeColors[type] || 0x5865F2)
      .setTitle(`${typeEmojis[type] || '📝'} Update erstellt`)
      .addFields(
        {
          name: '📝 Version',
          value: `v${version}`,
          inline: true
        },
        {
          name: '📅 Datum',
          value: new Date(date).toLocaleDateString('de-DE'),
          inline: true
        },
        {
          name: '🏷️ Typ',
          value: typeLabels[type] || type,
          inline: true
        },
        {
          name: '📋 Titel',
          value: title,
          inline: false
        },
        {
          name: '📄 Beschreibung',
          value: description,
          inline: false
        },
        {
          name: '👤 Erstellt von',
          value: `<@${userId}> (${username})`,
          inline: false
        }
      )
      .setTimestamp();

    await channel.send({ embeds: [embed] });
  }

  async logNewItemNotification(
    itemName: string,
    category: string,
    subCategory: string,
    preview: string,
    previewType: 'image' | 'video',
    description: string,
    createdBy: string,
    panelUrl: string
  ): Promise<void> {
    const channel = await this.getChannel(this.config.notificationsChannelId);
    if (!channel) {
      console.warn('⚠️ Notifications Channel nicht konfiguriert');
      return;
    }

    const categoryEmojis: { [key: string]: string } = {
      nves: '👁️',
      mods: '🧩',
      soundpacks: '🎵'
    };

    const categoryLabels: { [key: string]: string } = {
      nves: 'NVE',
      mods: 'Mod',
      soundpacks: 'Soundpack'
    };

    const categoryColors: { [key: string]: number } = {
      nves: 0xFF6B9D,    // Pink
      mods: 0x4ECDC4,    // Türkis
      soundpacks: 0x95E1D3 // Mint
    };

    const embed = new EmbedBuilder()
      .setColor(categoryColors[category] || 0x5865F2)
      .setTitle(`${categoryEmojis[category] || '✨'} Neues ${categoryLabels[category] || category} hinzugefügt!`)
      .setDescription(`**${itemName}**`)
      .addFields(
        {
          name: '📂 Unterkategorie',
          value: subCategory,
          inline: true
        },
        {
          name: '👤 Hinzugefügt von',
          value: createdBy,
          inline: true
        }
      )
      .setFooter({ text: 'Fast Settings' })
      .setTimestamp();

    // Füge Preview hinzu
    if (previewType === 'image' && preview) {
      embed.setImage(preview);
    } else if (previewType === 'video' && preview) {
      embed.addFields({
        name: '🎥 Preview',
        value: `[Video ansehen](${preview})`,
        inline: false
      });
    }

    // Füge Beschreibung hinzu wenn vorhanden
    if (description && description.trim()) {
      const shortDescription = description.length > 200 
        ? description.substring(0, 200) + '...' 
        : description;
      embed.addFields({
        name: '📄 Beschreibung',
        value: shortDescription,
        inline: false
      });
    }

    // Erstelle Button für Dashboard-Link (führt direkt zur Kategorie)
    const dashboardUrl = `${panelUrl}/dashboard`;
    const buttonLabel = category === 'nves' ? 'NVEs ansehen' : 
                        category === 'mods' ? 'Mods ansehen' : 
                        category === 'soundpacks' ? 'Soundpacks ansehen' : 
                        'Zum Dashboard';
    
    const button = new ButtonBuilder()
      .setLabel(buttonLabel)
      .setStyle(ButtonStyle.Link)
      .setURL(dashboardUrl);

    const row = new ActionRowBuilder<ButtonBuilder>()
      .addComponents(button);

    await channel.send({ 
      embeds: [embed],
      components: [row]
    });
  }

  async logReportCreated(
    reportId: string,
    itemId: string | null,
    itemName: string,
    reportType: string,
    description: string,
    reportedBy: string,
    username: string
  ): Promise<void> {
    const channel = await this.getChannel(this.config.panelLogsChannelId);
    if (!channel) {
      console.warn('⚠️ Panel Logs Channel nicht konfiguriert für Reports');
      return;
    }

    const reportTypeLabels: { [key: string]: string } = {
      expired_link: 'Abgelaufener Link',
      broken_link: 'Defekter Link',
      wrong_content: 'Falscher Inhalt',
      other: 'Sonstiges'
    };

    const embed = new EmbedBuilder()
      .setColor(0xFFA500) // Orange
      .setTitle('⚠️ Neuer Report eingegangen')
      .addFields(
        {
          name: '🆔 Report ID',
          value: `\`${reportId}\``,
          inline: true
        },
        {
          name: '📝 Item',
          value: itemName,
          inline: true
        },
        {
          name: '🏷️ Typ',
          value: reportTypeLabels[reportType] || reportType,
          inline: true
        },
        {
          name: '📄 Beschreibung',
          value: description.length > 500 ? description.substring(0, 500) + '...' : description,
          inline: false
        },
        {
          name: '👤 Gemeldet von',
          value: `<@${reportedBy}> (${username})`,
          inline: false
        }
      )
      .setTimestamp();

    if (itemId) {
      embed.addFields({
        name: '🔗 Item ID',
        value: `\`${itemId}\``,
        inline: true
      });
    }

    await channel.send({ embeds: [embed] });
  }

  async logBlacklistAction(
    action: 'added' | 'removed',
    userId: string,
    username: string,
    discriminator: string | null,
    reason: string | null,
    addedBy?: string,
    addedByUsername?: string,
    removedBy?: string,
    removedByUsername?: string
  ): Promise<void> {
    const channel = await this.getChannel(this.config.panelLogsChannelId);
    if (!channel) {
      console.warn('⚠️ Panel Logs Channel nicht konfiguriert für Blacklist');
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(action === 'added' ? 0xFF3333 : 0x00FF00)
      .setTitle(action === 'added' ? '🚫 User zur Blacklist hinzugefügt' : '✅ User von Blacklist entfernt')
      .addFields(
        {
          name: '👤 User',
          value: `<@${userId}>`,
          inline: false
        },
        {
          name: '📛 Username',
          value: `${username}${discriminator && discriminator !== '0' ? `#${discriminator}` : ''}`,
          inline: true
        },
        {
          name: '🆔 User ID',
          value: `\`${userId}\``,
          inline: true
        }
      )
      .setTimestamp();

    if (action === 'added') {
      if (reason) {
        embed.addFields({
          name: '📄 Grund',
          value: reason,
          inline: false
        });
      }
      if (addedBy && addedByUsername) {
        embed.addFields({
          name: '👤 Hinzugefügt von',
          value: `<@${addedBy}> (${addedByUsername})`,
          inline: false
        });
      }
    } else {
      if (removedBy && removedByUsername) {
        embed.addFields({
          name: '👤 Entfernt von',
          value: `<@${removedBy}> (${removedByUsername})`,
          inline: false
        });
      }
    }

    await channel.send({ embeds: [embed] });
  }
}

export const logger = new Logger();

