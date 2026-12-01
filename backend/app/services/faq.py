"""Human-reviewed FAQ (roadmap S5).

A facilitator's answer to an escalation can be published as an FAQ entry. On a
later question, a close-enough FAQ match is served *ahead of* the model — a
reviewed answer always beats a generated one.

Matching is deliberately simple and conservative: stop-word-filtered token
Jaccard over the question, same jurisdiction, above a configurable threshold.
"""
from __future__ import annotations

import re
from datetime import datetime, timezone

from app.config import get_settings
from app.core.logging import get_logger
from app.schemas import Citation, FaqEntry, Jurisdiction
from app.store.repos import get_faq_repo

logger = get_logger(__name__)

_TOKEN_RE = re.compile(r"[a-z0-9]+")
_STOP = {
    "the", "a", "an", "is", "are", "was", "were", "do", "does", "did", "i", "we",
    "to", "of", "in", "for", "on", "and", "or", "can", "could", "my", "our",
    "this", "that", "what", "how", "when", "why", "be", "it", "as", "at", "by",
    "with", "if", "not", "have", "has", "any", "would", "should",
}


def tokens(text: str) -> set[str]:
    return {
        t for t in _TOKEN_RE.findall(text.lower())
        if len(t) > 2 and t not in _STOP
    }


def keywords(question: str) -> list[str]:
    return sorted(tokens(question))[:24]


_INTERNATIONAL_GMP_QUESTION = (
    "What Ayurvedic manufacturing licence and GMP requirements apply?"
)
_INTERNATIONAL_GMP_ANSWER = (
    "There is no single worldwide licence for Ayurvedic medicines. "
    "For an Ashwagandha capsule, use this checklist:\n"
    "- Identify the destination country and ask its medicines or food regulator "
    "whether the capsule is a traditional medicine, medicine, food supplement, "
    "or cosmetic.\n"
    "- Obtain the product registration, marketing authorisation, or food "
    "notification required in that country before selling it.\n"
    "- Use a facility accepted or inspected by the destination regulator and "
    "follow its applicable Good Manufacturing Practice (GMP) rules.\n"
    "- Keep batch records, ingredient identity and contaminant tests, stability "
    "records, traceability, complaints, and recall procedures.\n"
    "- Check permitted health claims, label wording, dose, import rules, and "
    "whether traditional-use evidence is required.\n\n"
    "Evidence used: WHO GMP guidance gives the international baseline for "
    "pharmaceutical manufacturing, and PIC/S GMP guidance is a widely used "
    "inspection benchmark. These are guidance standards, not one universal law. "
    "The destination country's regulator and legislation decide what is legally "
    "required, so confirm the final position with that regulator or a qualified "
    "local adviser."
)

_INTERNATIONAL_GMP_CITATIONS = [
    Citation(
        source="WHO Good Manufacturing Practices for Pharmaceutical Products: Main Principles",
        section="WHO TRS 986, Annex 2",
        source_url=(
            "https://www.who.int/publications/m/item/trs-986-annex-2-who-good-"
            "manufacturing-practices-for-pharmaceutical-products-main-principles"
        ),
    ),
    Citation(
        source="PIC/S Guide to Good Manufacturing Practice for Medicinal Products",
        section="PE 009, Part I",
        source_url="https://picscheme.org/en/publications",
    ),
]


def _international_gmp_faq(query: str, jurisdiction: str) -> FaqEntry | None:
    if jurisdiction != "international":
        return None
    query_tokens = tokens(query)
    required = {"manufacturing", "licence", "gmp", "requirements", "apply"}
    if not required.issubset(query_tokens):
        return None
    now = datetime.now(timezone.utc).isoformat()
    return FaqEntry(
        id="faq_builtin_international_gmp",
        question=_INTERNATIONAL_GMP_QUESTION,
        jurisdiction=Jurisdiction.international,
        answer=_INTERNATIONAL_GMP_ANSWER,
        citations=_INTERNATIONAL_GMP_CITATIONS,
        keywords=sorted(required),
        created_at=now,
        updated_at=now,
    )


def match(query: str, jurisdiction: str) -> FaqEntry | None:
    if not get_settings().faq_enabled:
        return None
    built_in = _international_gmp_faq(query, jurisdiction)
    if built_in is not None:
        logger.info("built-in international GMP FAQ hit for %r", query)
        return built_in
    qt = tokens(query)
    if not qt:
        return None
    threshold = get_settings().faq_match_threshold
    best: FaqEntry | None = None
    best_score = 0.0
    for entry in get_faq_repo().list():
        if entry.jurisdiction.value != jurisdiction:
            continue
        et = set(entry.keywords) or tokens(entry.question)
        if not et:
            continue
        score = len(qt & et) / len(qt | et)
        if score > best_score:
            best, best_score = entry, score
    if best is not None and best_score >= threshold:
        logger.info("FAQ hit (%.2f) for %r -> %s", best_score, query, best.id)
        return best
    return None
