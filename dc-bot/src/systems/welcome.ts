import { GuildMember, TextChannel, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { Client } from 'discord.js';

export function calculateAccountAge(createdAt: Date): string {
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - createdAt.getTime());
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays < 30) {
    return `${diffDays} Tage`;
  } else if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return `${months} ${months === 1 ? 'Monat' : 'Monate'}`;
  } else {
    const years = Math.floor(diffDays / 365);
    return `${years} ${years === 1 ? 'Jahr' : 'Jahre'}`;
  }
}

export async function sendWelcomeMessage(member: GuildMember, client: Client) {
  const welcomeChannelId = process.env.WELCOME_CHANNEL_ID;
  if (!welcomeChannelId) {
    console.warn('⚠️ WELCOME_CHANNEL_ID nicht gesetzt');
    return;
  }

  const channel = member.guild.channels.cache.get(welcomeChannelId) as TextChannel;
  if (!channel) {
    console.warn(`⚠️ Willkommens-Channel nicht gefunden: ${welcomeChannelId}`);
    return;
  }

  // Berechne Mitgliedsnummer
  const memberCount = member.guild.memberCount;
  
  // Berechne Account-Alter
  const accountAge = calculateAccountAge(member.user.createdAt);
  
  // Avatar URL
  const avatarURL = member.user.displayAvatarURL({ extension: 'png', size: 256 });

  // Erstelle Embed
  const welcomeEmbed = new EmbedBuilder()
    .setColor(0xFF3333) // Rot
    .setAuthor({
      name: `Willkommen ${member.user.username}!`,
      iconURL: avatarURL
    })
    .setDescription(`🎉 **Herzlich willkommen auf Fast Settings!**\n\nWir freuen uns, dass du da bist!`)
    .addFields(
      {
        name: '🕐 Account erstellt',
        value: `${accountAge}`,
        inline: true
      },
      {
        name: `📄 Mitglied #${memberCount}`,
        value: `Du bist unser neuestes Mitglied!`,
        inline: true
      }
    )
    .setThumbnail(avatarURL)
    .setFooter({
      text: `Fast Settings • ${new Date().toLocaleDateString('de-DE')}, ${new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`,
      iconURL: client.user?.displayAvatarURL()
    })
    .setTimestamp();

  // Buttons
  const buttons = new ActionRowBuilder<ButtonBuilder>()
    .addComponents(
      new ButtonBuilder()
        .setLabel('Panel')
        .setURL(process.env.PANEL_LINK || 'https://example.com')
        .setStyle(ButtonStyle.Link)
        .setEmoji('🌐')
    );

  await channel.send({
    embeds: [welcomeEmbed],
    components: [buttons]
  });
}

