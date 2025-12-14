import { Client, ActivityType } from 'discord.js';
import { TicketSystem } from '../systems/ticket';

export async function registerCommands(client: Client): Promise<void> {
  const guildId = process.env.DISCORD_GUILD_ID;
  if (!guildId) {
    console.warn('⚠️ DISCORD_GUILD_ID nicht gesetzt - Commands werden global registriert');
  }

  // Commands registrieren
  const commands = [
    {
      name: 'ticket',
      description: 'Erstelle ein neues Ticket'
    },
    {
      name: 'verify',
      description: 'Zeige die Verifizierungs-Informationen'
    },
    {
      name: 'giveaway',
      description: 'Giveaway-System',
      options: [
        {
          name: 'create',
          description: 'Erstelle ein neues Giveaway',
          type: 1, // SUB_COMMAND
          options: [
            {
              name: 'preis',
              description: 'Der Preis des Giveaways',
              type: 3, // STRING
              required: true
            },
            {
              name: 'dauer',
              description: 'Dauer in Minuten',
              type: 4, // INTEGER
              required: true
            },
            {
              name: 'gewinner',
              description: 'Anzahl der Gewinner',
              type: 4, // INTEGER
              required: true
            }
          ]
        },
        {
          name: 'end',
          description: 'Beende ein Giveaway vorzeitig',
          type: 1, // SUB_COMMAND
          options: [
            {
              name: 'id',
              description: 'Die ID des Giveaways',
              type: 3, // STRING
              required: true
            }
          ]
        },
        {
          name: 'list',
          description: 'Zeige alle aktiven Giveaways',
          type: 1 // SUB_COMMAND
        }
      ]
    },
    {
      name: 'clear',
      description: 'Lösche Nachrichten im Channel',
      options: [
        {
          name: 'anzahl',
          description: 'Anzahl der zu löschenden Nachrichten (1-100)',
          type: 4, // INTEGER
          required: true
        }
      ]
    },
    {
      name: 'ban',
      description: 'Banne einen User vom Server',
      options: [
        {
          name: 'user',
          description: 'Der zu bannende User',
          type: 6, // USER
          required: true
        },
        {
          name: 'grund',
          description: 'Grund für den Ban',
          type: 3, // STRING
          required: false
        },
        {
          name: 'tage',
          description: 'Anzahl der Tage, deren Nachrichten gelöscht werden sollen (0-7)',
          type: 4, // INTEGER
          required: false
        }
      ]
    },
    {
      name: 'blacklist',
      description: 'Blacklist-Verwaltung',
      options: [
        {
          name: 'add',
          description: 'Füge einen User zur Blacklist hinzu',
          type: 1, // SUB_COMMAND
          options: [
            {
              name: 'user',
              description: 'Der zur Blacklist hinzuzufügende User',
              type: 6, // USER
              required: true
            },
            {
              name: 'grund',
              description: 'Grund für die Blacklist',
              type: 3, // STRING
              required: false
            }
          ]
        },
        {
          name: 'remove',
          description: 'Entferne einen User von der Blacklist',
          type: 1, // SUB_COMMAND
          options: [
            {
              name: 'user',
              description: 'Der von der Blacklist zu entfernende User',
              type: 6, // USER
              required: true
            }
          ]
        }
      ]
    },
    {
      name: 'post',
      description: 'Erstelle ein neues Item für Fast Settings',
      options: [
        {
          name: 'typ',
          description: 'Typ (Headshot/Bodyshot/Programme/Booster/Other/Userleaks)',
          type: 3, // STRING
          required: true,
          choices: [
            { name: 'Headshot', value: 'headshot' },
            { name: 'Bodyshot', value: 'bodyshot' },
            { name: 'Programme', value: 'programme' },
            { name: 'Booster', value: 'booster' },
            { name: 'Other', value: 'other' },
            { name: 'Userleaks', value: 'userleaks' }
          ]
        },
        {
          name: 'name',
          description: 'Name des Items',
          type: 3, // STRING
          required: true
        },
        {
          name: 'beschreibung',
          description: 'Beschreibung des Items',
          type: 3, // STRING
          required: true
        },
        {
          name: 'kategorie',
          description: 'Kategorie',
          type: 3, // STRING
          required: true,
          choices: [
            { name: 'NVES', value: 'nves' },
            { name: 'Mods', value: 'mods' },
            { name: 'Soundpacks', value: 'soundpacks' },
            { name: 'Citizen', value: 'citizen' },
            { name: 'Reshade', value: 'reshade' },
            { name: 'Programme', value: 'programme' },
            { name: 'Booster', value: 'booster' },
            { name: 'Other', value: 'other' },
            { name: 'Userleaks', value: 'userleaks' }
          ]
        },
        {
          name: 'unterkategorie',
          description: 'Unterkategorie',
          type: 3, // STRING
          required: true,
          choices: [
            { name: 'Alle', value: 'Alle' },
            { name: 'Neu Hinzugefügt', value: 'Neu Hinzugefügt' },
            { name: 'Pruda', value: 'Pruda' },
            { name: 'Final', value: 'Final' },
            { name: 'Special', value: 'Special' },
            { name: 'Straze', value: 'Straze' }
          ]
        },
        {
          name: 'preview',
          description: 'Preview-Bild (Drag & Drop)',
          type: 11, // ATTACHMENT
          required: false
        },
        {
          name: 'preview_url',
          description: 'Preview-URL (Bild oder YouTube-Link) - optional wenn Preview-Bild verwendet wird',
          type: 3, // STRING
          required: false
        },
        {
          name: 'download_link',
          description: 'Download-Link (optional, wenn Dateien per Drag & Drop hinzugefügt werden)',
          type: 3, // STRING
          required: false
        },
        {
          name: 'datei1',
          description: 'Datei 1 (Drag & Drop)',
          type: 11, // ATTACHMENT
          required: false
        },
        {
          name: 'datei2',
          description: 'Datei 2 (Drag & Drop)',
          type: 11, // ATTACHMENT
          required: false
        },
        {
          name: 'datei3',
          description: 'Datei 3 (Drag & Drop)',
          type: 11, // ATTACHMENT
          required: false
        },
        {
          name: 'datei4',
          description: 'Datei 4 (Drag & Drop)',
          type: 11, // ATTACHMENT
          required: false
        },
        {
          name: 'datei5',
          description: 'Datei 5 (Drag & Drop)',
          type: 11, // ATTACHMENT
          required: false
        }
      ]
    },
    {
      name: 'reports',
      description: 'Zeige alle Reports/Tickets (nur für Team-Rollen)'
    },
  ];

  try {
    if (guildId) {
      for (const command of commands) {
        await client.application?.commands.create(command, guildId);
      }
    } else {
      for (const command of commands) {
        await client.application?.commands.create(command);
      }
    }
    console.log('✅ Slash Commands registriert');
  } catch (error) {
    console.error('Fehler beim Registrieren der Commands:', error);
  }
}

export function updateTicketActivity(client: Client, ticketSystem: TicketSystem): void {
  const ticketCount = ticketSystem.getActiveTickets().size;
  const activityText = ticketCount === 1 ? '1 offenes Ticket' : `${ticketCount} offene Tickets`;
  
  client.user?.setActivity(activityText, {
    type: ActivityType.Watching
  });
}

export function handleReady(client: Client, ticketSystem: TicketSystem): void {
  console.log(`✅ Bot ist online als ${client.user?.tag}`);
  registerCommands(client);
  
  // Setze initiale Activity
  updateTicketActivity(client, ticketSystem);
  
  // Aktualisiere Activity alle 30 Sekunden
  setInterval(() => {
    updateTicketActivity(client, ticketSystem);
  }, 30000);
}

