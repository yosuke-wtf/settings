interface TranscriptMessage {
  author: string;
  content: string;
  timestamp: Date;
  attachments?: string[];
}

interface TranscriptData {
  ticketId: string;
  category: string;
  createdAt: Date;
  closedAt: Date;
  closedBy: string;
  messages: TranscriptMessage[];
}

export function createTranscriptHTML(data: TranscriptData): string {
  const formatDate = (date: Date): string => {
    return date.toLocaleString('de-DE', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const messagesHTML = data.messages.map(msg => {
    const attachmentsHTML = msg.attachments && msg.attachments.length > 0
      ? `<div class="attachments">${msg.attachments.map(url => `<a href="${url}" target="_blank">📎 Anhang</a>`).join(' ')}</div>`
      : '';

    return `
      <div class="message">
        <div class="message-header">
          <span class="author">${escapeHtml(msg.author)}</span>
          <span class="timestamp">${formatDate(msg.timestamp)}</span>
        </div>
        <div class="message-content">${escapeHtml(msg.content).replace(/\n/g, '<br>')}</div>
        ${attachmentsHTML}
      </div>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ticket Transcript - ${data.ticketId}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background: #36393f;
      color: #dcddde;
      padding: 20px;
      line-height: 1.6;
    }
    
    .container {
      max-width: 900px;
      margin: 0 auto;
      background: #2f3136;
      border-radius: 8px;
      padding: 30px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
    }
    
    .header {
      border-bottom: 2px solid #202225;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    
    .header h1 {
      color: #ffffff;
      font-size: 28px;
      margin-bottom: 10px;
    }
    
    .header-info {
      display: flex;
      flex-wrap: wrap;
      gap: 20px;
      margin-top: 15px;
    }
    
    .info-item {
      flex: 1;
      min-width: 200px;
    }
    
    .info-label {
      color: #72767d;
      font-size: 12px;
      text-transform: uppercase;
      font-weight: 600;
      margin-bottom: 5px;
    }
    
    .info-value {
      color: #ffffff;
      font-size: 14px;
    }
    
    .messages {
      margin-top: 30px;
    }
    
    .message {
      background: #36393f;
      border-left: 4px solid #5865f2;
      padding: 15px;
      margin-bottom: 15px;
      border-radius: 4px;
    }
    
    .message-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }
    
    .author {
      color: #ffffff;
      font-weight: 600;
      font-size: 16px;
    }
    
    .timestamp {
      color: #72767d;
      font-size: 12px;
    }
    
    .message-content {
      color: #dcddde;
      font-size: 14px;
      word-wrap: break-word;
    }
    
    .attachments {
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid #40444b;
    }
    
    .attachments a {
      color: #00aff4;
      text-decoration: none;
      margin-right: 10px;
    }
    
    .attachments a:hover {
      text-decoration: underline;
    }
    
    .footer {
      margin-top: 30px;
      padding-top: 20px;
      border-top: 2px solid #202225;
      text-align: center;
      color: #72767d;
      font-size: 12px;
    }
    
    .category-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
    }
    
    .category-shop {
      background: #faa61a;
      color: #000000;
    }
    
    .category-support {
      background: #5865f2;
      color: #ffffff;
    }
    
    .category-partner {
      background: #43b581;
      color: #ffffff;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎫 Ticket Transcript</h1>
      <div class="header-info">
        <div class="info-item">
          <div class="info-label">Ticket ID</div>
          <div class="info-value">${escapeHtml(data.ticketId)}</div>
        </div>
        <div class="info-item">
          <div class="info-label">Kategorie</div>
          <div class="info-value">
            <span class="category-badge category-${data.category}">${escapeHtml(data.category)}</span>
          </div>
        </div>
        <div class="info-item">
          <div class="info-label">Erstellt am</div>
          <div class="info-value">${formatDate(data.createdAt)}</div>
        </div>
        <div class="info-item">
          <div class="info-label">Geschlossen am</div>
          <div class="info-value">${formatDate(data.closedAt)}</div>
        </div>
        <div class="info-item">
          <div class="info-label">Geschlossen von</div>
          <div class="info-value">${escapeHtml(data.closedBy)}</div>
        </div>
        <div class="info-item">
          <div class="info-label">Nachrichten</div>
          <div class="info-value">${data.messages.length}</div>
        </div>
      </div>
    </div>
    
    <div class="messages">
      ${messagesHTML}
    </div>
    
    <div class="footer">
      <p>Fast Settings Ticket System</p>
      <p>Generiert am ${formatDate(new Date())}</p>
    </div>
  </div>
</body>
</html>`;
}

function escapeHtml(text: string): string {
  const map: { [key: string]: string } = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

