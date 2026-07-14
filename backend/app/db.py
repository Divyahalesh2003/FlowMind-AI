import json
import os
from typing import Any

import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from dotenv import load_dotenv

load_dotenv()

_connection = None
_db_available = False


def _connect():
    return psycopg.connect(
        user=os.getenv("PGUSER") or os.getenv("DB_USER") or "postgres",
        password=os.getenv("PGPASSWORD") or os.getenv("DB_PASSWORD") or "postgres",
        host=os.getenv("PGHOST") or os.getenv("DB_HOST") or "localhost",
        port=int(os.getenv("PGPORT") or os.getenv("DB_PORT") or "5432"),
        dbname=os.getenv("PGDATABASE") or os.getenv("DB_NAME") or "flowmind",
        row_factory=dict_row,
    )


def init_db() -> None:
    global _connection, _db_available

    try:
      _connection = _connect()
      _connection.autocommit = True

      with _connection.cursor() as cursor:
          cursor.execute(
              """
              CREATE TABLE IF NOT EXISTS diagrams (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(100) DEFAULT 'Guest',
                name VARCHAR(255) NOT NULL,
                nodes JSONB NOT NULL,
                edges JSONB NOT NULL,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
              );
              """
          )
          cursor.execute("ALTER TABLE diagrams ADD COLUMN IF NOT EXISTS user_id VARCHAR(100) DEFAULT 'Guest'")
          cursor.execute(
              """
              CREATE TABLE IF NOT EXISTS settings (
                provider VARCHAR(50) PRIMARY KEY,
                api_key TEXT,
                base_url TEXT,
                model TEXT
              );
              """
          )
          cursor.execute("SELECT * FROM settings")
          rows = cursor.fetchall()

      _db_available = True
      if rows:
          from app.ai_config_service import sync_cache_with_database

          sync_cache_with_database(rows)
      print("PostgreSQL database connected and initialized.")
    except Exception as exc:
      _connection = None
      _db_available = False
      print("PostgreSQL connection failed. Using offline local JSON storage.")
      print(f"Reason: {exc}")


def is_db_available() -> bool:
    return _db_available


def safe_query(query: str, params: tuple[Any, ...] | None = None) -> list[dict[str, Any]]:
    if not _db_available or _connection is None:
        raise RuntimeError("PostgreSQL database is currently unavailable.")

    with _connection.cursor() as cursor:
        cursor.execute(query, params)
        if cursor.description is None:
            return []
        return [dict(row) for row in cursor.fetchall()]


def json_param(value: Any) -> Jsonb:
    return Jsonb(value)


def normalize_jsonb(value: Any) -> Any:
    if isinstance(value, str):
        try:
            return json.loads(value)
        except json.JSONDecodeError:
            return value
    return value
