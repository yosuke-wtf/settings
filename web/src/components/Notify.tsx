import React, { useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faCheckCircle, 
  faExclamationCircle, 
  faInfoCircle,
  faTimes,
  faBell
} from '@fortawesome/free-solid-svg-icons';
import styles from './Notify.module.scss';

export type NotificationType = 'success' | 'error' | 'info' | 'warning';

export interface Notification {
  id: string;
  type: NotificationType;
  message: string;
  duration?: number;
}

interface NotifyProps {
  notification: Notification | null;
  onClose: () => void;
}

const Notify: React.FC<NotifyProps> = ({ notification, onClose }) => {
  useEffect(() => {
    if (notification) {
      const duration = notification.duration || 5000;
      const timer = setTimeout(() => {
        onClose();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [notification, onClose]);

  if (!notification) return null;

  const getIcon = () => {
    switch (notification.type) {
      case 'success':
        return faCheckCircle;
      case 'error':
        return faExclamationCircle;
      case 'warning':
        return faExclamationCircle;
      case 'info':
        return faInfoCircle;
      default:
        return faBell;
    }
  };

  return (
    <div className={`${styles.notify} ${styles[notification.type]}`}>
      <div className={styles.notifyContent}>
        <FontAwesomeIcon icon={getIcon()} className={styles.notifyIcon} />
        <span className={styles.notifyMessage}>{notification.message}</span>
      </div>
      <button 
        className={styles.notifyClose}
        onClick={onClose}
        aria-label="Schließen"
      >
        <FontAwesomeIcon icon={faTimes} />
      </button>
    </div>
  );
};

export default Notify;

