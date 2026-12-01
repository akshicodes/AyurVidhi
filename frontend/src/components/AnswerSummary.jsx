import styles from "./AnswerSummary.module.css";

function sentences(text) {
  return String(text || "")
    .split(/(?<=[.!?])\s+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function AnswerSummary({
  answer,
  escalated = false,
  onNext,
  nextLabel = "Continue",
  heading = "What does this answer mean?",
}) {
  const parts = sentences(answer);
  const conclusion = parts[0] || answer;
  const requirements = parts.slice(1, 4);
  const remaining = parts.slice(4).join(" ");

  return (
    <div className={styles.summary}>
      <span className={styles.statusPill}>
        {escalated ? "Preliminary guidance" : "Guidance"}
      </span>
      <h2 className={styles.questionHeading}>{heading}</h2>
      <p className={styles.conclusion}>{conclusion}</p>

      {requirements.length > 0 && (
        <section>
          <h3 className={styles.heading}>What you need to check</h3>
          <ul className={styles.list}>
            {requirements.map((item, index) => (
              <li key={`${index}-${item}`}>{item}</li>
            ))}
          </ul>
        </section>
      )}

      <section className={styles.nextStep}>
        <span className={styles.label}>Next step</span>
        <p>
          {escalated
            ? "Add the missing product details or ask a facilitator to review this matter."
            : "Review the cited provisions and confirm the requirements with the relevant authority before acting."}
        </p>
        {onNext && (
          <button type="button" className={styles.nextButton} onClick={onNext}>
            {nextLabel}
          </button>
        )}
      </section>

      {remaining && (
        <details className={styles.details}>
          <summary>Read full answer</summary>
          <p>{remaining}</p>
        </details>
      )}
    </div>
  );
}
