import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faServer, faDatabase, faRobot, faArrowRotateRight, faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import styles from './StatusPage.module.scss';

interface ServiceStatus {
  status: 'online' | 'offline' | 'unknown';
  responseTime: number | null;
  error?: string | null;
  lastChecked?: string;
}

interface StatusResponse {
  api: ServiceStatus;
  database: ServiceStatus;
  discordBot: ServiceStatus;
}

const StatusPage: React.FC = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get<StatusResponse>('/api/status', {
        withCredentials: true
      });
      setStatus(response.data);
    } catch (err: any) {
      // Fehler beim Abrufen des Status
      setError('Status konnte nicht geladen werden.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const getStatusClass = (serviceStatus: string) => {
    switch (serviceStatus) {
      case 'online':
        return styles.statusOnline;
      case 'offline':
        return styles.statusOffline;
      default:
        return styles.statusUnknown;
    }
  };

  const renderServiceCard = (
    title: string,
    icon: any,
    data?: ServiceStatus
  ) => (
    <div className={styles.statusCard}>
      <div className={styles.statusHeader}>
        <div className={styles.statusIcon}>
          <FontAwesomeIcon icon={icon} />
        </div>
        <div className={`${styles.statusBadge} ${data ? getStatusClass(data.status) : styles.statusUnknown}`}>
          {data?.status ? data.status.toUpperCase() : 'UNBEKANNT'}
        </div>
      </div>
      <h3 className={styles.statusTitle}>{title}</h3>
      <div className={styles.statusDetails}>
        <div className={styles.statusRow}>
          <span>Antwortzeit</span>
          <strong>{data?.responseTime != null ? `${data.responseTime} ms` : '–'}</strong>
        </div>
        {data?.error && (
          <div className={styles.statusError}>
            {data.error}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className={styles.statusPage}>
      <div className={styles.header}>
        <div>
          <h1>Status</h1>
          <p>Überblick über alle Dienste und Systeme von Fast Settings</p>
        </div>
        <div className={styles.headerActions}>
          <button className={styles.backButton} onClick={() => navigate('/dashboard')}>
            <FontAwesomeIcon icon={faArrowLeft} />
            <span>Zurück zum Dashboard</span>
          </button>
          <button className={styles.refreshButton} onClick={loadStatus} disabled={loading}>
            <FontAwesomeIcon icon={faArrowRotateRight} />
            <span>{loading ? 'Aktualisiere...' : 'Aktualisieren'}</span>
          </button>
        </div>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {loading ? (
        <div className={styles.loading}>Status wird geladen...</div>
      ) : (
        <div className={styles.statusGrid}>
          {renderServiceCard('API Server', faServer, status?.api)}
          {renderServiceCard('Datenbank', faDatabase, status?.database)}
          {renderServiceCard('Discord Bot', faRobot, status?.discordBot)}
        </div>
      )}
    </div>
  );
};

export default StatusPage;

