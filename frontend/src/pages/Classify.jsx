import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { classify, classifyChat, matters as mattersApi } from "../api/client";
import AppShell from "../components/AppShell";
import PageIntro from "../components/PageIntro";
import Button from "../components/Button";
import OptionList from "../components/OptionList";
import Icon from "../components/Icon";
import { SkeletonLine } from "../components/Skeleton";
import styles from "./Classify.module.css";

const CATEGORY_LABELS = {
  classical: "Classical Ayurvedic Medicine",
  proprietary: "Patent / Proprietary Ayurvedic Medicine",
  new_drug: "New Drug",
  phytopharmaceutical: "Phytopharmaceutical Drug",
  ayurveda_aahar: "Ayurveda Aahara / Nutraceutical",
  cosmetic: "Cosmetic",
};

const CATEGORY_BLURB = {
  classical:
    "Your product tracks an authoritative textual formulation. Traditional-knowledge and non-patentability considerations (Section 3(p)) will matter most.",
  proprietary:
    "All ingredients are textual but the combination, ratio, or vehicle is new — a patent/proprietary Ayurvedic medicine pathway under Section 3(h).",
  new_drug:
    "Your product includes an isolated synthetic molecule or new chemical entity. Efficacy, safety, and clinical trial approval under CDSCO are mandatory.",
  phytopharmaceutical:
    "Your active is a purified and standardised botanical extract/fraction with defined markers — the phytopharmaceutical drug pathway.",
  ayurveda_aahar:
    "Your product aligns with the FSSAI Ayurveda Aahara / nutraceutical regulatory pathway (food licensing, no medicinal cure claims).",
  cosmetic:
    "Your product aligns with the cosmetic regulatory category under Part XIII/XIV of the Drugs and Cosmetics Rules.",
};

const INITIAL_GREETING =
  "Namaste! Describe your Ayurvedic formulation in your own words — for example, its intended health purpose, key ingredients/herbs, dosage form (oil, syrup, capsule), and whether it's an exact traditional recipe or a modern formulation.";

const INITIAL_QUICK_OPTIONS = [
  "Classical taila (oil) from ancient texts",
  "Proprietary joint-pain syrup with traditional herbs",
  "Standardized botanical extract capsule",
  "Herbal cosmetic skin-glow cream",
];

const REGULATORY_LINKS = [
  {
    label: "Section 3(p)",
    href: "https://ipindia.gov.in/patents",
  },
  {
    label: "Patents Act, 1970",
    href: "https://ipindia.gov.in/patents",
  },
  {
    label: "National Biodiversity Authority (NBA)",
    href: "https://nbaindia.org/",
  },
  {
    label: "Biological Diversity Act, 2002",
    href: "https://nbaindia.org/",
  },
  {
    label: "Drugs & Cosmetics Rules",
    href: "https://cdsco.gov.in/opencms/opencms/en/Acts-Rules/",
  },
  {
    label: "Drugs and Cosmetics Act",
    href: "https://cdsco.gov.in/opencms/opencms/en/Acts-Rules/",
  },
  {
    label: "GMP",
    href: "https://ayush.gov.in/",
  },
  {
    label: "AYUSH",
    href: "https://ayush.gov.in/",
  },
  {
    label: "TKDL",
    href: "https://www.tkdl.res.in/",
  },
  {
    label: "FSSAI",
    href: "https://www.fssai.gov.in/",
  },
  {
    label: "CDSCO",
    href: "https://cdsco.gov.in/",
  },
];

const REPORT_SOURCES = [
  ["Drugs and Cosmetics Act, 1940", "https://cdsco.gov.in/opencms/opencms/en/Acts-Rules/"],
  ["Drugs and Cosmetics Rules, 1945", "https://cdsco.gov.in/opencms/opencms/en/Acts-Rules/"],
  ["Patents Act, 1970", "https://ipindia.gov.in/patents"],
  ["Biological Diversity Act, 2002", "https://nbaindia.org/"],
];

function renderLinkedText(text) {
  const escapedLabels = REGULATORY_LINKS.map(({ label }) =>
    label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  const pattern = new RegExp(`(${escapedLabels.join("|")})`, "gi");
  const parts = text.split(pattern);

  return parts.map((part, index) => {
    const link = REGULATORY_LINKS.find(
      ({ label }) => label.toLowerCase() === part.toLowerCase(),
    );
    if (!link) return part;
    return (
      <a
        key={`${link.label}-${index}`}
        href={link.href}
        target="_blank"
        rel="noreferrer"
        className={styles.regulatoryLink}
      >
        {part}
      </a>
    );
  });
}

function RegulatorySummary({ text }) {
  const points = text
    .split(/(?<=[.!?])\s+|;\s+/)
    .map((point) => point.trim())
    .filter(Boolean);

  return (
    <ul className={styles.postureList}>
      {points.map((point, index) => (
        <li key={`${index}-${point}`}>{renderLinkedText(point)}</li>
      ))}
    </ul>
  );
}

export default function Classify() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const matterId = searchParams.get("matter");
  const jurisdiction = location.state?.jurisdiction || "india";

  // Mode: 'chat' (conversational slot-filling) or 'wizard' (classic 4-question tree)
  const [mode, setMode] = useState("chat");

  // --- Conversational Chat State ---
  const [chatMessages, setChatMessages] = useState([
    { role: "assistant", content: INITIAL_GREETING },
  ]);
  const [quickOptions, setQuickOptions] = useState(INITIAL_QUICK_OPTIONS);
  const [currentSlots, setCurrentSlots] = useState({
    intended_use: null,
    is_classical_text_formula: null,
    textual_source: null,
    all_ingredients_textual: null,
    active_type: null,
    key_ingredients: [],
    dosage_form: null,
    novel_features: null,
  });
  const [chatCategory, setChatCategory] = useState(null);
  const [chatRationale, setChatRationale] = useState([]);
  const [legalPosture, setLegalPosture] = useState(null);
  const [isComplete, setIsComplete] = useState(false);
  const [inputText, setInputText] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState(null);
  const [showReport, setShowReport] = useState(false);
  const chatBottomRef = useRef(null);

  // --- Classic Wizard State ---
  const [wizardAnswers, setWizardAnswers] = useState({});
  const [wizardStep, setWizardStep] = useState(0);
  const [wizardQuestion, setWizardQuestion] = useState(null);
  const [wizardCategory, setWizardCategory] = useState(null);
  const [wizardRationale, setWizardRationale] = useState([]);
  const [wizardSelected, setWizardSelected] = useState("");
  const [wizardLoading, setWizardLoading] = useState(false);
  const [wizardError, setWizardError] = useState(null);
  const wizardHistory = useRef([]);

  const [saving, setSaving] = useState(false);
  const activeCategory = mode === "chat" ? chatCategory : wizardCategory;
  const activeRationale = mode === "chat" ? chatRationale : wizardRationale;

  // Auto-scroll chat
  useEffect(() => {
    if (mode === "chat") {
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, chatLoading, mode]);

  // Handle conversational chat submission
  const sendChatMessage = useCallback(
    async (text) => {
      const trimmed = (text || "").trim();
      if (!trimmed || chatLoading) return;

      setChatLoading(true);
      setChatError(null);
      const userMsg = { role: "user", content: trimmed };
      const updatedHistory = [...chatMessages, userMsg];
      setChatMessages(updatedHistory);
      setInputText("");

      try {
        const res = await classifyChat({
          message: trimmed,
          history: updatedHistory,
          currentSlots,
        });

        const assistantMsg = { role: "assistant", content: res.reply };
        setChatMessages((prev) => [...prev, assistantMsg]);
        setCurrentSlots(res.slots || currentSlots);
        setQuickOptions(res.quick_options || []);

        if (res.complete && res.formulation_category) {
          const slots = res.slots || currentSlots;
          const cat = res.formulation_category;
          const label = CATEGORY_LABELS[cat] || cat;
          setIsComplete(true);
          setChatCategory(cat);
          setChatRationale(res.rationale || []);
          setLegalPosture(res.legal_posture || null);
          try {
            sessionStorage.setItem(
              "ayurvidhi_last_classification",
              JSON.stringify({
                jurisdiction,
                formulationCategory: cat,
                formulationLabel: label,
                formulationContext: JSON.stringify({
                  category: label,
                  textual_source: slots.textual_source,
                  intended_use: slots.intended_use,
                  key_ingredients: slots.key_ingredients,
                  dosage_form: slots.dosage_form,
                  active_type: slots.active_type,
                }),
              }),
            );
          } catch {
            // ignore storage errors
          }
        }
      } catch (err) {
        setChatError(err.message || "Failed to reach conversational classifier.");
      } finally {
        setChatLoading(false);
      }
    },
    [chatLoading, chatMessages, currentSlots],
  );

  function resetChat() {
    setChatMessages([{ role: "assistant", content: INITIAL_GREETING }]);
    setQuickOptions(INITIAL_QUICK_OPTIONS);
    setCurrentSlots({
      intended_use: null,
      is_classical_text_formula: null,
      textual_source: null,
      all_ingredients_textual: null,
      active_type: null,
      key_ingredients: [],
      dosage_form: null,
      novel_features: null,
    });
    setChatCategory(null);
    setChatRationale([]);
    setLegalPosture(null);
    setIsComplete(false);
    setInputText("");
    setChatError(null);
    setShowReport(false);
    try {
      sessionStorage.removeItem("ayurvidhi_last_classification");
    } catch {
      // ignore storage errors
    }
  }

  // --- Classic Wizard Flow ---
  const advanceWizard = useCallback(async (nextAnswers) => {
    setWizardLoading(true);
    setWizardError(null);
    try {
      const res = await classify(nextAnswers);
      if (res.complete) {
        setWizardCategory(res.formulation_category);
        setWizardRationale(res.rationale || []);
        setWizardQuestion(null);
      } else {
        setWizardQuestion(res.next_question);
        setWizardCategory(null);
      }
      setWizardSelected("");
    } catch (err) {
      setWizardError(err.message || "Classification failed.");
    } finally {
      setWizardLoading(false);
    }
  }, []);

  useEffect(() => {
    if (mode === "wizard") {
      advanceWizard({});
    }
  }, [mode, advanceWizard]);

  function submitWizardAnswer() {
    if (!wizardQuestion || !wizardSelected) return;
    const next = { ...wizardAnswers, [wizardQuestion.id]: wizardSelected };
    wizardHistory.current.push(wizardAnswers);
    setWizardAnswers(next);
    setWizardStep((s) => s + 1);
    advanceWizard(next);
  }

  function goBackWizard() {
    if (wizardHistory.current.length === 0) {
      navigate("/", { state: { jurisdiction } });
      return;
    }
    const prev = wizardHistory.current.pop();
    setWizardAnswers(prev);
    setWizardStep((s) => Math.max(0, s - 1));
    setWizardCategory(null);
    setWizardRationale([]);
    advanceWizard(prev);
  }

  // --- Save as Matter ---
  async function saveAsMatter() {
    if (saving || !activeCategory) return;
    setSaving(true);
    try {
      const label = CATEGORY_LABELS[activeCategory] || activeCategory;
      const payload = {
        formulation_category: activeCategory,
        formulation_label: label,
        classification_rationale: activeRationale,
      };
      if (matterId) {
        await mattersApi.update(matterId, payload);
        navigate(`/matters/${matterId}`);
      } else {
        const m = await mattersApi.create({
          title: label,
          jurisdiction,
          ...payload,
        });
        navigate(`/matters/${m.id}`);
      }
    } catch (err) {
      alert(err.message || "Could not save the matter.");
    } finally {
      setSaving(false);
    }
  }

  // Calculate passport completeness percentage
  const slotCount = [
    Boolean(currentSlots.intended_use),
    currentSlots.is_classical_text_formula !== null,
    Boolean(currentSlots.active_type),
    Boolean(currentSlots.dosage_form),
    currentSlots.key_ingredients && currentSlots.key_ingredients.length > 0,
  ].filter(Boolean).length;
  const progressPercent = Math.min(100, Math.round((slotCount / 5) * 100));

  return (
    <AppShell
      context={{ jurisdiction }}
      width="wide"
      className={styles.classifyMain}
      hideFooter
      hideHeader
    >
      <div className={styles.topNav}>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/", { state: { jurisdiction } })}
          className={styles.back}
        >
          <Icon name="arrowLeft" size={14} />
          Back to Home
        </Button>
      </div>

      {mode === "wizard" && (
        <PageIntro
          className={styles.pageIntro}
          eyebrow="Formulation classification"
          title="Let's place your formulation"
        >
          A few short questions identify the most relevant regulatory and IP pathway under the Drugs and Cosmetics Act.
        </PageIntro>
      )}

      {/* -------------------- CHAT MODE (AI CONVERSATIONAL) -------------------- */}
      {mode === "chat" && (
        <div className={styles.splitLayout}>
          {/* Left Column: Conversational Chat */}
          <div className={styles.chatPane}>
            <div className={styles.chatHeader}>
              <div className={styles.chatTitle}>
                <Icon name="india" size={18} />
                <span>AyurVidhi Regulatory Assistant</span>
              </div>
              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <span className={styles.chatBadge}>Interactive</span>
                <Button variant="ghost" size="sm" onClick={resetChat}>
                  Restart
                </Button>
              </div>
            </div>

            <div className={styles.chatMessages}>
              {chatMessages.map((msg, i) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={i}
                    className={`${styles.msg} ${isUser ? styles.msgUser : styles.msgAssistant}`}
                  >
                    <span
                      className={`${styles.msgSender} ${isUser ? styles.msgSenderUser : ""}`}
                    >
                      {isUser ? "You" : "AyurVidhi Advisor"}
                    </span>
                    <div
                      className={`${styles.bubble} ${isUser ? styles.bubbleUser : styles.bubbleAssistant}`}
                    >
                      {msg.content}
                    </div>
                  </div>
                );
              })}

              {/* Quick suggestion chips (if not yet complete) */}
              {!isComplete && quickOptions.length > 0 && !chatLoading && (
                <div className={styles.quickOptionsWrap}>
                  {quickOptions.map((opt, i) => (
                    <button
                      key={i}
                      type="button"
                      className={styles.quickOptionBtn}
                      onClick={() => sendChatMessage(opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}

              {/* Typing indicator */}
              {chatLoading && (
                <div className={styles.typingIndicator}>
                  <div className={styles.dot} />
                  <div className={styles.dot} />
                  <div className={styles.dot} />
                </div>
              )}

              {chatError && (
                <div className={styles.error} style={{ margin: "var(--s-2) 0" }}>
                  <p>
                    <strong>Notice:</strong> {chatError}
                  </p>
                </div>
              )}

              <div ref={chatBottomRef} />
            </div>

            {/* Input Bar */}
            <div className={styles.chatInputArea}>
              <form
                className={styles.chatForm}
                onSubmit={(e) => {
                  e.preventDefault();
                  sendChatMessage(inputText);
                }}
              >
                <input
                  type="text"
                  className={styles.chatInput}
                  placeholder={
                    isComplete
                      ? "Formulation classified! (Type to refine or start over)"
                      : "Describe ingredients, recipe source, dosage form..."
                  }
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={chatLoading}
                />
                <Button
                  type="submit"
                  disabled={chatLoading || !inputText.trim()}
                >
                  Send
                </Button>
              </form>
            </div>
          </div>

          {/* Right Column: Live Formulation Passport */}
          <div className={styles.formPane}>
            <div className={styles.passportHeader}>
              <span className={styles.passportEyebrow}>Live Intake Form</span>
              <h2 className={styles.passportTitle}>Formulation Passport</h2>
              {isComplete && chatCategory && (
                <Button
                  variant="secondary"
                  size="sm"
                  className={styles.reportButton}
                  onClick={() => setShowReport(true)}
                >
                  View final report
                  <Icon name="arrowRight" size={14} />
                </Button>
              )}
              <div className={styles.progressContainer}>
                <div className={styles.progressMeta}>
                  <span>Slots Identified</span>
                  <span>{progressPercent}%</span>
                </div>
                <div className={styles.progressBar}>
                  <div
                    className={styles.progressFill}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Extracted Slots Overview */}
            <div className={styles.slotsList}>
              <div className={styles.slotCard}>
                <div className={styles.slotLabel}>Intended Use</div>
                <div className={styles.slotVal}>
                  {currentSlots.intended_use ? (
                    <span style={{ textTransform: "capitalize" }}>
                      {currentSlots.intended_use.replace("_", " ")}
                    </span>
                  ) : (
                    <span className={styles.slotEmpty}>Awaiting input...</span>
                  )}
                </div>
              </div>

              <div className={styles.slotCard}>
                <div className={styles.slotLabel}>Textual Basis (1st Schedule)</div>
                <div className={styles.slotVal}>
                  {currentSlots.is_classical_text_formula === true && (
                    <span style={{ color: "var(--accent-700)" }}>
                      ✓ Exact Classical Text Recipe
                      {currentSlots.textual_source
                        ? ` — ${currentSlots.textual_source}`
                        : " — source needed"}
                    </span>
                  )}
                  {currentSlots.is_classical_text_formula === false && (
                    <span>Modified / Novel Combination</span>
                  )}
                  {currentSlots.is_classical_text_formula === null && (
                    <span className={styles.slotEmpty}>Determining...</span>
                  )}
                </div>
              </div>

              <div className={styles.slotCard}>
                <div className={styles.slotLabel}>Active Substance Nature</div>
                <div className={styles.slotVal}>
                  {currentSlots.active_type ? (
                    <span style={{ textTransform: "capitalize" }}>
                      {currentSlots.active_type.replace(/_/g, " ")}
                    </span>
                  ) : (
                    <span className={styles.slotEmpty}>Crude / Extract / NCE</span>
                  )}
                </div>
              </div>

              <div className={styles.slotCard}>
                <div className={styles.slotLabel}>Dosage Form</div>
                <div className={styles.slotVal}>
                  {currentSlots.dosage_form ? (
                    <span>{currentSlots.dosage_form}</span>
                  ) : (
                    <span className={styles.slotEmpty}>Not yet stated</span>
                  )}
                </div>
              </div>

              <div className={styles.slotCard}>
                <div className={styles.slotLabel}>Detected Botanical Actives</div>
                {currentSlots.key_ingredients &&
                currentSlots.key_ingredients.length > 0 ? (
                  <div className={styles.herbChips}>
                    {currentSlots.key_ingredients.map((herb, i) => (
                      <span key={i} className={styles.herbChip}>
                        🌿 {herb}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className={styles.slotEmpty}>None mentioned yet</span>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {showReport && chatCategory && (
        <div
          className={styles.reportBackdrop}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowReport(false);
          }}
        >
          <section
            className={styles.reportDialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-title"
          >
            <div className={styles.reportDialogHeader}>
              <div>
                <p className={styles.resultEyebrow}>Final formulation report</p>
                <h2 id="report-title">
                  {CATEGORY_LABELS[chatCategory] || chatCategory}
                </h2>
              </div>
              <button
                type="button"
                className={styles.reportClose}
                onClick={() => setShowReport(false)}
                aria-label="Close final report"
              >
                ×
              </button>
            </div>

            <div className={styles.reportSection}>
              <h3>1. What category is your product?</h3>
              <p>
                <strong>{CATEGORY_LABELS[chatCategory] || chatCategory}</strong>
                {" — "}
                {currentSlots.textual_source
                  ? `the formulation was identified as following ${currentSlots.textual_source}.`
                  : "based on the ingredients, intended use, dosage form, and formulation details provided."}
              </p>
            </div>

            <div className={styles.reportSection}>
              <h3>2. What should you do?</h3>
              <ul className={styles.reportList}>
                {chatCategory === "classical" ? (
                  <>
                    <li>Obtain the appropriate Ayurvedic manufacturing licence and follow GMP requirements.</li>
                    <li>Do not claim the documented classical recipe as a new patent; assess any genuinely new process or delivery mechanism separately.</li>
                    <li>Check whether the medicinal plants trigger biodiversity or benefit-sharing requirements before commercialisation.</li>
                  </>
                ) : (
                  <>
                    <li>{CATEGORY_BLURB[chatCategory]}</li>
                    {chatRationale.slice(0, 2).map((item) => <li key={item}>{item}</li>)}
                  </>
                )}
              </ul>
            </div>

            <div className={styles.reportSection}>
              <h3>3. How was this guidance supported?</h3>
              <p>
                AyurVidhi searches its curated collection of official legal documents using
                keyword and meaning-based retrieval, then uses the most relevant passages
                to generate this guidance.
              </p>
              <ul className={styles.reportList}>
                {REPORT_SOURCES.map(([label, href]) => (
                  <li key={label}>
                    <a href={href} target="_blank" rel="noreferrer" className={styles.regulatoryLink}>
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.reportSection}>
              <h3>4. What can you do next?</h3>
              <ul className={styles.reportList}>
                <li>Save to Matter to keep this formulation, classification, and guidance together.</li>
                <li>Ask Questions to explore manufacturing, regulatory, biodiversity, or IP requirements.</li>
              </ul>
            </div>

            <div className={styles.reportActions}>
              <Button
                variant="secondary"
                size="sm"
                onClick={saveAsMatter}
                disabled={saving}
              >
                {saving ? "Saving…" : "Save to Matter"}
              </Button>
              <Button
                size="sm"
                onClick={() =>
                  navigate("/ask", {
                    state: {
                      jurisdiction,
                      formulationCategory: chatCategory,
                      formulationLabel: CATEGORY_LABELS[chatCategory] || chatCategory,
                      formulationContext: JSON.stringify({
                        category: CATEGORY_LABELS[chatCategory] || chatCategory,
                        textual_source: currentSlots.textual_source,
                        intended_use: currentSlots.intended_use,
                        key_ingredients: currentSlots.key_ingredients,
                        dosage_form: currentSlots.dosage_form,
                        active_type: currentSlots.active_type,
                      }),
                    },
                  })
                }
              >
                Ask Questions
                <Icon name="arrowRight" size={14} />
              </Button>
            </div>
          </section>
        </div>
      )}

      {/* -------------------- WIZARD MODE (FALLBACK 4-STEP) -------------------- */}
      {mode === "wizard" && (
        <>
          {wizardError && (
            <div className={styles.error}>
              <p>
                <strong>Couldn&apos;t reach the classifier.</strong> {wizardError}
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => advanceWizard(wizardAnswers)}
              >
                Retry
              </Button>
            </div>
          )}

          {!wizardError && wizardCategory && (
            <div className={styles.resultCard}>
              <p className={styles.resultEyebrow}>Likely category</p>
              <h2 className={styles.resultTitle}>
                {CATEGORY_LABELS[wizardCategory] || wizardCategory}
              </h2>
              <p className={styles.resultCode}>{wizardCategory}</p>
              <p className={styles.resultBlurb}>
                {CATEGORY_BLURB[wizardCategory] ||
                  "A preliminary guidance classification, not legal advice."}
              </p>
              {wizardRationale.length > 0 && (
                <div className={styles.why}>
                  <p className={styles.whyTitle}>Why this category</p>
                  <ul className={styles.whyList}>
                    {wizardRationale.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className={styles.actions}>
                <Button
                  variant="secondary"
                  onClick={() => {
                    wizardHistory.current = [];
                    setWizardAnswers({});
                    setWizardStep(0);
                    setWizardCategory(null);
                    setWizardRationale([]);
                    advanceWizard({});
                  }}
                >
                  Start again
                </Button>
                {matterId ? (
                  <Button onClick={saveAsMatter} disabled={saving}>
                    {saving ? "Saving…" : "Save classification to matter"}
                    {!saving && <Icon name="arrowRight" size={16} />}
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="secondary"
                      onClick={saveAsMatter}
                      disabled={saving}
                    >
                      {saving ? "Saving…" : "Save as a matter"}
                    </Button>
                    <Button
                      onClick={() =>
                        navigate("/ask", {
                          state: {
                            jurisdiction,
                            formulationCategory: wizardCategory,
                            formulationLabel:
                              CATEGORY_LABELS[wizardCategory] || wizardCategory,
                          },
                        })
                      }
                    >
                      Continue to ask a question
                      <Icon name="arrowRight" size={16} />
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}

          {!wizardError && !wizardCategory && (
            <div className={styles.questionCard}>
              <p className={styles.qCount}>
                Question <span className="mono">{wizardStep + 1}</span>
              </p>
              {wizardLoading ? (
                <div className={styles.qLoading}>
                  <SkeletonLine w="70%" />
                  <SkeletonLine w="100%" />
                  <SkeletonLine w="100%" />
                  <SkeletonLine w="55%" />
                </div>
              ) : (
                wizardQuestion && (
                  <>
                    <h2 className={styles.qText}>{wizardQuestion.text}</h2>
                    <OptionList
                      options={wizardQuestion.options}
                      value={wizardSelected}
                      onChange={setWizardSelected}
                    />
                    <div className={styles.actions}>
                      <Button variant="secondary" onClick={goBackWizard}>
                        <Icon name="arrowLeft" size={14} />
                        Back
                      </Button>
                      <Button
                        onClick={submitWizardAnswer}
                        disabled={!wizardSelected}
                      >
                        Next
                        <Icon name="arrowRight" size={16} />
                      </Button>
                    </div>
                  </>
                )
              )}
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}
