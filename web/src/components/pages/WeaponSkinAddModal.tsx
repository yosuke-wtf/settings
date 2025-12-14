import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes, faCloudUploadAlt, faLink } from '@fortawesome/free-solid-svg-icons';
import { getYouTubeEmbedUrl, isYouTubeUrl, getStreamableEmbedUrl, isStreamableUrl } from '../../utils/youtube';
import axios from 'axios';
import styles from './WeaponSkinAddModal.module.scss';

interface WeaponSkinItem {
  name: string;
  downloadLink: string;
}

interface WeaponSkinAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (commonData: { preview: string; description: string; previewType: 'image' | 'video'; name: string; subCategory: string }, items: WeaponSkinItem[]) => Promise<void>;
  subCategory: string;
  availableSubCategories: string[];
  uploading: boolean;
}

const WeaponSkinAddModal: React.FC<WeaponSkinAddModalProps> = ({
  isOpen,
  onClose,
  onSave,
  subCategory,
  availableSubCategories,
  uploading
}) => {
  // Filtere "Alle" und "Neu Hinzugefügt" aus den verfügbaren Subkategorien
  const selectableSubCategories = availableSubCategories.filter(
    cat => cat !== 'Alle' && cat !== 'Neu Hinzugefügt'
  );

  const getInitialSubCategory = () => {
    if (selectableSubCategories.length > 0) {
      return selectableSubCategories.includes(subCategory) ? subCategory : selectableSubCategories[0];
    }
    return subCategory;
  };

  const [selectedSubCategory, setSelectedSubCategory] = useState<string>(getInitialSubCategory());
  const [activeTab, setActiveTab] = useState<'info' | 'download'>('info');

  const handleTabChange = (tab: 'info' | 'download') => {
    setActiveTab(tab);
  };

  const [commonData, setCommonData] = useState({
    preview: '',
    description: '',
    previewType: 'image' as 'image' | 'video',
    name: ''
  });

  const [items, setItems] = useState<WeaponSkinItem[]>([
    { name: 'Pistol', downloadLink: '' },
    { name: 'Pistol MK2', downloadLink: '' },
    { name: 'Pistol 50er', downloadLink: '' }
  ]);

  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [uploadProgress, setUploadProgress] = useState<Record<number, number>>({});
  const [downloadType, setDownloadType] = useState<Record<number, 'link' | 'upload'>>({
    0: 'link',
    1: 'link',
    2: 'link'
  });

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setSelectedSubCategory(getInitialSubCategory());
      setActiveTab('info');
      setCommonData({
        preview: '',
        description: '',
        previewType: 'image',
        name: ''
      });
      setItems([
        { name: 'Pistol', downloadLink: '' },
        { name: 'Pistol MK2', downloadLink: '' },
        { name: 'Pistol 50er', downloadLink: '' }
      ]);
      setDownloadType({
        0: 'link',
        1: 'link',
        2: 'link'
      });
      setDragOverIndex(null);
      setUploadingIndex(null);
      setUploadProgress({});
    }
  }, [isOpen]); // Nur isOpen als Dependency, damit der Tab nicht zurückgesetzt wird

  const updateCommonData = (field: keyof typeof commonData, value: string | 'image' | 'video') => {
    setCommonData(prev => ({ ...prev, [field]: value }));
  };

  const updateItem = (index: number, field: keyof WeaponSkinItem, value: string) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverIndex(index);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverIndex(null);
  };

  const handleDrop = async (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverIndex(null);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      await handleFileUpload(files, index);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await handleFileUpload(Array.from(files), index);
    }
    // Reset input
    e.target.value = '';
  };

  const handleFileUpload = async (files: File[], index: number) => {
    setUploadingIndex(index);
    setUploadProgress(prev => ({ ...prev, [index]: 0 }));

    try {
      const uploadPromises = files.map(async (file) => {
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
                [index]: percentCompleted
              }));
            }
          }
        });
        
        return response.data.downloadUrl;
      });

      const downloadUrls = await Promise.all(uploadPromises);
      
      // Füge die neuen Links zu den bestehenden hinzu
      const currentLinks = items[index].downloadLink
        .split(/[,\n]/)
        .map(link => link.trim())
        .filter(link => link.length > 0);
      
      const allLinks = [...currentLinks, ...downloadUrls]
        .filter((link, idx, arr) => arr.indexOf(link) === idx); // Entferne Duplikate
      
      updateItem(index, 'downloadLink', allLinks.join('\n'));
      
      setUploadProgress(prev => {
        const newProgress = { ...prev };
        delete newProgress[index];
        return newProgress;
      });
    } catch (error: any) {
      console.error('Upload error:', error);
      alert(error.response?.data?.error || 'Fehler beim Hochladen der Dateien.');
    } finally {
      setUploadingIndex(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validierung: Gemeinsame Daten müssen vorhanden sein
    if (!commonData.preview.trim()) {
      alert('Bitte füge eine Preview-URL hinzu.');
      return;
    }

    if (!commonData.name.trim()) {
      alert('Bitte füge einen Titel hinzu.');
      return;
    }

    // Validierung: Alle Items müssen mindestens Download-Links haben
    const validItems = items.filter(item => item.downloadLink.trim().length > 0);
    
    if (validItems.length === 0) {
      alert('Bitte füge mindestens einen Download-Link hinzu.');
      return;
    }

    // Normalisiere Download-Links: Behandle sowohl Kommas als auch Zeilenumbrüche
    const normalizedItems = validItems.map(item => {
      let links: string[] = [];
      
      // Zuerst nach Zeilenumbrüchen splitten
      const lines = item.downloadLink.split(/[\n\r]+/);
      
      // Dann jede Zeile nach Kommas splitten (aber nur wenn Komma nicht Teil einer URL ist)
      lines.forEach(line => {
        const trimmedLine = line.trim();
        if (!trimmedLine) return;
        
        // Wenn die Zeile ein Komma enthält, splitte nach Kommas
        // Aber nur wenn das Komma nicht direkt nach "http" oder "https" kommt (um URL-Parameter zu schützen)
        if (trimmedLine.includes(',')) {
          // Splitte nach Kommas, aber behandle URLs mit Kommas in Query-Parametern
          const commaParts = trimmedLine.split(',').map(part => part.trim()).filter(part => part.length > 0);
          links.push(...commaParts);
        } else {
          links.push(trimmedLine);
        }
      });
      
      // Entferne Duplikate und leere Strings
      const uniqueLinks = [...new Set(links.filter(link => link.length > 0))];
      
      return {
        ...item,
        downloadLink: uniqueLinks.join(', ')
      };
    });

    await onSave({ ...commonData, subCategory: selectedSubCategory }, normalizedItems);
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>Waffenskins hinzufügen</h2>
          <button className={styles.closeButton} onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Tab Navigation */}
          <div className={styles.tabNavigation} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={`${styles.tabButton} ${activeTab === 'info' ? styles.tabButtonActive : ''}`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleTabChange('info');
              }}
            >
              Info
            </button>
            <button
              type="button"
              className={`${styles.tabButton} ${activeTab === 'download' ? styles.tabButtonActive : ''}`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleTabChange('download');
              }}
            >
              Download
            </button>
          </div>

          {/* Tab Content */}
          <div className={styles.tabContent} key={activeTab}>
            {/* Info Tab - Gemeinsamer Hauptcontainer */}
            {activeTab === 'info' ? (
              <div className={styles.mainContainer} key="info-tab">
            <h3 className={styles.mainContainerTitle}>Gemeinsame Informationen</h3>
            
            {/* Unterkategorie-Auswahl */}
            <div className={styles.subCategorySelectContainer}>
              <label className={styles.subCategoryLabel}>Unterkategorie *</label>
              <select
                className={styles.subCategorySelect}
                value={selectedSubCategory}
                onChange={(e) => setSelectedSubCategory(e.target.value)}
                required
              >
                {selectableSubCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            
            {/* Preview-Vorschau */}
            {commonData.preview && (
              <div className={styles.previewContainer}>
                {(() => {
                  const youtubeEmbedUrl = isYouTubeUrl(commonData.preview) ? getYouTubeEmbedUrl(commonData.preview) : null;
                  const streamableEmbedUrl = isStreamableUrl(commonData.preview) ? getStreamableEmbedUrl(commonData.preview) : null;
                  
                  if (youtubeEmbedUrl) {
                    return (
                      <iframe
                        className={styles.previewVideo}
                        src={youtubeEmbedUrl}
                        title="Preview"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    );
                  } else if (streamableEmbedUrl) {
                    return (
                      <iframe
                        className={styles.previewVideo}
                        src={streamableEmbedUrl}
                        title="Preview"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    );
                  } else if (commonData.previewType === 'video') {
                    return (
                      <video className={styles.previewVideo} controls>
                        <source src={commonData.preview} type="video/mp4" />
                        <source src={commonData.preview} type="video/webm" />
                        <source src={commonData.preview} type="video/ogg" />
                        Dein Browser unterstützt das Video-Tag nicht.
                      </video>
                    );
                  } else {
                    return (
                      <img 
                        src={commonData.preview} 
                        alt="Preview" 
                        className={styles.previewImage}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x200/FF3333/FFFFFF?text=Preview';
                        }}
                      />
                    );
                  }
                })()}
              </div>
            )}
            
            <div className={styles.mainContainerFields}>
              <div className={styles.formGroup}>
                <label>Titel *</label>
                <input
                  type="text"
                  value={commonData.name}
                  onChange={(e) => updateCommonData('name', e.target.value)}
                  placeholder="z.B. PRUDA WEAPONSKIN"
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label>Preview-URL *</label>
                <input
                  type="url"
                  value={commonData.preview}
                  onChange={(e) => updateCommonData('preview', e.target.value)}
                  placeholder="https://..."
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label>Preview-Typ *</label>
                <select
                  value={commonData.previewType}
                  onChange={(e) => updateCommonData('previewType', e.target.value as 'image' | 'video')}
                  required
                >
                  <option value="image">Bild</option>
                  <option value="video">Video</option>
                </select>
              </div>

              <div className={styles.formGroup}>
                <label>Beschreibung *</label>
                <textarea
                  value={commonData.description}
                  onChange={(e) => updateCommonData('description', e.target.value)}
                  rows={3}
                  placeholder="Beschreibung"
                  required
                />
              </div>
            </div>
          </div>
            ) : (
              /* Download Tab - Individuelle Download-Links für jedes Item */
              <div className={styles.itemsList} key="download-tab">
            <h3 className={styles.itemsListTitle}>Download-Links für einzelne Waffenskins</h3>
            {items.map((item, index) => (
              <div key={index} className={styles.itemCard}>
                <div className={styles.itemHeader}>
                  <h3 className={styles.itemName}>{item.name}</h3>
                </div>

                <div className={styles.formGroup}>
                  <label>Download-Link(s) *</label>
                  
                  {/* Type Toggle Buttons */}
                  <div className={styles.typeToggleButtons}>
                    <button
                      type="button"
                      className={`${styles.typeToggleButton} ${downloadType[index] === 'link' ? styles.typeToggleButtonActive : ''}`}
                      onClick={() => {
                        setDownloadType(prev => ({ ...prev, [index]: 'link' }));
                      }}
                    >
                      <FontAwesomeIcon icon={faLink} />
                      Link
                    </button>
                    <button
                      type="button"
                      className={`${styles.typeToggleButton} ${downloadType[index] === 'upload' ? styles.typeToggleButtonActive : ''}`}
                      onClick={() => {
                        setDownloadType(prev => ({ ...prev, [index]: 'upload' }));
                      }}
                    >
                      <FontAwesomeIcon icon={faCloudUploadAlt} />
                      Upload
                    </button>
                  </div>

                  {/* Link Mode */}
                  {downloadType[index] === 'link' ? (
                    <textarea
                      value={item.downloadLink}
                      onChange={(e) => updateItem(index, 'downloadLink', e.target.value)}
                      rows={4}
                      placeholder="https://...&#10;https://...&#10;(Ein Link pro Zeile oder durch Komma getrennt)"
                      required={false}
                      className={styles.downloadTextarea}
                    />
                  ) : (
                    /* Upload/Drag & Drop Mode */
                    <div
                      className={`${styles.dragDropArea} ${dragOverIndex === index ? styles.dragOver : ''}`}
                      onDragOver={(e) => handleDragOver(e, index)}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDrop(e, index)}
                      onClick={() => {
                        const fileInput = document.getElementById(`file-input-${index}`) as HTMLInputElement;
                        if (fileInput) {
                          fileInput.click();
                        }
                      }}
                    >
                      <div className={styles.dragDropContent}>
                        {item.downloadLink ? (
                          <textarea
                            value={item.downloadLink}
                            onChange={(e) => updateItem(index, 'downloadLink', e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            rows={4}
                            placeholder=""
                            required={false}
                            className={styles.downloadTextarea}
                          />
                        ) : (
                          <div className={styles.dragDropEmpty}>
                            <FontAwesomeIcon icon={faCloudUploadAlt} />
                            <span>Dateien hierher ziehen oder klicken zum Auswählen</span>
                          </div>
                        )}
                      </div>
                      {uploadingIndex === index && (
                        <div className={styles.uploadProgress}>
                          <div className={styles.uploadProgressBar}>
                            <div 
                              className={styles.uploadProgressFill}
                              style={{ width: `${uploadProgress[index] || 0}%` }}
                            />
                          </div>
                          <span>{uploadProgress[index] || 0}%</span>
                        </div>
                      )}
                      <input
                        type="file"
                        multiple
                        className={styles.hiddenFileInput}
                        onChange={(e) => handleFileInputChange(e, index)}
                        id={`file-input-${index}`}
                      />
                    </div>
                  )}
                  
                  <p className={styles.hint}>
                    {downloadType[index] === 'link' 
                      ? 'Mehrere Links: Ein Link pro Zeile oder durch Komma getrennt'
                      : 'Hochgeladene Dateien werden automatisch als Links hinzugefügt'
                    }
                  </p>
                </div>
              </div>
            ))}
            </div>
            )}
          </div>

          <div className={styles.formActions}>
            <button
              type="button"
              className={styles.cancelButton}
              onClick={onClose}
              disabled={uploading}
            >
              Abbrechen
            </button>
            <button
              type="submit"
              className={styles.submitButton}
              disabled={uploading}
            >
              {uploading ? 'Wird gespeichert...' : 'Alle speichern'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default WeaponSkinAddModal;

