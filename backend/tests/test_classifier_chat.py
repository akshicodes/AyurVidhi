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
        message="We are producing an organic aloe vera face cream with crude herbs, modified recipe for skin glow",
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
    assert res.complete is False
    assert res.slots.textual_source == "Charaka Samhita"
    assert res.slots.active_type is None
    assert "active substance" in res.reply.lower()

    req_active = ClassifyChatRequest(
        message="Crude / whole herbs (churna, kwath, taila)",
        history=[],
        current_slots=res.slots,
    )
    res2 = chat_classify(req_active)
    assert res2.complete is True
    assert res2.formulation_category == FormulationCategory.classical
    assert res2.slots.active_type == "crude_herbal"
    assert "Section 3(p)" in res2.legal_posture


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
        message="It is a modified custom capsule formula of turmeric with a standardized botanical extract and marker compound",
        history=[],
        current_slots=FormulationSlots(
            intended_use="therapeutic",
            is_classical_text_formula=False,
        ),
    )
    res = chat_classify(req)
    assert res.complete is True
    assert res.formulation_category == FormulationCategory.phytopharmaceutical


def test_missing_slots_ask_until_100_percent():
    req = ClassifyChatRequest(
        message="It is a modified custom formula with crude herbal powder",
        history=[],
        current_slots=FormulationSlots(
            intended_use="therapeutic",
            is_classical_text_formula=False,
        ),
    )
    res = chat_classify(req)
    assert res.complete is False
    assert "botanical herbs" in res.reply.lower()

    res2 = chat_classify(
        ClassifyChatRequest(
            message="Ashwagandha",
            history=[ChatMessage(role="assistant", content=res.reply)],
            current_slots=res.slots,
        )
    )
    assert res2.complete is True
    assert res2.formulation_category == FormulationCategory.proprietary
    assert "Ashwagandha" in res2.slots.key_ingredients


def test_classify_chat_http_endpoint(client):
    resp = client.post(
        "/classify/chat",
        json={
            "message": "We have formulated a modified herbal aloe vera cleansing lotion with crude herbs",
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
