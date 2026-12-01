import { Link, useNavigate } from "react-router-dom";
import styles from "./LandingPage.module.css";

/* ── SVG icons (inline, no external deps) ── */
const IconShield = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);
const IconBook = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
  </svg>
);
const IconUsers = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);
const IconClipboard = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" /><rect x="9" y="3" width="6" height="4" rx="1" /><line x1="9" y1="12" x2="15" y2="12" /><line x1="9" y1="16" x2="13" y2="16" />
  </svg>
);
const IconScale = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="3" x2="12" y2="21" /><path d="M3 9l9-6 9 6" /><path d="M3 9l4 7H3z" /><path d="M21 9l-4 7h4z" /><line x1="5" y1="20" x2="19" y2="20" />
  </svg>
);
const IconDoc = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" />
  </svg>
);
const IconLeaf = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 22c1.25-1.25 2.5-2.5 3.5-5 1-2.5 2-6 6-8.5S18 6 22 2c0 4-1 8-4 11s-6 5-8.5 6C7 20 5.25 20.75 2 22z" /><path d="M12 10L2 22" />
  </svg>
);
const IconFlask = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 3h6l3 9H6z" /><path d="M6 12l-3 8h18l-3-8" /><circle cx="12" cy="18" r="1" fill="currentColor" />
  </svg>
);
const IconGlobe = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
  </svg>
);

const TOPICS = [
  { icon: <IconLeaf />, label: "Product Classification", bg: "lightGreen" },
  { icon: <IconShield />, label: "IP Protection", sub: "(Patent, Trademark, GI)", bg: "beige" },
  { icon: <IconFlask />, label: "Regulatory Requirements", sub: "(Drugs, FSSAI, Cosmetics)", bg: "paleBlue", active: true },
  { icon: <IconLeaf />, label: "Biodiversity & ABS", sub: "(NBA Compliance)", bg: "lavender" },
  { icon: <IconBook />, label: "Traditional Knowledge", sub: "(TKDL)", bg: "lightGreen" },
  { icon: <IconGlobe />, label: "International Framework", sub: "(TRIPS, WIPO, etc.)", bg: "beige" },
];

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className={styles.page}>
      {/* ── Header ── */}
      <header className={styles.header}>
        <div className={styles.headerLeafLeft} aria-hidden="true">
          <svg width="110" height="90" viewBox="0 0 110 90" fill="none">
            <ellipse cx="20" cy="60" rx="30" ry="12" transform="rotate(-40 20 60)" fill="#68A82B" opacity=".18" />
            <ellipse cx="50" cy="30" rx="40" ry="14" transform="rotate(-30 50 30)" fill="#0B542E" opacity=".12" />
            <ellipse cx="10" cy="80" rx="20" ry="8" transform="rotate(-50 10 80)" fill="#68A82B" opacity=".10" />
          </svg>
        </div>
        <div className={styles.headerBrand}>
          <span className={styles.logo}>AyurVidhi</span>
          <span className={styles.tagline}>Ayurvedic IP &amp; Regulatory Guidance Portal</span>
        </div>
        <div className={styles.headerLeafRight} aria-hidden="true">
          <svg width="110" height="90" viewBox="0 0 110 90" fill="none">
            <ellipse cx="90" cy="60" rx="30" ry="12" transform="rotate(40 90 60)" fill="#68A82B" opacity=".18" />
            <ellipse cx="60" cy="30" rx="40" ry="14" transform="rotate(30 60 30)" fill="#0B542E" opacity=".12" />
            <ellipse cx="100" cy="80" rx="20" ry="8" transform="rotate(50 100 80)" fill="#68A82B" opacity=".10" />
          </svg>
        </div>
      </header>

      {/* ── Nav Bar ── */}
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <a href="#" className={`${styles.navItem} ${styles.navActive}`}>
            <span>🏠</span> Home
          </a>
          <a href="#" className={styles.navItem}>About AyurVidhi</a>
          <a href="#" className={styles.navItem}>Know the Laws ▾</a>
          <a href="#" className={styles.navItem}>Guidance Services ▾</a>
          <a href="#" className={styles.navItem}>Resources ▾</a>
          <a href="#" className={styles.navItem}>FAQs</a>
          <a href="#" className={styles.navItem}>Contact Us</a>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className={styles.hero}>
        <div className={styles.heroLeft}>
          <div className={styles.accentBar} />
          <h1 className={styles.heroHeading}>
            Legal &amp; Regulatory Guidance<br />for Ayurveda Innovations
          </h1>
          <p className={styles.heroDesc}>
            An AI-powered assistant for IP protection, regulatory compliance
            and commercialization of Ayurvedic products.
          </p>
          <div className={styles.trustRow}>
            <div className={styles.trustBadge}>
              <span className={styles.trustIcon}><IconShield /></span>
              <span className={styles.trustText}>Source-Cited<br />Answers</span>
            </div>
            <div className={styles.trustBadge}>
              <span className={styles.trustIcon}><IconBook /></span>
              <span className={styles.trustText}>Authoritative<br />Legal Sources</span>
            </div>
            <div className={styles.trustBadge}>
              <span className={styles.trustIcon}><IconUsers /></span>
              <span className={styles.trustText}>For Practitioners,<br />Startups &amp; MSMEs</span>
            </div>
          </div>
        </div>
        <div className={styles.heroRight}>
          <img
            src="/hero-ayurveda.png"
            alt="Ayurvedic herbs, mortar and pestle"
            className={styles.heroImg}
            onError={(e) => {
              e.target.style.display = "none";
              e.target.parentElement.classList.add(styles.heroImgFallback);
            }}
          />
        </div>
      </section>

      {/* ── Get Started Card ── */}
      <section className={styles.stepsSection}>
        <div className={styles.stepsCard}>
          <h2 className={styles.stepsTitle}>Get Started with Your Product</h2>
          <div className={styles.stepsRow}>
            <div className={styles.stepTile}>
              <span className={styles.stepBadge}>1</span>
              <span className={styles.stepIcon}><IconClipboard /></span>
              <span className={styles.stepLabel}>Describe &amp; Classify<br />Your Formulation</span>
            </div>
            <span className={styles.stepArrow}>→</span>
            <div className={styles.stepTile}>
              <span className={styles.stepBadge}>2</span>
              <span className={styles.stepIcon}><IconScale /></span>
              <span className={styles.stepLabel}>Ask an IP or<br />Regulatory Question</span>
            </div>
            <span className={styles.stepArrow}>→</span>
            <div className={styles.stepTile}>
              <span className={styles.stepBadge}>3</span>
              <span className={styles.stepIcon}><IconDoc /></span>
              <span className={styles.stepLabel}>Get Source-Cited<br />Guidance &amp; Next Steps</span>
            </div>
            <button
              className={styles.ctaBtn}
              onClick={() => navigate("/classify")}
            >
              Start Now →
            </button>
          </div>
        </div>
      </section>

      {/* ── Topics Grid ── */}
      <section className={styles.topicsSection}>
        <h2 className={styles.topicsTitle}>Explore Guidance by Topic</h2>
        <div className={styles.topicsGrid}>
          {TOPICS.map((t) => (
            <div
              key={t.label}
              className={`${styles.topicCard} ${styles[t.bg]} ${t.active ? styles.topicActive : ""}`}
            >
              <span className={styles.topicIcon}>{t.icon}</span>
              <span className={styles.topicLabel}>{t.label}</span>
              {t.sub && <span className={styles.topicSub}>{t.sub}</span>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

