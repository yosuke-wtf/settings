import React, { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faBolt,
  faUsers,
  faCircle,
  faChevronDown
} from '@fortawesome/free-solid-svg-icons';
import { faDiscord } from '@fortawesome/free-brands-svg-icons';
import axios, { getApiUrl } from '../../config/api';
import styles from './LandingPage.module.scss';

interface DiscordInfo {
  success: boolean;
  memberCount: number;
  onlineCount: number;
  boosterCount: number;
  serverName: string;
  serverIcon: string | null;
  inviteUrl: string | null;
}

interface TeamMember {
  id: string;
  username: string;
  discriminator: string;
  avatar: string;
  role: 'Owner' | 'Admin' | 'Manager' | 'Supporter';
}

const LandingPage: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [discordInfo, setDiscordInfo] = useState<DiscordInfo>({
    success: false,
    memberCount: 0,
    onlineCount: 0,
    boosterCount: 0,
    serverName: 'Discord Server',
    serverIcon: null,
    inviteUrl: null
  });
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const [activeVisitors, setActiveVisitors] = useState<number>(0);

  // Rotierende Text-Animation
  const rotatingTexts = [
    'Performance',
    'Qualität',
    'Perfektion',
  ];
  const [currentTextIndex, setCurrentTextIndex] = useState(0);
  const [displayText, setDisplayText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [typingSpeed, setTypingSpeed] = useState(100);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const fetchDiscordInfo = async () => {
      try {
        const response = await axios.get('/api/discord/info', {
          withCredentials: true
        });
        
        if (response.data) {
          setDiscordInfo({
            success: response.data.success || false,
            memberCount: response.data.memberCount || 0,
            onlineCount: response.data.onlineCount || 0,
            boosterCount: response.data.boosterCount || 0,
            serverName: response.data.serverName || 'Discord Server',
            serverIcon: response.data.serverIcon || null,
            inviteUrl: response.data.inviteUrl || null
          });
        }
      } catch (error: any) {
        // Fehler beim Laden der Discord-Info
        setDiscordInfo({
          success: false,
          memberCount: 0,
          onlineCount: 0,
          boosterCount: 0,
          serverName: 'Discord Server',
          serverIcon: null,
          inviteUrl: null
        });
      }
    };

    fetchDiscordInfo();
    const interval = setInterval(fetchDiscordInfo, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchTeamMembers = async () => {
      try {
        const response = await axios.get('/api/discord/team', {
          withCredentials: true
        });
        
        if (response.data && response.data.success) {
          setTeamMembers(response.data.members || []);
        }
      } catch (error: any) {
        // Fehler beim Laden der Team-Mitglieder
        setTeamMembers([]);
      }
    };

    fetchTeamMembers();
  }, []);

  useEffect(() => {
    const fetchActiveVisitors = async () => {
      try {
        const response = await axios.get('/api/visitors/active', {
          withCredentials: true
        });
        
        if (response.data && typeof response.data.count === 'number') {
          setActiveVisitors(response.data.count);
        }
      } catch (error: any) {
        // Fehler stillschweigend ignorieren, um Console nicht zu spammen
      }
    };

    // Initial fetch
    fetchActiveVisitors();
    
    // Update alle 5 Sekunden für aktuellere Daten
    const interval = setInterval(fetchActiveVisitors, 5000);
    return () => clearInterval(interval);
  }, []);

  // Typing-Animation Effect
  useEffect(() => {
    const currentText = rotatingTexts[currentTextIndex];
    
    if (!isDeleting) {
      // Typing
      if (displayText.length < currentText.length) {
        const timeout = setTimeout(() => {
          setDisplayText(currentText.substring(0, displayText.length + 1));
          setTypingSpeed(100);
        }, typingSpeed);
        return () => clearTimeout(timeout);
      } else {
        // Text vollständig, warte dann löschen
        const timeout = setTimeout(() => {
          setIsDeleting(true);
          setTypingSpeed(50);
        }, 2000);
        return () => clearTimeout(timeout);
      }
    } else {
      // Deleting
      if (displayText.length > 0) {
        const timeout = setTimeout(() => {
          setDisplayText(currentText.substring(0, displayText.length - 1));
          setTypingSpeed(50);
        }, typingSpeed);
        return () => clearTimeout(timeout);
      } else {
        // Text gelöscht, nächster Text
        setIsDeleting(false);
        setCurrentTextIndex((prev) => (prev + 1) % rotatingTexts.length);
        setTypingSpeed(100);
      }
    }
  }, [displayText, isDeleting, currentTextIndex, typingSpeed]);

  const handleDiscordLogin = () => {
    const discordAuthUrl = getApiUrl('/api/auth/discord');
    window.location.href = discordAuthUrl;
  };

  const handleDiscordJoin = () => {
    if (discordInfo.inviteUrl) {
      window.open(discordInfo.inviteUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const toggleFaq = (index: number) => {
    setExpandedFaq(expandedFaq === index ? null : index);
  };

  const faqItems = [
    {
      question: 'Was sind FiveM Settings?',
      answer: 'FiveM Settings sind optimierte Konfigurationen für dein Spiel, die Performance und Sichtbarkeit verbessern. Wir bieten getestete Presets für verschiedene Hardware-Konfigurationen.'
    },
    {
      question: 'Funktioniert das auch auf Low-End PCs?',
      answer: 'Absolut! Wir haben spezielle Low-End Presets, die dein System optimal nutzen und trotzdem bessere Performance bieten.'
    },
    {
      question: 'Was sind die Booster-Vorteile?',
      answer: 'Als Booster erhältst du Zugriff auf exklusive Premium-Settings, Priority Support und frühen Zugriff auf neue Updates.'
    },
    {
      question: 'Sind die Settings sicher?',
      answer: 'Ja, alle Settings sind sicher und getestet. Wir erklären dir genau, was geändert wird, damit du immer die Kontrolle behältst.'
    }
  ];

  return (
    <div className={styles.landingPage}>
      {/* Animated Background Elements */}
      <div className={styles.backgroundGlow}></div>
      <div className={styles.backgroundGlow2}></div>
      <div className={styles.particles}>
        {[...Array(20)].map((_, i) => {
          const left = Math.random() * 100;
          const delay = Math.random() * 5;
          return (
            <div 
              key={i} 
              className={styles.particle} 
              style={{ 
                '--delay': `${delay}s`,
                '--left': `${left}%`
              } as React.CSSProperties}
            ></div>
          );
        })}
      </div>

      {/* Navigation */}
      <nav className={`${styles.navbar} ${scrolled ? styles.navbarScrolled : ''}`}>
        <div className={styles.navContainer}>
          <div className={styles.logo}>
            <div className={styles.logoIconWrapper}>
              <FontAwesomeIcon icon={faBolt} className={styles.logoIcon} />
            </div>
            <span className={styles.logoText}>Fast Settings</span>
          </div>
          <div className={styles.navActions}>
            <div className={styles.activeVisitors}>
              <FontAwesomeIcon icon={faUsers} className={styles.visitorIcon} />
              <span className={styles.visitorCount}>{activeVisitors}</span>
              <span className={styles.visitorLabel}>online</span>
            </div>
            <button 
              className={styles.loginButton}
              onClick={handleDiscordLogin}
              type="button"
            >
              <span>Login</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className={styles.heroSection}>
        <div className={styles.heroWrapper}>
          <div className={styles.heroLeft}>
            <div className={styles.heroTagline}>
              <span className={styles.taglineText}>FiveM Performance</span>
              <span className={styles.taglineDivider}>•</span>
              <span className={styles.taglineText}>Optimiert</span>
            </div>
            
            <h1 className={styles.heroTitle}>
              <span className={styles.titleAccent}>FAST</span>
              <span className={styles.titleMain}>SETTINGS</span>
            </h1>
            
            <div className={styles.heroSubtitle}>
              <span className={styles.subtitlePrefix}>Dein Hub für</span>
              <span className={styles.rotatingText}>
                {displayText}
                <span className={styles.cursor}>|</span>
              </span>
            </div>

            <p className={styles.heroDescription}>
              Professionelle FiveM Settings, optimiert für Performance und Sichtbarkeit. 
              Von Low-End bis High-End – finde das perfekte Setup für dein System.
            </p>
            
            <div className={styles.heroActions}>
              <button 
                className={styles.ctaButton}
                onClick={handleDiscordLogin}
                type="button"
              >
                <span>Jetzt starten</span>
                <FontAwesomeIcon icon={faBolt} />
              </button>
            </div>

            <div className={styles.heroStats}>
              <div className={styles.statItem}>
                <div className={styles.statNumber}>100+</div>
                <div className={styles.statText}>Settings</div>
              </div>
              <div className={styles.statDivider}></div>
              <div className={styles.statItem}>
                <div className={styles.statNumber}>24/7</div>
                <div className={styles.statText}>Support</div>
              </div>
              <div className={styles.statDivider}></div>
              <div className={styles.statItem}>
                <div className={styles.statNumber}>∞</div>
                <div className={styles.statText}>Updates</div>
              </div>
            </div>
          </div>

          <div className={styles.heroRight}>
            <div className={styles.discordCard}>
              {discordInfo.serverIcon ? (
                <img 
                  src={discordInfo.serverIcon} 
                  alt={discordInfo.serverName}
                  className={styles.serverIcon}
                />
              ) : (
                <div className={styles.serverIconPlaceholder}>
                  <FontAwesomeIcon icon={faDiscord} />
                </div>
              )}
              
              <div className={styles.serverInfo}>
                <h3 className={styles.serverName}>{discordInfo.serverName}</h3>
                
                <div className={styles.serverStats}>
                  <div className={styles.serverStat}>
                    <FontAwesomeIcon icon={faUsers} />
                    <span>{discordInfo.memberCount > 0 ? discordInfo.memberCount.toLocaleString() : '0'} Mitglieder</span>
                  </div>
                  {discordInfo.onlineCount > 0 && (
                    <div className={styles.serverStat}>
                      <FontAwesomeIcon icon={faCircle} className={styles.onlineDot} />
                      <span>{discordInfo.onlineCount.toLocaleString()} online</span>
                    </div>
                  )}
                </div>
                
                {discordInfo.inviteUrl && (
                  <button 
                    className={styles.joinButton}
                    onClick={handleDiscordJoin}
                    type="button"
                  >
                    <FontAwesomeIcon icon={faDiscord} />
                    <span>Beitreten</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className={styles.featuresSection}>
        <div className={styles.sectionContainer}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionLabel}>Was wir bieten</span>
            <h2 className={styles.sectionTitle}>Warum Fast Settings?</h2>
          </div>
          
          <div className={styles.featuresList}>
            <div className={styles.featureRow}>
              <div className={styles.featureNumber}>01</div>
              <div className={styles.featureContent}>
                <h3 className={styles.featureTitle}>Performance First</h3>
                <p className={styles.featureDescription}>
                  Jedes Setting wurde auf maximale Performance und Stabilität getestet. Keine Kompromisse bei der Qualität.
                </p>
              </div>
            </div>
            
            <div className={styles.featureRow}>
              <div className={styles.featureNumber}>02</div>
              <div className={styles.featureContent}>
                <h3 className={styles.featureTitle}>Für jedes System</h3>
                <p className={styles.featureDescription}>
                  Ob Low-End oder High-End – wir haben das perfekte Preset für deine Hardware-Konfiguration.
                </p>
              </div>
            </div>
            
            <div className={styles.featureRow}>
              <div className={styles.featureNumber}>03</div>
              <div className={styles.featureContent}>
                <h3 className={styles.featureTitle}>Booster Exklusiv</h3>
                <p className={styles.featureDescription}>
                  Premium Settings nur für Booster. Erhalte Zugriff auf die besten und neuesten Konfigurationen.
                </p>
              </div>
            </div>
            
            <div className={styles.featureRow}>
              <div className={styles.featureNumber}>04</div>
              <div className={styles.featureContent}>
                <h3 className={styles.featureTitle}>Einfach & Schnell</h3>
                <p className={styles.featureDescription}>
                  Schritt-für-Schritt Anleitungen, damit du in wenigen Minuten starten kannst.
                </p>
              </div>
            </div>
            
            <div className={styles.featureRow}>
              <div className={styles.featureNumber}>05</div>
              <div className={styles.featureContent}>
                <h3 className={styles.featureTitle}>Community Getestet</h3>
                <p className={styles.featureDescription}>
                  Alle Settings werden von unserer Community getestet und verifiziert bevor sie veröffentlicht werden.
                </p>
              </div>
            </div>
            
            <div className={styles.featureRow}>
              <div className={styles.featureNumber}>06</div>
              <div className={styles.featureContent}>
                <h3 className={styles.featureTitle}>Immer Up-to-Date</h3>
                <p className={styles.featureDescription}>
                  Regelmäßige Updates passen sich an neue FiveM und GTA Updates an. Du bleibst immer auf dem neuesten Stand.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className={styles.teamSection}>
        <div className={styles.sectionContainer}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionLabel}>Unser Team</span>
            <h2 className={styles.sectionTitle}>Die Leute hinter Fast Settings</h2>
          </div>
          
          {teamMembers.length > 0 ? (
            <div className={styles.teamList}>
              {teamMembers.map((member) => (
                <div key={member.id} className={styles.teamMember}>
                  <div className={styles.memberAvatarWrapper}>
                    <img 
                      src={member.avatar} 
                      alt={member.username}
                      className={styles.memberAvatar}
                    />
                    <div className={styles.memberBadge}>{member.role}</div>
                  </div>
                  <div className={styles.memberInfo}>
                    <h3 className={styles.memberName}>{member.username}</h3>
                    <p className={styles.memberRole}>{member.role}</p>
                    <button 
                      className={styles.memberButton}
                      onClick={() => window.open(`https://discord.com/users/${member.id}`, '_blank')}
                      type="button"
                    >
                      <span>Profil ansehen</span>
                      <FontAwesomeIcon icon={faBolt} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className={styles.teamEmpty}>Keine Team-Mitglieder gefunden.</p>
          )}
        </div>
      </section>

      {/* FAQ Section */}
      <section className={styles.faqSection}>
        <div className={styles.sectionContainer}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionLabel}>Häufige Fragen</span>
            <h2 className={styles.sectionTitle}>Alles was du wissen musst</h2>
          </div>
          
          <div className={styles.faqList}>
            {faqItems.map((item, index) => (
              <div 
                key={index} 
                className={`${styles.faqItem} ${expandedFaq === index ? styles.faqItemExpanded : ''}`}
                onClick={() => toggleFaq(index)}
              >
                <div className={styles.faqHeader}>
                  <div className={styles.faqNumber}>{String(index + 1).padStart(2, '0')}</div>
                  <div className={styles.faqQuestion}>
                    <span>{item.question}</span>
                  </div>
                  <div className={styles.faqToggle}>
                    <FontAwesomeIcon 
                      icon={faChevronDown} 
                      className={`${styles.faqChevron} ${expandedFaq === index ? styles.faqChevronRotated : ''}`}
                    />
                  </div>
                </div>
                {expandedFaq === index && (
                  <div className={styles.faqAnswer}>
                    <p>{item.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerContent}>
          <p className={styles.footerCopyright}>
            © 2025 Fast Settings - Alle Rechte vorbehalten.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
