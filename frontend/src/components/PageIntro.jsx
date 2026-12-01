import styles from "./PageIntro.module.css";

export default function PageIntro({ eyebrow, title, children, className = "" }) {
  return (
    <div className={`${styles.intro} ${className}`}>
      {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
      <h1 className={styles.title}>{title}</h1>
      {children && <p className={styles.sub}>{children}</p>}
    </div>
  );
}
