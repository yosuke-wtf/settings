import { ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder, GuildMember } from 'discord.js';

export async function handleBanCommand(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guild || !interaction.member) {
    await interaction.reply({
      content: '❌ Dieser Command kann nur auf einem Server verwendet werden!',
      ephemeral: true
    });
    return;
  }

  // Prüfe Berechtigung
  if (!(interaction.member.permissions as any)?.has(PermissionFlagsBits.BanMembers)) {
    await interaction.reply({
      content: '❌ Du hast keine Berechtigung, diesen Command zu verwenden! Du brauchst die "Mitglieder bannen" Berechtigung.',
      ephemeral: true
    });
    return;
  }

  const user = interaction.options.getUser('user', true);
  const reason = interaction.options.getString('grund') || 'Kein Grund angegeben';
  const days = interaction.options.getInteger('tage') || 0;

  if (days < 0 || days > 7) {
    await interaction.reply({
      content: '❌ Die Anzahl der Tage muss zwischen 0 und 7 liegen!',
      ephemeral: true
    });
    return;
  }

  try {
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    
    // Prüfe ob User gebannt werden kann
    if (member) {
      if (member.roles.highest.position >= (interaction.member as GuildMember).roles.highest.position) {
        await interaction.reply({
          content: '❌ Du kannst diesen User nicht bannen, da er eine höhere oder gleiche Rolle hat!',
          ephemeral: true
        });
        return;
      }

      if (!member.bannable) {
        await interaction.reply({
          content: '❌ Dieser User kann nicht gebannt werden!',
          ephemeral: true
        });
        return;
      }
    }

    // Sende DM an User
    try {
      const embed = new EmbedBuilder()
        .setColor(0xFF3333)
        .setTitle('🚫 Du wurdest gebannt')
        .setDescription(`Du wurdest von ${interaction.guild.name} gebannt.`)
        .addFields(
          {
            name: '📄 Grund',
            value: reason,
            inline: false
          },
          {
            name: '👤 Gebannt von',
            value: `${interaction.user.tag}`,
            inline: false
          },
          {
            name: '🏠 Server',
            value: interaction.guild.name,
            inline: false
          }
        )
        .setTimestamp()
        .setFooter({ text: 'Fast Settings Bot' });

      await user.send({ embeds: [embed] });
    } catch (dmError) {
      // User hat DMs deaktiviert - ignorieren
    }

    // Banne User
    await interaction.guild.members.ban(user, {
      reason: `${reason} | Gebannt von: ${interaction.user.tag}`,
      deleteMessageDays: days
    });

    await interaction.reply({
      content: `✅ ${user.tag} wurde erfolgreich gebannt!`,
      ephemeral: false
    });
  } catch (error: any) {
    console.error('Fehler beim Bannen:', error);
    await interaction.reply({
      content: '❌ Fehler beim Bannen des Users!',
      ephemeral: true
    });
  }
}

