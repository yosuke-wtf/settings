export enum TicketCategory {
  SHOP = 'shop',
  SUPPORT = 'support',
  PARTNER = 'partner'
}

export interface TicketData {
  userId: string;
  category: TicketCategory;
  channelId: string;
  createdAt: Date;
  messages: Array<{
    author: string;
    content: string;
    timestamp: Date;
    attachments?: string[];
  }>;
}

export interface TranscriptMessage {
  author: string;
  content: string;
  timestamp: Date;
  attachments?: string[];
}

export interface TranscriptData {
  ticketId: string;
  category: string;
  createdAt: Date;
  closedAt: Date;
  closedBy: string;
  messages: TranscriptMessage[];
}

