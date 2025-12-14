import { GuildMember } from 'discord.js';

/**
 * Prüft ob ein Benutzer die "Bot Access" Rolle hat
 */
export function hasBotAccessRole(member: GuildMember | null): boolean {
  if (!member) return false;

  const roles = member.roles.cache;
  
  // Prüfe ob User eine Rolle hat, die "bot" und ("acces" oder "access") enthält
  return roles.some(role => {
    const roleName = role.name.toLowerCase().trim();
    return (roleName.includes('bot') && roleName.includes('acces')) ||
           (roleName.includes('bot') && roleName.includes('access'));
  });
}

/**
 * Prüft ob ein Benutzer eine Team-Rolle hat (Owner, Admin, Supporter, Manager)
 */
export function hasTeamRole(member: GuildMember | null): boolean {
  if (!member) return false;

  const roles = member.roles.cache;
  
  // Prüfe ob User eine Team-Rolle hat
  return roles.some(role => {
    const roleName = role.name.toLowerCase().trim();
    return roleName === 'owner' || 
           roleName === 'admin' || 
           roleName === 'supporter' || 
           roleName === 'manager' ||
           roleName.includes('owner') ||
           roleName.includes('admin') ||
           roleName.includes('supporter') ||
           roleName.includes('manager');
  });
}

