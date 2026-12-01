from app.schemas import (
    ChatMessage,
    ClassifyChatRequest,
    FormulationCategory,
    FormulationSlots,
)
from app.services.classifier_chat import chat_classify


def test_conversational_intake_first_turn():
    req = ClassifyChatRequest(
        message="I am making an oil for joint pain with Ashwagandha and Guggulu",
        history=[],
        current_slots=FormulationSlots(),
    )
    res = chat_classify(req)
    assert res.complete is False
    assert "Ashwagandha" in res.slots.key_ingredients
    assert "Guggulu" in res.slots.key_ingredients
    assert res.slots.intended_use == "therapeutic"
    assert res.slots.dosage_form == "Oil"
    assert len(res.quick_options) > 0


def test_conversational_intake_cosmetic():
    req = ClassifyChatRequest(
        message="We are producing an organic face cream and shampoo for skin glow",
        history=[],
        current_slots=FormulationSlots(),
    )
    res = chat_classify(req)
    assert res.complete is True
    assert res.formulation_category == FormulationCategory.cosmetic
    assert res.slots.intended_use == "cosmetic"
    assert len(res.rationale) > 0
    assert res.legal_posture is not None


def test_conversational_intake_classical():
    req = ClassifyChatRequest(
        message="This is an exact traditional recipe from Charaka Samhita unchanged",
        history=[
            ChatMessage(role="user", content="I am making an Ashwagandha taila"),
            ChatMessage(role="assistant", content="Is this from a classical text?"),
        ],
        current_slots=FormulationSlots(
            intended_use="therapeutic",
            key_ingredients=["Ashwagandha"],
            dosage_form="Oil",
        ),
    )
    res = chat_classify(req)
    assert res.complete is True
    assert res.formulation_category == FormulationCategory.classical
    assert res.slots.textual_source == "Charaka Samhita"
    assert "Section 3(p)" in res.legal_posture


def test_classical_confirmation_requests_text_source():
    req = ClassifyChatRequest(
        message="It follows the exact recipe from an authoritative Ayurvedic text",
        history=[],
        current_slots=FormulationSlots(
            intended_use="therapeutic",
            is_classical_text_formula=True,
            key_ingredients=["Ashwagandha"],
            dosage_form="Capsule",
        ),
    )
    res = chat_classify(req)
    assert res.complete is False
    assert res.slots.textual_source is None
    assert "which authoritative ayurvedic text" in res.reply.lower()


def test_conversational_intake_phytopharmaceutical():
    req = ClassifyChatRequest(
        message="It is a modified custom formula with a standardized botanical extract and marker compound",
        history=[],
        current_slots=FormulationSlots(
            intended_use="therapeutic",
            is_classical_text_formula=False,
        ),
    )
    res = chat_classify(req)
    assert res.complete is True
    assert res.formulation_category == FormulationCategory.phytopharmaceutical


def test_classify_chat_http_endpoint(client):
    resp = client.post(
        "/classify/chat",
        json={
            "message": "We have formulated an herbal face scrub and cleansing lotion",
            "history": [],
            "current_slots": {},
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["complete"] is True
    assert data["formulation_category"] == "cosmetic"
    assert "slots" in data
    assert "legal_posture" in data
