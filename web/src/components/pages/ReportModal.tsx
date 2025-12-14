import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes, faExclamationTriangle } from '@fortawesome/free-solid-svg-icons';
import axios from 'axios';
import styles from './ReportModal.module.scss';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemId?: string;
  itemName?: string;
  onSuccess?: () => void;
}

const ReportModal: React.FC<ReportModalProps> = ({ isOpen, onClose, itemId, itemName, onSuccess }) => {
  const [reportType, setReportType] = useState<string>('expired_link');
  const [description, setDescription] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!description.trim()) {
      return;
    }

    setSubmitting(true);
    try {
      await axios.post('/api/reports', {
        itemId: itemId || null,
        reportType,
        description
      }, {
        withCredentials: true
      });

      setSuccess(true);
      if (onSuccess) {
        onSuccess();
      }
      setTimeout(() => {
        onClose();
        setSuccess(false);
        setDescription('');
        setReportType('expired_link');
      }, 2000);
    } catch (error: any) {
      // Fehler beim Senden des Reports
      if (onSuccess) {
        onSuccess();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>
            <FontAwesomeIcon icon={faExclamationTriangle} />
            Problem melden
          </h2>
          <button className={styles.closeButton} onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        {itemName && (
          <div className={styles.itemInfo}>
            Item: <strong>{itemName}</strong>
          </div>
        )}

        {success ? (
          <div className={styles.successMessage}>
            Report erfolgreich eingereicht! Vielen Dank.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.reportForm}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Problem-Typ</label>
              <select
                className={styles.select}
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                required
              >
                <option value="expired_link">Abgelaufener Link</option>
                <option value="broken_link">Defekter Link</option>
                <option value="wrong_content">Falscher Inhalt</option>
                <option value="other">Sonstiges</option>
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Beschreibung</label>
              <textarea
                className={styles.textarea}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Beschreibe das Problem..."
                rows={5}
                required
              />
            </div>

            <div className={styles.formActions}>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={onClose}
              >
                Abbrechen
              </button>
              <button
                type="submit"
                className={styles.submitButton}
                disabled={submitting || !description.trim()}
              >
                {submitting ? 'Wird gesendet...' : 'Melden'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ReportModal;

