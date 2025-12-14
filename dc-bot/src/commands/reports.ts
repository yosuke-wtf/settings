import { 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle,
  Interaction
} from 'discord.js';
import axios from 'axios';
import { hasTeamRole } from '../utils/permissions';

const API_URL = process.env.API_URL || 'http://localhost:3001';
const LOG_SECRET = process.env.LOG_SECRET || process.env.BOT_SECRET || '';

interface Report {
  id: string;
  itemId: string | null;
  itemName: string | null;
  reportType: string;
  description: string;
  status: string;
  reportedBy: string;
  createdAt: string;
  resolvedAt: string | null;
}

function getReportTypeLabel(reportType: string): string {
  switch (reportType) {
    case 'expired_link':
      return 'Abgelaufener Link';
    case 'broken_link':
      return 'Defekter Link';
    case 'wrong_content':
      return 'Falscher Inhalt';
    default:
      return 'Sonstiges';
  }
}

function getStatusColor(status: string): number {
  switch (status) {
    case 'resolved':
      return 0x00FF00; // Grün
    case 'rejected':
      return 0xFF3333; // Rot
    default:
      return 0xFFA500; // Orange
  }
}

function getStatusEmoji(status: string): string {
  switch (status) {
    case 'resolved':
      return '✅';
    case 'rejected':
      return '❌';
    default:
      return '⏳';
  }
}

export async function handleReportsCommand(interaction: Interaction): Promise<void> {
  if (!interaction.isChatInputCommand()) return;

  // Prüfe Team-Rolle
  if (!hasTeamRole(interaction.member as any)) {
    await interaction.reply({
      content: '❌ Du hast keine Berechtigung, diesen Command zu verwenden! Du benötigst eine Team-Rolle (Owner, Admin, Supporter, Manager).',
      ephemeral: true
    });
    return;
  }

  await interaction.deferReply({ ephemeral: true });

  try {
    // Hole Reports vom Panel API über Bot-Endpoint
    const response = await axios.get(`${API_URL}/api/reports/bot`, {
      headers: {
        'X-Bot-Secret': LOG_SECRET
      },
      timeout: 10000
    });

    const reports: Report[] = response.data || [];

    if (reports.length === 0) {
      await interaction.editReply({
        content: '✅ Es gibt aktuell keine Reports/Tickets.'
      });
      return;
    }

    // Sortiere Reports: Pending zuerst, dann nach Datum
    const sortedReports = reports.sort((a, b) => {
      if (a.status === 'pending' && b.status !== 'pending') return -1;
      if (a.status !== 'pending' && b.status === 'pending') return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    // Zeige die ersten 10 Reports
    const reportsToShow = sortedReports.slice(0, 10);
    const embeds: EmbedBuilder[] = [];

    for (const report of reportsToShow) {
      const date = new Date(report.createdAt);
      const formattedDate = date.toLocaleDateString('de-DE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const embed = new EmbedBuilder()
        .setColor(getStatusColor(report.status))
        .setTitle(`${getStatusEmoji(report.status)} Report #${report.id}`)
        .addFields(
          {
            name: '📋 Typ',
            value: getReportTypeLabel(report.reportType),
            inline: true
          },
          {
            name: '📊 Status',
            value: report.status === 'pending' ? 'Ausstehend' : report.status === 'resolved' ? 'Gelöst' : 'Abgelehnt',
            inline: true
          },
          {
            name: '📅 Erstellt',
            value: formattedDate,
            inline: true
          }
        )
        .setFooter({ text: `Report ID: ${report.id}` })
        .setTimestamp(new Date(report.createdAt));

      if (report.itemName) {
        embed.addFields({
          name: '📦 Item',
          value: `${report.itemName}${report.itemId ? ` (ID: ${report.itemId})` : ''}`,
          inline: false
        });
      }

      embed.addFields({
        name: '📝 Beschreibung',
        value: report.description.length > 1024 
          ? report.description.substring(0, 1021) + '...' 
          : report.description,
        inline: false
      });

      if (report.reportedBy) {
        embed.addFields({
          name: '👤 Gemeldet von',
          value: `<@${report.reportedBy}>`,
          inline: true
        });
      }

      if (report.resolvedAt) {
        const resolvedDate = new Date(report.resolvedAt);
        embed.addFields({
          name: '✅ Gelöst am',
          value: resolvedDate.toLocaleDateString('de-DE', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }),
          inline: true
        });
      }

      embeds.push(embed);
    }

    // Erstelle Buttons für Navigation (falls mehr als 10 Reports)
    const components: ActionRowBuilder<ButtonBuilder>[] = [];
    
    if (reports.length > 10) {
      const row = new ActionRowBuilder<ButtonBuilder>()
        .addComponents(
          new ButtonBuilder()
            .setCustomId('reports_refresh')
            .setLabel('Aktualisieren')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🔄')
        );
      components.push(row);
    }

    await interaction.editReply({
      content: `📋 **Reports/Tickets Übersicht**\n\nEs gibt insgesamt **${reports.length}** Reports. Hier sind die ersten ${reportsToShow.length}:`,
      embeds: embeds,
      components: components.length > 0 ? components : undefined
    });

  } catch (error: any) {
    console.error('Fehler beim Abrufen der Reports:', error);
    
    let errorMessage = '❌ Fehler beim Abrufen der Reports.';
    
    if (error.response?.status === 401) {
      errorMessage = '❌ Authentifizierungsfehler. Bitte kontaktiere einen Administrator.';
    } else if (error.response?.status === 403) {
      errorMessage = '❌ Keine Berechtigung. Du benötigst eine Team-Rolle.';
    } else if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
      errorMessage = '❌ Verbindungsfehler. Die API ist möglicherweise nicht erreichbar.';
    }

    await interaction.editReply({
      content: errorMessage
    });
  }
}

