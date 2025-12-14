import { GuildMember, Client, EmbedBuilder, TextChannel, PartialGuildMember } from 'discord.js';

export async function handleGuildMemberUpdate(oldMember: GuildMember | PartialGuildMember, newMember: GuildMember, client: Client): Promise<void> {
  // Prüfe auf Booster-Status
  if (!oldMember.premiumSince && newMember.premiumSince) {
    // User hat gerade den Server geboostet
    await handleBooster(newMember, client);
  }

  // Prüfe auf Guild Tag (Display Name hat sich geändert und enthält Server-Tag)
  const oldDisplayName = oldMember.displayName || oldMember.user?.username || '';
  if (oldDisplayName !== newMember.displayName && newMember.guild.name) {
    const guildTag = newMember.guild.name;
    // Prüfe ob der Display Name den Guild Tag enthält
    if (newMember.displayName.includes(guildTag)) {
      await handleGuildTag(newMember, client);
    }
  }
}

async function handleBooster(member: GuildMember, client: Client): Promise<void> {
  try {
    const channelId = process.env.BOOSTER_CHANNEL_ID || process.env.GENERAL_LOGS_CHANNEL_ID;
    if (!channelId) return;

    const channel = await client.channels.fetch(channelId) as TextChannel | null;
    if (!channel) return;

    const embed = new EmbedBuilder()
      .setColor(0xFF73FA) // Discord Nitro Pink
      .setTitle('✨ Server Boost!')
      .setDescription(`${member.user} hat den Server geboostet! 🎉`)
      .setThumbnail(member.user.displayAvatarURL())
      .addFields(
        {
          name: '👤 Booster',
          value: `${member.user.tag}`,
          inline: true
        },
        {
          name: '🏠 Server',
          value: member.guild.name,
          inline: true
        }
      )
      .setTimestamp()
      .setFooter({ text: 'Fast Settings Bot' });

    await channel.send({ embeds: [embed] });
  } catch (error) {
    console.error('Fehler beim Senden der Booster-Nachricht:', error);
  }
}

async function handleGuildTag(member: GuildMember, client: Client): Promise<void> {
  try {
    const channelId = process.env.GUILD_TAG_CHANNEL_ID || process.env.GENERAL_LOGS_CHANNEL_ID;
    if (!channelId) return;

    const channel = await client.channels.fetch(channelId) as TextChannel | null;
    if (!channel) return;

    const embed = new EmbedBuilder()
      .setColor(0x5865F2) // Discord Blau
      .setTitle('🏷️ Guild Tag verwendet')
      .setDescription(`${member.user} hat den Guild Tag "${member.guild.name}" in seinem Namen verwendet!`)
      .setThumbnail(member.user.displayAvatarURL())
      .addFields(
        {
          name: '👤 User',
          value: `${member.user.tag}`,
          inline: true
        },
        {
          name: '📛 Display Name',
          value: member.displayName,
          inline: true
        },
        {
          name: '🏠 Server',
          value: member.guild.name,
          inline: true
        }
      )
      .setTimestamp()
      .setFooter({ text: 'Fast Settings Bot' });

    await channel.send({ embeds: [embed] });
  } catch (error) {
    console.error('Fehler beim Senden der Guild Tag-Nachricht:', error);
  }
}

