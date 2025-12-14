import { ChatInputCommandInteraction, PermissionFlagsBits, TextChannel } from 'discord.js';

export async function handleClearCommand(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!interaction.guild || !interaction.member) {
    await interaction.reply({
      content: '❌ Dieser Command kann nur auf einem Server verwendet werden!',
      ephemeral: true
    });
    return;
  }

  // Prüfe Berechtigung
  if (!(interaction.member.permissions as any)?.has(PermissionFlagsBits.ManageMessages)) {
    await interaction.reply({
      content: '❌ Du hast keine Berechtigung, diesen Command zu verwenden! Du brauchst die "Nachrichten verwalten" Berechtigung.',
      ephemeral: true
    });
    return;
  }

  const amount = interaction.options.getInteger('anzahl', true);

  if (amount < 1 || amount > 100) {
    await interaction.reply({
      content: '❌ Die Anzahl muss zwischen 1 und 100 liegen!',
      ephemeral: true
    });
    return;
  }

  const channel = interaction.channel as TextChannel;
  if (!channel) {
    await interaction.reply({
      content: '❌ Fehler beim Abrufen des Channels!',
      ephemeral: true
    });
    return;
  }

  try {
    // Lösche Nachrichten
    const messages = await channel.bulkDelete(amount, true);
    
    await interaction.reply({
      content: `✅ ${messages.size} Nachricht(en) wurden gelöscht!`,
      ephemeral: true
    });

    // Lösche die Bestätigungsnachricht nach 5 Sekunden
    setTimeout(async () => {
      try {
        await interaction.deleteReply();
      } catch (error) {
        // Ignoriere Fehler beim Löschen
      }
    }, 5000);
  } catch (error: any) {
    console.error('Fehler beim Löschen von Nachrichten:', error);
    
    if (error.code === 50034) {
      await interaction.reply({
        content: '❌ Nachrichten, die älter als 14 Tage sind, können nicht gelöscht werden!',
        ephemeral: true
      });
    } else {
      await interaction.reply({
        content: '❌ Fehler beim Löschen der Nachrichten!',
        ephemeral: true
      });
    }
  }
}

