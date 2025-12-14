import { 
  Guild, 
  TextChannel, 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  PermissionFlagsBits, 
  ChannelType,
  AttachmentBuilder,
  User
} from 'discord.js';
import { TicketCategory, TicketData, TranscriptData } from '../types';
import { createTranscriptHTML } from '../utils/transcript';
import { logger } from '../utils/logger';
import * as fs from 'fs';
import * as path from 'path';

export class TicketSystem {
  private activeTickets: Map<string, TicketData>;

  constructor() {
    this.activeTickets = new Map();
  }

  getActiveTickets(): Map<string, TicketData> {
    return this.activeTickets;
  }

  async createTicket(
    guild: Guild,
    userId: string,
    category: TicketCategory,
    username: string
  ): Promise<TextChannel | null> {
    const ticketName = `${category}-${username}`;

    // Prüfe ob User bereits ein Ticket hat
    const existingTicket = Array.from(this.activeTickets.values()).find(
      ticket => ticket.userId === userId && ticket.category === category
    );

    if (existingTicket) {
      return null; // Signalisiert, dass bereits ein Ticket existiert
    }

    // Hole alle Rollen des Servers
    const roles = await guild.roles.fetch();
    
    // Finde Team-Rollen basierend auf Namen (case-insensitive)
    const supporterRole = roles.find(role => {
      const roleName = role.name.toLowerCase().trim();
      return roleName === 'supporter' || roleName.includes('supporter');
    });
    
    const managerRole = roles.find(role => {
      const roleName = role.name.toLowerCase().trim();
      return roleName === 'manager' || roleName.includes('manager');
    });
    
    const ownerRole = roles.find(role => {
      const roleName = role.name.toLowerCase().trim();
      return roleName === 'owner' || roleName.includes('owner');
    });

    // Erstelle Permission-Overwrites basierend auf Kategorie
    const permissionOverwrites: any[] = [
      {
        id: guild.id,
        deny: [PermissionFlagsBits.ViewChannel]
      },
      {
        id: userId,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory
        ]
      }
    ];

    // Füge Rollen-Berechtigungen basierend auf Kategorie hinzu
    if (category === TicketCategory.SUPPORT) {
      // Support: Supporter, Manager, Owner
      if (supporterRole) {
        permissionOverwrites.push({
          id: supporterRole.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory
          ]
        });
      }
      if (managerRole) {
        permissionOverwrites.push({
          id: managerRole.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory
          ]
        });
      }
      if (ownerRole) {
        permissionOverwrites.push({
          id: ownerRole.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory
          ]
        });
      }
    } else if (category === TicketCategory.PARTNER) {
      // Partner: Manager, Owner
      if (managerRole) {
        permissionOverwrites.push({
          id: managerRole.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory
          ]
        });
      }
      if (ownerRole) {
        permissionOverwrites.push({
          id: ownerRole.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory
          ]
        });
      }
    } else if (category === TicketCategory.SHOP) {
      // Shop: Nur Owner
      if (ownerRole) {
        permissionOverwrites.push({
          id: ownerRole.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory
          ]
        });
      }
    }

    // Erstelle Ticket-Channel
    const ticketCategoryId = process.env.TICKET_CATEGORY_ID;
    let parentId = undefined;
    if (ticketCategoryId) {
      parentId = ticketCategoryId;
    }

    const channel = await guild.channels.create({
      name: ticketName,
      type: ChannelType.GuildText,
      parent: parentId || undefined,
      permissionOverwrites: permissionOverwrites
    });

    // Speichere Ticket-Info
    this.activeTickets.set(channel.id, {
      userId: userId,
      category: category,
      channelId: channel.id,
      createdAt: new Date(),
      messages: []
    });

    return channel;
  }

  async sendTicketEmbed(channel: TextChannel, userId: string): Promise<void> {
    const ticket = this.activeTickets.get(channel.id);
    if (!ticket) return;

    // Hole alle Rollen des Servers
    const roles = await channel.guild.roles.fetch();
    
    // Finde Team-Rollen basierend auf Namen (case-insensitive)
    const supporterRole = roles.find(role => {
      const roleName = role.name.toLowerCase().trim();
      return roleName === 'supporter' || roleName.includes('supporter');
    });
    
    const managerRole = roles.find(role => {
      const roleName = role.name.toLowerCase().trim();
      return roleName === 'manager' || roleName.includes('manager');
    });
    
    const ownerRole = roles.find(role => {
      const roleName = role.name.toLowerCase().trim();
      return roleName === 'owner' || roleName.includes('owner');
    });

    // Erstelle Ping-String basierend auf Kategorie
    let pingString = `<@${userId}>`;
    
    if (ticket.category === TicketCategory.SUPPORT) {
      // Support: Ping Supporter, Manager, Owner
      const pings: string[] = [];
      if (supporterRole) pings.push(`<@&${supporterRole.id}>`);
      if (managerRole) pings.push(`<@&${managerRole.id}>`);
      if (ownerRole) pings.push(`<@&${ownerRole.id}>`);
      if (pings.length > 0) {
        pingString += '\n' + pings.join(' ');
      }
    } else if (ticket.category === TicketCategory.PARTNER) {
      // Partner: Ping Manager, Owner
      const pings: string[] = [];
      if (managerRole) pings.push(`<@&${managerRole.id}>`);
      if (ownerRole) pings.push(`<@&${ownerRole.id}>`);
      if (pings.length > 0) {
        pingString += '\n' + pings.join(' ');
      }
    } else if (ticket.category === TicketCategory.SHOP) {
      // Shop: Ping nur Owner
      if (ownerRole) {
        pingString += '\n' + `<@&${ownerRole.id}>`;
      }
    }

    const ticketEmbed = new EmbedBuilder()
      .setColor(0xFF3333) // Rot
      .setTitle(`🎫 Ticket: ${ticket.category.toUpperCase()}`)
      .setDescription(`Willkommen in deinem ${ticket.category}-Ticket!\n\nBitte beschreibe dein Anliegen. Ein Team-Mitglied wird sich bald bei dir melden.`)
      .addFields(
        {
          name: '👤 Erstellt von',
          value: `<@${userId}>`,
          inline: true
        },
        {
          name: '📅 Erstellt am',
          value: `<t:${Math.floor(Date.now() / 1000)}:F>`,
          inline: true
        }
      )
      .setFooter({
        text: 'Fast Settings Ticket System'
      })
      .setTimestamp();

    // Close Button
    const closeButton = new ActionRowBuilder<ButtonBuilder>()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('ticket_close')
          .setLabel('Ticket schließen')
          .setStyle(ButtonStyle.Danger)
          .setEmoji('🔒')
      );

    await channel.send({
      content: pingString,
      embeds: [ticketEmbed],
      components: [closeButton]
    });
  }

  async closeTicket(
    channel: TextChannel,
    closedBy: User,
    client: any
  ): Promise<void> {
    const ticket = this.activeTickets.get(channel.id);
    if (!ticket) {
      throw new Error('Dies ist kein gültiges Ticket!');
    }

    // Sammle alle Nachrichten für Transcript
    const messages = await channel.messages.fetch({ limit: 100 });
    const sortedMessages = messages.sort((a, b) => a.createdTimestamp - b.createdTimestamp);

    const transcriptMessages: Array<{ author: string; content: string; timestamp: Date; attachments?: string[] }> = [];
    
    for (const message of sortedMessages.values()) {
      if (message.author.bot && message.embeds.length > 0) continue; // Überspringe Bot-Embeds
      
      transcriptMessages.push({
        author: message.author.tag,
        content: message.content || '*Keine Nachricht*',
        timestamp: message.createdAt,
        attachments: message.attachments.map(a => a.url)
      });
    }

    // Erstelle HTML Transcript
    const transcriptData: TranscriptData = {
      ticketId: channel.id,
      category: ticket.category,
      createdAt: ticket.createdAt,
      closedAt: new Date(),
      closedBy: closedBy.tag,
      messages: transcriptMessages
    };

    const htmlTranscript = createTranscriptHTML(transcriptData);

    // Speichere Transcript temporär
    const transcriptPath = path.join(process.cwd(), 'transcripts', `${channel.id}.html`);
    const transcriptsDir = path.dirname(transcriptPath);
    if (!fs.existsSync(transcriptsDir)) {
      fs.mkdirSync(transcriptsDir, { recursive: true });
    }
    fs.writeFileSync(transcriptPath, htmlTranscript);

    // Sende Transcript per DM
    try {
      const user = await client.users.fetch(ticket.userId);
      const attachment = new AttachmentBuilder(transcriptPath, { name: `ticket-${channel.id}.html` });
      
      const dmEmbed = new EmbedBuilder()
        .setColor(0xFF3333)
        .setTitle('🎫 Ticket Transcript')
        .setDescription(`Dein ${ticket.category}-Ticket wurde geschlossen.`)
        .addFields(
          {
            name: '📅 Geschlossen am',
            value: `<t:${Math.floor(Date.now() / 1000)}:F>`,
            inline: true
          },
          {
            name: '👤 Geschlossen von',
            value: closedBy.tag,
            inline: true
          }
        )
        .setFooter({
          text: 'Fast Settings'
        })
        .setTimestamp();

      await user.send({
        embeds: [dmEmbed],
        files: [attachment]
      });
    } catch (error) {
      console.error('Fehler beim Senden der DM:', error);
    }

    // Berechne Dauer des Tickets in Minuten
    const duration = Math.floor((new Date().getTime() - ticket.createdAt.getTime()) / (1000 * 60));

    // Log Ticket-Schließung
    try {
      const user = await client.users.fetch(ticket.userId);
      await logger.logTicketClosed(
        channel.id,
        ticket.category,
        ticket.userId,
        user.tag,
        closedBy.id,
        closedBy.tag,
        transcriptMessages.length,
        duration
      );
    } catch (error) {
      console.error('Fehler beim Loggen des Ticket-Schließens:', error);
    }

    // Lösche Ticket aus Map
    this.activeTickets.delete(channel.id);

    // Lösche Transcript-Datei nach dem Löschen (wird später gelöscht)
    setTimeout(() => {
      if (fs.existsSync(transcriptPath)) {
        fs.unlinkSync(transcriptPath);
      }
    }, 60000); // 60 Sekunden Verzögerung
  }

  addMessage(channelId: string, message: { author: string; content: string; timestamp: Date; attachments?: string[] }): void {
    const ticket = this.activeTickets.get(channelId);
    if (ticket) {
      ticket.messages.push(message);
    }
  }

  getTicket(channelId: string): TicketData | undefined {
    return this.activeTickets.get(channelId);
  }

  hasActiveTicket(userId: string, category: TicketCategory): TicketData | undefined {
    return Array.from(this.activeTickets.values()).find(
      ticket => ticket.userId === userId && ticket.category === category
    );
  }

  hasAnyActiveTicket(userId: string): TicketData | undefined {
    // Prüfe ob User überhaupt ein Ticket hat (egal welche Kategorie)
    return Array.from(this.activeTickets.values()).find(
      ticket => ticket.userId === userId
    );
  }
}

