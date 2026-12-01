from app.services.faq import match


def test_international_gmp_question_uses_reviewed_answer():
    entry = match(
        "What Ayurvedic manufacturing licence and GMP requirements apply?",
        "international",
    )
    assert entry is not None
    assert entry.id == "faq_builtin_international_gmp"
    assert "no single worldwide licence" in entry.answer.lower()


def test_international_gmp_faq_does_not_change_india():
    assert (
        match(
            "What Ayurvedic manufacturing licence and GMP requirements apply?",
            "india",
        )
        is None
    )
