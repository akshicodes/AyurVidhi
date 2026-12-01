def test_compare_uses_international_gmp_reviewed_answer(client):
    response = client.post(
        "/compare",
        json={
            "query": "What Ayurvedic manufacturing licence and GMP requirements apply?",
            "formulation_category": "classical",
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["international"]["from_faq"] is True
    assert body["international"]["confidence"]["status"] == "answered"
    assert "no single worldwide licence" in body["international"]["answer"].lower()
