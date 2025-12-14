import { GuildMember, Client, EmbedBuilder } from 'discord.js';
import { sendWelcomeMessage } from '../systems/welcome';
import axios from 'axios';

async function checkBlacklist(userId: string): Promise<{ blacklisted: boolean; reason?: string; entry?: any }> {
  try {
    const apiUrl = process.env.API_URL || 'http://localhost:3001';
    const response = await axios.get(`${apiUrl}/api/blacklist/check/${userId}`, {
      timeout: 5000
    });
    return {
      blacklisted: response.data.blacklisted || false,
      reason: response.data.entry?.reason,
      entry: response.data.entry
    };
  } catch (error: any) {
    // Nur relevante Fehler loggen (nicht ECONNREFUSED, da API möglicherweise nicht läuft)
    if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
      // API-Server ist nicht erreichbar - stille Fehlerbehandlung
      // Bei Fehler erlauben wir den Join (Fail-Open)
      return { blacklisted: false };
    }
    
    // Andere Fehler (z.B. 404, 500) kurz loggen
    if (error.response) {
      console.error(`Fehler bei Blacklist-Prüfung (Status ${error.response.status}):`, error.response.data?.error || error.message);
    } else {
      console.error(`Fehler bei Blacklist-Prüfung:`, error.message || 'Unbekannter Fehler');
    }
    
    // Bei Fehler erlauben wir den Join (Fail-Open)
    return { blacklisted: false };
  }
}

async function sendBlacklistDM(user: any, reason: string | null, client: Client): Promise<void> {
  try {
    const embed = new EmbedBuilder()
      .setColor(0xFF3333)
      .setTitle('🚫 Du wurdest geblacklistet')
      .setDescription('Du wurdest vom Bot-System geblacklistet und kannst nicht mehr auf den Server zugreifen.')
      .addFields(
        {
          name: '📄 Grund',
          value: reason || 'Kein Grund angegeben',
          inline: false
        }
      )
      .setTimestamp()
      .setFooter({ text: 'Fast Settings Bot' });

    await user.send({ embeds: [embed] });
  } catch (error) {
    // User hat DMs deaktiviert oder andere Fehler
    console.error(`Fehler beim Senden der Blacklist-DM an ${user.username}:`, error);
  }
}

export async function handleGuildMemberAdd(member: GuildMember, client: Client): Promise<void> {
  // Prüfe Blacklist
  const blacklistCheck = await checkBlacklist(member.user.id);
  
  if (blacklistCheck.blacklisted) {
    try {
      // Sende DM mit Embed
      await sendBlacklistDM(member.user, blacklistCheck.reason || null, client);
      
      // Versuche zuerst zu bannen, falls das fehlschlägt, kicken
      try {
        await member.ban({ reason: `Blacklisted: ${blacklistCheck.reason || 'Kein Grund angegeben'}` });
        console.log(`🚫 User ${member.user.username} (${member.user.id}) wurde vom Server gebannt (Blacklist)`);
      } catch (banError) {
        // Falls Ban fehlschlägt (z.B. keine Berechtigung), versuche zu kicken
        await member.kick(`Blacklisted: ${blacklistCheck.reason || 'Kein Grund angegeben'}`);
        console.log(`🚫 User ${member.user.username} (${member.user.id}) wurde vom Server entfernt (Blacklist)`);
      }
    } catch (error) {
      console.error(`Fehler beim Entfernen von ${member.user.username} vom Server:`, error);
    }
    return;
  }

  // Wenn nicht auf Blacklist, sende Willkommensnachricht
  sendWelcomeMessage(member, client).catch(error => {
    console.error('Fehler beim Senden der Willkommensnachricht:', error);
  });
}

