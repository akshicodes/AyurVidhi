import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AppShell from "../components/AppShell";
import PageIntro from "../components/PageIntro";
import Button from "../components/Button";
import TextArea from "../components/TextArea";
import Icon from "../components/Icon";
import styles from "./Ask.module.css";

const CATEGORY_EXAMPLES = {
  classical: [
    "Can a classical Ayurvedic formulation be patented in India?",
    "Do I need NBA approval under the Biological Diversity Act to commercialize this?",
    "How does TKDL protect my classical recipe?",
  ],
  proprietary: [
    "Can I patent a novel combination of classical Ayurvedic herbs?",
    "What hurdles do Section 3(d) and 3(e) create for proprietary Ayurvedic medicines?",
    "Do I need NBA or State Biodiversity Board approval?",
  ],
  phytopharmaceutical: [
    "What clinical data is required for a phytopharmaceutical under Chapter IV-A?",
    "Can I patent a standardized botanical extract in India?",
    "Do I need NBA approval before filing a patent?",
  ],
  new_drug: [
    "What clinical trial phases are required for a new chemical entity?",
    "What is the term of a patent in India?",
    "Do I need NBA approval if it uses a biological resource?",
  ],
  ayurveda_aahar: [
    "What claims are permitted under FSSAI Ayurveda Aahara Regulations, 2022?",
    "Is clinical drug licensing required for Ayurveda Aahara?",
    "Do I need biodiversity approval for herbal food supplements?",
  ],
  cosmetic: [
    "What claims are restricted for an Ayurvedic cosmetic under the Drugs & Cosmetics Rules?",
    "What IP protection (trademarks/designs) applies to Ayurvedic cosmetics?",
    "Do I need NBA approval for using Indian herbs in a cosmetic?",
  ],
};

const DEFAULT_EXAMPLES = [
  "Can a classical Ayurvedic formulation be patented in India?",
  "Do I need NBA approval before filing a patent that uses a biological resource?",
  "What is the term of a patent in India?",
];

function loadSavedClassification() {
  try {
    const raw = sessionStorage.getItem("ayurvidhi_last_classification");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function parseContextDetails(raw) {
  if (!raw) return null;
  try {
    const obj = typeof raw === "string" ? JSON.parse(raw) : raw;
    return obj && typeof obj === "object" ? obj : null;
  } catch {
    return null;
  }
}

export default function Ask() {
  const navigate = useNavigate();
  const location = useLocation();
  const saved = loadSavedClassification();

  const jurisdiction = location.state?.jurisdiction || saved?.jurisdiction || "india";
  const formulationCategory =
    location.state?.formulationCategory || saved?.formulationCategory || null;
  const formulationLabel =
    location.state?.formulationLabel ||
    saved?.formulationLabel ||
    formulationCategory ||
    "Not classified";
  const formulationContext =
    location.state?.formulationContext || saved?.formulationContext || null;
  const ctxDetails = parseContextDetails(formulationContext);
  const examples = CATEGORY_EXAMPLES[formulationCategory] || DEFAULT_EXAMPLES;

  const [query, setQuery] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const clean = query.trim();
    if (!clean) return;
    navigate("/result", {
      state: {
        jurisdiction,
        formulationCategory,
        formulationLabel,
        formulationContext,
        query: clean,
      },
    });
  }

  return (
    <AppShell context={{ jurisdiction, formulationLabel }}>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate("/classify", { state: { jurisdiction } })}
        className={styles.back}
      >
        <Icon name="arrowLeft" size={14} />
        Back to classification
      </Button>

      <PageIntro
        eyebrow="Step 2 / 3 · Your question"
        title="Ask an IP or regulatory question"
      >
        You&apos;ll get source-cited guidance grounded in the {formulationLabel}{" "}
        pathway and your selected jurisdiction.
      </PageIntro>

      {ctxDetails && (
        <div className={styles.contextCard}>
          <div className={styles.contextTitle}>Active Formulation Context</div>
          <div className={styles.contextGrid}>
            {ctxDetails.category && (
              <div><span>Pathway:</span> {ctxDetails.category}</div>
            )}
            {ctxDetails.dosage_form && (
              <div><span>Dosage Form:</span> {ctxDetails.dosage_form}</div>
            )}
            {ctxDetails.active_type && (
              <div><span>Active Nature:</span> {ctxDetails.active_type.replaceAll("_", " ")}</div>
            )}
            {ctxDetails.textual_source && (
              <div><span>Textual Source:</span> {ctxDetails.textual_source}</div>
            )}
            {Array.isArray(ctxDetails.key_ingredients) && ctxDetails.key_ingredients.length > 0 && (
              <div><span>Botanicals:</span> {ctxDetails.key_ingredients.join(", ")}</div>
            )}
          </div>
        </div>
      )}

      <form className={styles.form} onSubmit={handleSubmit}>
        <TextArea
          label="Your question"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. Can I patent this formulation in India?"
          rows={5}
        />

        <div className={styles.examples}>
          <p className={styles.exLabel}>Try one of these</p>
          <ul className={styles.exList}>
            {examples.map((ex) => (
              <li key={ex}>
                <button
                  type="button"
                  className={styles.example}
                  onClick={() => setQuery(ex)}
                >
                  {ex}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <Button type="submit" className={styles.submit} disabled={!query.trim()}>
          Get source-cited guidance
          <Icon name="arrowRight" size={16} />
        </Button>
      </form>
    </AppShell>
  );
}
