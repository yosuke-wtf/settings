import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios, { getApiUrl } from '../../config/api';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes, faPlus, faTrash } from '@fortawesome/free-solid-svg-icons';
import Notify, { Notification as NotificationType } from '../Notify';
import styles from './Partner.module.scss';

interface User {
  id: string;
  username: string;
  discriminator: string;
  avatar: string | null;
  role: string;
  roles?: string[];
  roleIds?: string[];
}

interface Partner {
  id: string;
  name: string;
  description: string | string[];
  logo?: string;
  website?: string;
  discord?: string;
}

const Partner: React.FC = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [partnerToDelete, setPartnerToDelete] = useState<Partner | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    discord: '',
    logo: ''
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notification, setNotification] = useState<NotificationType | null>(null);

  useEffect(() => {
    checkAuth();
    fetchPartners();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await axios.get('/api/auth/me', {
        withCredentials: true
      });
      
      if (response.data.authenticated) {
        setUser(response.data.user);
      } else {
        window.location.href = getApiUrl('/api/auth/discord');
      }
    } catch (error) {
      // Auth error
      window.location.href = getApiUrl('/api/auth/discord');
    } finally {
      setLoading(false);
    }
  };

  const fetchPartners = async () => {
    try {
      const response = await axios.get('/api/partners', {
        withCredentials: true
      });
      setPartners(response.data);
    } catch (error) {
      // Error fetching partners
      // Fallback auf leere Liste bei Fehler
      setPartners([]);
    }
  };

  const showNotification = (type: 'success' | 'error' | 'info' | 'warning', message: string, duration?: number) => {
    setNotification({
      id: Date.now().toString(),
      type,
      message,
      duration
    });
  };

  const handleSubmitPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const descriptionArray = formData.description
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0);

      let logoUrl = formData.logo;

      // Wenn eine Datei hochgeladen wurde, lade sie hoch
      if (logoFile) {
        const uploadFormData = new FormData();
        uploadFormData.append('file', logoFile);
        
        try {
          const uploadResponse = await axios.post('/api/upload', uploadFormData, {
            headers: {
              'Content-Type': 'multipart/form-data'
            },
            withCredentials: true
          });
          logoUrl = uploadResponse.data.downloadUrl;
        } catch (uploadError: any) {
          showNotification('error', 'Fehler beim Hochladen des Logos: ' + (uploadError.response?.data?.error || 'Unbekannter Fehler'));
          setSubmitting(false);
          return;
        }
      }

      // Validierung: Beschreibung darf nicht leer sein
      if (descriptionArray.length === 0) {
        showNotification('error', 'Bitte gib eine Beschreibung ein.');
        setSubmitting(false);
        return;
      }

      // Name vor dem Zurücksetzen speichern
      const partnerName = formData.name.trim();

      await axios.post('/api/partners', {
        name: partnerName,
        description: descriptionArray,
        discord: formData.discord.trim() || null,
        logo: logoUrl || null
      }, {
        withCredentials: true
      });

      // Formular zurücksetzen und Modal schließen
      setFormData({ name: '', description: '', discord: '', logo: '' });
      setLogoFile(null);
      setLogoPreview(null);
      setIsModalOpen(false);
      
      // Partner-Liste aktualisieren
      await fetchPartners();
      showNotification('success', `Partner "${partnerName}" wurde erfolgreich erstellt.`);
    } catch (error: any) {
      showNotification('error', error.response?.data?.error || 'Fehler beim Erstellen des Partners');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Prüfe ob es ein Bild oder GIF ist
      if (!file.type.startsWith('image/')) {
        showNotification('error', 'Bitte wähle eine Bilddatei (JPG, PNG, GIF)');
        return;
      }
      
      setLogoFile(file);
      
      // Erstelle Preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteClick = (partner: Partner) => {
    setPartnerToDelete(partner);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!partnerToDelete) return;
    
    try {
      await axios.delete(`/api/partners/${partnerToDelete.id}`, {
        withCredentials: true
      });
      // Partner-Liste aktualisieren
      await fetchPartners();
      // Modal schließen
      setIsDeleteModalOpen(false);
      const deletedName = partnerToDelete.name;
      setPartnerToDelete(null);
      showNotification('success', `Partner "${deletedName}" wurde erfolgreich gelöscht.`);
    } catch (error: any) {
      // Fehler beim Löschen
      showNotification('error', error.response?.data?.error || 'Fehler beim Löschen des Partners.');
    }
  };

  // Prüfe ob Benutzer explizit die Partner-Rolle hat (anhand der Rollen-ID)
  const PARTNER_ROLE_ID = '1440443461625970720';
  const hasPartnerRole = React.useMemo(() => {
    if (!user?.roleIds || user.roleIds.length === 0) {
      return false;
    }
    
    // Prüfe ob die Partner-Rollen-ID vorhanden ist
    return user.roleIds.includes(PARTNER_ROLE_ID);
  }, [user?.roleIds]);

  if (loading) {
    return (
      <div className={styles.partner}>
        <div className={styles.loading}>Lädt...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className={styles.partner}>
      <div className={styles.container}>
        <div className={styles.header}>
          <div className={styles.headerButtons}>
            <button onClick={() => navigate('/dashboard')} className={styles.backButton}>
              ← Zurück zum Dashboard
            </button>
            {hasPartnerRole && (
              <button onClick={() => setIsModalOpen(true)} className={styles.addButton}>
                <FontAwesomeIcon icon={faPlus} /> Partner hinzufügen
              </button>
            )}
          </div>
        </div>

        <div className={styles.content}>
          <h1 className={styles.title}>Unsere Partner</h1>
          
          {partners.length === 0 ? (
            <div className={styles.emptyState}>
              <p>Derzeit sind keine Partner verfügbar.</p>
            </div>
          ) : (
            <div className={styles.partnersGrid}>
              {partners.map((partner) => (
                <div key={partner.id} className={styles.partnerCard}>
                  <div className={styles.partnerHeader}>
                    {partner.logo && (
                      <div className={styles.partnerLogo}>
                        <img src={partner.logo} alt={partner.name} />
                      </div>
                    )}
                    <div className={styles.partnerContent}>
                      <h3 className={styles.partnerName}>{partner.name}</h3>
                      <div className={styles.partnerDescription}>
                        {Array.isArray(partner.description) ? (
                          partner.description.map((desc, index) => (
                            <p key={index}>{desc}</p>
                          ))
                        ) : (
                          <p>{partner.description}</p>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className={styles.partnerLinks}>
                    {partner.discord && (
                      <a 
                        href={`https://${partner.discord}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className={styles.partnerLink}
                      >
                        Discord
                      </a>
                    )}
                    {hasPartnerRole && (
                      <button 
                        className={styles.deleteButton}
                        title="Löschen"
                        onClick={() => handleDeleteClick(partner)}
                      >
                        <FontAwesomeIcon icon={faTrash} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {isModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsModalOpen(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>Partner hinzufügen</h2>
              <button 
                onClick={() => setIsModalOpen(false)} 
                className={styles.modalClose}
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
            
            <form onSubmit={handleSubmitPartner} className={styles.modalForm}>
              <div className={styles.formGroup}>
                <label htmlFor="name">Name</label>
                <input
                  type="text"
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  placeholder="Partner Name"
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="description">Beschreibung*</label>
                <textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                  rows={5}
                  placeholder="Beschreibung Zeile 1&#10;Beschreibung Zeile 2&#10;Beschreibung Zeile 3"
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="discord">Discord Link</label>
                <input
                  type="text"
                  id="discord"
                  value={formData.discord}
                  onChange={(e) => setFormData({ ...formData, discord: e.target.value })}
                  placeholder="discord.gg/your-server"
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="logo">Logo (Bild oder GIF)</label>
                <input
                  type="file"
                  id="logo"
                  accept="image/*"
                  onChange={handleLogoChange}
                />
                {logoPreview && (
                  <div style={{ marginTop: '1rem' }}>
                    <img 
                      src={logoPreview} 
                      alt="Logo Preview" 
                      style={{ 
                        maxWidth: '200px', 
                        maxHeight: '200px', 
                        borderRadius: '8px',
                        border: '1px solid rgba(255, 255, 255, 0.1)'
                      }} 
                    />
                  </div>
                )}
                {formData.logo && !logoFile && (
                  <div style={{ marginTop: '1rem' }}>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Aktuelles Logo:</p>
                    <img 
                      src={formData.logo} 
                      alt="Current Logo" 
                      style={{ 
                        maxWidth: '200px', 
                        maxHeight: '200px', 
                        borderRadius: '8px',
                        border: '1px solid rgba(255, 255, 255, 0.1)'
                      }} 
                    />
                  </div>
                )}
                <small style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.5rem', display: 'block' }}>
                  Unterstützt: JPG, PNG, GIF (auch animierte GIFs)
                </small>
              </div>

              <div className={styles.modalActions}>
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className={styles.cancelButton}
                >
                  Abbrechen
                </button>
                <button 
                  type="submit" 
                  className={styles.submitButton}
                  disabled={submitting}
                >
                  {submitting ? 'Wird erstellt...' : 'Erstellen'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && partnerToDelete && (
        <div className={styles.modalOverlay} onClick={() => {
          setIsDeleteModalOpen(false);
          setPartnerToDelete(null);
        }}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>Partner löschen</h2>
              <button 
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setPartnerToDelete(null);
                }} 
                className={styles.modalClose}
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
            
            <div className={styles.modalForm}>
              <p style={{ color: '#ffffff', marginBottom: '1.5rem', fontFamily: "'Ar_Regular', sans-serif" }}>
                Möchtest du den Partner <strong style={{ color: '#FF3333' }}>{partnerToDelete.name}</strong> wirklich löschen?
              </p>
              
              <div className={styles.modalActions}>
                <button 
                  type="button" 
                  onClick={() => {
                    setIsDeleteModalOpen(false);
                    setPartnerToDelete(null);
                  }}
                  className={styles.cancelButton}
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

export default Partner;
