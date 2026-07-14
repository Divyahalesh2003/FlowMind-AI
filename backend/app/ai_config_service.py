import json
import os
from pathlib import Path
from typing import Any, TypedDict

import httpx
from dotenv import load_dotenv

load_dotenv()

CONFIG_PATH = Path(__file__).resolve().parent.parent / "aiConfig.json"
UNCHANGED_API_KEY = "__UNCHANGED_API_KEY__"


class AIConfig(TypedDict, total=False):
    provider: str
    apiKey: str
    baseUrl: str
    model: str
    apiKeys: dict[str, str]


_cached_config: AIConfig | None = None


def _normalize_provider(provider: str | None) -> str:
    normalized = (provider or "").strip().lower()
    if normalized in {"openai", "groq", "custom"}:
        return normalized
    return "custom"


def _provider_env_key(provider: str) -> str:
    if provider == "openai":
        return "OPENAI_API_KEY"
    if provider == "groq":
        return "GROQ_API_KEY"
    return "AI_API_KEY"


def _default_base_url(provider: str) -> str:
    if provider == "openai":
        return "https://api.openai.com/v1"
    if provider == "groq":
        return "https://api.groq.com/openai/v1"
    return os.getenv("AI_BASE_URL", "").strip()


def _default_model(provider: str) -> str:
    if provider == "openai":
        return "gpt-4o-mini"
    if provider == "groq":
        return "llama-3.1-8b-instant"
    return os.getenv("AI_MODEL", "").strip()


def get_active_config() -> AIConfig:
    global _cached_config

    if _cached_config:
        return _cached_config

    if CONFIG_PATH.exists():
        try:
            config = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
            provider = _normalize_provider(config.get("provider") or os.getenv("AI_PROVIDER"))
            api_keys = dict(config.get("apiKeys") or {})

            if config.get("apiKey") and provider not in api_keys:
                api_keys[provider] = config["apiKey"]

            env_key = os.getenv(_provider_env_key(provider)) or os.getenv("API_KEY", "")
            api_key = (
                str(env_key or "").strip()
                or str(api_keys.get(provider) or "").strip()
                or str(config.get("apiKey") or "").strip()
                or ""
            )

            _cached_config = {
                "provider": provider,
                "apiKey": api_key,
                "baseUrl": str(config.get("baseUrl") or "").strip()
                or os.getenv("AI_BASE_URL", "").strip()
                or _default_base_url(provider),
                "model": str(config.get("model") or "").strip()
                or os.getenv("AI_MODEL", "").strip()
                or _default_model(provider),
                "apiKeys": api_keys,
            }
            return _cached_config
        except Exception as exc:
            print(f"Error reading aiConfig.json, falling back to defaults: {exc}")

    provider = _normalize_provider(os.getenv("AI_PROVIDER"))
    default_key = os.getenv(_provider_env_key(provider)) or os.getenv("API_KEY", "")
    _cached_config = {
        "provider": provider,
        "apiKey": default_key,
        "baseUrl": os.getenv("AI_BASE_URL", "").strip() or _default_base_url(provider),
        "model": os.getenv("AI_MODEL", "").strip() or _default_model(provider),
        "apiKeys": {provider: default_key} if default_key else {},
    }
    return _cached_config


def save_config(config: dict[str, Any]) -> AIConfig:
    global _cached_config

    current = get_active_config()
    api_keys = dict(current.get("apiKeys") or {})
    provider = _normalize_provider(config.get("provider") or current.get("provider"))

    if "apiKey" in config:
        api_keys[provider] = config.get("apiKey") or ""

    updated: AIConfig = {
        "provider": provider,
        "apiKey": api_keys.get(provider, ""),
        "baseUrl": str(config.get("baseUrl") or "").strip()
        or os.getenv("AI_BASE_URL", "").strip()
        or _default_base_url(provider),
        "model": str(config.get("model") or "").strip()
        or os.getenv("AI_MODEL", "").strip()
        or _default_model(provider),
        "apiKeys": api_keys,
    }

    _cached_config = updated
    CONFIG_PATH.parent.mkdir(parents=True, exist_ok=True)
    CONFIG_PATH.write_text(json.dumps(updated, indent=2), encoding="utf-8")

    try:
        from app.db import is_db_available, safe_query

        if is_db_available():
            safe_query(
                """
                INSERT INTO settings (provider, api_key, base_url, model)
                VALUES (%s, %s, %s, %s)
                ON CONFLICT (provider) DO UPDATE
                SET api_key = EXCLUDED.api_key,
                    base_url = EXCLUDED.base_url,
                    model = EXCLUDED.model
                """,
                (
                    updated["provider"],
                    updated["apiKey"],
                    updated["baseUrl"],
                    updated["model"],
                ),
            )
    except Exception as exc:
        print(f"Error syncing config to PostgreSQL settings table: {exc}")

    return updated


def sync_cache_with_database(db_settings_list: list[dict[str, Any]]) -> None:
    global _cached_config

    current = get_active_config()
    api_keys = dict(current.get("apiKeys") or {})
    for row in db_settings_list:
        api_keys[_normalize_provider(row.get("provider"))] = row.get("api_key") or ""

    active_row = next(
        (row for row in db_settings_list if _normalize_provider(row.get("provider")) == current.get("provider")),
        db_settings_list[0] if db_settings_list else None,
    )

    if active_row:
        provider = _normalize_provider(active_row.get("provider"))
        _cached_config = {
            "provider": provider,
            "apiKey": active_row.get("api_key") or "",
            "baseUrl": active_row.get("base_url") or _default_base_url(provider),
            "model": active_row.get("model") or _default_model(provider),
            "apiKeys": api_keys,
        }


def resolve_api_key(provider: str, api_key: str | None) -> str:
    normalized_provider = _normalize_provider(provider)
    if api_key and api_key != UNCHANGED_API_KEY and "..." not in api_key and "••" not in api_key:
        return api_key

    env_key = os.getenv(_provider_env_key(normalized_provider)) or os.getenv("API_KEY", "")
    if env_key:
        return env_key

    active = get_active_config()
    if active.get("provider") == normalized_provider:
        return str(active.get("apiKey") or "")
    return str((active.get("apiKeys") or {}).get(normalized_provider, ""))


def test_ai_connection(config: AIConfig) -> dict[str, Any]:
    if not config.get("apiKey"):
        return {"success": False, "message": "API key is required"}

    url = f"{str(config.get('baseUrl', '')).rstrip('/')}/chat/completions"
    payload = {
        "model": config.get("model"),
        "messages": [
            {"role": "system", "content": "You are a test connection utility. Respond with SUCCESS."},
            {"role": "user", "content": "ping"},
        ],
        "max_tokens": 5,
        "temperature": 0.1,
    }

    try:
        headers = {
            "Accept": "application/json",
            "Content-Type": "application/json",
            "User-Agent": "FlowMindAI/1.0",
            "Authorization": f"Bearer {config.get('apiKey')}",
        }
        if "openrouter.ai" in url:
            headers["HTTP-Referer"] = os.getenv("APP_URL", "http://localhost:5173")
            headers["X-Title"] = "FlowMind AI"

        with httpx.Client(timeout=30) as client:
            response = client.post(
                url,
                json=payload,
                headers=headers,
            )

        if response.status_code >= 400:
            detail = response.text
            try:
                parsed = response.json()
                detail = parsed.get("error", {}).get("message") or detail
            except ValueError:
                pass
            return {"success": False, "message": f"Connection failed: {detail}"}

        return {"success": True, "message": "Connection successful"}
    except Exception as exc:
        return {"success": False, "message": f"Network error: {exc}"}
