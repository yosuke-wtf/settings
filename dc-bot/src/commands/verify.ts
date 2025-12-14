import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

export function createVerifyEmbed(): EmbedBuilder {
  return new EmbedBuilder()
    .setColor('#FF3333') // Rot
    .setTitle('✅ Verifizierung')
    .setDescription('**Willkommen auf Fast Settings!**\n\nUm vollen Zugriff auf den Server zu erhalten, musst du dich verifizieren.\n\nKlicke auf den Button unten, um zur Verifizierung zu gelangen.')
    .addFields(
      {
        name: '📋 Was passiert bei der Verifizierung?',
        value: '• Du erhältst Zugriff auf alle Channels\n• Du kannst an Events teilnehmen\n• Du bekommst alle wichtigen Updates\n• Sobald der Server Getermed wird, kommst du immer auf den neusten Discord',
        inline: false
      },
      {
        name: '⏱️ Wie lange dauert es?',
        value: 'Die Verifizierung dauert nur wenige Sekunden!',
        inline: false
      }
    )
    .setFooter({
      text: 'Fast Settings • Verifizierung'
    })
    .setTimestamp();
}

export function createVerifyButton(): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>()
    .addComponents(
      new ButtonBuilder()
        .setLabel('Jetzt verifizieren')
        .setURL(process.env.VERIFY_LINK || 'https://example.com/verify')
        .setStyle(ButtonStyle.Link)
        .setEmoji('✅')
    );
}

export async function handleVerifyCommand(interaction: any): Promise<void> {
  const embed = createVerifyEmbed();
  const button = createVerifyButton();

  // Öffentlich senden (nicht ephemeral), damit alle das Embed sehen können
  await interaction.reply({
    embeds: [embed],
    components: [button]
  });
}

