"""Tests for parse_language (pt-BR / UI language codes)."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

# Add project root to path (same pattern as tests/core/test_prompt_manager.py)
_project_root = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(_project_root))

from src.services.config.loader import parse_language


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("en", "en"),
        ("english", "en"),
        ("zh", "zh"),
        ("chinese", "zh"),
        ("cn", "zh"),
        ("pt-BR", "pt"),
        ("pt_br", "pt"),
        ("pt", "pt"),
        ("portuguese", "pt"),
        ("brasileiro", "pt"),
        ("brazilian", "pt"),
    ],
)
def test_parse_language_known_codes(raw: str, expected: str) -> None:
    assert parse_language(raw) == expected


def test_parse_language_empty_defaults_zh() -> None:
    assert parse_language("") == "zh"
    assert parse_language(None) == "zh"


def test_parse_language_unknown_defaults_zh() -> None:
    assert parse_language("xx") == "zh"
    assert parse_language(123) == "zh"
