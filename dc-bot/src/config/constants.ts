import { TicketCategory } from '../types';

export const TICKET_CATEGORIES = {
  [TicketCategory.SHOP]: {
    label: 'Shop',
    description: 'Fragen zum Shop oder Bestellungen',
    emoji: '🛒',
    color: '#faa61a'
  },
  [TicketCategory.SUPPORT]: {
    label: 'Support',
    description: 'Technischer Support oder Hilfe',
    emoji: '💬',
    color: '#5865f2'
  },
  [TicketCategory.PARTNER]: {
    label: 'Partner',
    description: 'Partner-Anfragen oder Kooperationen',
    emoji: '🤝',
    color: '#43b581'
  }
};

