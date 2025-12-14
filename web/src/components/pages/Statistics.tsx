import React, { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faDownload, 
  faUsers, 
  faStar, 
  faEye,
  faMusic,
  faPuzzlePiece,
  faVideo,
  faChartBar,
  faCar
} from '@fortawesome/free-solid-svg-icons';
import axios from 'axios';
import styles from './Statistics.module.scss';

interface Stats {
  totalItems: number;
  totalDownloads: number;
  totalUsers: number;
  itemsByCategory: {
    nves: number;
    mods: number;
    soundpacks: number;
    citizen: number;
    reshade: number;
    waffenskins: number;
    booster: number;
    userleaks: number;
    programme: number;
    other: number;
    cutting: number;
  };
}

const Statistics: React.FC = () => {
  const [stats, setStats] = useState<Stats>({
    totalItems: 0,
    totalDownloads: 0,
    totalUsers: 0,
          itemsByCategory: {
            nves: 0,
            mods: 0,
            soundpacks: 0,
            citizen: 0,
            reshade: 0,
            waffenskins: 0,
            booster: 0,
            userleaks: 0,
            programme: 0,
            other: 0,
            cutting: 0
          }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Hole Statistiken direkt von der API
        const statsResponse = await axios.get('/api/stats', { withCredentials: true });
        const statsData = statsResponse.data || {};

        setStats({
          totalItems: statsData.totalItems || 0,
          totalDownloads: statsData.totalDownloads || 0,
          totalUsers: statsData.totalUsers || 0,
        itemsByCategory: statsData.itemsByCategory || {
          nves: 0,
          mods: 0,
          soundpacks: 0,
          citizen: 0,
          reshade: 0,
          waffenskins: 0,
          booster: 0,
          userleaks: 0,
          programme: 0,
          other: 0,
          cutting: 0
        }
        });
      } catch (error) {
        // Fehler beim Laden der Statistiken
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className={styles.statisticsPage}>
        <div className={styles.loading}>Lädt Statistiken...</div>
      </div>
    );
  }

  return (
    <div className={styles.statisticsPage}>
      <div className={styles.container}>
        <div className={styles.adminHeader}>
          <h2 className={styles.adminTitle}>
            <FontAwesomeIcon icon={faChartBar} />
            Statistiken
          </h2>
        </div>

        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statIcon}>
              <FontAwesomeIcon icon={faStar} />
            </div>
            <div className={styles.statValue}>{stats.totalItems}</div>
            <div className={styles.statLabel}>Verfügbare Items</div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIcon}>
              <FontAwesomeIcon icon={faDownload} />
            </div>
            <div className={styles.statValue}>{stats.totalDownloads.toLocaleString()}</div>
            <div className={styles.statLabel}>Downloads</div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIcon}>
              <FontAwesomeIcon icon={faUsers} />
            </div>
            <div className={styles.statValue}>{stats.totalUsers.toLocaleString()}</div>
            <div className={styles.statLabel}>Discord Mitglieder</div>
          </div>
        </div>

        <div className={styles.categorySection}>
          <h2 className={styles.sectionTitle}>ITEMS NACH KATEGORIE</h2>
          <div className={styles.categoryGrid}>
          <div className={styles.categoryCard}>
            <FontAwesomeIcon icon={faEye} className={styles.categoryIcon} />
            <div className={styles.categoryLogo}>{stats.itemsByCategory.nves}</div>
            <div className={styles.categoryLabel}>NVES</div>
          </div>

          <div className={styles.categoryCard}>
            <FontAwesomeIcon icon={faPuzzlePiece} className={styles.categoryIcon} />
            <div className={styles.categoryLogo}>{stats.itemsByCategory.mods}</div>
            <div className={styles.categoryLabel}>MODS</div>
          </div>

          <div className={styles.categoryCard}>
            <FontAwesomeIcon icon={faMusic} className={styles.categoryIcon} />
            <div className={styles.categoryLogo}>{stats.itemsByCategory.soundpacks}</div>
            <div className={styles.categoryLabel}>SOUNDPACKS</div>
          </div>

          <div className={styles.categoryCard}>
            <FontAwesomeIcon icon={faVideo} className={styles.categoryIcon} />
            <div className={styles.categoryLogo}>{stats.itemsByCategory.cutting}</div>
            <div className={styles.categoryLabel}>CUTTING</div>
          </div>

          {stats.itemsByCategory.citizen > 0 && (
            <div className={styles.categoryCard}>
              <FontAwesomeIcon icon={faCar} className={styles.categoryIcon} />
              <div className={styles.categoryLogo}>{stats.itemsByCategory.citizen}</div>
              <div className={styles.categoryLabel}>CITIZEN</div>
            </div>
          )}

          {stats.itemsByCategory.reshade > 0 && (
            <div className={styles.categoryCard}>
              <FontAwesomeIcon icon={faEye} className={styles.categoryIcon} />
              <div className={styles.categoryLogo}>{stats.itemsByCategory.reshade}</div>
              <div className={styles.categoryLabel}>RESHADE</div>
            </div>
          )}

          {stats.itemsByCategory.waffenskins > 0 && (
            <div className={styles.categoryCard}>
              <FontAwesomeIcon icon={faPuzzlePiece} className={styles.categoryIcon} />
              <div className={styles.categoryLogo}>{stats.itemsByCategory.waffenskins}</div>
              <div className={styles.categoryLabel}>WAFFENSKINS</div>
            </div>
          )}

          {stats.itemsByCategory.booster > 0 && (
            <div className={styles.categoryCard}>
              <FontAwesomeIcon icon={faStar} className={styles.categoryIcon} />
              <div className={styles.categoryLogo}>{stats.itemsByCategory.booster}</div>
              <div className={styles.categoryLabel}>BOOSTER</div>
            </div>
          )}

          {stats.itemsByCategory.userleaks > 0 && (
            <div className={styles.categoryCard}>
              <FontAwesomeIcon icon={faUsers} className={styles.categoryIcon} />
              <div className={styles.categoryLogo}>{stats.itemsByCategory.userleaks}</div>
              <div className={styles.categoryLabel}>USER LEAKS</div>
            </div>
          )}

          {stats.itemsByCategory.programme > 0 && (
            <div className={styles.categoryCard}>
              <FontAwesomeIcon icon={faPuzzlePiece} className={styles.categoryIcon} />
              <div className={styles.categoryLogo}>{stats.itemsByCategory.programme}</div>
              <div className={styles.categoryLabel}>PROGRAMME</div>
            </div>
          )}

          {stats.itemsByCategory.other > 0 && (
            <div className={styles.categoryCard}>
              <FontAwesomeIcon icon={faPuzzlePiece} className={styles.categoryIcon} />
              <div className={styles.categoryLogo}>{stats.itemsByCategory.other}</div>
              <div className={styles.categoryLabel}>OTHER</div>
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Statistics;

