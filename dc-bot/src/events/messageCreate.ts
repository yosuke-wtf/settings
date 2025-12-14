import { Message } from 'discord.js';
import { TicketSystem } from '../systems/ticket';

export async function handleMessageCreate(message: Message, ticketSystem: TicketSystem): Promise<void> {
  if (message.author.bot) return;
  if (!message.guild) return;

  const ticket = ticketSystem.getTicket(message.channel.id);
  if (ticket) {
    ticketSystem.addMessage(message.channel.id, {
      author: message.author.tag,
      content: message.content,
      timestamp: message.createdAt,
      attachments: message.attachments.map(a => a.url)
    });
  }
}

