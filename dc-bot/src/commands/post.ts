import { 
  EmbedBuilder, 
  Attachment,
  Interaction
} from 'discord.js';
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import archiver from 'archiver';

const API_URL = process.env.API_URL || 'http://localhost:3001';
const BOT_SECRET = process.env.BOT_SECRET || process.env.LOG_SECRET || 'your-secret-key';

// Kategorien-Mapping
const categoryMap: { [key: string]: string } = {
  'nves': 'nves',
  'nv': 'nves',
  'nve': 'nves',
  'mods': 'mods',
  'mod': 'mods',
  'soundpacks': 'soundpacks',
  'soundpack': 'soundpacks',
  'sp': 'soundpacks',
  'citizen': 'citizen',
  'cit': 'citizen',
  'programme': 'programme',
  'prog': 'programme',
  'booster': 'booster',
  'boost': 'booster',
  'other': 'other',
  'userleaks': 'userleaks',
  'leaks': 'userleaks',
  'reshade': 'reshade',
  'resh': 'reshade'
};

// Kategorien basierend auf Typ (Headshot/Bodyshot)
const categoriesByType: { [key: string]: string[] } = {
  'headshot': ['nves', 'mods', 'soundpacks', 'citizen', 'reshade'],
  'bodyshot': ['citizen', 'mods', 'soundpacks', 'reshade'],
};

// Unterkategorien-Mapping
const subCategoryMap: { [key: string]: string[] } = {
  'nves': ['Alle', 'Neu Hinzugefügt', 'Pruda', 'Final', 'Special', 'Straze'],
  'mods': ['Alle', 'Neu Hinzugefügt', 'Pruda', 'Final', 'Special', 'Straze'],
  'soundpacks': ['Alle', 'Neu Hinzugefügt', 'Pruda', 'Final', 'Special', 'Straze'],
  'citizen': ['Alle', 'Neu Hinzugefügt', 'Pruda', 'Final', 'Special'],
  'reshade': ['Alle', 'Neu Hinzugefügt'],
  'programme': ['Alle'],
  'booster': ['Alle'],
  'other': ['Alle'],
  'userleaks': ['Alle']
};

// Unterkategorien für Bodyshot (nur "Alle" und "Neu Hinzugefügt")
const bodyshotSubCategories: { [key: string]: string[] } = {
  'citizen': ['Alle', 'Neu Hinzugefügt'],
  'mods': ['Alle', 'Neu Hinzugefügt'],
  'soundpacks': ['Alle', 'Neu Hinzugefügt'],
  'reshade': ['Alle', 'Neu Hinzugefügt']
};

// Hilfsfunktion: Lade Datei von Discord herunter
async function downloadAttachment(attachment: Attachment): Promise<string> {
  const response = await axios.get(attachment.url, {
    responseType: 'arraybuffer'
  });
  
  const tempDir = path.join(__dirname, '../../temp');
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }
  
  const fileName = attachment.name || `file_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  const filePath = path.join(tempDir, fileName);
  fs.writeFileSync(filePath, Buffer.from(response.data));
  
  return filePath;
}

// Hilfsfunktion: Erstelle ZIP aus mehreren Dateien
async function createZipFromFiles(filePaths: string[], zipName: string): Promise<string> {
  const tempDir = path.join(__dirname, '../../temp');
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }
  
  const zipPath = path.join(tempDir, zipName);
  const output = fs.createWriteStream(zipPath);
  const archive = archiver('zip', { zlib: { level: 9 } });
  
  return new Promise((resolve, reject) => {
    output.on('close', () => resolve(zipPath));
    archive.on('error', reject);
    
    archive.pipe(output);
    
    filePaths.forEach((filePath) => {
      const fileName = path.basename(filePath);
      archive.file(filePath, { name: fileName });
    });
    
    archive.finalize();
  });
}

// Hilfsfunktion: Lade ZIP zu API hoch
async function uploadZipToAPI(zipPath: string, fileName: string): Promise<string> {
  const zipBuffer = fs.readFileSync(zipPath);
  const formData = new FormData();
  const blob = new Blob([zipBuffer], { type: 'application/zip' });
  formData.append('file', blob, fileName);
  
  try {
    const response = await axios.post(`${API_URL}/api/upload`, formData, {
      headers: {
        'X-Bot-Secret': BOT_SECRET,
        'Content-Type': 'multipart/form-data'
      }
    });
    
    return response.data.downloadUrl;
  } catch (error: any) {
    // Fallback: Wenn Upload fehlschlägt, verwende temporären Pfad
    // In Produktion sollte hier ein File-Hosting-Service verwendet werden
    throw new Error(`Fehler beim Hochladen der ZIP: ${error.message}`);
  }
}

// Hilfsfunktion: Prüfe ob URL ein YouTube-Link ist
function isYouTubeUrl(url: string): boolean {
  return /(youtube\.com|youtu\.be)/i.test(url);
}

export async function handlePostCommand(interaction: Interaction): Promise<void> {
  if (!interaction.isChatInputCommand()) return;
  
  await interaction.deferReply({ ephemeral: true });
  
  try {
    const typ = interaction.options.getString('typ', true).toLowerCase();
    const name = interaction.options.getString('name', true);
    const description = interaction.options.getString('beschreibung', true);
    const categoryInput = interaction.options.getString('kategorie', true).toLowerCase();
    const subCategoryInput = interaction.options.getString('unterkategorie', true);
    const previewAttachment = interaction.options.getAttachment('preview', false);
    const previewUrl = interaction.options.getString('preview_url', false);
    const downloadLink = interaction.options.getString('download_link', false);
    
    // Validiere Typ
    if (!categoriesByType[typ]) {
      await interaction.editReply({
        content: `❌ Ungültiger Typ! Verfügbare Typen: ${Object.keys(categoriesByType).join(', ')}`
      });
      return;
    }
    
    // Validiere Kategorie basierend auf Typ
    const availableCategories = categoriesByType[typ] || [];
    const category = categoryMap[categoryInput] || categoryInput;
    
    if (!availableCategories.includes(category)) {
      await interaction.editReply({
        content: `❌ Ungültige Kategorie für Typ "${typ}"! Verfügbare Kategorien: ${availableCategories.join(', ')}`
      });
      return;
    }
    
    // Validiere Unterkategorie basierend auf Typ und Kategorie
    let availableSubCategories: string[];
    if (typ === 'bodyshot' && bodyshotSubCategories[category]) {
      // Bei Bodyshot: Nur "Alle" und "Neu Hinzugefügt"
      availableSubCategories = bodyshotSubCategories[category];
    } else {
      // Bei Headshot oder anderen Typen: Alle verfügbaren Unterkategorien
      availableSubCategories = subCategoryMap[category] || ['Alle'];
    }
    
    let subCategory = subCategoryInput;
    if (!availableSubCategories.includes(subCategory)) {
      await interaction.editReply({
        content: `❌ Ungültige Unterkategorie für "${category}"! Verfügbare Unterkategorien: ${availableSubCategories.join(', ')}`
      });
      return;
    }
    
    // Hole Attachments (Dateien) - Discord unterstützt mehrere Attachments
    // Wir können mehrere Attachment-Optionen haben oder alle aus der Interaction holen
    const attachment1 = interaction.options.getAttachment('datei1', false);
    const attachment2 = interaction.options.getAttachment('datei2', false);
    const attachment3 = interaction.options.getAttachment('datei3', false);
    const attachment4 = interaction.options.getAttachment('datei4', false);
    const attachment5 = interaction.options.getAttachment('datei5', false);
    
    const attachmentArray = [
      attachment1,
      attachment2,
      attachment3,
      attachment4,
      attachment5
    ].filter((att): att is Attachment => att !== null);
    
    let finalDownloadLink = downloadLink;
    let finalPreview: string | null = null;
    let zipDownloadLink: string | null = null;
    
    // Wenn Preview-Attachment vorhanden ist, verwende es automatisch als Preview
    if (previewAttachment) {
      if (previewAttachment.contentType?.startsWith('image/')) {
        finalPreview = previewAttachment.url;
      } else if (previewAttachment.contentType?.startsWith('video/')) {
        finalPreview = previewAttachment.url;
      } else {
        // Wenn kein Bild/Video, aber Attachment vorhanden, verwende es trotzdem
        finalPreview = previewAttachment.url;
      }
    } else if (previewUrl) {
      // Wenn kein Attachment, aber URL vorhanden, verwende URL
      finalPreview = previewUrl;
    }
    
    // Wenn Dateien vorhanden sind, verarbeite sie
    if (attachmentArray.length > 0) {
      try {
        const downloadedFiles: string[] = [];
        
        // Lade alle Dateien herunter
        for (const attachment of attachmentArray) {
          const filePath = await downloadAttachment(attachment);
          downloadedFiles.push(filePath);
        }
        
        // Wenn mehrere Dateien: Erstelle ZIP
        if (downloadedFiles.length > 1) {
          const zipName = `${name.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.zip`;
          const zipPath = await createZipFromFiles(downloadedFiles, zipName);
          
          // Lade ZIP zu API hoch
          const zipBuffer = fs.readFileSync(zipPath);
          const FormData = require('form-data');
          const formData = new FormData();
          formData.append('file', zipBuffer, {
            filename: zipName,
            contentType: 'application/zip'
          });
          
          const uploadResponse = await axios.post(`${API_URL}/api/upload`, formData, {
            headers: {
              'X-Bot-Secret': BOT_SECRET,
              ...formData.getHeaders()
            },
            maxContentLength: Infinity,
            maxBodyLength: Infinity
          });
          
          zipDownloadLink = uploadResponse.data.downloadUrl;
          
          // Wenn kein Download-Link angegeben wurde, verwende ZIP-Link
          if (!finalDownloadLink) {
            finalDownloadLink = zipDownloadLink;
          }
          
          // Cleanup: Lösche temporäre Dateien
          downloadedFiles.forEach(file => {
            try {
              if (fs.existsSync(file)) fs.unlinkSync(file);
            } catch (e) {}
          });
          try {
            if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
          } catch (e) {}
        } else {
          // Eine Datei: Lade direkt hoch
          const fileBuffer = fs.readFileSync(downloadedFiles[0]);
          const FormData = require('form-data');
          const formData = new FormData();
          const fileName = attachmentArray[0].name || `file_${Date.now()}`;
          formData.append('file', fileBuffer, {
            filename: fileName,
            contentType: attachmentArray[0].contentType || 'application/octet-stream'
          });
          
          const uploadResponse = await axios.post(`${API_URL}/api/upload`, formData, {
            headers: {
              'X-Bot-Secret': BOT_SECRET,
              ...formData.getHeaders()
            },
            maxContentLength: Infinity,
            maxBodyLength: Infinity
          });
          
          const uploadedLink = uploadResponse.data.downloadUrl;
          
          // Wenn kein Download-Link angegeben wurde, verwende hochgeladene Datei
          if (!finalDownloadLink) {
            finalDownloadLink = uploadedLink;
          } else {
            // Wenn beides vorhanden ist, füge hochgeladene Datei zur Beschreibung hinzu
            zipDownloadLink = uploadedLink;
          }
          
          // Cleanup
          downloadedFiles.forEach(file => {
            try {
              if (fs.existsSync(file)) fs.unlinkSync(file);
            } catch (e) {}
          });
        }
        
        // Wenn kein Preview angegeben, verwende erste Datei als Preview (wenn Bild)
        if (!finalPreview && attachmentArray.length > 0) {
          const firstAtt = attachmentArray[0];
          if (firstAtt.contentType?.startsWith('image/')) {
            finalPreview = firstAtt.url;
          } else if (firstAtt.contentType?.startsWith('video/')) {
            finalPreview = firstAtt.url;
          }
        }
      } catch (fileError: any) {
        await interaction.editReply({
          content: `❌ Fehler beim Verarbeiten der Dateien: ${fileError.message}`
        });
        return;
      }
    }
    
    // Validiere Preview
    if (!finalPreview) {
      await interaction.editReply({
        content: '❌ Preview ist erforderlich! Bitte füge ein Preview-Bild per Drag & Drop hinzu oder gib eine Preview-URL an.'
      });
      return;
    }
    
    // Validiere Preview-Typ automatisch basierend auf URL/Attachment
    let validPreviewType = 'image';
    if (isYouTubeUrl(finalPreview)) {
      validPreviewType = 'video';
    } else if (previewAttachment) {
      // Wenn Attachment vorhanden, prüfe Content-Type
      if (previewAttachment.contentType?.startsWith('video/')) {
        validPreviewType = 'video';
      } else {
        validPreviewType = 'image';
      }
    } else if (finalPreview.match(/\.(mp4|webm|ogg|mov|avi)$/i)) {
      validPreviewType = 'video';
    }
    
    // Erweitere Beschreibung um ZIP-Link, wenn beides vorhanden ist
    let finalDescription = description.trim();
    if (finalDownloadLink && zipDownloadLink && finalDownloadLink !== zipDownloadLink) {
      // Beides vorhanden: Link + ZIP
      finalDescription += `\n\n**Download-Optionen:**\n🔗 Link: ${finalDownloadLink}\n📦 ZIP-Datei: ${zipDownloadLink}`;
    } else if (zipDownloadLink && !finalDownloadLink) {
      // Nur ZIP vorhanden
      finalDescription += `\n\n**Download:** ${zipDownloadLink}`;
    } else if (finalDownloadLink && !zipDownloadLink) {
      // Nur Link vorhanden
      finalDescription += `\n\n**Download:** ${finalDownloadLink}`;
    }
    
    // Erstelle Item über API
    const response = await axios.post(`${API_URL}/api/items`, {
      name: name.trim(),
      description: finalDescription,
      category: category,
      subCategory: subCategory,
      preview: finalPreview.trim(),
      previewType: validPreviewType,
      downloadLink: finalDownloadLink ? finalDownloadLink.trim() : (zipDownloadLink || null)
    }, {
      headers: {
        'X-Bot-Secret': BOT_SECRET,
        'X-Bot-User-Id': interaction.user.id,
        'X-Bot-Username': interaction.user.username
      }
    });
    
    if (response.status === 201) {
      const embed = new EmbedBuilder()
        .setColor(0x00FF00)
        .setTitle('✅ Item erfolgreich erstellt!')
        .setDescription(`**${name}** wurde erfolgreich zur Kategorie **${category}** hinzugefügt.`)
        .addFields(
          { name: 'Kategorie', value: category, inline: true },
          { name: 'Unterkategorie', value: subCategory, inline: true },
          { name: 'Preview-Typ', value: validPreviewType, inline: true }
        )
        .setTimestamp()
        .setFooter({ text: `Erstellt von ${interaction.user.username}` });
      
      if (finalPreview && !isYouTubeUrl(finalPreview)) {
        embed.setImage(finalPreview);
      }
      
      await interaction.editReply({
        embeds: [embed]
      });
    } else {
      throw new Error('Unerwartete Antwort von der API');
    }
  } catch (error: any) {
    console.error('Fehler beim Erstellen des Items:', error);
    
    const errorMessage = error.response?.data?.error || error.message || 'Unbekannter Fehler';
    
    await interaction.editReply({
      content: `❌ Fehler beim Erstellen des Items: ${errorMessage}`
    });
  }
}

