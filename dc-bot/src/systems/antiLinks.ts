import { GuildMember, TextChannel, EmbedBuilder } from 'discord.js';
import { logger } from '../utils/logger';

export class AntiLinksSystem {
  private enabled: boolean = true;
  private timeoutDuration: number = 60 * 60 * 1000; // 1 Stunde in Millisekunden
  private exemptRoleIds: string[] = [];
  private exemptChannelIds: string[] = [];

  /**
   * Erkennt Discord-Links in einem Text
   */
  private containsLink(text: string): boolean {
    // Regex für Discord-Links - erkennt verschiedene Formate:
    // - discord.gg/...
    // - https://discord.gg/...
    // - https://discord.com/...
    // - https://discord/... (ohne .gg)
    // - .gg/... (nur der Teil)
    const discordLinkRegex = /(https?:\/\/(?:www\.)?discord(?:\.(?:gg|com|app))?\/[^\s]+|discord\.(?:gg|com|app)\/[^\s]+|\.gg\/[^\s]+)/gi;
    return discordLinkRegex.test(text);
  }

  /**
   * Prüft ob ein User von Anti-Links ausgenommen ist
   */
  private isExempt(member: GuildMember, channelId: string): boolean {
    // Prüfe Channel-Ausnahmen
    if (this.exemptChannelIds.includes(channelId)) {
      return true;
    }

    // Prüfe Rollen-Ausnahmen
    if (member.roles.cache.some(role => this.exemptRoleIds.includes(role.id))) {
      return true;
    }

    // Admins und Moderatoren sind immer ausgenommen
    if (member.permissions.has('ManageMessages') || member.permissions.has('Administrator')) {
      return true;
    }

    return false;
  }

  /**
   * Timeoutet einen User
   */
  async timeoutUser(member: GuildMember, reason: string = 'Link gesendet'): Promise<boolean> {
    try {
      await member.timeout(this.timeoutDuration, reason);
      return true;
    } catch (error) {
      console.error('Fehler beim Timeouten des Users:', error);
      return false;
    }
  }

  /**
   * Prüft eine Nachricht auf Links und timeoutet bei Bedarf
   */
  async checkMessage(message: any): Promise<boolean> {
    // Prüfe ob System aktiviert ist
    if (!this.enabled) return false;

    // Ignoriere Bots
    if (message.author.bot) return false;

    // Prüfe ob es eine Guild-Nachricht ist
    if (!message.guild || !message.member) return false;

    // Prüfe ob User ausgenommen ist
    if (this.isExempt(message.member, message.channel.id)) {
      return false;
    }

    // Prüfe ob Nachricht einen Link enthält
    if (!this.containsLink(message.content)) {
      return false;
    }

    // Lösche die Nachricht
    try {
      await message.delete();
    } catch (error) {
      console.error('Fehler beim Löschen der Nachricht:', error);
    }

    // Timeoute den User
    const timeouted = await this.timeoutUser(
      message.member,
      `Anti-Links: Discord-Link in #${message.channel.name} gesendet`
    );

    if (timeouted) {
      // Logge die Aktion
      try {
        await logger.logGeneral(
          '🔗 Anti-Links System',
          `**User getimeoutet:** <@${message.author.id}> (${message.author.tag})\n**Grund:** Discord-Link gesendet\n**Channel:** <#${message.channel.id}>`,
          '#FF3333',
          [
            {
              name: '👤 User',
              value: `<@${message.author.id}>`,
              inline: true
            },
            {
              name: '📛 Username',
              value: message.author.tag,
              inline: true
            },
            {
              name: '🆔 User ID',
              value: `\`${message.author.id}\``,
              inline: true
            },
            {
              name: '📝 Nachricht',
              value: message.content.substring(0, 500) || '*Keine Nachricht*',
              inline: false
            },
            {
              name: '⏱️ Timeout Dauer',
              value: '1 Stunde',
              inline: true
            }
          ]
        );
      } catch (error) {
        console.error('Fehler beim Loggen der Anti-Links-Aktion:', error);
      }

      // Sende Warnung an User per DM als Embed
      try {
        const dmEmbed = new EmbedBuilder()
          .setColor('#FF3333')
          .setTitle('⚠️ Du wurdest getimeoutet!')
          .setDescription(`Du hast einen Discord-Link in **${message.guild.name}** gesendet, was nicht erlaubt ist.`)
          .addFields(
            {
              name: '⏱️ Timeout-Dauer',
              value: '1 Stunde',
              inline: true
            },
            {
              name: '📝 Grund',
              value: 'Discord-Link gesendet',
              inline: true
            }
          )
          .setFooter({
            text: 'Bitte halte dich an die Regeln!'
          })
          .setTimestamp();

        await message.author.send({
          embeds: [dmEmbed]
        });
      } catch (error) {
        // DM konnte nicht gesendet werden (z.B. User hat DMs deaktiviert)
        console.log('Konnte DM nicht senden:', error);
      }
    }

    return true;
  }

  /**
   * Aktiviert/Deaktiviert das System
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  /**
   * Setzt die Timeout-Dauer (in Millisekunden)
   */
  setTimeoutDuration(duration: number): void {
    this.timeoutDuration = duration;
  }

  /**
   * Fügt eine Rolle zu den Ausnahmen hinzu
   */
  addExemptRole(roleId: string): void {
    if (!this.exemptRoleIds.includes(roleId)) {
      this.exemptRoleIds.push(roleId);
    }
  }

  /**
   * Entfernt eine Rolle aus den Ausnahmen
   */
  removeExemptRole(roleId: string): void {
    this.exemptRoleIds = this.exemptRoleIds.filter(id => id !== roleId);
  }

  /**
   * Fügt einen Channel zu den Ausnahmen hinzu
   */
  addExemptChannel(channelId: string): void {
    if (!this.exemptChannelIds.includes(channelId)) {
      this.exemptChannelIds.push(channelId);
    }
  }

  /**
   * Entfernt einen Channel aus den Ausnahmen
   */
  removeExemptChannel(channelId: string): void {
    this.exemptChannelIds = this.exemptChannelIds.filter(id => id !== channelId);
  }
}

