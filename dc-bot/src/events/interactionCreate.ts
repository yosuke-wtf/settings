import { 
  Interaction, 
  PermissionFlagsBits, 
  TextChannel,
  Client
} from 'discord.js';
import { TicketCategory } from '../types';
import { TicketSystem } from '../systems/ticket';
import { GiveawaySystem } from '../systems/giveaway';
import { handleTicketCommand } from '../commands/ticket';
import { handleVerifyCommand } from '../commands/verify';
import { handleGiveawayCreateCommand, handleGiveawayEndCommand, handleGiveawayListCommand } from '../commands/giveaway';
import { handleClearCommand } from '../commands/clear';
import { handleBanCommand } from '../commands/ban';
import { handleBlacklistAddCommand, handleBlacklistRemoveCommand } from '../commands/blacklist';
import { handlePostCommand } from '../commands/post';
import { handleReportsCommand } from '../commands/reports';
import { hasBotAccessRole } from '../utils/permissions';
import { updateTicketActivity } from './ready';

export function handleInteractionCreate(
  interaction: Interaction,
  ticketSystem: TicketSystem,
  giveawaySystem: GiveawaySystem,
  client: Client
): void {
  // Slash Command Handler
  if (interaction.isChatInputCommand()) {
    // Prüfe Bot Access Rolle für alle Commands
    if (!hasBotAccessRole(interaction.member as any)) {
      interaction.reply({
        content: '❌ Du hast keine Berechtigung, diesen Command zu verwenden! Du brauchst die "Bot Access" Rolle.',
        ephemeral: true
      }).catch(console.error);
      return;
    }

    if (interaction.commandName === 'ticket') {
      handleTicketCommand(interaction).catch(error => {
        console.error('Fehler beim Verarbeiten des Ticket-Commands:', error);
      });
      return;
    }
    
    if (interaction.commandName === 'verify') {
      handleVerifyCommand(interaction).catch(error => {
        console.error('Fehler beim Verarbeiten des Verify-Commands:', error);
      });
      return;
    }

    if (interaction.commandName === 'clear') {
      handleClearCommand(interaction).catch(error => {
        console.error('Fehler beim Verarbeiten des Clear-Commands:', error);
      });
      return;
    }

    if (interaction.commandName === 'ban') {
      handleBanCommand(interaction).catch(error => {
        console.error('Fehler beim Verarbeiten des Ban-Commands:', error);
      });
      return;
    }

    if (interaction.commandName === 'blacklist') {
      const subcommand = interaction.options.getSubcommand();
      
      if (subcommand === 'add') {
        handleBlacklistAddCommand(interaction).catch(error => {
          console.error('Fehler beim Verarbeiten des Blacklist-Add-Commands:', error);
        });
        return;
      }
      
      if (subcommand === 'remove') {
        handleBlacklistRemoveCommand(interaction).catch(error => {
          console.error('Fehler beim Verarbeiten des Blacklist-Remove-Commands:', error);
        });
        return;
      }
    }

    if (interaction.commandName === 'post') {
      // Prüfe Bot Access Rolle für Post-Command
      if (!hasBotAccessRole(interaction.member as any)) {
        interaction.reply({
          content: '❌ Du hast keine Berechtigung, diesen Command zu verwenden! Du brauchst die "Bot Access" Rolle.',
          ephemeral: true
        }).catch(console.error);
        return;
      }
      
      handlePostCommand(interaction).catch(error => {
        console.error('Fehler beim Verarbeiten des Post-Commands:', error);
      });
      return;
    }

    if (interaction.commandName === 'reports') {
      handleReportsCommand(interaction).catch(error => {
        console.error('Fehler beim Verarbeiten des Reports-Commands:', error);
      });
      return;
    }

    if (interaction.commandName === 'giveaway') {
      const subcommand = interaction.options.getSubcommand();
      
      if (subcommand === 'create') {
        handleGiveawayCreateCommand(interaction, giveawaySystem).catch(error => {
          console.error('Fehler beim Erstellen des Giveaways:', error);
        });
        return;
      }
      
      if (subcommand === 'end') {
        handleGiveawayEndCommand(interaction, giveawaySystem).catch(error => {
          console.error('Fehler beim Beenden des Giveaways:', error);
        });
        return;
      }
      
      if (subcommand === 'list') {
        handleGiveawayListCommand(interaction, giveawaySystem).catch(error => {
          console.error('Fehler beim Auflisten der Giveaways:', error);
        });
        return;
      }
    }
    return;
  }

  // Giveaway Join/Leave Buttons
  if (interaction.isButton() && interaction.customId.startsWith('giveaway_join_')) {
    handleGiveawayJoin(interaction, giveawaySystem).catch(error => {
      console.error('Fehler beim Beitreten zum Giveaway:', error);
    });
    return;
  }

  // Ticket-Erstellung via Dropdown
  if (interaction.isStringSelectMenu() && interaction.customId === 'ticket_create') {
    handleTicketCreate(interaction, ticketSystem, client).catch(error => {
      console.error('Fehler beim Erstellen des Tickets:', error);
    });
    return;
  }

  // Ticket schließen
  if (interaction.isButton() && interaction.customId === 'ticket_close') {
    handleTicketClose(interaction, ticketSystem, client).catch(error => {
      console.error('Fehler beim Schließen des Tickets:', error);
    });
    return;
  }
}

async function handleTicketCreate(interaction: any, ticketSystem: TicketSystem, client: Client): Promise<void> {
  const category = interaction.values[0] as TicketCategory;
  const username = interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g, '');
  
  const guild = interaction.guild;
  if (!guild) return;

  // Prüfe ob User bereits ein Ticket hat (egal welche Kategorie - nur 1 Ticket erlaubt)
  const existingTicket = ticketSystem.hasAnyActiveTicket(interaction.user.id);

  if (existingTicket) {
    return interaction.reply({
      content: `❌ Du hast bereits ein Ticket offen: <#${existingTicket.channelId}>\n\nDu kannst nur ein Ticket gleichzeitig haben!`,
      ephemeral: true
    });
  }

  // Erstelle Ticket
  const channel = await ticketSystem.createTicket(guild, interaction.user.id, category, username);
  
  if (!channel) {
    return interaction.reply({
      content: '❌ Fehler beim Erstellen des Tickets!',
      ephemeral: true
    });
  }

  // Sende Ticket-Embed
  await ticketSystem.sendTicketEmbed(channel, interaction.user.id);

  // Aktualisiere Activity
  updateTicketActivity(client, ticketSystem);

  await interaction.reply({
    content: `✅ Ticket erstellt: <#${channel.id}>`,
    ephemeral: true
  });
}

async function handleTicketClose(interaction: any, ticketSystem: TicketSystem, client: Client): Promise<void> {
  const ticket = ticketSystem.getTicket(interaction.channelId);
  if (!ticket) {
    return interaction.reply({
      content: '❌ Dies ist kein gültiges Ticket!',
      ephemeral: true
    });
  }

  // Prüfe Berechtigung (nur Ticket-Ersteller oder Admin)
  if (ticket.userId !== interaction.user.id && !interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)) {
    return interaction.reply({
      content: '❌ Du hast keine Berechtigung, dieses Ticket zu schließen!',
      ephemeral: true
    });
  }

  const channel = interaction.channel as TextChannel;

  // Schließe Ticket und erstelle Transcript
  await ticketSystem.closeTicket(channel, interaction.user, client);

  // Aktualisiere Activity
  updateTicketActivity(client, ticketSystem);

  // Lösche Channel nach kurzer Verzögerung
  await interaction.reply({
    content: `🔒 Ticket wird in 5 Sekunden geschlossen...`,
    ephemeral: true
  });

  setTimeout(async () => {
    try {
      await channel.delete();
    } catch (error) {
      console.error('Fehler beim Löschen des Channels:', error);
    }
  }, 5000);
}

async function handleGiveawayJoin(interaction: any, giveawaySystem: GiveawaySystem): Promise<void> {
  const giveawayId = interaction.customId.replace('giveaway_join_', '');
  const joined = await giveawaySystem.joinGiveaway(giveawayId, interaction.user.id);

  if (joined) {
    await interaction.reply({
      content: '✅ Du nimmst jetzt am Giveaway teil! 🎉',
      ephemeral: true
    });
  } else {
    const giveaway = giveawaySystem.getGiveaway(giveawayId);
    if (!giveaway) {
      await interaction.reply({
        content: '❌ Giveaway nicht gefunden!',
        ephemeral: true
      });
      return;
    }

    if (giveaway.ended) {
      await interaction.reply({
        content: '❌ Dieses Giveaway wurde bereits beendet!',
        ephemeral: true
      });
      return;
    }

    if (giveaway.participants.has(interaction.user.id)) {
      await interaction.reply({
        content: '❌ Du nimmst bereits an diesem Giveaway teil!',
        ephemeral: true
      });
      return;
    }

    await interaction.reply({
      content: '❌ Fehler beim Beitreten zum Giveaway!',
      ephemeral: true
    });
  }
}

