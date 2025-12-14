import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios, { getApiUrl } from '../../config/api';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faEye, 
  faMusic, 
  faPuzzlePiece,
  faPlus,
  faDownload,
  faTrash,
  faUser,
  faSignOutAlt,
  faHandshake,
  faTimes,
  faExclamationTriangle,
  faBars,
  faChevronLeft,
  faHome,
  faChartBar,
  faBolt,
  faArrowRight,
  faClock,
  faShieldAlt,
  faExclamationCircle,
  faCheckCircle,
  faTimesCircle,
  faChevronDown,
  faChevronRight,
  faCar,
  faServer,
  faEdit,
  faComments,
  faSmile,
  faSearch,
  faLink,
  faCloudUploadAlt
} from '@fortawesome/free-solid-svg-icons';
import ReportModal from './ReportModal';
import WeaponSkinDownloadModal from './WeaponSkinDownloadModal';
import WeaponSkinAddModal from './WeaponSkinAddModal';
import Notify, { Notification as NotificationType } from '../Notify';
import Statistics from './Statistics';
import { getYouTubeEmbedUrl, isYouTubeUrl, getStreamableEmbedUrl, isStreamableUrl } from '../../utils/youtube';
import styles from './Dashboard.module.scss';

interface User {
  id: string;
  username: string;
  discriminator: string;
  avatar: string | null;
  role: string;
  roles?: string[];
  roleIds?: string[];
}

interface Item {
  id: string;
  name: string;
  description: string;
  category: string;
  subCategory: string;
  preview: string;
  previewType: 'image' | 'video';
  downloadLink: string;
  mainCategory?: string;
  createdAt: string;
  createdBy?: string;
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebarCollapsed');
    return saved === 'true';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeMainCategory, setActiveMainCategory] = useState<'headshot' | 'bodyshot' | 'programme' | 'booster' | 'other' | 'userleaks' | ''>('');
  const [expandedMainCategory, setExpandedMainCategory] = useState<'headshot' | 'bodyshot' | 'programme' | 'booster' | 'other' | 'userleaks' | null>(null);
  const [activeCategory, setActiveCategory] = useState<'nves' | 'mods' | 'soundpacks' | 'citizen' | 'programme' | 'booster' | 'other' | 'userleaks' | 'reshade' | 'waffenskins' | '' | 'admin' | 'chat'>('');
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewModalImage, setPreviewModalImage] = useState<string | null>(null);
  const [adminView, setAdminView] = useState<'reports' | 'blacklist' | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatMessage, setChatMessage] = useState('');
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [standardEmojis, setStandardEmojis] = useState<any>({});
  const [emojiPickerLoading, setEmojiPickerLoading] = useState(false);
  const [emojiSearchQuery, setEmojiSearchQuery] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatProfileModal, setChatProfileModal] = useState<any | null>(null);
  const [chatProfileData, setChatProfileData] = useState<any | null>(null);
  const [chatProfileLoading, setChatProfileLoading] = useState(false);
  const [reports, setReports] = useState<any[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportDiscordInfo, setReportDiscordInfo] = useState<Record<string, { itemInfo?: any; reporterInfo?: any }>>({});
  const [blacklist, setBlacklist] = useState<any[]>([]);
  const [blacklistLoading, setBlacklistLoading] = useState(false);
  const [isBlacklistModalOpen, setIsBlacklistModalOpen] = useState(false);
  const [isBlacklistDeleteModalOpen, setIsBlacklistDeleteModalOpen] = useState(false);
  const [blacklistUserToDelete, setBlacklistUserToDelete] = useState<any | null>(null);
  const [blacklistFormData, setBlacklistFormData] = useState({
    userId: '',
    username: '',
    discriminator: '',
    avatar: '',
    reason: ''
  });
  const [blacklistLoadingUser, setBlacklistLoadingUser] = useState(false);
  const [activeSubCategory, setActiveSubCategory] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<Item | null>(null);
  const [itemToEdit, setItemToEdit] = useState<Item | null>(null);
  const [itemToReport, setItemToReport] = useState<Item | null>(null);
  const [isWeaponSkinModalOpen, setIsWeaponSkinModalOpen] = useState(false);
  const [weaponSkinItem, setWeaponSkinItem] = useState<Item | null>(null);
  const [isWeaponSkinAddModalOpen, setIsWeaponSkinAddModalOpen] = useState(false);
  const [notification, setNotification] = useState<NotificationType | null>(null);
  const [formData, setFormData] = useState({
    category: 'nves',
    subCategory: '',
    name: '',
    description: '',
    preview: '',
    previewType: 'image' as 'image' | 'video',
    downloadLink: ''
  });
  const [downloadType, setDownloadType] = useState<'upload' | 'link'>('link');
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [isDragOver, setIsDragOver] = useState(false);
  const [previewType, setPreviewType] = useState<'upload' | 'link'>('link');
  const [previewUploadedFile, setPreviewUploadedFile] = useState<File | null>(null);
  const [previewUploading, setPreviewUploading] = useState(false);
  const [previewUploadProgress, setPreviewUploadProgress] = useState(0);
  const [previewIsDragOver, setPreviewIsDragOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [dashboardStats, setDashboardStats] = useState({
    totalItems: 0,
    nvesCount: 0,
    modsCount: 0,
    soundpacksCount: 0,
    headshotCount: 0,
    bodyshotCount: 0,
    recentItems: [] as Item[]
  });

  const subCategories = {
    nves: ['Alle', 'Neu Hinzugefügt', 'Pruda', 'Final', 'Special', 'Straze', 'Melone NVE', 'Revo NVE', 'Pasa NVE'],
    mods: ['Alle', 'Neu Hinzugefügt', 'Pruda', 'Final', 'Special', 'Straze'],
    soundpacks: ['Alle', 'Neu Hinzugefügt', 'Pruda', 'Final', 'Special', 'Straze'],
    citizen: ['Alle', 'Neu Hinzugefügt', 'Pruda', 'Final', 'Special'],
    reshade: ['Alle', 'Neu Hinzugefügt'],
    programme: ['Alle'],
    booster: ['Alle'],
    other: ['Alle'],
    userleaks: ['Alle'],
    waffenskins: ['Alle', 'Neu Hinzugefügt', 'Pruda', 'Final', 'Special', 'Straze'],
  };

  useEffect(() => {
    // Bei Bodyshot: Nur "Alle" und "Neu Hinzugefügt" für citizen, mods, soundpacks, reshade, waffenskins
    if (activeMainCategory === 'bodyshot' && (activeCategory === 'citizen' || activeCategory === 'mods' || activeCategory === 'soundpacks' || activeCategory === 'reshade' || activeCategory === 'waffenskins')) {
      setActiveSubCategory('Alle');
    } else if (activeCategory === 'nves' && subCategories.nves && subCategories.nves.length > 0) {
      setActiveSubCategory(subCategories.nves[0]);
    } else if (activeCategory === 'mods' && subCategories.mods && subCategories.mods.length > 0) {
      setActiveSubCategory(subCategories.mods[0]);
    } else if (activeCategory === 'soundpacks' && subCategories.soundpacks && subCategories.soundpacks.length > 0) {
      setActiveSubCategory(subCategories.soundpacks[0]);
    } else if (activeCategory === 'citizen' && subCategories.citizen && subCategories.citizen.length > 0) {
      setActiveSubCategory(subCategories.citizen[0]);
    } else if (activeCategory === 'reshade' && subCategories.reshade && subCategories.reshade.length > 0) {
      setActiveSubCategory(subCategories.reshade[0]);
    } else if (activeCategory === 'programme' && subCategories.programme && subCategories.programme.length > 0) {
      setActiveSubCategory(subCategories.programme[0]);
    } else if (activeCategory === 'booster' && subCategories.booster && subCategories.booster.length > 0) {
      setActiveSubCategory(subCategories.booster[0]);
    } else if (activeCategory === 'other' && subCategories.other && subCategories.other.length > 0) {
      setActiveSubCategory(subCategories.other[0]);
    } else if (activeCategory === 'userleaks' && subCategories.userleaks && subCategories.userleaks.length > 0) {
      setActiveSubCategory(subCategories.userleaks[0]);
    } else {
      setActiveSubCategory('');
    }
  }, [activeCategory]);

  useEffect(() => {
    checkAuth();
  }, []);

  // Auto-expand main category when a subcategory is selected
  useEffect(() => {
    if (activeMainCategory && expandedMainCategory !== activeMainCategory) {
      setExpandedMainCategory(activeMainCategory);
    }
  }, [activeMainCategory]);

  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', sidebarCollapsed.toString());
  }, [sidebarCollapsed]);

  const loadItems = useCallback(async () => {
    try {
      setItemsLoading(true);
      const params: { category?: string; subCategory?: string; mainCategory?: string } = {};
      
      if (activeCategory) {
        params.category = activeCategory;
      }
      
      if (activeSubCategory && activeSubCategory !== 'Alle') {
        params.subCategory = activeSubCategory;
      }

      // Füge mainCategory hinzu für bessere Filterung
      if (activeMainCategory) {
        params.mainCategory = activeMainCategory;
      }
      
      const response = await axios.get('/api/items', {
        params,
        withCredentials: true
      });
      
      setItems(response.data || []);
    } catch (error) {
      // Fehler beim Laden der Items
      setItems([]);
    } finally {
      setItemsLoading(false);
    }
  }, [activeCategory, activeSubCategory, activeMainCategory]);

  useEffect(() => {
    if (user) {
      loadItems();
      loadDashboardData();
    }
  }, [user, loadItems]);

  useEffect(() => {
    if (!user) return;
    
    const hasBotAccess = user?.roles?.some(role => {
      const roleLower = role.toLowerCase().trim();
      return (roleLower.includes('bot') && roleLower.includes('acces')) || 
             (roleLower.includes('bot') && roleLower.includes('access')) ||
             roleLower === 'owner';
    });

    const hasTeamRole = user?.roles?.some(role => {
      const roleLower = role.toLowerCase().trim();
      // Prüfe auf exakte Übereinstimmung oder ob der Rollenname die Wörter enthält
      const matches = roleLower === 'owner' || 
                      roleLower === 'admin' || 
                      roleLower === 'supporter' ||
                      roleLower.includes('owner') ||
                      roleLower.includes('admin') ||
                      roleLower.includes('supporter');
      if (matches) {
        // hasTeamRole gefunden
      }
      return matches;
    });
    
    // Debug: Zeige alle Rollen im useEffect
    if (user?.roles) {
      // User Rollen und hasTeamRole
    }

    if (hasTeamRole && adminView === 'reports') {
      loadReports();
    }
    if (hasBotAccess && adminView === 'blacklist') {
      loadBlacklist();
    }
    if (activeCategory === 'chat') {
      loadChatMessages();
      const interval = setInterval(loadChatMessages, 3000);
      return () => clearInterval(interval);
    }
  }, [user, adminView, activeCategory]);

  const loadReports = async () => {
    try {
      setReportsLoading(true);
      // Cache-Busting: Füge Timestamp hinzu, um sicherzustellen, dass frische Daten geladen werden
      const response = await axios.get('/api/reports', {
        withCredentials: true,
        params: {
          _t: Date.now() // Timestamp für Cache-Busting
        }
      });
      // Stelle sicher, dass der State aktualisiert wird
      if (response.data && Array.isArray(response.data)) {
        setReports(response.data);
        // Lade Discord-Informationen für alle Reports
        loadReportDiscordInfo(response.data);
      } else {
        setReports([]);
      }
    } catch (error) {
      // Fehler beim Laden der Reports
      setReports([]);
    } finally {
      setReportsLoading(false);
    }
  };

  const loadReportDiscordInfo = async (reportsData: any[]) => {
    const infoMap: Record<string, { itemInfo?: any; reporterInfo?: any }> = {};
    
    for (const report of reportsData) {
      const reportId = String(report.id);
      infoMap[reportId] = {};
      
      // Hole Item-Informationen (wenn itemId vorhanden)
      if (report.itemId && report.itemCreatedBy) {
        try {
          const itemUserResponse = await axios.get(`/api/discord/user/${report.itemCreatedBy}`, {
            withCredentials: true
          });
          infoMap[reportId].itemInfo = itemUserResponse.data;
        } catch (error) {
          // Fehler beim Abrufen der Item-User-Informationen
        }
      }
      
      // Hole Reporter-Informationen (wenn reportedBy vorhanden)
      if (report.reportedBy && report.reportedBy !== 'anonymous' && report.reportedBy !== 'Unbekannt') {
        try {
          const reporterResponse = await axios.get(`/api/discord/user/${report.reportedBy}`, {
            withCredentials: true
          });
          infoMap[reportId].reporterInfo = reporterResponse.data;
        } catch (error) {
          // Fehler beim Abrufen der Reporter-Informationen
        }
      }
    }
    
    setReportDiscordInfo(infoMap);
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!confirm('Möchtest du diesen Report wirklich löschen?')) {
      return;
    }

    try {
      await axios.delete(`/api/reports/${reportId}`, {
        withCredentials: true
      });
      loadReports();
      showNotification('success', 'Report erfolgreich gelöscht.');
    } catch (error: any) {
      showNotification('error', error.response?.data?.error || 'Fehler beim Löschen des Reports.');
    }
  };

  const loadBlacklist = async () => {
    try {
      setBlacklistLoading(true);
      const response = await axios.get('/api/blacklist', {
        withCredentials: true
      });
      setBlacklist(response.data || []);
    } catch (error) {
      // Fehler beim Laden der Blacklist
    } finally {
      setBlacklistLoading(false);
    }
  };

  const loadChatMessages = async () => {
    try {
      const response = await axios.get('/api/chat/messages', {
        withCredentials: true
      });
      
      if (response.data) {
        // Debug: Zeige erste Nachricht
        if (response.data.length > 0 && process.env.NODE_ENV !== 'production') {
          // Erste Nachricht geladen
        }
        setChatMessages(response.data);
        // Scroll to bottom after messages load
        setTimeout(() => {
          const chatMessagesEl = document.getElementById('chat-messages');
          if (chatMessagesEl) {
            chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
          }
        }, 100);
      }
    } catch (error: any) {
      // Fehler beim Laden der Chat-Nachrichten
    }
  };

  const sendChatMessage = async () => {
    if (!chatMessage.trim() || chatLoading) return;

    try {
      setChatLoading(true);
      await axios.post('/api/chat/messages', {
        message: chatMessage.trim()
      }, {
        withCredentials: true
      });
      
      setChatMessage('');
      await loadChatMessages();
    } catch (error: any) {
      // Fehler beim Senden der Chat-Nachricht
      showNotification('error', error.response?.data?.error || 'Fehler beim Senden der Nachricht.');
    } finally {
      setChatLoading(false);
    }
  };

  const loadChatProfile = async (userId: string) => {
    try {
      setChatProfileLoading(true);
      const response = await axios.get(`/api/chat/user/${userId}`, {
        withCredentials: true
      });
      setChatProfileData(response.data);
    } catch (error: any) {
      // Fehler beim Laden des User-Profils
      showNotification('error', 'Fehler beim Laden des User-Profils.');
    } finally {
      setChatProfileLoading(false);
    }
  };

  const handleChatUsernameClick = (msg: any) => {
    setChatProfileModal(msg);
    loadChatProfile(msg.userId);
  };

  const loadStandardEmojis = async () => {
    try {
      setEmojiPickerLoading(true);
      const response = await axios.get('/api/chat/emojis', {
        withCredentials: true
      });
      setStandardEmojis(response.data.standardEmojis || {});
    } catch (error: any) {
      // Fehler beim Laden der Emojis
    } finally {
      setEmojiPickerLoading(false);
    }
  };

  const handleEmojiClick = (emoji: string) => {
    // Füge Standard-Emoji direkt zur Nachricht hinzu
    setChatMessage(prev => prev + emoji);
    closeEmojiPicker();
  };

  const closeEmojiPicker = () => {
    setEmojiPickerOpen(false);
    setEmojiSearchQuery('');
  };

  // Filtere Emojis basierend auf Suchanfrage
  const getFilteredEmojis = () => {
    if (!emojiSearchQuery.trim()) {
      return standardEmojis;
    }

    const query = emojiSearchQuery.toLowerCase().trim();
    const filtered: any = {};

    Object.entries(standardEmojis).forEach(([category, emojis]: [string, any]) => {
      // Prüfe ob Kategorie-Name passt
      const categoryMatches = category.toLowerCase().includes(query);
      
      // Prüfe ob Emojis in der Kategorie passen (direktes Zeichen oder Unicode)
      const matchingEmojis = emojis.filter((emoji: string) => {
        // Suche nach dem Emoji-Zeichen selbst
        if (emoji.includes(query)) {
          return true;
        }
        // Optional: Suche nach Unicode-Codepoint (für erweiterte Suche)
        return false;
      });

      // Wenn Kategorie oder Emojis passen, füge sie hinzu
      if (categoryMatches || matchingEmojis.length > 0) {
        filtered[category] = categoryMatches ? emojis : matchingEmojis;
      }
    });

    return filtered;
  };

  // Rendere Discord-Emojis in Nachrichten
  const renderMessageWithEmojis = (message: string) => {
    // Regex für Discord-Emojis: <:name:id> oder <a:name:id>
    const emojiRegex = /<(a?):(\w+):(\d+)>/g;
    const parts: any[] = [];
    let lastIndex = 0;
    let match;

    while ((match = emojiRegex.exec(message)) !== null) {
      // Text vor dem Emoji
      if (match.index > lastIndex) {
        parts.push(message.substring(lastIndex, match.index));
      }

      // Emoji
      const isAnimated = match[1] === 'a';
      const emojiName = match[2];
      const emojiId = match[3];
      const emojiUrl = `https://cdn.discordapp.com/emojis/${emojiId}.${isAnimated ? 'gif' : 'png'}`;

      parts.push(
        <img
          key={`emoji-${emojiId}-${match.index}`}
          src={emojiUrl}
          alt={emojiName}
          className={styles.chatEmoji}
          title={emojiName}
        />
      );

      lastIndex = match.index + match[0].length;
    }

    // Restlicher Text
    if (lastIndex < message.length) {
      parts.push(message.substring(lastIndex));
    }

    return parts.length > 0 ? parts : message;
  };

  const fetchDiscordUser = async (userId: string) => {
    if (!userId || userId.trim() === '') {
      return;
    }

    setBlacklistLoadingUser(true);
    try {
      const response = await axios.get(`/api/discord/user/${userId}`, {
        withCredentials: true
      });
      setBlacklistFormData(prev => ({
        ...prev,
        username: response.data.username,
        discriminator: response.data.discriminator,
        avatar: response.data.avatar
      }));
    } catch (error: any) {
      // Fehler beim Abrufen der User-Informationen
      if (error.response?.status === 404) {
        showNotification('error', 'User nicht gefunden. Bitte überprüfe die User ID.');
      } else {
        showNotification('error', 'Fehler beim Abrufen der User-Informationen.');
      }
      // Setze User-Felder zurück
      setBlacklistFormData(prev => ({
        ...prev,
        username: '',
        discriminator: '',
        avatar: ''
      }));
    } finally {
      setBlacklistLoadingUser(false);
    }
  };

  const handleAddBlacklist = async () => {
    if (!blacklistFormData.userId) {
      showNotification('error', 'Bitte gib eine Discord User ID ein.');
      return;
    }

    // Wenn User-Daten noch nicht geladen wurden, lade sie jetzt
    if (!blacklistFormData.username) {
      await fetchDiscordUser(blacklistFormData.userId);
      // Warte kurz, damit die Daten geladen werden können
      await new Promise(resolve => setTimeout(resolve, 500));
      // Prüfe nochmal
      if (!blacklistFormData.username) {
        showNotification('error', 'Konnte User-Informationen nicht abrufen. Bitte versuche es erneut.');
        return;
      }
    }

    try {
      await axios.post('/api/blacklist', blacklistFormData, {
        withCredentials: true
      });
      setIsBlacklistModalOpen(false);
      setBlacklistFormData({
        userId: '',
        username: '',
        discriminator: '',
        avatar: '',
        reason: ''
      });
      loadBlacklist();
      showNotification('success', `${blacklistFormData.username} wurde zur Blacklist hinzugefügt.`);
    } catch (error: any) {
      // Fehler beim Hinzufügen zur Blacklist
      showNotification('error', error.response?.data?.error || 'Fehler beim Hinzufügen zur Blacklist.');
    }
  };

  const handleRemoveBlacklist = (userId: string) => {
    const userToRemove = blacklist.find(u => u.userId === userId);
    setBlacklistUserToDelete(userToRemove);
    setIsBlacklistDeleteModalOpen(true);
  };

  const handleBlacklistDeleteConfirm = async () => {
    if (!blacklistUserToDelete) return;

    try {
      await axios.delete(`/api/blacklist/${blacklistUserToDelete.userId}`, {
        withCredentials: true
      });
      loadBlacklist();
      setIsBlacklistDeleteModalOpen(false);
      setBlacklistUserToDelete(null);
      showNotification('success', `${blacklistUserToDelete?.username || 'User'} wurde von der Blacklist entfernt.`);
    } catch (error: any) {
      // Fehler beim Entfernen von der Blacklist
      showNotification('error', error.response?.data?.error || 'Fehler beim Entfernen von der Blacklist.');
    }
  };

  const loadDashboardData = useCallback(async () => {
    try {
      const response = await axios.get('/api/items', {
        withCredentials: true
      });
      
      const allItemsData = response.data || [];
      
      // Berechne Statistiken
      const nvesCount = allItemsData.filter((item: Item) => item.category === 'nves').length;
      const modsCount = allItemsData.filter((item: Item) => item.category === 'mods').length;
      const soundpacksCount = allItemsData.filter((item: Item) => item.category === 'soundpacks').length;
      
      // Headshot: NVEs, Mods, Soundpacks, Citizen (wenn mainCategory headshot)
      // Bodyshot: Citizen, Mods, Soundpacks (wenn mainCategory bodyshot)
      // Für die Statistik zählen wir alle Items in diesen Kategorien
      const headshotCount = allItemsData.filter((item: Item) => 
        item.category === 'nves' || 
        item.category === 'mods' || 
        item.category === 'soundpacks' ||
        item.category === 'citizen' ||
        item.category === 'reshade'
      ).length;
      
      // Bodyshot hat die gleichen Kategorien, aber wir können nicht direkt unterscheiden
      // Wir zählen einfach alle Items in Citizen, Mods, Soundpacks, Reshade (die auch bei Bodyshot sind)
      const bodyshotCount = allItemsData.filter((item: Item) => 
        item.category === 'citizen' || 
        item.category === 'mods' || 
        item.category === 'soundpacks' ||
        item.category === 'reshade'
      ).length;
      
      // Kürzlich hinzugefügte Items (letzte 6)
      const recentItems = [...allItemsData]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 6);
      
      setDashboardStats({
        totalItems: allItemsData.length,
        nvesCount,
        modsCount,
        soundpacksCount,
        headshotCount,
        bodyshotCount,
        recentItems
      });
    } catch (error) {
      // Fehler beim Laden der Dashboard-Daten
    }
  }, []);

  const handleLogout = async () => {
    try {
      await axios.post('/api/auth/logout', {}, {
        withCredentials: true
      });
      window.location.href = '/';
    } catch (error) {
      // Logout error
    }
  };

  const checkAuth = async () => {
    try {
      const response = await axios.get('/api/auth/me', {
        withCredentials: true
      });
      
      if (response.data.authenticated) {
        // User Daten von API
        setUser(response.data.user);
      } else {
        window.location.href = getApiUrl('/api/auth/discord');
      }
    } catch (error) {
      window.location.href = getApiUrl('/api/auth/discord');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (item: Item) => {
    setItemToDelete(item);
    setIsDeleteModalOpen(true);
  };

  const showNotification = (type: 'success' | 'error' | 'info' | 'warning', message: string, duration?: number) => {
    setNotification({
      id: Date.now().toString(),
      type,
      message,
      duration
    });
  };

  const handleWeaponSkinDownloadClick = async (item: Item) => {
    setWeaponSkinItem(item);
    setIsWeaponSkinModalOpen(true);
  };

  const handleWeaponSkinDownload = async (selectedLinks: string[]) => {
    // Öffne alle ausgewählten Download-Links in neuen Tabs und tracke Downloads
    if (!weaponSkinItem) return;
    
    for (let i = 0; i < selectedLinks.length; i++) {
      const link = selectedLinks[i];
      
      // Track Download
      try {
        await axios.post(`/api/items/${weaponSkinItem.id}/download`, {}, { withCredentials: true });
      } catch (error) {
        // Fehler beim Tracking ignorieren
      }
      
      // Kurze Verzögerung zwischen Downloads
      if (i > 0) {
        await new Promise(resolve => setTimeout(resolve, 300));
      }
      
      // Öffne Download-Link in neuem Tab
      window.open(link, '_blank', 'noopener,noreferrer');
    }
    
    if (selectedLinks.length > 1) {
      showNotification('success', `${selectedLinks.length} Links werden heruntergeladen.`);
    }
  };

  const handleWeaponSkinAddSave = async (
    commonData: { preview: string; description: string; previewType: 'image' | 'video'; name: string; subCategory: string },
    items: Array<{ name: string; downloadLink: string }>
  ) => {
    setSubmitting(true);
    
    try {
      // Erstelle alle Items mit gemeinsamen Daten
      const createPromises = items.map(async (item) => {
        if (!item.downloadLink.trim()) {
          return null; // Überspringe Items ohne Download-Link
        }

        const finalSubCategory = commonData.subCategory || activeSubCategory || 'Pruda';
        // Kombiniere gemeinsamen Titel mit Item-Namen
        const fullName = commonData.name ? `${commonData.name} - ${item.name}` : item.name;

        // Stelle sicher, dass downloadLink nicht leer ist
        const normalizedDownloadLink = item.downloadLink.trim();
        if (!normalizedDownloadLink) {
          return null; // Überspringe Items ohne Download-Link
        }

        return await axios.post('/api/items', {
          category: 'waffenskins',
          subCategory: finalSubCategory,
          name: fullName.trim(),
          description: (commonData.description || `${item.name} Waffenskin`).trim(),
          preview: commonData.preview.trim(),
          previewType: commonData.previewType,
          downloadLink: normalizedDownloadLink,
          mainCategory: activeMainCategory || 'headshot',
          createdBy: user?.username || 'Unknown'
        }, {
          withCredentials: true
        });
      });

      await Promise.all(createPromises.filter(p => p !== null));
      
      setIsWeaponSkinAddModalOpen(false);
      loadItems();
      showNotification('success', `${items.filter(i => i.downloadLink.trim()).length} Waffenskins wurden erfolgreich erstellt.`);
    } catch (error: any) {
      showNotification('error', error.response?.data?.error || 'Fehler beim Erstellen der Waffenskins.');
    } finally {
      setSubmitting(false);
    }
  };

  // Browser-Notifications für Reports anfordern
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      // Optional: Automatisch anfordern oder nur bei Bedarf
      // Notification.requestPermission();
    }
  }, []);

  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;
    
    try {
      await axios.delete(`/api/items/${itemToDelete.id}`, {
        withCredentials: true
      });
      loadItems();
      setIsDeleteModalOpen(false);
      setItemToDelete(null);
      showNotification('success', `"${itemToDelete.name}" wurde erfolgreich gelöscht.`);
    } catch (error: any) {
      // Fehler beim Löschen
      showNotification('error', error.response?.data?.error || 'Fehler beim Löschen des Items.');
    }
  };

  const handleEditClick = (item: Item) => {
    setItemToEdit(item);
    setFormData({
      category: item.category,
      subCategory: item.subCategory || 'Alle',
      name: item.name,
      description: item.description,
      preview: item.preview,
      previewType: item.previewType,
      downloadLink: item.downloadLink || ''
    });
    setIsEditModalOpen(true);
  };

  const handleFileUpload = async (files: File[]) => {
    // Begrenze auf maximal 3 Dateien
    const filesToUpload = files.slice(0, 3);
    
    if (filesToUpload.length === 0) return;
    
    // Setze Dateien sofort, damit sie während des Uploads angezeigt werden
    setUploadedFiles(filesToUpload);
    setUploading(true);
    
    // Initialisiere Progress für alle Dateien mit 0%
    const initialProgress: Record<string, number> = {};
    filesToUpload.forEach((file, index) => {
      const fileId = `${file.name}-${file.size}-${index}`;
      initialProgress[fileId] = 0;
    });
    setUploadProgress(initialProgress);
    
    try {
      const uploadPromises = filesToUpload.map(async (file, index) => {
        const fileId = `${file.name}-${file.size}-${index}`;
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await axios.post('/api/upload', formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          },
          withCredentials: true,
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              setUploadProgress(prev => ({
                ...prev,
                [fileId]: percentCompleted
              }));
            }
          }
        });
        
        // Setze auf 100% wenn fertig
        setUploadProgress(prev => ({
          ...prev,
          [fileId]: 100
        }));
        
        return response.data.downloadUrl;
      });
      
      const downloadUrls = await Promise.all(uploadPromises);
      
      // Kombiniere alle URLs mit Komma und Leerzeichen
      const combinedUrl = downloadUrls.join(', ');
      
      setFormData(prev => ({ ...prev, downloadLink: combinedUrl }));
      showNotification('success', `${filesToUpload.length} Datei(en) erfolgreich hochgeladen.`);
    } catch (error: any) {
      showNotification('error', error.response?.data?.error || 'Fehler beim Hochladen der Dateien.');
      setUploadProgress({});
      // Entferne Dateien bei Fehler
      setUploadedFiles([]);
    } finally {
      setUploading(false);
      // Lösche Progress nach kurzer Verzögerung
      setTimeout(() => {
        setUploadProgress({});
      }, 1000);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      // Begrenze auf maximal 3 Dateien
      const filesToUpload = files.slice(0, 3);
      handleFileUpload(filesToUpload);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      // Begrenze auf maximal 3 Dateien
      const filesArray = Array.from(files).slice(0, 3);
      handleFileUpload(filesArray);
    }
  };

  const handlePreviewUpload = async (file: File) => {
    setPreviewUploading(true);
    setPreviewUploadProgress(0);
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await axios.post('/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        withCredentials: true,
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setPreviewUploadProgress(percentCompleted);
          }
        }
      });
      
      if (response.data.downloadUrl) {
        // Prüfe Dateityp und setze Preview-Typ automatisch
        const fileName = file.name.toLowerCase();
        const isVideo = fileName.endsWith('.mp4') || fileName.endsWith('.webm') || fileName.endsWith('.mov') || fileName.endsWith('.ogg');
        const isImage = fileName.endsWith('.jpg') || fileName.endsWith('.jpeg') || fileName.endsWith('.png') || fileName.endsWith('.gif') || fileName.endsWith('.webp');
        
        setFormData(prev => ({
          ...prev,
          preview: response.data.downloadUrl,
          previewType: isVideo ? 'video' : isImage ? 'image' : prev.previewType
        }));
        setPreviewUploadedFile(file);
        setPreviewUploadProgress(100);
        showNotification('success', 'Preview erfolgreich hochgeladen.');
      }
    } catch (error: any) {
      showNotification('error', error.response?.data?.error || 'Fehler beim Hochladen des Previews.');
      setPreviewUploadProgress(0);
    } finally {
      setPreviewUploading(false);
      // Lösche Progress nach kurzer Verzögerung
      setTimeout(() => {
        setPreviewUploadProgress(0);
      }, 1000);
    }
  };

  const handlePreviewDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setPreviewIsDragOver(true);
  };

  const handlePreviewDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setPreviewIsDragOver(false);
  };

  const handlePreviewDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setPreviewIsDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handlePreviewUpload(files[0]);
    }
  };

  const handlePreviewFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handlePreviewUpload(files[0]);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemToEdit) return;

    // Validierung für Discord-Links
    const previewUrl = formData.preview.trim();
    if (previewUrl.includes('discord.com')) {
      if (formData.previewType === 'image') {
        const hasImageExtension = /\.(jpg|jpeg|png|gif|webp)$/i.test(previewUrl);
        if (!hasImageExtension) {
          showNotification('error', 'Discord-Links müssen eine Bild-Endung haben (z.B. .jpg, .png).');
          return;
        }
      } else if (formData.previewType === 'video') {
        // Prüfe ob es ein YouTube-Link ist
        const isYouTube = isYouTubeUrl(previewUrl);
        // Oder ob es eine Video-Datei-Endung hat
        const hasVideoExtension = /\.(mp4|webm|mov)$/i.test(previewUrl);
        
        if (!isYouTube && !hasVideoExtension) {
          showNotification('error', 'Video-Link muss ein YouTube-Link oder eine Video-Datei sein (z.B. .mp4, .webm).');
          return;
        }
      }
    }

    setSubmitting(true);

    try {
      // Für Kategorien ohne Unterkategorien setze 'Alle' als Standard
      const finalSubCategory = (formData.category === 'programme' || formData.category === 'booster' || formData.category === 'other' || formData.category === 'userleaks')
        ? 'Alle'
        : formData.subCategory;

      // Normalisiere Download-Links: Ersetze Zeilenumbrüche durch Kommas
      let normalizedDownloadLink = formData.downloadLink;
      if (normalizedDownloadLink) {
        normalizedDownloadLink = normalizedDownloadLink
          .split(/[\n\r]/)
          .map(link => link.trim())
          .filter(link => link.length > 0)
          .join(', ');
      }

      await axios.put(`/api/items/${itemToEdit.id}`, {
        ...formData,
        downloadLink: normalizedDownloadLink || '',
        subCategory: finalSubCategory,
        mainCategory: activeMainCategory || itemToEdit.mainCategory || null
      }, {
        withCredentials: true
      });

      setIsEditModalOpen(false);
      setItemToEdit(null);
      setFormData({
        category: activeCategory,
        subCategory: activeSubCategory || 'Alle',
        name: '',
        description: '',
        preview: '',
        previewType: 'image',
        downloadLink: ''
      });
      loadItems();
      showNotification('success', `"${formData.name}" wurde erfolgreich bearbeitet.`);
    } catch (error: any) {
      // Fehler beim Bearbeiten
      if (error.response?.data?.error) {
        showNotification('error', error.response.data.error);
      } else {
        showNotification('error', 'Fehler beim Bearbeiten des Items.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.dashboard}>
        <div className={styles.loading}>Lädt...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const avatarUrl = user.avatar 
    ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`
    : `https://cdn.discordapp.com/embed/avatars/${parseInt(user.discriminator) % 5}.png`;

  const hasBotAccess = user?.roles?.some(role => {
    const roleLower = role.toLowerCase().trim();
    return (roleLower.includes('bot') && roleLower.includes('acces')) || 
           (roleLower.includes('bot') && roleLower.includes('access')) ||
           roleLower === 'owner';
  });

  const hasExterneLeakerRole = user?.roles?.some(role => {
    const roleLower = role.toLowerCase().trim();
    // Prüfe auf verschiedene Varianten: "externe leaker", "externeleaker", "leaker", etc.
    return (roleLower.includes('externe') && roleLower.includes('leaker')) ||
           roleLower.includes('externeleaker') ||
           (roleLower.includes('leaker') && !roleLower.includes('user') && !roleLower.includes('member'));
  });

  const hasTeamRole = user?.roles?.some(role => {
    const roleLower = role.toLowerCase().trim();
    // Prüfe auf exakte Übereinstimmung oder ob der Rollenname die Wörter enthält
    const matches = roleLower === 'owner' || 
                    roleLower === 'admin' || 
                    roleLower === 'supporter' ||
                    roleLower.includes('owner') ||
                    roleLower.includes('admin') ||
                    roleLower.includes('supporter');
    if (matches) {
      // hasTeamRole gefunden
    }
    return matches;
  });
  
  // Debug: Zeige alle Rollen
  if (user?.roles) {
    // User Rollen und hasTeamRole
  }

  const hasBoosterRole = user?.roles?.some(role => {
    const roleLower = role.toLowerCase().trim();
    return roleLower.includes('booster') || roleLower.includes('boost');
  });

  return (
    <div className={styles.dashboard}>
      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div 
          className={styles.mobileOverlay}
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`${styles.sidebar} ${sidebarCollapsed ? styles.collapsed : ''} ${mobileMenuOpen ? styles.mobileOpen : ''}`}>
        <div className={styles.sidebarHeader}>
          {!sidebarCollapsed && (
            <div className={styles.logo}>
              <FontAwesomeIcon icon={faBolt} className={styles.logoIcon} />
              <span className={styles.logoText}>Fast Settings</span>
            </div>
          )}
          <button 
            className={styles.sidebarToggle}
            onClick={() => {
              setSidebarCollapsed(!sidebarCollapsed);
              setMobileMenuOpen(false);
            }}
            type="button"
            aria-label="Sidebar umschalten"
          >
            <FontAwesomeIcon icon={sidebarCollapsed ? faBars : faChevronLeft} />
          </button>
        </div>

        <nav className={styles.sidebarNav}>
          <button
            className={`${styles.navItem} ${location.pathname === '/dashboard' && !activeCategory ? styles.active : ''}`}
            onClick={() => {
              setActiveCategory('' as any);
              navigate('/dashboard');
              setMobileMenuOpen(false);
            }}
            type="button"
          >
            <FontAwesomeIcon icon={faHome} />
            {!sidebarCollapsed && <span>Dashboard</span>}
          </button>

          <div className={styles.navSection}>
            {!sidebarCollapsed && <div className={styles.navSectionTitle}>Kategorien</div>}
            
            {/* Headshot */}
            <button
              className={`${styles.navItem} ${activeMainCategory === 'headshot' && !activeCategory ? styles.active : ''}`}
              onClick={() => {
                const newExpanded = expandedMainCategory === 'headshot' ? null : 'headshot';
                setExpandedMainCategory(newExpanded);
                setActiveMainCategory(newExpanded ? 'headshot' : '');
                if (!newExpanded) {
                  setActiveCategory('');
                }
                setMobileMenuOpen(false);
              }}
              type="button"
            >
              <FontAwesomeIcon icon={expandedMainCategory === 'headshot' ? faChevronDown : faChevronRight} />
              {!sidebarCollapsed && <span>Headshot</span>}
            </button>
            {expandedMainCategory === 'headshot' && !sidebarCollapsed && (
              <>
                <button
                  className={`${styles.navItem} ${activeCategory === 'nves' && activeMainCategory === 'headshot' ? styles.active : ''}`}
                  onClick={() => {
                    setActiveCategory('nves');
                    setActiveMainCategory('headshot');
                    setMobileMenuOpen(false);
                  }}
                  type="button"
                >
                  <FontAwesomeIcon icon={faEye} />
                  <span>NVEs</span>
                </button>
                <button
                  className={`${styles.navItem} ${activeCategory === 'mods' && activeMainCategory === 'headshot' ? styles.active : ''}`}
                  onClick={() => {
                    setActiveCategory('mods');
                    setActiveMainCategory('headshot');
                    setMobileMenuOpen(false);
                  }}
                  type="button"
                >
                  <FontAwesomeIcon icon={faPuzzlePiece} />
                  <span>Mods</span>
                </button>
                <button
                  className={`${styles.navItem} ${activeCategory === 'soundpacks' && activeMainCategory === 'headshot' ? styles.active : ''}`}
                  onClick={() => {
                    setActiveCategory('soundpacks');
                    setActiveMainCategory('headshot');
                    setMobileMenuOpen(false);
                  }}
                  type="button"
                >
                  <FontAwesomeIcon icon={faMusic} />
                  <span>Soundpacks</span>
                </button>
                <button
                  className={`${styles.navItem} ${activeCategory === 'citizen' && activeMainCategory === 'headshot' ? styles.active : ''}`}
                  onClick={() => {
                    setActiveCategory('citizen');
                    setActiveMainCategory('headshot');
                    setMobileMenuOpen(false);
                  }}
                  type="button"
                >
                  <FontAwesomeIcon icon={faCar} />
                  <span>Citizen</span>
                </button>
                <button
                  className={`${styles.navItem} ${activeCategory === 'reshade' && activeMainCategory === 'headshot' ? styles.active : ''}`}
                  onClick={() => {
                    setActiveCategory('reshade');
                    setActiveMainCategory('headshot');
                    setMobileMenuOpen(false);
                  }}
                  type="button"
                >
                  <FontAwesomeIcon icon={faBolt} />
                  <span>Reshade</span>
                </button>
                <button
                  className={`${styles.navItem} ${activeCategory === 'waffenskins' && activeMainCategory === 'headshot' ? styles.active : ''}`}
                  onClick={() => {
                    setActiveCategory('waffenskins');
                    setActiveMainCategory('headshot');
                    setMobileMenuOpen(false);
                  }}
                  type="button"
                >
                  <FontAwesomeIcon icon={faPuzzlePiece} />
                  <span>Waffenskins</span>
                </button>
              </>
            )}

            {/* Bodyshot */}
            <button
              className={`${styles.navItem} ${activeMainCategory === 'bodyshot' && !activeCategory ? styles.active : ''}`}
              onClick={() => {
                const newExpanded = expandedMainCategory === 'bodyshot' ? null : 'bodyshot';
                setExpandedMainCategory(newExpanded);
                setActiveMainCategory(newExpanded ? 'bodyshot' : '');
                if (!newExpanded) {
                  setActiveCategory('');
                }
                setMobileMenuOpen(false);
              }}
              type="button"
            >
              <FontAwesomeIcon icon={expandedMainCategory === 'bodyshot' ? faChevronDown : faChevronRight} />
              {!sidebarCollapsed && <span>Bodyshot</span>}
            </button>
            {expandedMainCategory === 'bodyshot' && !sidebarCollapsed && (
              <>
                <button
                  className={`${styles.navItem} ${activeCategory === 'citizen' && activeMainCategory === 'bodyshot' ? styles.active : ''}`}
                  onClick={() => {
                    setActiveCategory('citizen');
                    setActiveMainCategory('bodyshot');
                    setMobileMenuOpen(false);
                  }}
                  type="button"
                >
                  <FontAwesomeIcon icon={faCar} />
                  <span>Citizen</span>
                </button>
                <button
                  className={`${styles.navItem} ${activeCategory === 'mods' && activeMainCategory === 'bodyshot' ? styles.active : ''}`}
                  onClick={() => {
                    setActiveCategory('mods');
                    setActiveMainCategory('bodyshot');
                    setMobileMenuOpen(false);
                  }}
                  type="button"
                >
                  <FontAwesomeIcon icon={faPuzzlePiece} />
                  <span>Mods</span>
                </button>
                <button
                  className={`${styles.navItem} ${activeCategory === 'soundpacks' && activeMainCategory === 'bodyshot' ? styles.active : ''}`}
                  onClick={() => {
                    setActiveCategory('soundpacks');
                    setActiveMainCategory('bodyshot');
                    setMobileMenuOpen(false);
                  }}
                  type="button"
                >
                  <FontAwesomeIcon icon={faMusic} />
                  <span>Soundpacks</span>
                </button>
                <button
                  className={`${styles.navItem} ${activeCategory === 'reshade' && activeMainCategory === 'bodyshot' ? styles.active : ''}`}
                  onClick={() => {
                    setActiveCategory('reshade');
                    setActiveMainCategory('bodyshot');
                    setMobileMenuOpen(false);
                  }}
                  type="button"
                >
                  <FontAwesomeIcon icon={faBolt} />
                  <span>Reshade</span>
                </button>
                <button
                  className={`${styles.navItem} ${activeCategory === 'waffenskins' && activeMainCategory === 'bodyshot' ? styles.active : ''}`}
                  onClick={() => {
                    setActiveCategory('waffenskins');
                    setActiveMainCategory('bodyshot');
                    setMobileMenuOpen(false);
                  }}
                  type="button"
                >
                  <FontAwesomeIcon icon={faBolt} />
                  <span>Waffenskins</span>
                </button>
              </>
            )}

            {/* Programme */}
            <button
              className={`${styles.navItem} ${activeCategory === 'programme' ? styles.active : ''}`}
              onClick={() => {
                setActiveCategory('programme');
                setActiveMainCategory('programme');
                setMobileMenuOpen(false);
              }}
              type="button"
            >
              <FontAwesomeIcon icon={faPuzzlePiece} />
              {!sidebarCollapsed && <span>Programme</span>}
            </button>

            {/* Booster */}
            <button
              className={`${styles.navItem} ${activeCategory === 'booster' ? styles.active : ''}`}
              onClick={() => {
                setActiveCategory('booster');
                setActiveMainCategory('booster');
                setMobileMenuOpen(false);
              }}
              type="button"
            >
              <FontAwesomeIcon icon={faBolt} />
              {!sidebarCollapsed && <span>Booster</span>}
            </button>

            {/* Other */}
            <button
              className={`${styles.navItem} ${activeCategory === 'other' ? styles.active : ''}`}
              onClick={() => {
                setActiveCategory('other');
                setActiveMainCategory('other');
                setMobileMenuOpen(false);
              }}
              type="button"
            >
              <FontAwesomeIcon icon={faPuzzlePiece} />
              {!sidebarCollapsed && <span>Other</span>}
            </button>

            {/* User Leaks */}
            <button
              className={`${styles.navItem} ${activeCategory === 'userleaks' ? styles.active : ''}`}
              onClick={() => {
                setActiveCategory('userleaks');
                setActiveMainCategory('userleaks');
                setMobileMenuOpen(false);
              }}
              type="button"
            >
              <FontAwesomeIcon icon={faUser} />
              {!sidebarCollapsed && <span>User Leaks</span>}
            </button>
          </div>

          {/* Chat */}
          <div className={styles.navSection}>
            {!sidebarCollapsed && <div className={styles.navSectionTitle}>Community</div>}
            <button
              className={`${styles.navItem} ${activeCategory === 'chat' ? styles.active : ''}`}
              onClick={() => {
                setActiveCategory('chat');
                setMobileMenuOpen(false);
              }}
              type="button"
            >
              <FontAwesomeIcon icon={faComments} />
              {!sidebarCollapsed && <span>Global Chat</span>}
            </button>
          </div>

          {(hasTeamRole || hasBotAccess) && (
            <div className={styles.navSection}>
              {!sidebarCollapsed && <div className={styles.navSectionTitle}>Admin</div>}
              {hasTeamRole && (
                <button
                  className={`${styles.navItem} ${activeCategory === 'admin' && adminView === 'reports' ? styles.active : ''}`}
                  onClick={() => {
                    setActiveCategory('admin');
                    setAdminView('reports');
                    setMobileMenuOpen(false);
                  }}
                  type="button"
                >
                  <FontAwesomeIcon icon={faShieldAlt} />
                  {!sidebarCollapsed && <span>Reports</span>}
                </button>
              )}
              {hasBotAccess && (
                <button
                  className={`${styles.navItem} ${activeCategory === 'admin' && adminView === 'blacklist' ? styles.active : ''}`}
                  onClick={() => {
                    setActiveCategory('admin');
                    setAdminView('blacklist');
                    setMobileMenuOpen(false);
                  }}
                  type="button"
                >
                  <FontAwesomeIcon icon={faTimesCircle} />
                  {!sidebarCollapsed && <span>Blacklist</span>}
                </button>
              )}
            </div>
          )}

          <div className={styles.navSection}>
            {!sidebarCollapsed && <div className={styles.navSectionTitle}>Navigation</div>}
            <button
              className={`${styles.navItem} ${location.pathname === '/partner' ? styles.active : ''}`}
              onClick={() => {
                navigate('/partner');
                setMobileMenuOpen(false);
              }}
              type="button"
            >
              <FontAwesomeIcon icon={faHandshake} />
              {!sidebarCollapsed && <span>Partner</span>}
            </button>
            <button
              className={`${styles.navItem} ${location.pathname === '/statistics' ? styles.active : ''}`}
              onClick={() => {
                navigate('/statistics');
                setMobileMenuOpen(false);
              }}
              type="button"
            >
              <FontAwesomeIcon icon={faChartBar} />
              {!sidebarCollapsed && <span>Statistiken</span>}
            </button>
            <button
              className={`${styles.navItem} ${location.pathname === '/status' ? styles.active : ''}`}
              onClick={() => {
                navigate('/status');
                setMobileMenuOpen(false);
              }}
              type="button"
            >
              <FontAwesomeIcon icon={faServer} />
              {!sidebarCollapsed && <span>Status</span>}
            </button>
          </div>
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.userInfo}>
            <img src={avatarUrl} alt={user.username} className={styles.userAvatar} />
            {!sidebarCollapsed && (
              <div className={styles.userDetails}>
                <div className={styles.userName}>{user.username}</div>
                <div className={styles.userRole}>{user.role}</div>
              </div>
            )}
          </div>
          {!sidebarCollapsed && (
            <div className={styles.userActions}>
              <button
                className={styles.userActionButton}
                onClick={() => navigate('/account')}
                type="button"
              >
                <FontAwesomeIcon icon={faUser} />
              </button>
              <button
                className={styles.userActionButton}
                onClick={handleLogout}
                type="button"
              >
                <FontAwesomeIcon icon={faSignOutAlt} />
              </button>
            </div>
          )}
        </div>
      </aside>

      <div className={styles.mainArea}>
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <button
              className={styles.mobileMenuButton}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              type="button"
              aria-label="Menü öffnen"
            >
              <FontAwesomeIcon icon={faBars} />
            </button>
            <h1 className={styles.pageTitle}>
              {(activeCategory === 'nves' && 'NVEs') ||
               (activeCategory === 'mods' && 'Mods') ||
               (activeCategory === 'citizen' && 'Citizen') ||
               (activeCategory === 'soundpacks' && 'Soundpacks') ||
               (activeCategory === 'reshade' && 'Reshade') ||
               (activeCategory === 'waffenskins' && 'Waffenskins') ||
               (activeCategory === 'programme' && 'Programme') ||
               (activeCategory === 'booster' && 'Booster') ||
               (activeCategory === 'other' && 'Other') ||
               (activeCategory === 'userleaks' && 'User Leaks') ||
               (activeCategory === 'chat' && 'Global Chat') ||
               (!activeCategory && 'Dashboard')}
            </h1>
          </div>

        </header>

        {/* Main Content */}
        <main className={styles.mainContent}>
        {/* Sub Categories */}
        {activeCategory && activeCategory !== 'admin' && activeCategory !== 'chat' && activeMainCategory && 
         (activeMainCategory === 'headshot' || activeMainCategory === 'bodyshot') && (
          <div className={styles.subCategories}>
            {(() => {
              // Bei Bodyshot: Nur "Alle" und "Neu Hinzugefügt" für citizen, mods, soundpacks, reshade, waffenskins
              if (activeMainCategory === 'bodyshot' && (activeCategory === 'citizen' || activeCategory === 'mods' || activeCategory === 'soundpacks' || activeCategory === 'reshade' || activeCategory === 'waffenskins')) {
                return ['Alle', 'Neu Hinzugefügt'].map((subCat) => (
                  <button
                    key={subCat}
                    className={`${styles.subCategoryButton} ${activeSubCategory === subCat ? styles.active : ''}`}
                    onClick={() => setActiveSubCategory(subCat)}
                  >
                    {subCat}
                  </button>
                ));
              }
              // Bei Headshot: Alle Unterkategorien
              return (activeCategory === 'nves' 
                ? subCategories.nves 
                : activeCategory === 'mods' 
                ? subCategories.mods 
                : activeCategory === 'citizen'
                ? subCategories.citizen
                : activeCategory === 'programme'
                ? subCategories.programme
                : activeCategory === 'booster'
                ? subCategories.booster
                : activeCategory === 'other'
                ? subCategories.other
                : activeCategory === 'userleaks'
                ? subCategories.userleaks
                : activeCategory === 'reshade'
                ? subCategories.reshade
                : activeCategory === 'waffenskins'
                ? subCategories.waffenskins
                : subCategories.soundpacks
              ).map((subCat) => (
                <button
                  key={subCat}
                  className={`${styles.subCategoryButton} ${activeSubCategory === subCat ? styles.active : ''}`}
                  onClick={() => setActiveSubCategory(subCat)}
                >
                  {subCat}
                </button>
              ));
            })()}
          </div>
        )}

        {/* Add Button */}
        {((hasBotAccess || 
           (hasExterneLeakerRole && activeCategory !== 'userleaks') || 
           (activeCategory === 'userleaks' && (user?.roleIds?.includes('1440440404083474534') || false))) && 
          activeCategory && 
          activeCategory !== 'admin' && 
          (activeMainCategory || activeCategory === 'userleaks' || activeCategory === 'programme' || activeCategory === 'booster' || activeCategory === 'other' || activeCategory === 'reshade' || activeCategory === 'waffenskins')) && (
          <div className={styles.addButtonContainer}>
            <button 
              className={styles.addButton}
              onClick={() => {
                // Spezielles Modal für waffenskins bei headshot
                if (activeCategory === 'waffenskins' && activeMainCategory === 'headshot') {
                  setIsWeaponSkinAddModalOpen(true);
                  return;
                }
                setIsModalOpen(true);
                const autoPreviewType = (activeCategory === 'nves' || activeCategory === 'soundpacks' || activeCategory === 'citizen') ? 'video' : 'image';
                const categorySubs = activeCategory === 'nves' 
                  ? subCategories.nves 
                  : activeCategory === 'mods' 
                  ? subCategories.mods 
                  : activeCategory === 'citizen'
                  ? subCategories.citizen
                  : activeCategory === 'programme'
                  ? subCategories.programme
                  : activeCategory === 'booster'
                  ? subCategories.booster
                  : activeCategory === 'other'
                  ? subCategories.other
                  : activeCategory === 'userleaks'
                  ? subCategories.userleaks
                  : activeCategory === 'reshade'
                  ? subCategories.reshade
                  : subCategories.soundpacks;
                // Für Kategorien ohne Unterkategorien setze 'Alle' als Standard
                // Für Kategorien mit Unterkategorien: Nimm die erste verfügbare (ohne "Alle" und "Neu Hinzugefügt")
                let defaultSubCategory = 'Alle';
                if (activeCategory === 'programme' || activeCategory === 'booster' || activeCategory === 'other' || activeCategory === 'userleaks') {
                  defaultSubCategory = 'Alle';
                } else if (categorySubs && categorySubs.length > 0) {
                  // Filtere "Alle" und "Neu Hinzugefügt" raus und nimm die erste verfügbare
                  const availableSubs = categorySubs.filter(sub => sub !== 'Alle' && sub !== 'Neu Hinzugefügt');
                  defaultSubCategory = availableSubs.length > 0 ? availableSubs[0] : categorySubs[0];
                }

                setFormData({
                  category: activeCategory,
                  subCategory: defaultSubCategory,
                  name: '',
                  description: '',
                  preview: '',
                  previewType: autoPreviewType,
                  downloadLink: ''
                });
                setDownloadType('link');
                setUploadedFiles([]);
                setIsDragOver(false);
                setPreviewType('link');
                setPreviewUploadedFile(null);
                setPreviewIsDragOver(false);
              }}
            >
              <FontAwesomeIcon icon={faPlus} />
              <span>Hinzufügen</span>
            </button>
          </div>
        )}

        {/* Content */}
        <div className={styles.content}>
          {location.pathname === '/statistics' ? (
            <Statistics />
          ) : activeCategory === 'chat' ? (
            <div className={styles.chatView}>
              <div className={styles.chatMessages} id="chat-messages">
                {chatMessages.length === 0 ? (
                  <div className={styles.chatEmpty}>
                    <p>Noch keine Nachrichten. Sei der Erste!</p>
                  </div>
                ) : (
                  chatMessages.map((msg) => {
                    const avatarURL = msg.avatar 
                      ? `https://cdn.discordapp.com/avatars/${msg.userId}/${msg.avatar}.png`
                      : `https://cdn.discordapp.com/embed/avatars/${parseInt(msg.discriminator || '0') % 5}.png`;
                    
                    const date = new Date(msg.createdAt);
                    const formattedTime = date.toLocaleTimeString('de-DE', {
                      hour: '2-digit',
                      minute: '2-digit'
                    });
                    const isToday = date.toDateString() === new Date().toDateString();
                    const formattedDate = isToday 
                      ? formattedTime
                      : date.toLocaleDateString('de-DE', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit'
                        });

                    return (
                      <div key={msg.id} className={styles.chatMessage}>
                        <img 
                          src={avatarURL} 
                          alt={msg.username}
                          className={styles.chatAvatar}
                        />
                        <div className={styles.chatMessageContent}>
                          <div className={styles.chatMessageHeader}>
                            <span 
                              className={styles.chatUsername}
                              onClick={() => handleChatUsernameClick(msg)}
                              style={{ cursor: 'pointer' }}
                            >
                              {msg.displayName ? msg.displayName : msg.username}
                            </span>
                            <span className={styles.chatTime}>{formattedDate}</span>
                          </div>
                          <p className={styles.chatMessageText}>{renderMessageWithEmojis(msg.message)}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className={styles.chatInputContainer}>
                <button
                  className={styles.chatEmojiButton}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    // Emoji button clicked
                    if (!emojiPickerOpen) {
                      loadStandardEmojis();
                    }
                    setEmojiPickerOpen(!emojiPickerOpen);
                  }}
                  type="button"
                  title="Emojis"
                >
                  <FontAwesomeIcon icon={faSmile} />
                </button>
                <input
                  type="text"
                  className={styles.chatInput}
                  placeholder="Nachricht schreiben..."
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendChatMessage();
                    }
                  }}
                  maxLength={1000}
                  disabled={chatLoading}
                />
                <button
                  className={styles.chatSendButton}
                  onClick={sendChatMessage}
                  disabled={!chatMessage.trim() || chatLoading}
                  type="button"
                >
                  <FontAwesomeIcon icon={faArrowRight} />
                </button>
                
                {emojiPickerOpen && (
                  <>
                    <div 
                      className={styles.emojiPickerOverlay}
                      onClick={closeEmojiPicker}
                    />
                    <div className={styles.emojiPicker} onClick={(e) => e.stopPropagation()}>
                      <div className={styles.emojiPickerHeader}>
                        <h3>Emojis</h3>
                        <button
                          className={styles.emojiPickerClose}
                          onClick={closeEmojiPicker}
                          type="button"
                        >
                          <FontAwesomeIcon icon={faTimes} />
                        </button>
                      </div>
                      <div className={styles.emojiPickerSearch}>
                        <FontAwesomeIcon icon={faSearch} className={styles.emojiPickerSearchIcon} />
                        <input
                          type="text"
                          placeholder="Emojis suchen..."
                          value={emojiSearchQuery}
                          onChange={(e) => setEmojiSearchQuery(e.target.value)}
                          className={styles.emojiPickerSearchInput}
                          onClick={(e) => e.stopPropagation()}
                        />
                        {emojiSearchQuery && (
                          <button
                            className={styles.emojiPickerSearchClear}
                            onClick={() => setEmojiSearchQuery('')}
                            type="button"
                          >
                            <FontAwesomeIcon icon={faTimes} />
                          </button>
                        )}
                      </div>
                      <div className={styles.emojiPickerContent}>
                      {emojiPickerLoading ? (
                        <div className={styles.emojiPickerLoading}>Lade Emojis...</div>
                      ) : Object.keys(standardEmojis).length === 0 ? (
                        <div className={styles.emojiPickerEmpty}>
                          Keine Emojis verfügbar.
                        </div>
                      ) : (() => {
                        const filteredEmojis = getFilteredEmojis();
                        const filteredKeys = Object.keys(filteredEmojis);
                        return filteredKeys.length === 0 ? (
                          <div className={styles.emojiPickerEmpty}>
                            Keine Emojis gefunden für "{emojiSearchQuery}".
                          </div>
                        ) : (
                          Object.entries(filteredEmojis).map(([category, emojis]: [string, any]) => (
                            <div key={category} className={styles.emojiPickerGuild}>
                              <div className={styles.emojiPickerGuildName}>{category}</div>
                              <div className={styles.emojiPickerEmojis}>
                                {emojis.map((emoji: string, index: number) => (
                                  <button
                                    key={`${category}-${index}`}
                                    className={styles.emojiPickerEmoji}
                                    onClick={() => handleEmojiClick(emoji)}
                                    type="button"
                                    title={emoji}
                                  >
                                    <span className={styles.emojiPickerEmojiText}>{emoji}</span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))
                        );
                      })()}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : activeCategory === 'admin' ? (
            <div className={styles.adminView}>
              {adminView === 'reports' && (
                <div className={styles.reportsView}>
                  <div className={styles.adminHeader}>
                    <h2 className={styles.adminTitle}>
                      <FontAwesomeIcon icon={faShieldAlt} />
                      Reports Verwaltung
                    </h2>
                    <button
                      className={styles.refreshButton}
                      onClick={loadReports}
                      disabled={reportsLoading}
                    >
                      <FontAwesomeIcon icon={faArrowRight} />
                      Aktualisieren
                    </button>
                  </div>

                  {reportsLoading ? (
                    <div className={styles.loading}>Lädt Reports...</div>
                  ) : reports.length === 0 ? (
                    <div className={styles.emptyState}>
                      <p>Keine Reports vorhanden.</p>
                    </div>
                  ) : (
                    <div className={styles.reportsList}>
                      {reports.map((report) => {
                        const date = new Date(report.createdAt);
                        const formattedDate = date.toLocaleDateString('de-DE', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        });

                        const getStatusIcon = () => {
                          switch (report.status) {
                            case 'resolved':
                              return faCheckCircle;
                            case 'rejected':
                              return faTimesCircle;
                            default:
                              return faExclamationCircle;
                          }
                        };

                        const getStatusColor = () => {
                          switch (report.status) {
                            case 'resolved':
                              return '#00FF00';
                            case 'rejected':
                              return '#FF3333';
                            default:
                              return '#FFA500';
                          }
                        };

                        const getReportTypeLabel = () => {
                          switch (report.reportType) {
                            case 'expired_link':
                              return 'Abgelaufener Link';
                            case 'broken_link':
                              return 'Defekter Link';
                            case 'wrong_content':
                              return 'Falscher Inhalt';
                            default:
                              return 'Sonstiges';
                          }
                        };

                        return (
                          <div key={report.id} className={styles.reportCard}>
                            <div className={styles.reportHeader}>
                              <div className={styles.reportInfo}>
                                <div className={styles.reportStatus} style={{ color: getStatusColor() }}>
                                  <FontAwesomeIcon icon={getStatusIcon()} />
                                  <span>{report.status === 'pending' ? 'Ausstehend' : report.status === 'resolved' ? 'Gelöst' : 'Abgelehnt'}</span>
                                </div>
                                <div className={styles.reportType}>
                                  {getReportTypeLabel()}
                                </div>
                              </div>
                              <div className={styles.reportDate}>{formattedDate}</div>
                            </div>
                            
                            <div className={styles.reportContent}>
                              <div className={styles.reportItem}>
                                <strong>Item:</strong> {report.itemName || 'Unbekannt'} (ID: {report.itemId || 'N/A'})
                                {report.itemId && reportDiscordInfo[String(report.id)]?.itemInfo && (
                                  <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                    <strong>Erstellt von:</strong> {reportDiscordInfo[String(report.id)].itemInfo?.username || 'Unbekannt'}
                                    {reportDiscordInfo[String(report.id)].itemInfo?.discriminator && reportDiscordInfo[String(report.id)].itemInfo.discriminator !== '0' && (
                                      <>#{reportDiscordInfo[String(report.id)].itemInfo.discriminator}</>
                                    )}
                                    {report.itemCreatedBy && (
                                      <> (ID: {report.itemCreatedBy})</>
                                    )}
                                  </div>
                                )}
                              </div>
                              <div className={styles.reportDescription}>
                                <strong>Beschreibung:</strong>
                                <p>{report.description}</p>
                              </div>
                              <div className={styles.reportAuthor}>
                                <strong>Gemeldet von:</strong> {
                                  reportDiscordInfo[String(report.id)]?.reporterInfo ? (
                                    <>
                                      {reportDiscordInfo[String(report.id)].reporterInfo.username}
                                      {reportDiscordInfo[String(report.id)].reporterInfo.discriminator && reportDiscordInfo[String(report.id)].reporterInfo.discriminator !== '0' && (
                                        <>#{reportDiscordInfo[String(report.id)].reporterInfo.discriminator}</>
                                      )}
                                      {report.reportedBy && report.reportedBy !== 'anonymous' && report.reportedBy !== 'Unbekannt' && (
                                        <> (ID: {report.reportedBy})</>
                                      )}
                                    </>
                                  ) : report.reportedBy && report.reportedBy !== 'anonymous' && report.reportedBy !== 'Unbekannt' ? (
                                    <>ID: {report.reportedBy}</>
                                  ) : (
                                    'Unbekannt'
                                  )
                                }
                              </div>
                            </div>
                            <div className={styles.reportActions}>
                              <button
                                className={styles.removeButton}
                                onClick={() => handleDeleteReport(String(report.id))}
                                title="Report löschen"
                              >
                                <FontAwesomeIcon icon={faTrash} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
              {adminView === 'blacklist' && (
                <div className={styles.blacklistView}>
                  <div className={styles.adminHeader}>
                    <h2 className={styles.adminTitle}>
                      <FontAwesomeIcon icon={faTimesCircle} />
                      Blacklist Verwaltung
                    </h2>
                    <div className={styles.adminHeaderActions}>
                      <button
                        className={styles.addButton}
                        onClick={() => setIsBlacklistModalOpen(true)}
                      >
                        <FontAwesomeIcon icon={faPlus} />
                        Hinzufügen
                      </button>
                      <button
                        className={styles.refreshButton}
                        onClick={loadBlacklist}
                        disabled={blacklistLoading}
                      >
                        <FontAwesomeIcon icon={faArrowRight} />
                        Aktualisieren
                      </button>
                    </div>
                  </div>

                  {blacklistLoading ? (
                    <div className={styles.loading}>Lädt Blacklist...</div>
                  ) : blacklist.length === 0 ? (
                    <div className={styles.emptyState}>
                      <p>Keine Einträge auf der Blacklist.</p>
                    </div>
                  ) : (
                    <div className={styles.blacklistList}>
                      {blacklist.map((entry) => {
                        const date = new Date(entry.createdAt);
                        const formattedDate = date.toLocaleDateString('de-DE', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        });

                        const avatarUrl = entry.avatar 
                          ? `https://cdn.discordapp.com/avatars/${entry.userId}/${entry.avatar}.png`
                          : `https://cdn.discordapp.com/embed/avatars/${parseInt(entry.discriminator || '0') % 5}.png`;

                        return (
                          <div key={entry.id} className={styles.blacklistCard}>
                            <div className={styles.blacklistHeader}>
                              <div className={styles.blacklistUser}>
                                <img 
                                  src={avatarUrl} 
                                  alt={entry.username}
                                  className={styles.blacklistAvatar}
                                />
                                <div className={styles.blacklistUserInfo}>
                                  <div className={styles.blacklistUsername}>
                                    {entry.username}
                                    {entry.discriminator && entry.discriminator !== '0' && (
                                      <span className={styles.blacklistDiscriminator}>#{entry.discriminator}</span>
                                    )}
                                  </div>
                                  <div className={styles.blacklistUserId}>ID: {entry.userId}</div>
                                </div>
                              </div>
                              <button
                                className={styles.removeButton}
                                onClick={() => handleRemoveBlacklist(entry.userId)}
                                title="Von Blacklist entfernen"
                              >
                                <FontAwesomeIcon icon={faTrash} />
                              </button>
                            </div>
                            
                            {entry.reason && (
                              <div className={styles.blacklistReason}>
                                <strong>Grund:</strong> {entry.reason}
                              </div>
                            )}
                            
                            <div className={styles.blacklistFooter}>
                              <div className={styles.blacklistDate}>
                                Hinzugefügt: {formattedDate}
                              </div>
                              <div className={styles.blacklistAddedBy}>
                                Von: {entry.addedBy || 'Unbekannt'}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : !activeCategory ? (
            <div className={styles.dashboardOverview}>
              {/* Welcome Section */}
              <div className={styles.welcomeSection}>
                <div className={styles.welcomeContent}>
                  <h1 className={styles.welcomeTitle}>
                    Willkommen zurück, <span className={styles.usernameHighlight}>{user?.username}</span>!
                  </h1>
                  <p className={styles.welcomeSubtitle}>
                    Hier ist eine Übersicht über deine Fast Settings
                  </p>
                </div>
                <div className={styles.welcomeIcon}>
                  <FontAwesomeIcon icon={faBolt} />
                </div>
              </div>

              {/* Statistics Cards */}
              <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                  <div className={styles.statIcon} style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
                    <FontAwesomeIcon icon={faChartBar} />
                  </div>
                  <div className={styles.statContent}>
                    <div className={styles.statValue}>{dashboardStats.totalItems}</div>
                    <div className={styles.statLabel}>Gesamt Items</div>
                  </div>
                </div>

                <div className={styles.statCard}>
                  <div className={styles.statIcon} style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' }}>
                    <FontAwesomeIcon icon={faEye} />
                  </div>
                  <div className={styles.statContent}>
                    <div className={styles.statValue}>{dashboardStats.nvesCount}</div>
                    <div className={styles.statLabel}>NVEs</div>
                  </div>
                </div>

                <div className={styles.statCard}>
                  <div className={styles.statIcon} style={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' }}>
                    <FontAwesomeIcon icon={faPuzzlePiece} />
                  </div>
                  <div className={styles.statContent}>
                    <div className={styles.statValue}>{dashboardStats.modsCount}</div>
                    <div className={styles.statLabel}>Mods</div>
                  </div>
                </div>

                <div className={styles.statCard}>
                  <div className={styles.statIcon} style={{ background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' }}>
                    <FontAwesomeIcon icon={faMusic} />
                  </div>
                  <div className={styles.statContent}>
                    <div className={styles.statValue}>{dashboardStats.soundpacksCount}</div>
                    <div className={styles.statLabel}>Soundpacks</div>
                  </div>
                </div>
              </div>

              {/* Quick Access */}
              <div className={styles.quickAccessSection}>
                <h2 className={styles.sectionTitle}>
                  <FontAwesomeIcon icon={faBolt} className={styles.sectionIcon} />
                  Schnellzugriff
                </h2>
                <div className={styles.quickAccessGrid}>
                  <button
                    className={styles.quickAccessCard}
                    onClick={() => {
                      setExpandedMainCategory('headshot');
                      setActiveMainCategory('headshot');
                      setActiveCategory('nves');
                      setMobileMenuOpen(false);
                    }}
                  >
                    <div className={styles.quickAccessIcon} style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' }}>
                      <FontAwesomeIcon icon={faEye} />
                    </div>
                    <div className={styles.quickAccessContent}>
                      <h3>Headshot</h3>
                      <p>{dashboardStats.headshotCount} Items verfügbar</p>
                    </div>
                    <FontAwesomeIcon icon={faArrowRight} className={styles.quickAccessArrow} />
                  </button>

                  <button
                    className={styles.quickAccessCard}
                    onClick={() => {
                      setExpandedMainCategory('bodyshot');
                      setActiveMainCategory('bodyshot');
                      setActiveCategory('citizen');
                      setMobileMenuOpen(false);
                    }}
                  >
                    <div className={styles.quickAccessIcon} style={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' }}>
                      <FontAwesomeIcon icon={faCar} />
                    </div>
                    <div className={styles.quickAccessContent}>
                      <h3>Bodyshot</h3>
                      <p>{dashboardStats.bodyshotCount} Items verfügbar</p>
                    </div>
                    <FontAwesomeIcon icon={faArrowRight} className={styles.quickAccessArrow} />
                  </button>
                </div>
              </div>

              {/* Recent Items */}
              {dashboardStats.recentItems.length > 0 && (
                <div className={styles.recentSection}>
                  <div className={styles.recentHeader}>
                    <h2 className={styles.sectionTitle}>
                      <FontAwesomeIcon icon={faClock} className={styles.sectionIcon} />
                      Kürzlich hinzugefügt
                    </h2>
                    <button
                      className={styles.viewAllButton}
                      onClick={() => {
                        if (dashboardStats.recentItems[0]) {
                          setActiveCategory(dashboardStats.recentItems[0].category as 'nves' | 'mods' | 'soundpacks');
                        }
                        setMobileMenuOpen(false);
                      }}
                    >
                      Alle anzeigen
                      <FontAwesomeIcon icon={faArrowRight} />
                    </button>
                  </div>
                  <div className={styles.recentItemsGrid}>
                    {dashboardStats.recentItems.map((item) => {
                      const date = new Date(item.createdAt);
                      const formattedDate = date.toLocaleDateString('de-DE', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric'
                      });

                      return (
                        <div
                          key={item.id}
                          className={styles.recentItemCard}
                          onClick={() => {
                            setActiveCategory(item.category as 'nves' | 'mods' | 'soundpacks');
                            setMobileMenuOpen(false);
                          }}
                        >
                          <div className={styles.recentItemPreview}>
                            {(() => {
                              // Prüfe zuerst, ob es ein YouTube-Link ist (unabhängig von previewType)
                              const youtubeEmbedUrl = isYouTubeUrl(item.preview) ? getYouTubeEmbedUrl(item.preview) : null;
                              // Prüfe ob es ein Streamable-Link ist
                              const streamableEmbedUrl = isStreamableUrl(item.preview) ? getStreamableEmbedUrl(item.preview) : null;
                              
                              if (youtubeEmbedUrl) {
                                return (
                                  <iframe
                                    src={youtubeEmbedUrl}
                                    className={styles.recentItemMedia}
                                    title={item.name}
                                    frameBorder="0"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                    allowFullScreen
                                    loading="eager"
                                  />
                                );
                              } else if (streamableEmbedUrl) {
                                return (
                                  <iframe
                                    src={streamableEmbedUrl}
                                    className={styles.recentItemMedia}
                                    title={item.name}
                                    frameBorder="0"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                    allowFullScreen
                                    loading="eager"
                                  />
                                );
                              } else if (item.previewType === 'video') {
                                return (
                                  <video src={item.preview} className={styles.recentItemMedia} controls />
                                );
                              } else {
                                return (
                                  <img src={item.preview} alt={item.name} className={styles.recentItemMedia} />
                                );
                              }
                            })()}
                            <div className={styles.recentItemBadge}>
                              {item.category === 'nves' && <FontAwesomeIcon icon={faEye} />}
                              {item.category === 'mods' && <FontAwesomeIcon icon={faPuzzlePiece} />}
                              {item.category === 'soundpacks' && <FontAwesomeIcon icon={faMusic} />}
                            </div>
                          </div>
                          <div className={styles.recentItemInfo}>
                            <h3 className={styles.recentItemName}>{item.name}</h3>
                            <div className={styles.recentItemMeta}>
                              <span className={styles.recentItemCategory}>{item.category}</span>
                              <span className={styles.recentItemDate}>{formattedDate}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : itemsLoading ? (
            <div className={styles.loading}>Lädt Items...</div>
          ) : (
            <div className={styles.itemsGrid}>
              {items.length === 0 ? (
                <div className={styles.emptyState}>
                  <p>Keine Items vorhanden. Klicke auf "Hinzufügen" um zu beginnen.</p>
                </div>
              ) : (
                items.map((item) => {
                  const date = new Date(item.createdAt);
                  const formattedDate = date.toLocaleDateString('de-DE', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric'
                  });

                  return (
                    <div 
                      key={item.id} 
                      className={styles.itemCard}
                    >
                      <div className={styles.itemPreview}>
                        {(() => {
                          // Prüfe zuerst, ob es ein YouTube-Link ist (unabhängig von previewType)
                          const youtubeEmbedUrl = isYouTubeUrl(item.preview) ? getYouTubeEmbedUrl(item.preview) : null;
                          // Prüfe ob es ein Streamable-Link ist
                          const streamableEmbedUrl = isStreamableUrl(item.preview) ? getStreamableEmbedUrl(item.preview) : null;
                          
                          if (youtubeEmbedUrl) {
                            return (
                              <iframe
                                className={styles.previewVideo}
                                src={youtubeEmbedUrl}
                                title={item.name}
                                frameBorder="0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                allowFullScreen
                                loading="eager"
                                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
                              />
                            );
                          } else if (streamableEmbedUrl) {
                            return (
                              <iframe
                                className={styles.previewVideo}
                                src={streamableEmbedUrl}
                                title={item.name}
                                frameBorder="0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                allowFullScreen
                                loading="eager"
                                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
                              />
                            );
                          } else if (item.previewType === 'video') {
                            return (
                              <video className={styles.previewVideo} controls>
                                <source src={item.preview} type="video/mp4" />
                                <source src={item.preview} type="video/webm" />
                                <source src={item.preview} type="video/ogg" />
                                Dein Browser unterstützt das Video-Tag nicht.
                              </video>
                            );
                          } else {
                            return (
                              <img 
                                src={item.preview} 
                                alt={item.name} 
                                className={styles.previewImage}
                                onClick={() => {
                                  setPreviewModalImage(item.preview);
                                  setPreviewModalOpen(true);
                                }}
                                style={{ cursor: 'pointer' }}
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x200/FF3333/FFFFFF?text=Preview';
                                }}
                              />
                            );
                          }
                        })()}
                      </div>
                      <div className={styles.itemHeader}>
                        <h3 className={styles.itemTitle}>{item.name}</h3>
                        {item.category === 'waffenskins' && item.downloadLink && (
                          <span style={{ 
                            fontSize: '0.75rem', 
                            color: 'var(--text-tertiary)',
                            fontStyle: 'italic'
                          }}>
                            Klicken zum Auswählen
                          </span>
                        )}
                      </div>
                      {item.category === 'userleaks' && (
                        <div style={{ 
                          padding: '1rem', 
                          background: 'rgba(255, 51, 51, 0.15)', 
                          border: '2px solid #FF3333', 
                          borderRadius: '8px',
                          marginBottom: '1rem',
                          textAlign: 'center'
                        }}>
                          <p style={{ 
                            fontSize: '1rem',
                            fontWeight: 'bold',
                            color: '#FF3333',
                            fontFamily: "'Ar_Bold', sans-serif",
                            margin: 0
                          }}>
                            ⚠️ WARNUNG: Download auf eigene Gefahr!
                          </p>
                          <p style={{ 
                            fontSize: '0.875rem',
                            color: '#FF6666',
                            fontFamily: "'Ar_Regular', sans-serif",
                            margin: '0.5rem 0 0 0'
                          }}>
                            Die Inhalte wurden von Nutzern hochgeladen. Wir übernehmen keine Verantwortung für den Inhalt.
                          </p>
                        </div>
                      )}
                      <p className={styles.itemDescription}>
                        {item.description}
                      </p>
                      <div className={styles.downloadSection}>
                        {item.downloadLink ? (
                          // Booster-Items: Nur für Booster-Rolle herunterladbar
                          item.category === 'booster' && !hasBoosterRole ? (
                            <button 
                              className={`${styles.downloadButton} ${styles.downloadButtonDisabled}`} 
                              disabled
                              title="Du benötigst die Booster-Rolle, um dieses Item herunterzuladen."
                            >
                              <FontAwesomeIcon icon={faDownload} />
                              <span>Download (Booster erforderlich)</span>
                            </button>
                          ) : item.category === 'userleaks' ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '100%' }}>
                              <div style={{ 
                                padding: '0.875rem', 
                                background: 'rgba(255, 51, 51, 0.2)', 
                                border: '2px solid #FF3333', 
                                borderRadius: '8px',
                                fontSize: '0.9rem',
                                color: '#FF3333',
                                fontFamily: "'Ar_Bold', sans-serif",
                                textAlign: 'center',
                                fontWeight: 'bold',
                                boxShadow: '0 2px 8px rgba(255, 51, 51, 0.3)'
                              }}>
                                ⚠️ DOWNLOAD AUF EIGENE GEFAHR ⚠️
                              </div>
                              <a 
                                href={item.downloadLink} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className={styles.downloadButton}
                                onClick={async () => {
                                  // Track Download
                                  try {
                                    await axios.post(`/api/items/${item.id}/download`, {}, { withCredentials: true });
                                  } catch (error) {
                                    // Fehler beim Tracking ignorieren, Download soll trotzdem funktionieren
                                  }
                                }}
                              >
                                <FontAwesomeIcon icon={faDownload} />
                                <span>Download</span>
                              </a>
                            </div>
                          ) : item.category === 'waffenskins' ? (
                            <button
                              className={styles.downloadButton}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleWeaponSkinDownloadClick(item);
                              }}
                            >
                              <FontAwesomeIcon icon={faDownload} />
                              <span>Download auswählen</span>
                            </button>
                          ) : (
                            <a 
                              href={item.downloadLink} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className={styles.downloadButton}
                              onClick={async () => {
                                // Track Download
                                try {
                                  await axios.post(`/api/items/${item.id}/download`, {}, { withCredentials: true });
                                } catch (error) {
                                  // Fehler beim Tracking ignorieren, Download soll trotzdem funktionieren
                                  // Fehler beim Tracken des Downloads
                                }
                              }}
                            >
                              <FontAwesomeIcon icon={faDownload} />
                              <span>Download</span>
                            </a>
                          )
                        ) : (
                          <button className={styles.downloadButton} disabled>
                            <FontAwesomeIcon icon={faDownload} />
                            <span>Download</span>
                          </button>
                        )}
                        <button 
                          className={styles.actionButton}
                          onClick={() => {
                            setItemToReport(item);
                            setIsReportModalOpen(true);
                          }}
                        >
                          <FontAwesomeIcon icon={faExclamationTriangle} />
                          <span>Melden</span>
                        </button>
                        {(hasBotAccess || 
                          (activeCategory === 'userleaks' && item.createdBy === user.id && (user?.roleIds?.includes('1440440404083474534') || false)) ||
                          (hasExterneLeakerRole && item.createdBy === user.id && activeCategory !== 'userleaks')) && (
                          <>
                            <button 
                              className={styles.actionButton} 
                              onClick={() => handleEditClick(item)}
                              title="Bearbeiten"
                            >
                              <FontAwesomeIcon icon={faEdit} />
                            </button>
                            <button 
                              className={styles.actionButton} 
                              onClick={() => handleDeleteClick(item)}
                              title="Löschen"
                            >
                              <FontAwesomeIcon icon={faTrash} />
                            </button>
                          </>
                        )}
                      </div>
                      <div className={styles.itemFooter}>
                        <span className={styles.itemDate}>Hinzugefügt: {formattedDate}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
        </main>
      </div>

      {/* Add Item Modal */}
      {isModalOpen && (
        <div className={styles.modalOverlay} onClick={() => {
          setIsModalOpen(false);
          const categorySubs = activeCategory === 'nves' 
            ? subCategories.nves 
            : activeCategory === 'mods' 
            ? subCategories.mods 
            : activeCategory === 'citizen'
            ? subCategories.citizen
            : activeCategory === 'programme'
            ? subCategories.programme
            : activeCategory === 'booster'
            ? subCategories.booster
            : activeCategory === 'other'
            ? subCategories.other
            : activeCategory === 'userleaks'
            ? subCategories.userleaks
            : activeCategory === 'reshade'
            ? subCategories.reshade
            : subCategories.soundpacks;
          // Für Kategorien ohne Unterkategorien setze 'Alle' als Standard
          const defaultSubCategory = (activeCategory === 'programme' || activeCategory === 'booster' || activeCategory === 'other' || activeCategory === 'userleaks')
            ? 'Alle'
            : (activeSubCategory || (activeCategory ? categorySubs[0] : ''));

          setFormData({
            category: activeCategory,
            subCategory: defaultSubCategory,
            name: '',
            description: '',
            preview: '',
            previewType: 'image',
            downloadLink: ''
          });
        }}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>Settings hinzufügen</h2>
              <button 
                onClick={() => {
                  setIsModalOpen(false);
                  const categorySubs = activeCategory === 'nves' 
                    ? subCategories.nves 
                    : activeCategory === 'mods' 
                    ? subCategories.mods 
                    : activeCategory === 'citizen'
                    ? subCategories.citizen
                    : activeCategory === 'reshade'
                    ? subCategories.reshade
                    : activeCategory === 'programme'
                    ? subCategories.programme
                    : activeCategory === 'booster'
                    ? subCategories.booster
                    : activeCategory === 'other'
                    ? subCategories.other
                    : activeCategory === 'userleaks'
                    ? subCategories.userleaks
                    : subCategories.soundpacks;
                  
                  // Für Kategorien ohne Unterkategorien setze 'Alle' als Standard
                  const defaultSubCategory = (activeCategory === 'programme' || activeCategory === 'booster' || activeCategory === 'other' || activeCategory === 'userleaks')
                    ? 'Alle'
                    : (activeSubCategory || categorySubs[0]);

                  setFormData({
                    category: activeCategory,
                    subCategory: defaultSubCategory,
                    name: '',
                    description: '',
                    preview: '',
                    previewType: 'image',
                    downloadLink: ''
                  });
                }} 
                className={styles.modalClose}
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
            
            <form onSubmit={async (e) => {
              e.preventDefault();
              
              const previewUrl = formData.preview.toLowerCase().trim();
              const isDiscordLink = previewUrl.includes('discord.com') || 
                                   previewUrl.includes('discordapp.com') ||
                                   previewUrl.includes('media.discordapp.net');
              const hasImageExtension = previewUrl.match(/\.(jpg|jpeg|png|gif|webp|svg)(\?.*)?$/i);
              const hasVideoExtension = previewUrl.match(/\.(mp4|webm|ogg|mov)(\?.*)?$/i);
              const isImageHosting = previewUrl.includes('imgur.com') ||
                                    previewUrl.includes('i.imgur.com') ||
                                    (isDiscordLink && hasImageExtension);
              const isVideoHosting = previewUrl.includes('youtube.com') ||
                                    previewUrl.includes('youtu.be') ||
                                    previewUrl.includes('vimeo.com') ||
                                    previewUrl.includes('streamable.com') ||
                                    (isDiscordLink && hasVideoExtension);
              const isImageUrl = hasImageExtension || isImageHosting;
              const isVideoUrl = hasVideoExtension || isVideoHosting;
              
              if (formData.previewType === 'image') {
                if (isVideoUrl && !isImageUrl) {
                  showNotification('error', 'Bitte verwende eine Bild-URL für den Preview-Typ "Bild".');
                  return;
                }
                if (isDiscordLink && !hasImageExtension && !hasVideoExtension) {
                  showNotification('error', 'Discord-Links müssen eine Bild-Endung haben (z.B. .jpg, .png).');
                  return;
                }
              } else if (formData.previewType === 'video') {
                if (isImageUrl && !isVideoUrl) {
                  showNotification('error', 'Bitte verwende eine Video-URL für den Preview-Typ "Video".');
                  return;
                }
                if (isDiscordLink && !hasImageExtension && !hasVideoExtension) {
                  showNotification('error', 'Discord-Links müssen eine Video-Endung haben (z.B. .mp4, .webm).');
                  return;
                }
              }
              
              setSubmitting(true);
              
              try {
                // Wenn eine Datei hochgeladen wurde, verwende den automatisch generierten Link
                let finalDownloadLink = formData.downloadLink;
                
                // Wenn Upload-Modus aktiv ist und Dateien hochgeladen wurden, sollte downloadLink bereits gesetzt sein
                // Falls nicht, versuche nochmal zu uploaden
                if (downloadType === 'upload' && uploadedFiles.length > 0 && !finalDownloadLink) {
                  const uploadPromises = uploadedFiles.map(async (file) => {
                    const uploadFormData = new FormData();
                    uploadFormData.append('file', file);
                    
                    const uploadResponse = await axios.post('/api/upload', uploadFormData, {
                      headers: {
                        'Content-Type': 'multipart/form-data'
                      },
                      withCredentials: true
                    });
                    
                    return uploadResponse.data.downloadUrl;
                  });
                  
                  const downloadUrls = await Promise.all(uploadPromises);
                  finalDownloadLink = downloadUrls.join(', ');
                }
                
                // Für Kategorien ohne Unterkategorien setze 'Alle' als Standard
                const finalSubCategory = (activeCategory === 'programme' || activeCategory === 'booster' || activeCategory === 'other' || activeCategory === 'userleaks')
                  ? 'Alle'
                  : formData.subCategory;

                // Normalisiere Download-Links: Ersetze Zeilenumbrüche durch Kommas
                let normalizedDownloadLink = finalDownloadLink || formData.downloadLink;
                if (normalizedDownloadLink) {
                  normalizedDownloadLink = normalizedDownloadLink
                    .split(/[\n\r]/)
                    .map(link => link.trim())
                    .filter(link => link.length > 0)
                    .join(', ');
                }

                await axios.post('/api/items', {
                  ...formData,
                  downloadLink: normalizedDownloadLink || '',
                  subCategory: finalSubCategory,
                  mainCategory: activeMainCategory || null,
                  createdBy: user?.username || 'Unknown'
                }, {
                  withCredentials: true   
                });
                
                setIsModalOpen(false);
                // Setze Standard-Unterkategorie basierend auf Kategorie
                const categorySubs = activeCategory === 'nves' 
                  ? subCategories.nves 
                  : activeCategory === 'mods' 
                  ? subCategories.mods 
                  : activeCategory === 'citizen'
                  ? subCategories.citizen
                  : activeCategory === 'reshade'
                  ? subCategories.reshade
                  : activeCategory === 'programme'
                  ? subCategories.programme
                  : activeCategory === 'booster'
                  ? subCategories.booster
                  : activeCategory === 'other'
                  ? subCategories.other
                  : activeCategory === 'userleaks'
                  ? subCategories.userleaks
                  : subCategories.soundpacks;
                // Setze Standard-Unterkategorie (ohne "Alle" und "Neu Hinzugefügt")
                let defaultSubCategory = 'Alle';
                if (categorySubs && categorySubs.length > 0) {
                  const availableSubs = categorySubs.filter(sub => sub !== 'Alle' && sub !== 'Neu Hinzugefügt');
                  defaultSubCategory = availableSubs.length > 0 ? availableSubs[0] : categorySubs[0];
                }
                
                setFormData({
                  category: activeCategory,
                  subCategory: defaultSubCategory,
                  name: '',
                  description: '',
                  preview: '',
                  previewType: 'image',
                  downloadLink: ''
                });
                setDownloadType('link');
                setUploadedFiles([]);
                setIsDragOver(false);
                setPreviewType('link');
                setPreviewUploadedFile(null);
                setPreviewIsDragOver(false);
                loadItems();
                showNotification('success', `"${formData.name}" wurde erfolgreich erstellt.`);
              } catch (error: any) {
                // Fehler beim Erstellen
                showNotification('error', error.response?.data?.error || 'Fehler beim Erstellen des Items.');
              } finally {
                setSubmitting(false);
              }
            }}>
              <div className={styles.formGroup}>
                <label>Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label>Beschreibung</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                  rows={3}
                />
              </div>

              {/* Unterkategorie nur für Kategorien mit Unterkategorien anzeigen */}
              {/* "Alle" und "Neu Hinzugefügt" werden automatisch gesetzt und sind nicht auswählbar */}
              {(activeCategory === 'nves' || activeCategory === 'mods' || activeCategory === 'soundpacks' || activeCategory === 'citizen' || activeCategory === 'reshade' || activeCategory === 'waffenskins') && (
                <div className={styles.formGroup}>
                  <label>Unterkategorie</label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <select
                      value={
                        formData.subCategory === '__NEW__' || 
                        (formData.subCategory && 
                         !(activeCategory === 'nves' 
                           ? subCategories.nves 
                           : activeCategory === 'mods' 
                           ? subCategories.mods 
                           : activeCategory === 'citizen'
                           ? subCategories.citizen
                           : activeCategory === 'reshade'
                           ? subCategories.reshade
                           : activeCategory === 'waffenskins'
                           ? subCategories.waffenskins
                           : subCategories.soundpacks
                         ).includes(formData.subCategory))
                          ? '__NEW__'
                          : formData.subCategory
                      }
                      onChange={(e) => {
                        if (e.target.value === '__NEW__') {
                          setFormData({ ...formData, subCategory: '__NEW__' });
                        } else {
                          setFormData({ ...formData, subCategory: e.target.value });
                        }
                      }}
                      required
                      style={{ flex: 1 }}
                    >
                      {(activeCategory === 'nves' 
                        ? subCategories.nves 
                        : activeCategory === 'mods' 
                        ? subCategories.mods 
                        : activeCategory === 'citizen'
                        ? subCategories.citizen
                        : activeCategory === 'reshade'
                        ? subCategories.reshade
                        : activeCategory === 'waffenskins'
                        ? subCategories.waffenskins
                        : subCategories.soundpacks
                      )
                      .filter((subCat) => subCat !== 'Alle' && subCat !== 'Neu Hinzugefügt') // Entferne "Alle" und "Neu Hinzugefügt" aus der Auswahl
                      .map((subCat) => (
                        <option key={subCat} value={subCat}>
                          {subCat}
                        </option>
                      ))}
                      <option value="__NEW__">+ Neue Unterkategorie erstellen</option>
                    </select>
                  </div>
                  {(formData.subCategory === '__NEW__' || 
                    (formData.subCategory && 
                     formData.subCategory !== '__NEW__' && 
                     !(activeCategory === 'nves' 
                       ? subCategories.nves 
                       : activeCategory === 'mods' 
                       ? subCategories.mods 
                       : activeCategory === 'citizen'
                       ? subCategories.citizen
                       : activeCategory === 'reshade'
                       ? subCategories.reshade
                       : activeCategory === 'waffenskins'
                       ? subCategories.waffenskins
                       : subCategories.soundpacks
                     ).includes(formData.subCategory))) && (
                    <input
                      type="text"
                      placeholder="Name der neuen Unterkategorie"
                      value={formData.subCategory === '__NEW__' ? '' : formData.subCategory}
                      onChange={(e) => {
                        const newValue = e.target.value.trim();
                        setFormData({ ...formData, subCategory: newValue || '__NEW__' });
                      }}
                      style={{ marginTop: '0.5rem' }}
                      required
                    />
                  )}
                  <small style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.5rem', display: 'block' }}>
                    Hinweis: Neue Items erscheinen automatisch bei "Alle" und "Neu Hinzugefügt"
                  </small>
                </div>
              )}

              <div className={styles.formGroup}>
                <label>Preview-Typ</label>
                <select
                  value={formData.previewType}
                  onChange={(e) => setFormData({ ...formData, previewType: e.target.value as 'image' | 'video' })}
                  required
                >
                  <option value="image">Bild</option>
                  <option value="video">Video</option>
                </select>
              </div>

              <div className={styles.formGroup}>
                <label>Preview</label>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewType('link');
                      setPreviewUploadedFile(null);
                      setFormData({ ...formData, preview: '' });
                    }}
                    style={{
                      flex: 1,
                      padding: '0.5rem',
                      background: previewType === 'link' ? 'var(--accent-color)' : 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '6px',
                      color: '#ffffff',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <FontAwesomeIcon icon={faLink} />
                    Link
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewType('upload');
                      setFormData({ ...formData, preview: '' });
                    }}
                    style={{
                      flex: 1,
                      padding: '0.5rem',
                      background: previewType === 'upload' ? 'var(--accent-color)' : 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '6px',
                      color: '#ffffff',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <FontAwesomeIcon icon={faCloudUploadAlt} />
                    Upload
                  </button>
                </div>
                
                {previewType === 'link' ? (
                  <input
                    type="url"
                    value={formData.preview}
                    onChange={(e) => setFormData({ ...formData, preview: e.target.value })}
                    placeholder="https://..."
                    required
                  />
                ) : (
                  <div
                    onDragOver={handlePreviewDragOver}
                    onDragLeave={handlePreviewDragLeave}
                    onDrop={handlePreviewDrop}
                    style={{
                      border: `2px dashed ${previewIsDragOver ? 'var(--accent-color)' : 'rgba(255, 255, 255, 0.2)'}`,
                      borderRadius: '8px',
                      padding: '2rem',
                      textAlign: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      background: previewIsDragOver ? 'rgba(255, 51, 51, 0.1)' : 'rgba(255, 255, 255, 0.02)'
                    }}
                    onClick={() => {
                      const input = document.createElement('input');
                      input.type = 'file';
                      input.accept = 'image/*,video/*';
                      input.onchange = (e: any) => {
                        if (e.target.files && e.target.files.length > 0) {
                          handlePreviewUpload(e.target.files[0]);
                        }
                      };
                      input.click();
                    }}
                  >
                    {previewUploading ? (
                      <div style={{ width: '100%' }}>
                        <FontAwesomeIcon icon={faCloudUploadAlt} style={{ fontSize: '2rem', marginBottom: '0.5rem', opacity: 0.5 }} />
                        <p style={{ margin: '0.5rem 0', color: 'var(--text-secondary)' }}>Wird hochgeladen...</p>
                        <div style={{
                          width: '100%',
                          height: '8px',
                          background: 'rgba(255, 255, 255, 0.1)',
                          borderRadius: '4px',
                          overflow: 'hidden',
                          marginTop: '0.5rem'
                        }}>
                          <div style={{
                            width: `${previewUploadProgress}%`,
                            height: '100%',
                            background: 'linear-gradient(90deg, var(--accent-color), #E63946)',
                            borderRadius: '4px',
                            transition: 'width 0.3s ease'
                          }} />
                        </div>
                        <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: 'bold' }}>
                          {previewUploadProgress}%
                        </p>
                      </div>
                    ) : previewUploadedFile ? (
                      <div>
                        <FontAwesomeIcon icon={faCheckCircle} style={{ fontSize: '2rem', marginBottom: '0.5rem', color: '#00FF00' }} />
                        <p style={{ margin: '0.5rem 0', color: 'var(--text-primary)' }}>{previewUploadedFile.name}</p>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          {(previewUploadedFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewUploadedFile(null);
                            setFormData({ ...formData, preview: '' });
                          }}
                          style={{
                            marginTop: '0.5rem',
                            padding: '0.25rem 0.5rem',
                            background: 'rgba(255, 51, 51, 0.2)',
                            border: '1px solid rgba(255, 51, 51, 0.3)',
                            borderRadius: '4px',
                            color: '#FF3333',
                            cursor: 'pointer'
                          }}
                        >
                          Entfernen
                        </button>
                      </div>
                    ) : (
                      <div>
                        <FontAwesomeIcon icon={faCloudUploadAlt} style={{ fontSize: '2rem', marginBottom: '0.5rem', opacity: 0.5 }} />
                        <p style={{ margin: '0.5rem 0', color: 'var(--text-primary)' }}>
                          Bild/Video hier ablegen oder klicken zum Auswählen
                        </p>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          Drag & Drop oder klicken
                        </p>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handlePreviewFileInputChange}
                      style={{ display: 'none' }}
                      id="preview-upload-input"
                    />
                  </div>
                )}
              </div>

              <div className={styles.formGroup}>
                <label>Download</label>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setDownloadType('link');
                      setUploadedFiles([]);
                      setFormData({ ...formData, downloadLink: '' });
                    }}
                    style={{
                      flex: 1,
                      padding: '0.5rem',
                      background: downloadType === 'link' ? 'var(--accent-color)' : 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '6px',
                      color: '#ffffff',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <FontAwesomeIcon icon={faLink} />
                    Link
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDownloadType('upload');
                      setFormData({ ...formData, downloadLink: '' });
                    }}
                    style={{
                      flex: 1,
                      padding: '0.5rem',
                      background: downloadType === 'upload' ? 'var(--accent-color)' : 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '6px',
                      color: '#ffffff',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <FontAwesomeIcon icon={faCloudUploadAlt} />
                    Upload
                  </button>
                </div>
                
                {downloadType === 'link' ? (
                  <div>
                    <textarea
                      value={formData.downloadLink}
                      onChange={(e) => setFormData({ ...formData, downloadLink: e.target.value })}
                      placeholder="https://...&#10;https://...&#10;(Ein Link pro Zeile oder durch Komma getrennt)"
                      rows={4}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        background: 'var(--bg-tertiary)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        color: 'var(--text-primary)',
                        fontFamily: 'inherit',
                        fontSize: '0.95rem',
                        resize: 'vertical'
                      }}
                    />
                    <p style={{ 
                      marginTop: '0.5rem', 
                      fontSize: '0.85rem', 
                      color: 'var(--text-tertiary)',
                      fontStyle: 'italic'
                    }}>
                      Mehrere Links: Ein Link pro Zeile oder durch Komma getrennt
                    </p>
                  </div>
                ) : (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    style={{
                      border: `2px dashed ${isDragOver ? 'var(--accent-color)' : 'rgba(255, 255, 255, 0.2)'}`,
                      borderRadius: '8px',
                      padding: '2rem',
                      textAlign: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      background: isDragOver ? 'rgba(255, 51, 51, 0.1)' : 'rgba(255, 255, 255, 0.02)'
                    }}
                    onClick={() => {
                      const input = document.createElement('input');
                      input.type = 'file';
                      input.multiple = true;
                      input.onchange = (e: any) => {
                        if (e.target.files && e.target.files.length > 0) {
                          const filesArray = Array.from(e.target.files).slice(0, 3);
                          handleFileUpload(filesArray as File[]);
                        }
                      };
                      input.click();
                    }}
                  >
                    {uploading ? (
                      <div style={{ width: '100%' }}>
                        <FontAwesomeIcon icon={faCloudUploadAlt} style={{ fontSize: '2rem', marginBottom: '0.5rem', opacity: 0.5 }} />
                        <p style={{ margin: '0.5rem 0', color: 'var(--text-secondary)' }}>Wird hochgeladen...</p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
                          {uploadedFiles.map((file, index) => {
                            const fileId = `${file.name}-${file.size}-${index}`;
                            const progress = uploadProgress[fileId] || 0;
                            return (
                              <div key={index} style={{ 
                                display: 'flex', 
                                flexDirection: 'column',
                                gap: '0.5rem',
                                padding: '0.75rem',
                                background: 'rgba(255, 255, 255, 0.05)',
                                borderRadius: '6px',
                                fontSize: '0.85rem'
                              }}>
                                <div style={{ 
                                  display: 'flex', 
                                  justifyContent: 'space-between', 
                                  alignItems: 'center'
                                }}>
                                  <span style={{ color: 'var(--text-primary)', flex: 1, textAlign: 'left' }}>
                                    {file.name}
                                  </span>
                                  <span style={{ color: 'var(--text-primary)', fontWeight: 'bold', marginLeft: '0.5rem' }}>
                                    {progress}%
                                  </span>
                                </div>
                                <div style={{
                                  width: '100%',
                                  height: '8px',
                                  background: 'rgba(255, 255, 255, 0.1)',
                                  borderRadius: '4px',
                                  overflow: 'hidden'
                                }}>
                                  <div style={{
                                    width: `${progress}%`,
                                    height: '100%',
                                    background: 'linear-gradient(90deg, var(--accent-color), #E63946)',
                                    borderRadius: '4px',
                                    transition: 'width 0.3s ease'
                                  }} />
                                </div>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                                  {(file.size / 1024 / 1024).toFixed(2)} MB
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : uploadedFiles.length > 0 ? (
                      <div style={{ width: '100%' }}>
                        <FontAwesomeIcon icon={faCheckCircle} style={{ fontSize: '2rem', marginBottom: '0.5rem', color: '#00FF00' }} />
                        <p style={{ margin: '0.5rem 0', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                          {uploadedFiles.length} Datei(en) hochgeladen (max. 3)
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
                          {uploadedFiles.map((file, index) => (
                            <div key={index} style={{ 
                              display: 'flex', 
                              justifyContent: 'space-between', 
                              alignItems: 'center',
                              padding: '0.5rem',
                              background: 'rgba(255, 255, 255, 0.05)',
                              borderRadius: '4px',
                              fontSize: '0.85rem'
                            }}>
                              <span style={{ color: 'var(--text-primary)', flex: 1, textAlign: 'left' }}>
                                {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const newFiles = uploadedFiles.filter((_, i) => i !== index);
                                  setUploadedFiles(newFiles);
                                  if (newFiles.length === 0) {
                                    setFormData({ ...formData, downloadLink: '' });
                                  } else {
                                    // Re-upload verbleibende Dateien, um Download-Links zu aktualisieren
                                    handleFileUpload(newFiles);
                                  }
                                }}
                                style={{
                                  padding: '0.25rem 0.5rem',
                                  background: 'rgba(255, 51, 51, 0.2)',
                                  border: '1px solid rgba(255, 51, 51, 0.3)',
                                  borderRadius: '4px',
                                  color: '#FF3333',
                                  cursor: 'pointer',
                                  marginLeft: '0.5rem'
                                }}
                              >
                                Entfernen
                              </button>
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setUploadedFiles([]);
                            setFormData({ ...formData, downloadLink: '' });
                          }}
                          style={{
                            marginTop: '0.5rem',
                            padding: '0.25rem 0.5rem',
                            background: 'rgba(255, 51, 51, 0.2)',
                            border: '1px solid rgba(255, 51, 51, 0.3)',
                            borderRadius: '4px',
                            color: '#FF3333',
                            cursor: 'pointer',
                            width: '100%'
                          }}
                        >
                          Alle entfernen
                        </button>
                      </div>
                    ) : (
                      <div>
                        <FontAwesomeIcon icon={faCloudUploadAlt} style={{ fontSize: '2rem', marginBottom: '0.5rem', opacity: 0.5 }} />
                        <p style={{ margin: '0.5rem 0', color: 'var(--text-primary)' }}>
                          Dateien hier ablegen oder klicken zum Auswählen
                        </p>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          Drag & Drop oder klicken (max. 3 Dateien)
                        </p>
                      </div>
                    )}
                    <input
                      type="file"
                      multiple
                      onChange={handleFileInputChange}
                      style={{ display: 'none' }}
                      id="file-upload-input"
                    />
                  </div>
                )}
              </div>

              <div className={styles.formActions}>
                <button type="button" onClick={() => setIsModalOpen(false)}>
                  Abbrechen
                </button>
                <button type="submit" disabled={submitting}>
                  {submitting ? 'Wird erstellt...' : 'Erstellen'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {isDeleteModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsDeleteModalOpen(false)}>
          <div className={styles.deleteModal} onClick={(e) => e.stopPropagation()}>
            <h2>Item löschen</h2>
            <p>Möchtest du "{itemToDelete?.name}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.</p>
            <div className={styles.modalActions}>
              <button 
                type="button" 
                onClick={() => setIsDeleteModalOpen(false)}
              >
                Abbrechen
              </button>
              <button 
                type="button" 
                onClick={handleDeleteConfirm}
                className={styles.deleteConfirmButton}
              >
                Löschen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && itemToEdit && (
        <div className={styles.modalOverlay} onClick={() => {
          setIsEditModalOpen(false);
          setItemToEdit(null);
          setFormData({
            category: activeCategory,
            subCategory: activeSubCategory || 'Alle',
            name: '',
            description: '',
            preview: '',
            previewType: 'image',
            downloadLink: ''
          });
        }}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>Item bearbeiten</h2>
              <button 
                onClick={() => {
                  setIsEditModalOpen(false);
                  setItemToEdit(null);
                  setFormData({
                    category: activeCategory,
                    subCategory: activeSubCategory || 'Alle',
                    name: '',
                    description: '',
                    preview: '',
                    previewType: 'image',
                    downloadLink: ''
                  });
                }} 
                className={styles.modalClose}
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className={styles.formGroup}>
                <label>Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label>Beschreibung</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                  rows={3}
                />
              </div>

              {/* Unterkategorie nur für Kategorien mit Unterkategorien anzeigen */}
              {/* "Alle" und "Neu Hinzugefügt" werden automatisch gesetzt und sind nicht auswählbar */}
              {(formData.category === 'nves' || formData.category === 'mods' || formData.category === 'soundpacks' || formData.category === 'citizen' || formData.category === 'reshade') && (
                <div className={styles.formGroup}>
                  <label>Unterkategorie</label>
                  <select
                    value={formData.subCategory}
                    onChange={(e) => setFormData({ ...formData, subCategory: e.target.value })}
                    required
                  >
                    {(formData.category === 'nves' 
                      ? subCategories.nves 
                      : formData.category === 'mods' 
                      ? subCategories.mods 
                      : formData.category === 'citizen'
                      ? subCategories.citizen
                      : formData.category === 'reshade'
                      ? subCategories.reshade
                      : subCategories.soundpacks
                    )
                    .filter((subCat) => subCat !== 'Alle' && subCat !== 'Neu Hinzugefügt') // Entferne "Alle" und "Neu Hinzugefügt" aus der Auswahl
                    .map((subCat) => (
                      <option key={subCat} value={subCat}>
                        {subCat}
                      </option>
                    ))}
                  </select>
                  <small style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.5rem', display: 'block' }}>
                    Hinweis: Items erscheinen automatisch bei "Alle" und "Neu Hinzugefügt"
                  </small>
                </div>
              )}

              <div className={styles.formGroup}>
                <label>Preview-Typ</label>
                <select
                  value={formData.previewType}
                  onChange={(e) => setFormData({ ...formData, previewType: e.target.value as 'image' | 'video' })}
                  required
                >
                  <option value="image">Bild</option>
                  <option value="video">Video</option>
                </select>
              </div>

              <div className={styles.formGroup}>
                <label>Preview-URL</label>
                <input
                  type="url"
                  value={formData.preview}
                  onChange={(e) => setFormData({ ...formData, preview: e.target.value })}
                  placeholder="https://..."
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label>Download-Link(s) (optional)</label>
                <textarea
                  value={formData.downloadLink}
                  onChange={(e) => setFormData({ ...formData, downloadLink: e.target.value })}
                  placeholder="https://...&#10;https://...&#10;(Ein Link pro Zeile oder durch Komma getrennt)"
                  rows={4}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    color: 'var(--text-primary)',
                    fontFamily: 'inherit',
                    fontSize: '0.95rem',
                    resize: 'vertical'
                  }}
                />
                <p style={{ 
                  marginTop: '0.5rem', 
                  fontSize: '0.85rem', 
                  color: 'var(--text-tertiary)',
                  fontStyle: 'italic'
                }}>
                  Mehrere Links: Ein Link pro Zeile oder durch Komma getrennt
                </p>
              </div>

              <div className={styles.formActions}>
                <button type="button" onClick={() => {
                  setIsEditModalOpen(false);
                  setItemToEdit(null);
                  setFormData({
                    category: activeCategory,
                    subCategory: activeSubCategory || 'Alle',
                    name: '',
                    description: '',
                    preview: '',
                    previewType: 'image',
                    downloadLink: ''
                  });
                }}>
                  Abbrechen
                </button>
                <button type="submit" disabled={submitting}>
                  {submitting ? 'Wird gespeichert...' : 'Speichern'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {isReportModalOpen && (
        <ReportModal
          isOpen={isReportModalOpen}
          onClose={() => {
            setIsReportModalOpen(false);
            setItemToReport(null);
          }}
          itemId={itemToReport?.id}
          itemName={itemToReport?.name}
          onSuccess={() => {
            showNotification('info', `Report für "${itemToReport?.name || 'Item'}" wurde erfolgreich eingereicht.`, 6000);
            // Temporärer Ping-Effekt für Reports (Browser-Notification)
            if ('Notification' in window) {
              if (Notification.permission === 'granted') {
                new Notification('Neuer Report', {
                  body: `Ein Report wurde für "${itemToReport?.name || 'ein Item'}" eingereicht.`,
                  icon: '/favicon.ico',
                  tag: 'report',
                  badge: '/favicon.ico'
                });
              } else if (Notification.permission === 'default') {
                Notification.requestPermission().then(permission => {
                  if (permission === 'granted') {
                    new Notification('Neuer Report', {
                      body: `Ein Report wurde für "${itemToReport?.name || 'ein Item'}" eingereicht.`,
                      icon: '/favicon.ico',
                      tag: 'report',
                      badge: '/favicon.ico'
                    });
                  }
                });
              }
            }
          }}
        />
      )}

      {/* Blacklist Modal */}
      {isBlacklistModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsBlacklistModalOpen(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>Zur Blacklist hinzufügen</h2>
              <button 
                onClick={() => {
                  setIsBlacklistModalOpen(false);
                  setBlacklistFormData({
                    userId: '',
                    username: '',
                    discriminator: '',
                    avatar: '',
                    reason: ''
                  });
                }} 
                className={styles.modalClose}
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
            
            <form onSubmit={(e) => {
              e.preventDefault();
              handleAddBlacklist();
            }}>
              <div className={styles.formGroup}>
                <label>Discord User ID *</label>
                <input
                  type="text"
                  value={blacklistFormData.userId}
                  onChange={async (e) => {
                    const userId = e.target.value;
                    setBlacklistFormData({ ...blacklistFormData, userId });
                    // Lade User-Daten automatisch, wenn eine gültige ID eingegeben wird
                    if (userId && userId.length >= 17) {
                      await fetchDiscordUser(userId);
                    } else {
                      // Setze Felder zurück, wenn ID zu kurz ist
                      setBlacklistFormData(prev => ({
                        ...prev,
                        username: '',
                        discriminator: '',
                        avatar: ''
                      }));
                    }
                  }}
                  placeholder="123456789012345678"
                  required
                  disabled={blacklistLoadingUser}
                />
                {blacklistLoadingUser && (
                  <div className={styles.loadingText}>Lädt User-Informationen...</div>
                )}
                {blacklistFormData.username && !blacklistLoadingUser && (
                  <div className={styles.userInfoPreview}>
                    <strong>User:</strong> {blacklistFormData.username}
                    {blacklistFormData.discriminator && blacklistFormData.discriminator !== '0' && (
                      <span>#{blacklistFormData.discriminator}</span>
                    )}
                  </div>
                )}
              </div>

              <div className={styles.formGroup}>
                <label>Grund *</label>
                <textarea
                  value={blacklistFormData.reason}
                  onChange={(e) => setBlacklistFormData({ ...blacklistFormData, reason: e.target.value })}
                  placeholder="Grund für die Blacklist..."
                  rows={4}
                  required
                />
              </div>

              <div className={styles.modalActions}>
                <button 
                  type="button"
                  onClick={() => {
                    setIsBlacklistModalOpen(false);
                    setBlacklistFormData({
                      userId: '',
                      username: '',
                      discriminator: '',
                      avatar: '',
                      reason: ''
                    });
                  }}
                  className={styles.cancelButton}
                >
                  Abbrechen
                </button>
                <button 
                  type="submit"
                  className={styles.submitButton}
                >
                  Hinzufügen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Blacklist Delete Confirmation Modal */}
      {isBlacklistDeleteModalOpen && blacklistUserToDelete && (
        <div className={styles.modalOverlay} onClick={() => {
          setIsBlacklistDeleteModalOpen(false);
          setBlacklistUserToDelete(null);
        }}>
          <div className={styles.deleteModal} onClick={(e) => e.stopPropagation()}>
            <h2>Von Blacklist entfernen</h2>
            <p>
              Möchtest du <strong style={{ color: '#FF3333' }}>{blacklistUserToDelete.username}{blacklistUserToDelete.discriminator && blacklistUserToDelete.discriminator !== '0' ? `#${blacklistUserToDelete.discriminator}` : ''}</strong> wirklich von der Blacklist entfernen?
            </p>
            <div className={styles.modalActions}>
              <button 
                type="button" 
                onClick={() => {
                  setIsBlacklistDeleteModalOpen(false);
                  setBlacklistUserToDelete(null);
                }}
                className={styles.cancelButton}
              >
                Abbrechen
              </button>
              <button 
                type="button" 
                onClick={handleBlacklistDeleteConfirm}
                className={styles.deleteConfirmButton}
              >
                Entfernen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chat Profile Modal */}
      {chatProfileModal && (
        <div className={styles.modalOverlay} onClick={() => {
          setChatProfileModal(null);
          setChatProfileData(null);
        }}>
          <div className={styles.chatProfileModal} onClick={(e) => e.stopPropagation()}>
            {chatProfileLoading ? (
              <div className={styles.loading}>Lädt Profil...</div>
            ) : chatProfileData ? (
              <>
                <div className={styles.modalHeader}>
                  <h2>User Profil</h2>
                  <button 
                    onClick={() => {
                      setChatProfileModal(null);
                      setChatProfileData(null);
                    }}
                    className={styles.modalCloseButton}
                    type="button"
                  >
                    <FontAwesomeIcon icon={faTimes} />
                  </button>
                </div>
                
                <div className={styles.chatProfileContent}>
                  <div className={styles.chatProfileAvatarWrapper}>
                    <img 
                      src={chatProfileData.avatar 
                        ? `https://cdn.discordapp.com/avatars/${chatProfileData.userId}/${chatProfileData.avatar}.png`
                        : `https://cdn.discordapp.com/embed/avatars/${parseInt(chatProfileData.discriminator || '0') % 5}.png`}
                      alt={chatProfileData.username}
                      className={styles.chatProfileAvatar}
                    />
                  </div>
                  
                  <div className={styles.chatProfileInfo}>
                    <h3 className={styles.chatProfileDisplayName}>
                      {chatProfileData.displayName || chatProfileData.username}
                    </h3>
                    <p className={styles.chatProfileUsername}>
                      {chatProfileData.username}
                      {chatProfileData.discriminator && chatProfileData.discriminator !== '0' && (
                        <>#{chatProfileData.discriminator}</>
                      )}
                    </p>
                    
                    <div className={styles.chatProfileRole}>
                      <span className={styles.chatProfileRoleLabel}>Rang:</span>
                      <span className={styles.chatProfileRoleValue}>{chatProfileData.role || 'User'}</span>
                    </div>
                    
                    {chatProfileData.roles && chatProfileData.roles.length > 0 && chatProfileData.roles[0] !== 'User' && (
                      <div className={styles.chatProfileRoles}>
                        <span className={styles.chatProfileRoleLabel}>Rollen:</span>
                        <div className={styles.chatProfileRolesList}>
                          {chatProfileData.roles.filter((role: string) => role !== 'User').map((role: string, index: number) => (
                            <span key={index} className={styles.chatProfileRoleBadge}>
                              {role}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <div className={styles.chatProfileId}>
                      <span className={styles.chatProfileIdLabel}>User ID:</span>
                      <span className={styles.chatProfileIdValue}>{chatProfileData.userId}</span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className={styles.loading}>Fehler beim Laden des Profils</div>
            )}
          </div>
        </div>
      )}

      {/* Weapon Skin Download Modal */}
      {isWeaponSkinModalOpen && weaponSkinItem && (
        <WeaponSkinDownloadModal
          isOpen={isWeaponSkinModalOpen}
          onClose={() => {
            setIsWeaponSkinModalOpen(false);
            setWeaponSkinItem(null);
          }}
          item={weaponSkinItem}
          onDownload={handleWeaponSkinDownload}
        />
      )}

      {/* Weapon Skin Add Modal */}
      {isWeaponSkinAddModalOpen && (
        <WeaponSkinAddModal
          isOpen={isWeaponSkinAddModalOpen}
          onClose={() => {
            setIsWeaponSkinAddModalOpen(false);
          }}
          onSave={handleWeaponSkinAddSave}
          subCategory={activeSubCategory || 'Pruda'}
          availableSubCategories={subCategories.waffenskins || []}
          uploading={submitting}
        />
      )}

      {/* Preview Image Modal */}
      {previewModalOpen && previewModalImage && (
        <div 
          className={styles.modalOverlay} 
          onClick={() => {
            setPreviewModalOpen(false);
            setPreviewModalImage(null);
          }}
          style={{ 
            position: 'fixed', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0, 
            background: 'rgba(0, 0, 0, 0.9)', 
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '90vw',
              maxHeight: '90vh',
              position: 'relative'
            }}
          >
            <button
              onClick={() => {
                setPreviewModalOpen(false);
                setPreviewModalImage(null);
              }}
              style={{
                position: 'absolute',
                top: '-40px',
                right: 0,
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '8px',
                color: '#ffffff',
                width: '32px',
                height: '32px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
            <img 
              src={previewModalImage} 
              alt="Preview" 
              style={{
                maxWidth: '100%',
                maxHeight: '90vh',
                objectFit: 'contain',
                borderRadius: '8px'
              }}
            />
          </div>
        </div>
      )}

      {/* Notification */}
      <Notify 
        notification={notification} 
        onClose={() => setNotification(null)}
      />
    </div>
  );
};

export default Dashboard;