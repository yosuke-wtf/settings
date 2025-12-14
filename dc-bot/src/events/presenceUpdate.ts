import { Presence, Client, GuildMember, Role } from 'discord.js';

// Regex für Discord Invite Links
const DISCORD_INVITE_REGEX = /(?:https?:\/\/)?(?:www\.)?(?:discord\.(?:gg|io|me|li)|discordapp\.com\/invite)\/([a-zA-Z0-9-]+)/gi;

export async function handlePresenceUpdate(oldPresence: Presence | null, newPresence: Presence, client: Client): Promise<void> {
  if (!newPresence.member || !newPresence.guild) return;
  if (newPresence.user?.bot) return;

  // Prüfe ob User einen Status hat
  const activities = newPresence.activities;
  if (!activities || activities.length === 0) return;

  // Prüfe alle Activities auf Discord Invites
  for (const activity of activities) {
    if (activity.state || activity.details || activity.name) {
      const statusText = `${activity.state || ''} ${activity.details || ''} ${activity.name || ''}`;
      const hasInvite = DISCORD_INVITE_REGEX.test(statusText);
      
      if (hasInvite) {
        await handleDiscordInviteInStatus(newPresence.member, client);
        break; // Nur einmal die Rolle vergeben
      }
    }
  }
}

async function handleDiscordInviteInStatus(member: GuildMember, client: Client): Promise<void> {
  try {
    const roleId = process.env.DISCORD_INVITE_ROLE_ID;
    if (!roleId) {
      console.warn('⚠️ DISCORD_INVITE_ROLE_ID nicht gesetzt - Rolle kann nicht vergeben werden');
      return;
    }

    const role = await member.guild.roles.fetch(roleId);
    if (!role) {
      console.error(`❌ Rolle mit ID ${roleId} nicht gefunden`);
      return;
    }

    // Prüfe ob User die Rolle bereits hat
    if (member.roles.cache.has(roleId)) {
      return; // User hat die Rolle bereits
    }

    // Vergebe die Rolle
    await member.roles.add(role, 'Discord Invite im Status erkannt');
    console.log(`✅ Rolle "${role.name}" wurde an ${member.user.tag} vergeben (Discord Invite im Status)`);
  } catch (error) {
    console.error(`Fehler beim Vergeben der Rolle an ${member.user.tag}:`, error);
  }
}

