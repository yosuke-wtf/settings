import { 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle,
  TextChannel 
} from 'discord.js';
import { GiveawaySystem } from '../systems/giveaway';

export async function handleGiveawayCreateCommand(
  interaction: any,
  giveawaySystem: GiveawaySystem
): Promise<void> {
  await giveawaySystem.waitUntilReady();

  const prize = interaction.options.getString('preis', true);
  const duration = interaction.options.getInteger('dauer', true); // in Minuten
  const winners = interaction.options.getInteger('gewinner', true);

  if (duration < 1) {
    return interaction.reply({
      content: '❌ Die Dauer muss mindestens 1 Minute betragen!',
      ephemeral: true
    });
  }

  if (winners < 1) {
    return interaction.reply({
      content: '❌ Es muss mindestens 1 Gewinner geben!',
      ephemeral: true
    });
  }

  const channel = interaction.channel as TextChannel;
  if (!channel) {
    return interaction.reply({
      content: '❌ Channel nicht gefunden!',
      ephemeral: true
    });
  }

  await interaction.deferReply({ ephemeral: true });

  try {
    const giveaway = await giveawaySystem.createGiveaway(
      channel,
      prize,
      duration,
      winners,
      interaction.user.id
    );

    await interaction.editReply({
      content: `✅ Giveaway erstellt!\n\n**Preis:** ${prize}\n**Dauer:** ${duration} Minuten\n**Gewinner:** ${winners}\n**Endet:** <t:${Math.floor(giveaway.endTime.getTime() / 1000)}:R>`
    });
  } catch (error) {
    console.error('Fehler beim Erstellen des Giveaways:', error);
    await interaction.editReply({
      content: '❌ Fehler beim Erstellen des Giveaways!'
    });
  }
}

export async function handleGiveawayEndCommand(
  interaction: any,
  giveawaySystem: GiveawaySystem
): Promise<void> {
  await giveawaySystem.waitUntilReady();

  const giveawayId = interaction.options.getString('id', true);
  const giveaway = giveawaySystem.getGiveaway(giveawayId);

  if (!giveaway) {
    return interaction.reply({
      content: '❌ Giveaway nicht gefunden!',
      ephemeral: true
    });
  }

  if (giveaway.ended) {
    return interaction.reply({
      content: '❌ Dieses Giveaway wurde bereits beendet!',
      ephemeral: true
    });
  }

  await interaction.deferReply({ ephemeral: true });

  try {
    const channel = interaction.channel as TextChannel;
    if (!channel) {
      return interaction.editReply({
        content: '❌ Channel nicht gefunden!'
      });
    }

    await giveawaySystem.endGiveaway(giveawayId, channel);
    await interaction.editReply({
      content: '✅ Giveaway wurde beendet!'
    });
  } catch (error) {
    console.error('Fehler beim Beenden des Giveaways:', error);
    await interaction.editReply({
      content: '❌ Fehler beim Beenden des Giveaways!'
    });
  }
}

export async function handleGiveawayListCommand(
  interaction: any,
  giveawaySystem: GiveawaySystem
): Promise<void> {
  await giveawaySystem.waitUntilReady();

  const giveaways = giveawaySystem.getAllGiveaways();

  if (giveaways.length === 0) {
    return interaction.reply({
      content: '❌ Es gibt aktuell keine aktiven Giveaways!',
      ephemeral: true
    });
  }

  const embed = new EmbedBuilder()
    .setColor('#FF3333')
    .setTitle('🎉 Aktive Giveaways')
    .setDescription(giveaways.map(g => {
      const timeLeft = g.endTime.getTime() - Date.now();
      const hours = Math.floor(timeLeft / (1000 * 60 * 60));
      const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
      
      return `**${g.prize}**\nID: \`${g.id}\`\nTeilnehmer: ${g.participants.size} | Gewinner: ${g.winners}\nEndet in: ${hours}h ${minutes}m`;
    }).join('\n\n'))
    .setTimestamp();

  await interaction.reply({
    embeds: [embed],
    ephemeral: true
  });
}

