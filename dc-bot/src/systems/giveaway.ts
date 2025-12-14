import {
  TextChannel,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} from 'discord.js';
import { GiveawayData } from '../types/giveaway';
import pool, { initializeGiveawayTables } from '../utils/database';

export class GiveawaySystem {
  private activeGiveaways: Map<string, GiveawayData>;
  private giveawayTimers: Map<string, NodeJS.Timeout>;
  private initializationPromise: Promise<void>;

  constructor() {
    this.activeGiveaways = new Map();
    this.giveawayTimers = new Map();
    this.initializationPromise = this.initialize();
  }

  private async initialize(): Promise<void> {
    try {
      await initializeGiveawayTables();
      await this.loadGiveawaysFromDatabase();
    } catch (error) {
      console.error('Fehler beim Initialisieren des Giveaway-Systems:', error);
    }
  }

  public waitUntilReady(): Promise<void> {
    return this.initializationPromise;
  }

  private async loadGiveawaysFromDatabase(): Promise<void> {
    let conn;
    try {
      conn = await pool.getConnection();
      const giveaways = await conn.query('SELECT * FROM giveaways WHERE ended = 0');

      for (const row of giveaways) {
        const participantsResult = await conn.query(
          'SELECT userId FROM giveaway_participants WHERE giveawayId = ?',
          [row.id]
        );

        const participants = new Set<string>(
          participantsResult.map((participant: any) => String(participant.userId))
        );

        const giveawayData: GiveawayData = {
          id: row.id,
          channelId: row.channelId,
          messageId: row.messageId,
          prize: row.prize,
          winners: row.winners,
          endTime: new Date(row.endTime),
          createdAt: new Date(row.createdAt),
          createdBy: row.createdBy,
          participants,
          ended: row.ended === 1
        };

        if (!giveawayData.ended) {
          this.activeGiveaways.set(giveawayData.id, giveawayData);
          this.startGiveawayTimer(giveawayData.id);
        }
      }

      if (this.activeGiveaways.size > 0) {
        console.log(`✅ ${this.activeGiveaways.size} aktive Giveaways aus der Datenbank geladen`);
      }
    } catch (error) {
      console.error('Fehler beim Laden der Giveaways aus der Datenbank:', error);
    } finally {
      if (conn) conn.release();
    }
  }

  async createGiveaway(
    channel: TextChannel,
    prize: string,
    duration: number, // in Minuten
    winners: number,
    createdBy: string
  ): Promise<GiveawayData> {
    await this.waitUntilReady();

    const giveawayId = `giveaway-${Date.now()}`;
    const endTime = new Date(Date.now() + duration * 60 * 1000);

    const giveawayData: GiveawayData = {
      id: giveawayId,
      channelId: channel.id,
      messageId: '',
      prize,
      winners,
      endTime,
      createdAt: new Date(),
      createdBy,
      participants: new Set(),
      ended: false
    };

    const embed = this.createGiveawayEmbed(giveawayData);
    const button = this.createGiveawayButton(giveawayId);

    const message = await channel.send({
      embeds: [embed],
      components: [button]
    });

    giveawayData.messageId = message.id;
    this.activeGiveaways.set(giveawayId, giveawayData);

    await this.saveGiveawayToDatabase(giveawayData);
    this.startGiveawayTimer(giveawayId);
    return giveawayData;
  }

  createGiveawayEmbed(giveaway: GiveawayData): EmbedBuilder {
    const timeLeft = Math.max(giveaway.endTime.getTime() - Date.now(), 0);
    const hours = Math.floor(timeLeft / (1000 * 60 * 60));
    const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

    const timeString = giveaway.ended
      ? 'Beendet'
      : `${hours}h ${minutes}m ${seconds}s`;

    return new EmbedBuilder()
      .setColor('#FF3333')
      .setTitle('🎉 GIVEAWAY')
      .setDescription(`**Preis:** ${giveaway.prize}\n\n**Teilnehmer:** ${giveaway.participants.size}\n**Gewinner:** ${giveaway.winners}\n**Endet in:** ${timeString}`)
      .setFooter({
        text: `Giveaway ID: ${giveaway.id}`
      })
      .setTimestamp(giveaway.endTime);
  }

  createGiveawayButton(giveawayId: string): ActionRowBuilder<ButtonBuilder> {
    return new ActionRowBuilder<ButtonBuilder>()
      .addComponents(
        new ButtonBuilder()
          .setCustomId(`giveaway_join_${giveawayId}`)
          .setLabel('Teilnehmen')
          .setStyle(ButtonStyle.Success)
          .setEmoji('🎉')
      );
  }

  async joinGiveaway(giveawayId: string, userId: string): Promise<boolean> {
    await this.waitUntilReady();

    const giveaway = this.activeGiveaways.get(giveawayId);
    if (!giveaway || giveaway.ended) {
      return false;
    }

    if (Date.now() >= giveaway.endTime.getTime()) {
      return false;
    }

    if (giveaway.participants.has(userId)) {
      return false;
    }

    giveaway.participants.add(userId);
    await this.addParticipantToDatabase(giveawayId, userId);

    await this.updateGiveawayMessage(giveaway);
    return true;
  }

  async leaveGiveaway(giveawayId: string, userId: string): Promise<boolean> {
    await this.waitUntilReady();

    const giveaway = this.activeGiveaways.get(giveawayId);
    if (!giveaway || giveaway.ended) {
      return false;
    }

    if (!giveaway.participants.has(userId)) {
      return false;
    }

    giveaway.participants.delete(userId);
    await this.removeParticipantFromDatabase(giveawayId, userId);

    await this.updateGiveawayMessage(giveaway);
    return true;
  }

  private async updateGiveawayMessage(giveaway: GiveawayData): Promise<void> {
    try {
      const channel = await this.getChannel(giveaway.channelId);
      if (!channel) return;

      const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);
      if (!message) return;

      const embed = this.createGiveawayEmbed(giveaway);
      const button = this.createGiveawayButton(giveaway.id);

      await message.edit({
        embeds: [embed],
        components: giveaway.ended ? [] : [button]
      });
    } catch (error) {
      console.error('Fehler beim Aktualisieren der Giveaway-Nachricht:', error);
    }
  }

  private async getChannel(channelId: string): Promise<TextChannel | null> {
    return null;
  }

  private startGiveawayTimer(giveawayId: string): void {
    const giveaway = this.activeGiveaways.get(giveawayId);
    if (!giveaway) return;

    const timeLeft = giveaway.endTime.getTime() - Date.now();
    if (timeLeft <= 0) {
      void this.endGiveaway(giveawayId);
      return;
    }

    const timer = setTimeout(() => {
      void this.endGiveaway(giveawayId);
    }, timeLeft);

    this.giveawayTimers.set(giveawayId, timer);
  }

  async endGiveaway(giveawayId: string, providedChannel?: TextChannel): Promise<void> {
    await this.waitUntilReady();

    const giveaway = this.activeGiveaways.get(giveawayId);
    if (!giveaway || giveaway.ended) return;

    giveaway.ended = true;
    await this.markGiveawayEnded(giveawayId);

    const participants = Array.from(giveaway.participants);
    const winners: string[] = [];

    const channel = providedChannel ?? await this.getChannel(giveaway.channelId);

    if (participants.length === 0) {
      if (channel) {
        const embed = new EmbedBuilder()
          .setColor('#FF3333')
          .setTitle('🎉 GIVEAWAY BEENDET')
          .setDescription(`**Preis:** ${giveaway.prize}\n\n❌ Keine Teilnehmer!`)
          .setFooter({
            text: `Giveaway ID: ${giveaway.id}`
          })
          .setTimestamp();

        try {
          const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);
          if (message) {
            await message.edit({
              embeds: [embed],
              components: []
            });
          }
        } catch (error) {
          console.error('Fehler beim Beenden des Giveaways:', error);
        }
      }

      this.cleanupGiveaway(giveawayId);
      return;
    }

    const winnerCount = Math.min(giveaway.winners, participants.length);
    for (let i = 0; i < winnerCount; i++) {
      const randomIndex = Math.floor(Math.random() * participants.length);
      winners.push(participants[randomIndex]);
      participants.splice(randomIndex, 1);
    }

    const winnerMentions = winners.map(id => `<@${id}>`).join(', ');
    const embed = new EmbedBuilder()
      .setColor('#00FF00')
      .setTitle('🎉 GIVEAWAY BEENDET')
      .setDescription(`**Preis:** ${giveaway.prize}\n\n**Gewinner:** ${winnerMentions}\n\nHerzlichen Glückwunsch! 🎊`)
      .setFooter({
        text: `Giveaway ID: ${giveaway.id} • ${giveaway.participants.size} Teilnehmer`
      })
      .setTimestamp();

    if (channel) {
      try {
        const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);
        if (message) {
          await message.edit({
            embeds: [embed],
            components: []
          });
        }

        await channel.send({
          content: `🎉 **Giveaway beendet!**\n\n${winnerMentions} - Ihr habt **${giveaway.prize}** gewonnen!`,
          embeds: [embed]
        });
      } catch (error) {
        console.error('Fehler beim Benachrichtigen der Giveaway-Gewinner:', error);
      }
    }

    this.cleanupGiveaway(giveawayId);
  }

  getGiveaway(giveawayId: string): GiveawayData | undefined {
    return this.activeGiveaways.get(giveawayId);
  }

  getAllGiveaways(): GiveawayData[] {
    return Array.from(this.activeGiveaways.values());
  }

  public setChannelGetter(getter: (channelId: string) => Promise<TextChannel | null>): void {
    this.getChannel = getter;
  }

  private cleanupGiveaway(giveawayId: string): void {
    this.activeGiveaways.delete(giveawayId);
    const timer = this.giveawayTimers.get(giveawayId);
    if (timer) {
      clearTimeout(timer);
      this.giveawayTimers.delete(giveawayId);
    }
  }

  private async saveGiveawayToDatabase(giveaway: GiveawayData): Promise<void> {
    let conn;
    try {
      conn = await pool.getConnection();
      await conn.query(
        `
          INSERT INTO giveaways (id, channelId, messageId, prize, winners, endTime, createdAt, createdBy, ended)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            channelId = VALUES(channelId),
            messageId = VALUES(messageId),
            prize = VALUES(prize),
            winners = VALUES(winners),
            endTime = VALUES(endTime),
            createdAt = VALUES(createdAt),
            createdBy = VALUES(createdBy),
            ended = VALUES(ended)
        `,
        [
          giveaway.id,
          giveaway.channelId,
          giveaway.messageId,
          giveaway.prize,
          giveaway.winners,
          this.toSqlDate(giveaway.endTime),
          this.toSqlDate(giveaway.createdAt),
          giveaway.createdBy,
          giveaway.ended ? 1 : 0
        ]
      );
    } catch (error) {
      console.error('Fehler beim Speichern des Giveaways in der Datenbank:', error);
    } finally {
      if (conn) conn.release();
    }
  }

  private async addParticipantToDatabase(giveawayId: string, userId: string): Promise<void> {
    let conn;
    try {
      conn = await pool.getConnection();
      await conn.query(
        `
          INSERT IGNORE INTO giveaway_participants (giveawayId, userId)
          VALUES (?, ?)
        `,
        [giveawayId, userId]
      );
    } catch (error) {
      console.error('Fehler beim Hinzufügen eines Giveaway-Teilnehmers:', error);
    } finally {
      if (conn) conn.release();
    }
  }

  private async removeParticipantFromDatabase(giveawayId: string, userId: string): Promise<void> {
    let conn;
    try {
      conn = await pool.getConnection();
      await conn.query(
        `
          DELETE FROM giveaway_participants
          WHERE giveawayId = ? AND userId = ?
        `,
        [giveawayId, userId]
      );
    } catch (error) {
      console.error('Fehler beim Entfernen eines Giveaway-Teilnehmers:', error);
    } finally {
      if (conn) conn.release();
    }
  }

  private async markGiveawayEnded(giveawayId: string): Promise<void> {
    let conn;
    try {
      conn = await pool.getConnection();
      await conn.query(
        `
          UPDATE giveaways
          SET ended = 1
          WHERE id = ?
        `,
        [giveawayId]
      );
    } catch (error) {
      console.error('Fehler beim Aktualisieren des Giveaway-Status:', error);
    } finally {
      if (conn) conn.release();
    }
  }

  private toSqlDate(date: Date): string {
    return date.toISOString().slice(0, 19).replace('T', ' ');
  }
}
