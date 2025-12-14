import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes, faDownload, faCheck } from '@fortawesome/free-solid-svg-icons';
import styles from './WeaponSkinDownloadModal.module.scss';

interface Item {
  id: string;
  name: string;
  description: string;
  category: string;
  subCategory: string;
  preview: string;
  previewType: 'image' | 'video';
  downloadLink: string;
  createdAt: string;
}

interface WeaponSkinDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: Item;
  onDownload: (selectedLinks: string[]) => void;
}

const WeaponSkinDownloadModal: React.FC<WeaponSkinDownloadModalProps> = ({ 
  isOpen, 
  onClose, 
  item,
  onDownload 
}) => {
  const [selectedLinks, setSelectedLinks] = useState<string[]>([]);
  const [downloadLinks, setDownloadLinks] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen && item.downloadLink) {
      // Teile Download-Links durch Komma oder neue Zeilen auf
      const links = item.downloadLink
        .split(/[,\n]/)
        .map(link => link.trim())
        .filter(link => link.length > 0);
      setDownloadLinks(links);
      // Initialisiere alle Links als ausgewählt
      setSelectedLinks(links);
    }
  }, [isOpen, item]);

  const toggleLink = (link: string) => {
    setSelectedLinks(prev => {
      if (prev.includes(link)) {
        return prev.filter(l => l !== link);
      } else {
        return [...prev, link];
      }
    });
  };

  const toggleAll = () => {
    if (selectedLinks.length === downloadLinks.length) {
      // Alle abwählen
      setSelectedLinks([]);
    } else {
      // Alle auswählen
      setSelectedLinks([...downloadLinks]);
    }
  };

  const handleDownload = () => {
    if (selectedLinks.length > 0) {
      onDownload(selectedLinks);
    }
    onClose();
  };

  const getLinkName = (link: string, index: number) => {
    // Versuche einen Dateinamen aus dem Link zu extrahieren
    try {
      const url = new URL(link);
      const pathname = url.pathname;
      const filename = pathname.split('/').pop() || `Link ${index + 1}`;
      return filename.length > 50 ? filename.substring(0, 50) + '...' : filename;
    } catch {
      // Falls kein gültiger URL, zeige Link-Namen
      return link.length > 50 ? link.substring(0, 50) + '...' : link;
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>Download-Links auswählen</h2>
          <button className={styles.closeButton} onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <div className={styles.modalBody}>
          <p className={styles.description}>
            Wähle die Download-Links aus, die du herunterladen möchtest:
          </p>

          {downloadLinks.length > 0 && (
            <div className={styles.linksList}>
              <div className={styles.categoryGroup}>
                <button
                  className={styles.categoryHeader}
                  onClick={toggleAll}
                >
                  <span className={styles.categoryName}>{item.name}</span>
                  <span className={styles.categoryToggle}>
                    {selectedLinks.length === downloadLinks.length ? (
                      <FontAwesomeIcon icon={faCheck} className={styles.checkIcon} />
                    ) : selectedLinks.length > 0 ? (
                      <span className={styles.partialCheck}>—</span>
                    ) : null}
                  </span>
                </button>
                <div className={styles.categoryItems}>
                  {downloadLinks.map((link, index) => (
                    <label
                      key={index}
                      className={`${styles.skinItem} ${selectedLinks.includes(link) ? styles.selected : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedLinks.includes(link)}
                        onChange={() => toggleLink(link)}
                      />
                      <span className={styles.skinName}>{getLinkName(link, index)}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {selectedLinks.length === 0 && (
            <p className={styles.warning}>
              Bitte wähle mindestens einen Download-Link aus.
            </p>
          )}
        </div>

        <div className={styles.modalActions}>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={onClose}
          >
            Abbrechen
          </button>
          <button
            type="button"
            className={styles.downloadButton}
            onClick={handleDownload}
            disabled={selectedLinks.length === 0}
          >
            <FontAwesomeIcon icon={faDownload} />
            <span>{selectedLinks.length} {selectedLinks.length === 1 ? 'Link' : 'Links'} herunterladen</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default WeaponSkinDownloadModal;

