import { Link, useLocation, useNavigate } from "react-router-dom";
import styles from "./AppShell.module.css";
import Badge from "./Badge";
import Icon from "./Icon";

const cx = (...c) => c.filter(Boolean).join(" ");

const NAV_ITEMS = [
  { label: "Home",               to: "/" },
  { label: "About AyurVidhi",    to: "/about" },
  { label: "Know the Laws",      to: "/coverage" },
  { label: "Guidance Services",  to: "/classify" },
  { label: "Resources",          to: "/matters" },
  { label: "FAQs",               to: "/fees" },
  { label: "Contact Us",         to: "/facilitator" },
];

/**
 * Shared page shell for all inner pages.
 * Renders the white header (wordmark + tagline) + deep-navy nav bar.
 * `context` = { jurisdiction, formulationLabel } renders context chips.
 * `width` = "narrow" (default 820px) | "wide" (1200px).
 */
export default function AppShell({
  context,
  width = "narrow",
  className,
  hideFooter = false,
  hideHeader = false,
  children,
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const isActive = (to) => {
    if (to === "/") return pathname === "/";
    return pathname.startsWith(to);
  };

  return (
    <div className={styles.shell}>
      {/* ── White Header ── */}
      {!hideHeader && (
        <header className={styles.header}>
          <div className={styles.headerInner}>
            <div className={styles.headerLeafLeft} aria-hidden="true">
              <svg width="90" height="72" viewBox="0 0 90 72" fill="none">
                <ellipse cx="15" cy="48" rx="24" ry="10" transform="rotate(-40 15 48)" fill="#68A82B" opacity=".18" />
                <ellipse cx="40" cy="24" rx="32" ry="11" transform="rotate(-30 40 24)" fill="#0B542E" opacity=".12" />
              </svg>
            </div>

            <Link to="/" className={styles.brand}>
              <span className={styles.brandWord}>AyurVidhi</span>
              <span className={styles.brandTag}>Ayurvedic IP &amp; Regulatory Guidance Portal</span>
            </Link>

            <div className={styles.headerLeafRight} aria-hidden="true">
              <svg width="90" height="72" viewBox="0 0 90 72" fill="none">
                <ellipse cx="75" cy="48" rx="24" ry="10" transform="rotate(40 75 48)" fill="#68A82B" opacity=".18" />
                <ellipse cx="50" cy="24" rx="32" ry="11" transform="rotate(30 50 24)" fill="#0B542E" opacity=".12" />
              </svg>
            </div>
          </div>
        </header>
      )}

      {/* ── Deep Navy Nav Bar ── */}
      <nav className={styles.nav} role="navigation" aria-label="Main navigation">
        <div className={styles.navInner}>
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={cx(styles.navItem, isActive(item.to) && styles.navActive)}
            >
              {item.to === "/" && <span aria-hidden="true">🏠 </span>}
              {item.label}
            </Link>
          ))}

          {context && (
            <div className={styles.contextChips}>
              <Badge tone="neutral">{context.formulationLabel || "Not classified"}</Badge>
            </div>
          )}
        </div>
      </nav>

      {/* ── Main Content ── */}
      <main
        id="main-content"
        className={cx(
          styles.main,
          width === "wide" && styles.mainWide,
          className,
        )}
      >
        {children}
      </main>

      {/* ── Footer ── */}
      {!hideFooter && (
        <footer className={styles.footer}>
          <span>
            AyurVidhi &middot; <span className="mono">v0.9.0</span> &middot; Smart India Hackathon 2026
          </span>
          <span>Guidance only &mdash; not legal advice.</span>
        </footer>
      )}
    </div>
  );
}
