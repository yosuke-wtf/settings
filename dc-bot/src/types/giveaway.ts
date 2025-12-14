export interface GiveawayData {
  id: string;
  channelId: string;
  messageId: string;
  prize: string;
  winners: number;
  endTime: Date;
  createdAt: Date;
  createdBy: string;
  participants: Set<string>; // User IDs
  ended: boolean;
}

