from typing import Any

from fastapi import APIRouter, Query
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.ai_config_service import (
    get_active_config,
    resolve_api_key,
    save_config,
    test_ai_connection,
)
from app.ai_service import generate_diagram_from_prompt, explain_diagram, iterate_diagram
from app.db import is_db_available, json_param, normalize_jsonb, safe_query
from app.universal_ai_service import UniversalAIPromptHandler, DiagramEnhancer
from app.layout_engine import LayoutEngine, EdgeOptimizer

router = APIRouter()


class PromptRequest(BaseModel):
    prompt: str
    layoutType: str | None = None
    direction: str | None = None
    optimizeEdges: bool | None = None


class ExplainRequest(BaseModel):
    nodes: list[Any]
    edges: list[Any]


class IterateRequest(BaseModel):
    nodes: list[Any]
    edges: list[Any]
    targetNodeId: str
    prompt: str
    flowDirection: str | None = None
    isLayoutOnly: bool | None = None


class ApplyLayoutRequest(BaseModel):
    nodes: list[Any]
    edges: list[Any]
    layoutType: str | None = None
    direction: str | None = None
    optimizeEdges: bool | None = None


class SettingsRequest(BaseModel):
    provider: str | None = None
    apiKey: str | None = None
    baseUrl: str | None = None
    model: str | None = None


class DiagramSaveRequest(BaseModel):
    id: int | None = None
    userId: str | None = "Guest"
    name: str
    nodes: list[Any]
    edges: list[Any]


@router.get("/ping")
def ping() -> dict[str, str]:
    return {"ping": "pong"}


@router.post("/execute")
def execute_prompt(payload: PromptRequest) -> dict[str, Any]:
    if not payload.prompt:
        return JSONResponse(status_code=400, content={"error": "Prompt is required"})
    try:
        # Generate base diagram from AI
        diagram = generate_diagram_from_prompt(payload.prompt)
        
        # Extract preferences but default the initial layout_type to hierarchical tree structure unless serpentine is requested
        preferences = UniversalAIPromptHandler.extract_layout_preferences(payload.prompt)
        prompt_lower = payload.prompt.lower()
        is_serpentine = any(w in prompt_lower for w in ["serpentine", "snake", "zigzag", "s-curve", "s-shape"])
        layout_type = "serpentine" if is_serpentine else "hierarchical"
        direction = payload.direction or "horizontal"
        optimize_edges = payload.optimizeEdges if payload.optimizeEdges is not None else preferences.get("optimize_edges", False)
        
        # Enhance diagram (normalize types, validate edges)
        enhanced = DiagramEnhancer.enhance_diagram(
            diagram, 
            diagram.get("nodes", []), 
            diagram.get("edges", []),
            optimize_edges=optimize_edges
        )
        
        # Apply layout
        nodes, resolved_edges = LayoutEngine.apply_layout(
            enhanced.get("nodes", []), 
            enhanced.get("edges", []), 
            layout_type, 
            direction
        )
        
        # Return enhanced diagram with layout info
        return {
            **enhanced,
            "nodes": nodes,
            "edges": resolved_edges,
            "layoutInfo": {
                "type": layout_type,
                "direction": direction,
                "optimizedEdges": optimize_edges,
                "edgeCount": len(resolved_edges),
                "nodeCount": len(nodes),
            }
        }
    except Exception as exc:
        return JSONResponse(status_code=500, content={"error": str(exc)})


@router.post("/explain")
def explain_architecture(payload: ExplainRequest) -> dict[str, str]:
    try:
        return {"explanation": explain_diagram(payload.nodes, payload.edges)}
    except Exception as exc:
        return JSONResponse(status_code=500, content={"error": str(exc)})


@router.post("/iterate")
def iterate_architecture(payload: IterateRequest) -> dict[str, Any]:
    try:
        return iterate_diagram(
            payload.nodes,
            payload.edges,
            payload.targetNodeId,
            payload.prompt,
            payload.flowDirection,
            payload.isLayoutOnly,
        )
    except Exception as exc:
        return JSONResponse(status_code=500, content={"error": str(exc)})


@router.post("/apply-layout")
def apply_layout(payload: ApplyLayoutRequest) -> dict[str, Any]:
    """Apply layout to existing diagram without AI regeneration."""
    try:
        layout_type = payload.layoutType or "hierarchical"
        direction = payload.direction or "horizontal"
        optimize_edges = payload.optimizeEdges or False
        
        # Optimize edges if requested
        edges = payload.edges
        if optimize_edges:
            edges = EdgeOptimizer.optimize_edges(edges, payload.nodes)
        
        # Apply layout
        nodes, resolved_edges = LayoutEngine.apply_layout(
            payload.nodes,
            edges,
            layout_type,
            direction
        )
        
        return {
            "nodes": nodes,
            "edges": resolved_edges,
            "layoutInfo": {
                "type": layout_type,
                "direction": direction,
                "optimizedEdges": optimize_edges,
                "edgeCount": len(resolved_edges),
                "nodeCount": len(payload.nodes),
            }
        }
    except Exception as exc:
        return JSONResponse(status_code=500, content={"error": str(exc)})


@router.get("/settings")
def get_settings() -> dict[str, Any]:
    config = get_active_config()
    api_keys = config.get("apiKeys") or {}
    return {
        "provider": config.get("provider"),
        "apiKey": "__UNCHANGED_API_KEY__" if config.get("apiKey") else "",
        "hasKey": bool(config.get("apiKey")),
        "baseUrl": config.get("baseUrl"),
        "model": config.get("model"),
        "keysStatus": {
            "groq": bool(api_keys.get("groq")),
            "openai": bool(api_keys.get("openai")),
            "custom": bool(api_keys.get("custom")),
        },
    }


@router.post("/settings")
def post_settings(payload: SettingsRequest) -> dict[str, Any]:
    provider = payload.provider or "groq"
    final_key = resolve_api_key(provider, payload.apiKey)
    save_config(
        {
            "provider": provider,
            "apiKey": final_key,
            "baseUrl": payload.baseUrl,
            "model": payload.model,
        }
    )
    return {"success": True, "message": "Settings saved successfully"}


@router.post("/test-connection")
def test_connection(payload: SettingsRequest) -> dict[str, Any]:
    provider = payload.provider or "groq"
    final_key = resolve_api_key(provider, payload.apiKey)
    base_url = payload.baseUrl or ("https://api.openai.com/v1" if provider == "openai" else "https://api.groq.com/openai/v1")
    model = payload.model or ("gpt-4o-mini" if provider == "openai" else "llama-3.3-70b-versatile")
    return test_ai_connection({"provider": provider, "apiKey": final_key, "baseUrl": base_url, "model": model})


@router.post("/diagrams/save")
def save_diagram(payload: DiagramSaveRequest) -> dict[str, Any]:
    if not is_db_available():
        return JSONResponse(status_code=503, content={"error": "PostgreSQL database is currently offline."})

    user_id = payload.userId or "Guest"

    if payload.id:
        rows = safe_query(
            """
            UPDATE diagrams
            SET name = %s, nodes = %s, edges = %s, updated_at = NOW()
            WHERE id = %s AND COALESCE(user_id, 'Guest') = %s
            RETURNING id, user_id, name, updated_at
            """,
            (payload.name, json_param(payload.nodes), json_param(payload.edges), payload.id, user_id),
        )
        if rows:
            return {"success": True, "message": "Diagram updated in PostgreSQL.", "diagram": rows[0]}

    rows = safe_query(
        """
        INSERT INTO diagrams (user_id, name, nodes, edges)
        VALUES (%s, %s, %s, %s)
        RETURNING id, user_id, name, updated_at
        """,
        (user_id, payload.name, json_param(payload.nodes), json_param(payload.edges)),
    )
    return {"success": True, "message": "Diagram saved to PostgreSQL.", "diagram": rows[0]}


@router.get("/diagrams")
def get_diagrams(userId: str = Query(default="Guest")) -> list[dict[str, Any]]:
    if not is_db_available():
        return JSONResponse(status_code=503, content={"error": "PostgreSQL database is currently offline."})
    return safe_query(
        "SELECT id, user_id, name, updated_at FROM diagrams WHERE COALESCE(user_id, 'Guest') = %s ORDER BY updated_at DESC",
        (userId or "Guest",),
    )


@router.get("/diagrams/{diagram_id}")
def get_diagram(diagram_id: int, userId: str = Query(default="Guest")) -> dict[str, Any]:
    if not is_db_available():
        return JSONResponse(status_code=503, content={"error": "PostgreSQL database is currently offline."})
    rows = safe_query(
        "SELECT * FROM diagrams WHERE id = %s AND COALESCE(user_id, 'Guest') = %s",
        (diagram_id, userId or "Guest"),
    )
    if not rows:
        return JSONResponse(status_code=404, content={"error": "Diagram not found."})
    row = rows[0]
    row["nodes"] = normalize_jsonb(row.get("nodes"))
    row["edges"] = normalize_jsonb(row.get("edges"))
    return row


@router.delete("/diagrams/{diagram_id}")
def delete_diagram(diagram_id: int, userId: str = Query(default="Guest")) -> dict[str, Any]:
    if not is_db_available():
        return JSONResponse(status_code=503, content={"error": "PostgreSQL database is currently offline."})
    rows = safe_query(
        "DELETE FROM diagrams WHERE id = %s AND COALESCE(user_id, 'Guest') = %s RETURNING id",
        (diagram_id, userId or "Guest"),
    )
    if not rows:
        return JSONResponse(status_code=404, content={"error": "Diagram not found."})
    return {"success": True, "message": "Diagram deleted from PostgreSQL."}
