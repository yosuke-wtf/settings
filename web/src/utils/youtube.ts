// YouTube-Hilfsfunktionen für Video-Einbettung

// Hilfsfunktion: Konvertiert YouTube-Links zu Embed-URLs
export const getYouTubeEmbedUrl = (url: string): string | null => {
  if (!url || typeof url !== 'string') return null;
  
  try {
    // YouTube URL-Formate:
    // https://www.youtube.com/watch?v=VIDEO_ID
    // https://youtu.be/VIDEO_ID
    // https://www.youtube.com/embed/VIDEO_ID
    // https://youtube.com/watch?v=VIDEO_ID (ohne www)
    // http://youtube.com/watch?v=VIDEO_ID (ohne s)
    
    let videoId = null;
    
    // Prüfe verschiedene YouTube-URL-Formate
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /youtube\.com\/.*[?&]v=([^&\n?#]+)/,
      /youtu\.be\/([^?\n#]+)/
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        videoId = match[1];
        break;
      }
    }
    
    if (videoId) {
      return `https://www.youtube.com/embed/${videoId}`;
    }
    } catch (error) {
      // Fehler beim Konvertieren des YouTube-Links
    }
  
  return null;
};

// Prüft ob URL ein YouTube-Link ist
export const isYouTubeUrl = (url: string): boolean => {
  if (!url || typeof url !== 'string') return false;
  const urlLower = url.toLowerCase().trim();
  return urlLower.includes('youtube.com') || urlLower.includes('youtu.be');
};

// Streamable-Hilfsfunktionen für Video-Einbettung

// Hilfsfunktion: Konvertiert Streamable-Links zu Embed-URLs
export const getStreamableEmbedUrl = (url: string): string | null => {
  if (!url || typeof url !== 'string') return null;
  
  try {
    // Streamable URL-Formate:
    // https://streamable.com/VIDEO_ID
    // https://streamable.com/e/VIDEO_ID (bereits Embed-Format)
    
    const urlLower = url.toLowerCase().trim();
    
    // Prüfe ob es ein Streamable-Link ist
    if (!urlLower.includes('streamable.com')) return null;
    
    // Extrahiere Video-ID
    let videoId = null;
    
    // Format: https://streamable.com/VIDEO_ID
    const match1 = url.match(/streamable\.com\/([a-z0-9]+)/i);
    if (match1 && match1[1]) {
      videoId = match1[1];
    }
    
    // Format: https://streamable.com/e/VIDEO_ID (bereits Embed)
    const match2 = url.match(/streamable\.com\/e\/([a-z0-9]+)/i);
    if (match2 && match2[1]) {
      videoId = match2[1];
    }
    
    if (videoId) {
      return `https://streamable.com/e/${videoId}`;
    }
  } catch (error) {
    // Fehler beim Konvertieren des Streamable-Links
  }
  
  return null;
};

// Prüft ob URL ein Streamable-Link ist
export const isStreamableUrl = (url: string): boolean => {
  if (!url || typeof url !== 'string') return false;
  const urlLower = url.toLowerCase().trim();
  return urlLower.includes('streamable.com');
};

