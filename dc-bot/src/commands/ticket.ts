import { 
  ActionRowBuilder, 
  StringSelectMenuBuilder, 
  StringSelectMenuOptionBuilder,
  EmbedBuilder
} from 'discord.js';
import { TicketCategory } from '../types';
import { TICKET_CATEGORIES } from '../config/constants';

export function createTicketSelectMenu(): ActionRowBuilder<StringSelectMenuBuilder> {
  return new ActionRowBuilder<StringSelectMenuBuilder>()
    .addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('ticket_create')
        .setPlaceholder('Wähle eine Ticket-Kategorie...')
        .addOptions(
          new StringSelectMenuOptionBuilder()
            .setLabel(TICKET_CATEGORIES[TicketCategory.SHOP].label)
            .setDescription(TICKET_CATEGORIES[TicketCategory.SHOP].description)
            .setValue(TicketCategory.SHOP)
            .setEmoji(TICKET_CATEGORIES[TicketCategory.SHOP].emoji),
          new StringSelectMenuOptionBuilder()
            .setLabel(TICKET_CATEGORIES[TicketCategory.SUPPORT].label)
            .setDescription(TICKET_CATEGORIES[TicketCategory.SUPPORT].description)
            .setValue(TicketCategory.SUPPORT)
            .setEmoji(TICKET_CATEGORIES[TicketCategory.SUPPORT].emoji),
          new StringSelectMenuOptionBuilder()
            .setLabel(TICKET_CATEGORIES[TicketCategory.PARTNER].label)
            .setDescription(TICKET_CATEGORIES[TicketCategory.PARTNER].description)
            .setValue(TicketCategory.PARTNER)
            .setEmoji(TICKET_CATEGORIES[TicketCategory.PARTNER].emoji)
        )
    );
}

export async function handleTicketCommand(interaction: any): Promise<void> {
  const selectMenu = createTicketSelectMenu();

  const embed = new EmbedBuilder()
    .setColor(0x5865F2) // Discord Blau
    .setTitle('🎫 Ticket-System')
    .setDescription('Erstelle ein Ticket, um mit unserem Team in Kontakt zu treten!\n\nWähle einfach eine Kategorie aus dem Menü unten aus.')
    .addFields(
      {
        name: `${TICKET_CATEGORIES[TicketCategory.SHOP].emoji} ${TICKET_CATEGORIES[TicketCategory.SHOP].label}`,
        value: TICKET_CATEGORIES[TicketCategory.SHOP].description,
        inline: true
      },
      {
        name: `${TICKET_CATEGORIES[TicketCategory.SUPPORT].emoji} ${TICKET_CATEGORIES[TicketCategory.SUPPORT].label}`,
        value: TICKET_CATEGORIES[TicketCategory.SUPPORT].description,
        inline: true
      },
      {
        name: `${TICKET_CATEGORIES[TicketCategory.PARTNER].emoji} ${TICKET_CATEGORIES[TicketCategory.PARTNER].label}`,
        value: TICKET_CATEGORIES[TicketCategory.PARTNER].description,
        inline: true
      }
    )
    .setFooter({ text: 'Fast Settings Ticket System' })
    .setTimestamp();

  await interaction.reply({
    embeds: [embed],
    components: [selectMenu],
    ephemeral: false
  });
}

