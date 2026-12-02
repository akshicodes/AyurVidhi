"""Conversational slot-filling formulation classification service.

Provides a dynamic, ChatGPT-like interactive dialogue that:
1. Listens to natural language formulation descriptions from the user.
2. Extracts formulation slots (intended use, active type, textual basis, dosage form, herbs)
   into a structured form in real time.
3. Dynamically generates contextual follow-up questions to fill in missing regulatory facts.
4. Concludes with a defensible legal classification under the Drugs & Cosmetics Act, 1940
   together with its statutory IP and ABS posture.
5. Employs a robust rule-assisted fallback if Gemini is offline/unconfigured.
"""
from __future__ import annotations

import json
import re
from typing import Any, Optional

from app.core.logging import get_logger
from app.llm.gemini_client import GeminiUnavailable, get_gemini_client
from app.schemas import (
    ClassifyChatRequest,
    ClassifyChatResponse,
    FormulationCategory,
    FormulationSlots,
)

logger = get_logger(__name__)

# Known Ayurvedic herbs and botanical substances for slot extraction
_KNOWN_HERBS = [
    "ashwagandha", "withania somnifera", "guggulu", "commiphora mukul",
    "turmeric", "haridra", "curcuma longa", "curcumin", "neem", "azadirachta indica",
    "tulsi", "holy basil", "ocimum sanctum", "triphala", "brahmi", "bacopa monnieri",
    "shatavari", "asparagus racemosus", "amla", "amalaki", "emblica officinalis",
    "guduchi", "giloy", "tinospora cordifolia", "boswellia", "shallaki", "boswellia serrata",
    "shilajit", "ginger", "sunthi", "zingiber officinale", "pippali", "piper longum",
    "maricha", "black pepper", "piper nigrum", "manjistha", "rubia cordifolia",
    "licorice", "yashtimadhu", "glycyrrhiza glabra", "kumari", "aloe vera",
    "arjuna", "terminalia arjuna", "haritaki", "terminalia chebula", "vibhitaki",
    "sesame oil", "tila taila", "castor oil", "eranda", "ghee", "ghrita",
]

_DOSAGE_FORMS = [
    "oil", "taila", "thailam", "syrup", "capsule", "tablet", "vati", "gutika",
    "powder", "churna", "decoction", "kwath", "kashayam", "ointment", "cream",
    "gel", "lotion", "scrub", "shampoo", "asava", "arishta", "avaleha",
    "paste", "extract", "tea", "candy", "cookie",
]

LEGAL_POSTURES = {
    FormulationCategory.classical: (
        "Subject to Section 3(p) Traditional Knowledge patent bar under the Patents Act, 1970. "
        "Formulation is defensive through TKDL citations. Prior approval from the National Biodiversity "
        "Authority (NBA) is required under Section 6 of the Biological Diversity Act, 2002 before commercialization."
    ),
    FormulationCategory.proprietary: (
        "Potential patentability for novel formulation techniques, synergy, or enhanced bioavailability "
        "(subject to overcoming Section 3(d) and 3(e) hurdles). All active herbs must be recognized in First "
        "Schedule texts. SBB / NBA compliance required under the Biological Diversity Act."
    ),
    FormulationCategory.phytopharmaceutical: (
        "Eligible for composition and process patent protection on standardized fractions/markers. "
        "Requires clinical safety and efficacy evaluation under Chapter IV-A of the Drugs and Cosmetics Rules "
        "and approval from the DCGI (CDSCO)."
    ),
    FormulationCategory.new_drug: (
        "Genuine patent eligibility for new active substances or synthetic molecules. Full new drug regulatory "
        "approval required, including pre-clinical toxicity and Phase I-III clinical trials under the New Drugs "
        "and Clinical Trials Rules, 2019."
    ),
    FormulationCategory.ayurveda_aahar: (
        "Governed by FSSAI (Ayurveda Aahara) Regulations, 2022. No therapeutic or disease-curing claims permitted. "
        "Must carry the designated Ayurveda Aahara logo and meet purity specifications of Schedule A/B."
    ),
    FormulationCategory.cosmetic: (
        "Governed by Part XIII/XIV of the Drugs and Cosmetics Rules. Strictly for external topical cleansing, "
        "beautifying, or grooming with no medical claims. Primary IPR avenues are Trademarks and Industrial Designs."
    ),
}

SYSTEM_INSTRUCTION = """
You are an expert Ayurvedic regulatory and IPR advisor operating under the Indian Drugs & Cosmetics Act, 1940 and allied legal regimes.
You are helping a researcher, startup founder, or manufacturer classify their Ayurvedic formulation into one of six legal categories:
1. "classical": Formulations and processes drawn strictly from authoritative Ayurvedic texts listed in the First Schedule to the Drugs & Cosmetics Act (Charaka, Sushruta, Astanga Hridaya, Bhavaprakasha, etc.), unchanged ingredients, proportions, and manufacturing methods.
2. "proprietary": Patent or Proprietary Ayurvedic Medicine. All active ingredients appear in First Schedule texts, but the formulation has a novel combination, new vehicle, or modified proportions.
3. "phytopharmaceutical": Active ingredient is a purified/standardised botanical extract or fraction with defined markers, requiring scientific characterisation and clinical data.
4. "new_drug": Contains a single new chemical entity (NCE), synthetic molecule, or non-textual plant requiring complete new drug approvals and clinical trials.
5. "ayurveda_aahar": Food, health supplement, or nutraceutical compliant with FSSAI (Ayurveda Aahara) Regulations 2022 (no medicinal/disease cure claims).
6. "cosmetic": Product intended exclusively for external application for cleansing, beautifying, or altering appearance (skin/hair care) with no medicinal claims.

YOUR INSTRUCTIONS:
1. Analyze the user's latest message, conversation history, and current form slots.
2. Update the structured form slots based on any new facts:
   - intended_use: "therapeutic", "ayurveda_aahar", "cosmetic", or null.
   - is_classical_text_formula: true (exact traditional text recipe), false (modified/custom/new recipe), or null (unclear).
   - textual_source: name of the authoritative Ayurvedic text and, if available, formulation or verse reference; null if not provided.
   - all_ingredients_textual: true (all herbs in First Schedule texts), false (contains novel chemicals/non-textual plants), or null.
   - active_type: "crude_herbal" (traditional whole herbs/powders/oils), "standardized_extract" (purified botanical fractions), "synthetic_or_nce" (synthetic molecules/NCE), or null.
   - key_ingredients: list of herbs/substances identified.
   - dosage_form: e.g. "oil", "syrup", "capsule", "tablet", "powder", "cream", etc.
   - novel_features: short summary of any new processes, modifications, or carriers.
3. Check if you have enough information to make a definitive classification AND ensure ALL 5 Formulation Passport slots are filled before setting complete=true:
   - Required slots before complete=true: intended_use, is_classical_text_formula (non-null), active_type, dosage_form, and at least one item in key_ingredients.
   - If is_classical_text_formula is true and textual_source is missing, keep complete=false and ask which authoritative Ayurvedic text and formulation/verse it follows.
   - If ANY of those 5 passport slots is still null or empty (e.g., dosage_form is null, key_ingredients is [], active_type is null, or is_classical_text_formula is null), you MUST keep complete=false and ask the user specifically for the next missing slot!
   - Once all 5 slots are populated:
     - If cosmetic -> complete=true, category="cosmetic".
     - If food/supplement -> complete=true, category="ayurveda_aahar".
     - If therapeutic + is_classical_text_formula=true + textual_source + active_type="crude_herbal" -> complete=true, category="classical".
     - If therapeutic + active_type="standardized_extract" -> complete=true, category="phytopharmaceutical".
     - If therapeutic + active_type="synthetic_or_nce" -> complete=true, category="new_drug".
     - If therapeutic + is_classical_text_formula=false + active_type="crude_herbal" -> complete=true, category="proprietary".
4. Response formatting:
   - When complete=false:
     - "reply": Warm, professional response acknowledging what the user described and asking the next minimum clarifying question.
     - "quick_options": 2 to 4 concise, clickable button options (e.g. ["Exact ancient text recipe", "Modified / custom combination"]).
   - When complete=true:
     - "reply": Clear congratulatory conclusion explaining the category and what it requires.
     - "quick_options": []
     - "rationale": 2-4 bullet points detailing the statutory reasoning.
     - "legal_posture": Comprehensive summary of patentability, TKDL, and ABS requirements.

ALWAYS return strictly valid JSON matching this schema:
{
  "reply": "...",
  "quick_options": ["...", "..."],
  "slots": {
    "intended_use": "therapeutic" | "ayurveda_aahar" | "cosmetic" | null,
    "is_classical_text_formula": true | false | null,
    "textual_source": "..." | null,
    "all_ingredients_textual": true | false | null,
    "active_type": "crude_herbal" | "standardized_extract" | "synthetic_or_nce" | null,
    "key_ingredients": ["..."],
    "dosage_form": "..." | null,
    "novel_features": "..." | null
  },
  "complete": true | false,
  "formulation_category": "classical" | "proprietary" | "new_drug" | "phytopharmaceutical" | "ayurveda_aahar" | "cosmetic" | null,
  "rationale": ["..."],
  "legal_posture": "..." | null
}
"""


def _extract_slots_rule_based(text: str, current: FormulationSlots) -> FormulationSlots:
    """Deterministic slot extraction from text for fallback or augmentation."""
    lowered = text.lower()
    
    # 1. Ingredients
    found_herbs = list(current.key_ingredients)
    for herb in _KNOWN_HERBS:
        if re.search(rf"\b{re.escape(herb)}\b", lowered):
            display = herb.title()
            if display not in found_herbs:
                found_herbs.append(display)

    # 2. Dosage form
    dosage_form = current.dosage_form
    for df in _DOSAGE_FORMS:
        if re.search(rf"\b{re.escape(df)}\b", lowered):
            dosage_form = df.capitalize()
            break

    # 3. Intended use
    intended_use = current.intended_use
    if any(k in lowered for k in ["cosmetic", "beauty", "skin care", "skincare", "hair care", "face cream", "face scrub", "shampoo", "cleansing", "lotion", "glow"]):
        intended_use = "cosmetic"
    elif any(k in lowered for k in ["food", "supplement", "nutraceutical", "aahar", "beverage", "tea", "candy", "cookie"]):
        intended_use = "ayurveda_aahar"
    elif any(k in lowered for k in ["medicinal", "therapeutic", "cure", "treatment", "disease", "pain", "arthritis", "diabetes", "fever", "cough"]):
        intended_use = "therapeutic"

    # 4. Textual basis
    is_classical = current.is_classical_text_formula
    if any(k in lowered for k in ["classical", "ancient", "charaka", "sushruta", "samhita", "first schedule", "traditional recipe", "exact recipe", "unchanged"]):
        is_classical = True
    elif any(k in lowered for k in ["modified", "new combination", "custom recipe", "our formulation", "novel formula", "new proportion"]):
        is_classical = False

    textual_source = current.textual_source
    known_texts = [
        "charaka samhita", "sushruta samhita", "ashtanga hridaya",
        "astanga hridaya", "ashtanga sangraha", "bhavaprakasha",
        "sharangadhara samhita", "bhaishajya ratnavali", "yoga ratnakara",
    ]
    for text_name in known_texts:
        if text_name in lowered:
            textual_source = text_name.title()
            break
    if not textual_source:
        source_match = re.search(
            r"(?:from|as described in|according to|based on)\s+"
            r"([a-z][a-z\s-]{2,80}?(?:samhita|samhitā|hridaya|prakasha|ratnavali))",
            lowered,
        )
        if source_match:
            textual_source = source_match.group(1).strip().title()

    # 5. Active type
    active_type = current.active_type
    if any(k in lowered for k in ["extract", "standardized", "standardised", "fraction", "marker", "solvent"]):
        active_type = "standardized_extract"
    elif any(k in lowered for k in ["synthetic", "chemical entity", "nce", "molecule", "isolated chemical"]):
        active_type = "synthetic_or_nce"
    elif any(k in lowered for k in ["crude", "whole plant", "powder", "taila", "oil", "decoction", "kwath", "herbal"]):
        if not active_type:
            active_type = "crude_herbal"

    # 6. All ingredients textual
    all_textual = current.all_ingredients_textual
    if any(k in lowered for k in ["all textual", "all ayurvedic", "all natural herbs"]):
        all_textual = True
    elif any(k in lowered for k in ["synthetic chemical", "new molecule", "non-textual"]):
        all_textual = False

    return FormulationSlots(
        intended_use=intended_use,
        is_classical_text_formula=is_classical,
        textual_source=textual_source,
        all_ingredients_textual=all_textual,
        active_type=active_type,
        key_ingredients=found_herbs,
        dosage_form=dosage_form,
        novel_features=current.novel_features,
    )


def _missing_passport_prompt(slots: FormulationSlots) -> tuple[str, list[str]] | None:
    """Return (reply, quick_options) for the next unfilled Formulation Passport slot, or None if 100% complete."""
    if not slots.intended_use:
        return (
            "What is the primary intended use of your formulation — therapeutic/medicinal treatment, "
            "a food/health supplement (Ayurveda Aahara), or a cosmetic/personal care product?",
            [
                "Therapeutic / medicinal",
                "Food or nutraceutical (Ayurveda Aahara)",
                "Cosmetic / personal care",
            ],
        )

    if slots.is_classical_text_formula is None:
        herbs_str = ", ".join(slots.key_ingredients) if slots.key_ingredients else "your selected herbs"
        df_str = f" in {slots.dosage_form} form" if slots.dosage_form else ""
        return (
            f"Understood! You are developing a formulation with {herbs_str}{df_str}. "
            "To determine whether this is a Classical Medicine or a Proprietary / Phytopharmaceutical product, "
            "is this based on an exact traditional recipe from an authoritative Ayurvedic text "
            "(e.g. Charaka Samhita, Bhavaprakasha), or is it a novel combination?",
            [
                "Exact traditional recipe from authoritative texts",
                "Modified / new combination of traditional herbs",
                "Purified / standardized botanical extract",
                "Cosmetic / topical beauty care",
            ],
        )

    if slots.is_classical_text_formula is True and not slots.textual_source:
        return (
            "Which authoritative Ayurvedic text does it follow (e.g., Charaka Samhita, Sushruta Samhita, "
            "Bhavaprakasha), and do you know the formulation or verse reference?",
            [
                "Charaka Samhita",
                "Sushruta Samhita",
                "Ashtanga Hridaya",
                "Bhavaprakasha",
            ],
        )

    if not slots.active_type:
        return (
            "To complete your Formulation Passport, what is the nature of the active substance — "
            "is it a crude/whole herb preparation (e.g. powder, decoction, taila), "
            "a purified/standardized botanical extract, or a synthetic/new chemical entity (NCE)?",
            [
                "Crude / whole herbs (churna, kwath, taila)",
                "Purified / standardized botanical extract",
                "Synthetic molecule / New Chemical Entity (NCE)",
            ],
        )

    if not slots.dosage_form:
        return (
            "What is the dosage form of your product (e.g., Capsule, Tablet, Oil/Taila, Powder/Churna, Syrup, Cream)?",
            [
                "Capsule / Tablet (Vati)",
                "Oil (Taila)",
                "Powder (Churna)",
                "Syrup / Decoction (Kwath)",
            ],
        )

    if not slots.key_ingredients:
        return (
            "Which specific botanical herbs or active ingredients are used in your formulation?",
            [
                "Ashwagandha",
                "Turmeric (Haridra)",
                "Triphala",
                "Guduchi (Giloy)",
            ],
        )

    return None


def _rule_based_turn(req: ClassifyChatRequest) -> ClassifyChatResponse:
    """High-quality fallback dialogue when Gemini is unavailable."""
    slots = _extract_slots_rule_based(req.message, req.current_slots)

    # If we asked specifically for botanical ingredients and none matched _KNOWN_HERBS, capture user's text
    if not slots.key_ingredients and req.history:
        last_assistant = next(
            (m.content.lower() for m in reversed(req.history) if m.role == "assistant"),
            "",
        )
        if "botanical herbs" in last_assistant or "active ingredients" in last_assistant:
            raw_herb = req.message.strip()
            if raw_herb:
                slots.key_ingredients = [raw_herb.title()]

    # Default to therapeutic if not specified
    if not slots.intended_use:
        slots.intended_use = "therapeutic"

    # Ensure 100% of Formulation Passport slots are filled before concluding
    missing = _missing_passport_prompt(slots)
    if missing is not None:
        reply, quick_options = missing
        return ClassifyChatResponse(
            reply=reply,
            quick_options=quick_options,
            slots=slots,
            complete=False,
        )

    # Check for cosmetic
    if slots.intended_use == "cosmetic":
        cat = FormulationCategory.cosmetic
        return ClassifyChatResponse(
            reply=(
                "Based on the intended use for topical cosmetic care (with no medicinal/disease claims), "
                "your product falls under the Cosmetic regulatory framework of the Drugs and Cosmetics Act."
            ),
            quick_options=[],
            slots=slots,
            complete=True,
            formulation_category=cat,
            rationale=[
                "Intended use is exclusively cosmetic / personal care.",
                "No therapeutic claims made regarding diseases or disorders.",
                "Regulated under Part XIII/XIV of the Drugs and Cosmetics Rules.",
            ],
            legal_posture=LEGAL_POSTURES[cat],
        )

    # Check for Ayurveda Aahara
    if slots.intended_use == "ayurveda_aahar":
        cat = FormulationCategory.ayurveda_aahar
        return ClassifyChatResponse(
            reply=(
                "Your formulation is designed as a food or health supplement. It falls under the "
                "FSSAI Ayurveda Aahara Regulations, 2022 rather than pharmaceutical drug licensing."
            ),
            quick_options=[],
            slots=slots,
            complete=True,
            formulation_category=cat,
            rationale=[
                "Product positioned as a food/dietary supplement, not a therapeutic medicine.",
                "Complies with FSSAI (Ayurveda Aahara) Regulations, 2022.",
                "Exempt from clinical drug licensing, but subject to FSSAI licensing and purity standards.",
            ],
            legal_posture=LEGAL_POSTURES[cat],
        )

    # Active substance nature determines phytopharmaceutical & new drug
    if slots.active_type == "standardized_extract":
        cat = FormulationCategory.phytopharmaceutical
        return ClassifyChatResponse(
            reply=(
                "Because your active ingredient is a purified/standardised botanical extract, "
                "this product qualifies as a Phytopharmaceutical Drug under the CDSCO framework."
            ),
            quick_options=[],
            slots=slots,
            complete=True,
            formulation_category=cat,
            rationale=[
                "Active is a standardized botanical extract or fraction with defined chemical markers.",
                "Differs from crude traditional whole-herb formulations.",
                "Requires safety and clinical evaluation under Chapter IV-A of Drugs and Cosmetics Rules.",
            ],
            legal_posture=LEGAL_POSTURES[cat],
        )
    if slots.active_type == "synthetic_or_nce":
        cat = FormulationCategory.new_drug
        return ClassifyChatResponse(
            reply=(
                "Because this includes an isolated synthetic molecule or new chemical entity, "
                "it is regulated as a New Drug requiring full clinical trials."
            ),
            quick_options=[],
            slots=slots,
            complete=True,
            formulation_category=cat,
            rationale=[
                "Contains synthetic molecule or new chemical entity outside First Schedule texts.",
                "Full patentability potential as a new chemical substance.",
                "Mandatory pre-clinical toxicology and clinical trial approval required.",
            ],
            legal_posture=LEGAL_POSTURES[cat],
        )

    # If classical formula confirmed (with textual source and crude_herbal active)
    if slots.is_classical_text_formula is True and slots.textual_source:
        cat = FormulationCategory.classical
        return ClassifyChatResponse(
            reply=(
                "Your product strictly adheres to an authoritative Ayurveda text from the First Schedule. "
                "It is legally classified as a Classical Ayurvedic Medicine."
            ),
            quick_options=[],
            slots=slots,
            complete=True,
            formulation_category=cat,
            rationale=[
                "Ingredients, proportions, and manufacturing methods match First Schedule authoritative texts.",
                "Recognized as traditional knowledge under Indian law.",
                "Faces Section 3(p) patent bar; subject to NBA prior approval under the Biological Diversity Act.",
            ],
            legal_posture=LEGAL_POSTURES[cat],
        )

    # Otherwise modified/new recipe with crude_herbal
    cat = FormulationCategory.proprietary
    return ClassifyChatResponse(
        reply=(
            "All your ingredients originate from authoritative Ayurvedic texts, but your formula/proportions "
            "represent a new combination. This is classified as a Patent or Proprietary Ayurvedic Medicine."
        ),
        quick_options=[],
        slots=slots,
        complete=True,
        formulation_category=cat,
        rationale=[
            "All active botanical ingredients are recognized in First Schedule authoritative texts.",
            "The combination, proportions, or vehicle represent a new formulation.",
            "Regulated under Section 3(h) of the Drugs and Cosmetics Act as a proprietary medicine.",
        ],
        legal_posture=LEGAL_POSTURES[cat],
    )


def chat_classify(req: ClassifyChatRequest) -> ClassifyChatResponse:
    """Process a conversational classification turn via Gemini or rule-based fallback."""
    client = get_gemini_client()
    if not client.is_configured:
        logger.info("gemini client not configured; running rule-assisted conversational classifier")
        return _rule_based_turn(req)

    history_formatted = [
        {"role": msg.role, "content": msg.content}
        for msg in req.history[-6:]  # Keep last 6 turns for context
    ]

    prompt = (
        f"{SYSTEM_INSTRUCTION}\n\n"
        f"CURRENT FORM SLOTS:\n{req.current_slots.model_dump_json(indent=2)}\n\n"
        f"PAST CONVERSATION HISTORY:\n{json.dumps(history_formatted, indent=2)}\n\n"
        f"USER LATEST MESSAGE:\n\"{req.message}\""
    )

    try:
        data = client.generate_json(prompt, temperature=0.2)
        slots_data = data.get("slots") or {}
        slots = FormulationSlots(
            intended_use=slots_data.get("intended_use"),
            is_classical_text_formula=slots_data.get("is_classical_text_formula"),
            textual_source=slots_data.get("textual_source"),
            all_ingredients_textual=slots_data.get("all_ingredients_textual"),
            active_type=slots_data.get("active_type"),
            key_ingredients=slots_data.get("key_ingredients") or [],
            dosage_form=slots_data.get("dosage_form"),
            novel_features=slots_data.get("novel_features"),
        )

        category_str = data.get("formulation_category")
        category_enum = None
        if category_str:
            try:
                category_enum = FormulationCategory(str(category_str).lower().strip())
            except ValueError:
                category_enum = None

        complete = bool(data.get("complete", False)) and category_enum is not None
        missing = _missing_passport_prompt(slots)
        if complete and missing is not None:
            reply, quick_options = missing
            return ClassifyChatResponse(
                reply=reply,
                quick_options=quick_options,
                slots=slots,
                complete=False,
            )

        return ClassifyChatResponse(
            reply=str(data.get("reply") or "Please provide more details on your formulation."),
            quick_options=list(data.get("quick_options") or []),
            slots=slots,
            complete=complete,
            formulation_category=category_enum,
            rationale=list(data.get("rationale") or []),
            legal_posture=str(data.get("legal_posture") or (LEGAL_POSTURES.get(category_enum, ""))),
        )
    except (GeminiUnavailable, Exception) as exc:
        logger.warning("gemini conversational classification failed (%s), falling back to rule engine", exc)
        return _rule_based_turn(req)
