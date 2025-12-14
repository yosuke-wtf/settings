import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios, { getApiUrl } from '../../config/api';
import styles from './Account.module.scss';

interface User {
  id: string;
  username: string;
  discriminator: string;
  avatar: string | null;
  role: string;
  roles?: string[];
}

const Account: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    checkAuth();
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
      window.location.href = getApiUrl('/api/auth/discord');
    } finally {
      setLoading(false);
    }
  };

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

  if (loading) {
    return (
      <div className={styles.account}>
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

  return (
    <div className={styles.account}>
      <div className={styles.container}>
        <div className={styles.header}>
          <button onClick={() => navigate('/dashboard')} className={styles.backButton}>
            ← Zurück zum Dashboard
          </button>
        </div>

        <div className={styles.content}>
          <div className={styles.profileSection}>
            <img src={avatarUrl} alt={user.username} className={styles.avatar} />
            <h1 className={styles.username}>{user.username}</h1>
            <p className={styles.role}>{user.role}</p>
          </div>

          <div className={styles.settingsSection}>
            <h2 className={styles.sectionTitle}>Account-Einstellungen</h2>
            
            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <h3 className={styles.settingLabel}>Benutzername</h3>
                <p className={styles.settingDescription}>Dein Discord Benutzername</p>
              </div>
              <div className={styles.settingValue}>{user.username}</div>
            </div>

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <h3 className={styles.settingLabel}>Haupt-Rolle</h3>
                <p className={styles.settingDescription}>Deine aktuelle Haupt-Rolle</p>
              </div>
              <div className={styles.settingValue}>{user.role}</div>
            </div>

            {user.roles && user.roles.length > 0 && (
              <div className={styles.settingItem}>
                <div className={styles.settingInfo}>
                  <h3 className={styles.settingLabel}>Alle Rollen</h3>
                  <p className={styles.settingDescription}>Alle deine Discord-Rollen</p>
                </div>
                <div className={styles.rolesList}>
                  {user.roles.map((role, index) => (
                    <span key={index} className={styles.roleBadge}>{role}</span>
                  ))}
                </div>
              </div>
            )}

            <div className={styles.settingItem}>
              <div className={styles.settingInfo}>
                <h3 className={styles.settingLabel}>User ID</h3>
                <p className={styles.settingDescription}>Deine Discord User ID</p>
              </div>
              <div className={styles.settingValue}>{user.id}</div>
            </div>
          </div>

          <div className={styles.actionsSection}>
            <button onClick={handleLogout} className={styles.logoutButton}>
              Abmelden
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Account;

