"""Runtime configuration, loaded from environment / backend/.env.

Keep this the single source of truth for tunables. The retrieval threshold in particular gets tuned during Day 4 spot‑checks — do it here, not scattered in code.
"""

from __future__ import annotations

import os
import sys
from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from ``backend/.env``."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # --- Gemini ---
    gemini_api_keys: str = Field(default="", alias="GEMINI_API_KEYS")
    gemini_model: str = Field(default="gemini-3.5-flash-lite", alias="GEMINI_MODEL")

    # --- Retrieval ---
    embedding_model: str = Field(default="BAAI/bge-small-en-v1.5", alias="EMBEDDING_MODEL")
    embedding_device: str = Field(default="auto", alias="EMBEDDING_DEVICE")
    chroma_dir: str = Field(default="./data/chroma", alias="CHROMA_DIR")
    corpus_chunks_path: str = Field(default="./data/processed/chunks.jsonl", alias="CORPUS_CHUNKS_PATH")
    retrieval_escalate_threshold: float = Field(default=0.35, alias="RETRIEVAL_ESCALATE_THRESHOLD")
    hybrid_bm25_weight: float = Field(default=0.5, alias="HYBRID_BM25_WEIGHT")

    # --- Corpus coverage (S4) ---
    corpus_known_gaps: str = Field(
        default=(
            "CBD / Nagoya Protocol full text not yet ingested — international ABS "
            "answers lean on TRIPS and the Indian Biological Diversity Act only|"
            "No case law / judicial interpretation in the corpus (S14)|"
            "No state-level ASU&H licensing rules (S13)|"
            "Amendment history and in‑force dates not tracked — provisions are "
            "treated as current (S6)|"
            "TKDL prior‑art database not connected (S12)|"
            "English source text only; no regional‑language statutes (S15)"
        ),
        alias="CORPUS_KNOWN_GAPS",
    )
    corpus_thin_source_threshold: int = Field(default=5, alias="CORPUS_THIN_SOURCE_THRESHOLD")

    # --- Amendment awareness (S6, scaffold) ---
    amendment_overlay_path: str = Field(default="./data/amendments.json", alias="AMENDMENT_OVERLAY_PATH")

    # --- Query cache ---
    query_cache_enabled: bool = Field(default=True, alias="QUERY_CACHE_ENABLED")
    query_cache_dir: str = Field(default="./data/cache/query", alias="QUERY_CACHE_DIR")

    # --- Workspace persistence (JSON documents on disk) ---
    data_dir: str = Field(default="./data", alias="DATA_DIR")
    matters_enabled: bool = Field(default=True, alias="MATTERS_ENABLED")
    matter_docs_enabled: bool = Field(default=True, alias="MATTER_DOCS_ENABLED")
    matter_docs_max_mb: int = Field(default=8, alias="MATTER_DOCS_MAX_MB")
    tkdl_enabled: bool = Field(default=False, alias="TKDL_ENABLED")
    tkdl_api_url: str = Field(default="", alias="TKDL_API_URL")
    state_rules_dir: str = Field(default="", alias="STATE_RULES_DIR")
    analytics_enabled: bool = Field(default=True, alias="ANALYTICS_ENABLED")
    escalations_enabled: bool = Field(default=True, alias="ESCALATIONS_ENABLED")
    faq_enabled: bool = Field(default=True, alias="FAQ_ENABLED")
    faq_match_threshold: float = Field(default=0.6, alias="FAQ_MATCH_THRESHOLD")
    drafts_dir: str = Field(default="./data/drafts", alias="DRAFTS_DIR")
    local_owner: str = Field(default="local", alias="LOCAL_OWNER")
    app_env: str = Field(default="dev", alias="APP_ENV")
    cors_origins: str = Field(
        default=(
            "http://localhost:5173,http://127.0.0.1:5173,"
            "http://localhost:3000,http://127.0.0.1:3000"
        ),
        alias="CORS_ORIGINS",
    )
    log_level: str = Field(default="INFO", alias="LOG_LEVEL")

    @property
    def gemini_key_list(self) -> list[str]:
        return [k.strip() for k in self.gemini_api_keys.split(",") if k.strip()]

    @property
    def corpus_known_gaps_list(self) -> list[str]:
        return [g.strip() for g in self.corpus_known_gaps.split("|") if g.strip()]

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

@lru_cache
def get_settings() -> Settings:
    return Settings()
