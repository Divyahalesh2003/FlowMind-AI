import json
import os
import re
import time
from pathlib import Path
from typing import Any
from urllib.parse import quote

import httpx
from dotenv import load_dotenv

from app.ai_config_service import get_active_config

load_dotenv()

LOG_DIR = str(Path(__file__).resolve().parent.parent / "logs")

def log_ai_debug(filename: str, content: str) -> None:
    try:
        os.makedirs(LOG_DIR, exist_ok=True)
        with open(os.path.join(LOG_DIR, filename), "w", encoding="utf-8") as fh:
            fh.write(content)
    except Exception:
        pass


ALLOWED_NODE_TYPES = {"architecture", "rectangle", "diamond", "circle"}
IMAGE_REQUEST_REGEX = re.compile(r"\b(image|images|photo|photos|picture|pictures|visual|visuals|pexels)\b", re.I)
IMAGE_BLOCK_REGEX = re.compile(
    r"\[Uploaded image: ([^\]]+)\]\s*(data:image/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+)\s*\[/Uploaded image\]"
)
PLACEHOLDER_LABEL_REGEX = re.compile(
    r"^(main heading|subtopic|detail|section|topic|step|phase|part|level|category|component|item|entry|node|element|example|template)\b",
    re.I,
)
GENERIC_DESCRIPTION_REGEX = re.compile(
    r"\b(generic|placeholder|sample|example|template|todo|dummy|lorem|ipsum|fill in|coming soon)\b",
    re.I,
)


def extract_json_object(text: str) -> str:
    trimmed = re.sub(r"^```(?:json)?", "", text.strip(), flags=re.IGNORECASE)
    trimmed = re.sub(r"```$", "", trimmed, flags=re.IGNORECASE).strip()
    if trimmed.startswith("{") and trimmed.endswith("}"):
        return trimmed

    first = trimmed.find("{")
    if first < 0:
        return "{}"

    depth = 0
    in_string = False
    escaped = False
    for index in range(first, len(trimmed)):
        char = trimmed[index]
        if escaped:
            escaped = False
            continue
        if char == "\\":
            escaped = True
            continue
        if char == '"':
            in_string = not in_string
            continue
        if in_string:
            continue
        if char == "{":
            depth += 1
        elif char == "}":
            depth -= 1
        if depth == 0:
            return trimmed[first : index + 1]

    return "{}"


def coerce_diagram_shape(value: Any) -> dict[str, Any]:
    if isinstance(value, dict):
        if isinstance(value.get("nodes"), list) and isinstance(value.get("edges"), list):
            return value
        for key in ("diagram", "flow", "data"):
            child = value.get(key)
            if isinstance(child, dict) and isinstance(child.get("nodes"), list) and isinstance(child.get("edges"), list):
                return child
    return {"nodes": [], "edges": []}


def repair_json_text(text: str) -> str:
    repaired = text.strip()
    # Fix the very common case where a nested data block ends with }],"edges": instead of }}],"edges":
    repaired = re.sub(r'\}\s*\]\s*(?:,\s*)?\"edges\"\s*:', '}}],"edges":', repaired)
    repaired = re.sub(r",\s*([}\]])", r"\1", repaired)
    repaired = re.sub(r"}\s*{", ",},{", repaired)
    repaired = re.sub(r"]\s*\"edges\"\s*:", '],"edges":', repaired)
    repaired = re.sub(r"}\s*\"edges\"\s*:", '},"edges":', repaired)
    repaired = re.sub(r"}\s*\"nodes\"\s*:", '},"nodes":', repaired)
    repaired = re.sub(r'"\s*\n\s*"', '","', repaired)
    repaired = re.sub(r"}\s*\n\s*{", ",},{", repaired)

    open_braces = repaired.count("{") - repaired.count("}")
    open_brackets = repaired.count("[") - repaired.count("]")
    if open_braces > 0:
        repaired += "}" * open_braces
    if open_brackets > 0:
        repaired += "]" * open_brackets

    if repaired.startswith("{") and repaired.endswith("}") and '"nodes"' in repaired and '"edges"' not in repaired:
        repaired = repaired[:-1] + ',"edges":[]}'

    return repaired


def repair_truncated_json(text: str) -> str:
    text = text.strip()
    if not text:
        return "{}"
    
    try:
        json.loads(text)
        return text
    except json.JSONDecodeError:
        pass
    
    in_string = False
    escape = False
    brace_depth = 0
    bracket_depth = 0
    
    last_safe_node_end = -1
    last_safe_edge_end = -1
    
    nodes_pos = text.find('"nodes"')
    edges_pos = text.find('"edges"')
    
    for i, char in enumerate(text):
        if escape:
            escape = False
            continue
        if char == '\\':
            escape = True
            continue
        if char == '"':
            in_string = not in_string
            continue
        if in_string:
            continue
            
        if char == '{':
            brace_depth += 1
        elif char == '}':
            brace_depth -= 1
            if brace_depth == 1 and bracket_depth == 1:
                if edges_pos != -1 and i > edges_pos:
                    last_safe_edge_end = i
                elif nodes_pos != -1 and i > nodes_pos:
                    last_safe_node_end = i
        elif char == '[':
            bracket_depth += 1
        elif char == ']':
            bracket_depth -= 1
            
    if last_safe_edge_end != -1:
        repaired = text[:last_safe_edge_end + 1] + "]}"
        try:
            json.loads(repaired)
            return repaired
        except json.JSONDecodeError:
            pass
            
    if last_safe_node_end != -1:
        repaired = text[:last_safe_node_end + 1] + '],"edges":[]}'
        try:
            json.loads(repaired)
            return repaired
        except json.JSONDecodeError:
            pass
            
    return repair_json_text(text)


def parse_fragmented_diagram_json(text: str) -> dict[str, Any]:
    decoder = json.JSONDecoder()
    nodes: list[Any] = []
    edges: list[Any] = []

    def collect_arrays(key: str) -> list[Any]:
        values: list[Any] = []
        for match in re.finditer(rf'"{re.escape(key)}"\s*:', text):
            array_start = text.find("[", match.end())
            if array_start < 0:
                continue
            try:
                value, _end = decoder.raw_decode(text[array_start:])
            except json.JSONDecodeError:
                continue
            if isinstance(value, list):
                values.extend(value)
        return values

    nodes = collect_arrays("nodes")
    edges = collect_arrays("edges")
    if nodes or edges:
        return {"nodes": nodes, "edges": edges}
    return {"nodes": [], "edges": []}


def parse_diagram_json(text: str) -> dict[str, Any]:
    extracted = extract_json_object(text)
    fragmented = parse_fragmented_diagram_json(text)
    candidates = [extracted, text]
    if extracted != text:
        candidates.append(repair_json_text(extracted))
        candidates.append(repair_truncated_json(extracted))
    candidates.append(repair_json_text(text))
    candidates.append(repair_truncated_json(text))

    for candidate in candidates:
        try:
            parsed = coerce_diagram_shape(json.loads(candidate))
            if len(fragmented.get("nodes", [])) > len(parsed.get("nodes", [])):
                return fragmented
            if parsed.get("nodes") or parsed.get("edges"):
                return parsed
        except json.JSONDecodeError:
            continue

    if fragmented.get("nodes"):
        return fragmented
    return {"nodes": [], "edges": []}


def split_prompt_media(prompt: str) -> tuple[str, list[str]]:
    image_urls: list[str] = []

    def replace(match: re.Match[str]) -> str:
        name = match.group(1)
        image_urls.append(match.group(2))
        return f"[Uploaded image: {name}. Analyze the actual image and recreate its blocks, layers, labels, and connections.]"

    return IMAGE_BLOCK_REGEX.sub(replace, prompt), image_urls


def build_user_message(text: str, image_urls: list[str]) -> dict[str, Any]:
    if not image_urls:
        return {"role": "user", "content": text}

    return {
        "role": "user",
        "content": [
            {"type": "text", "text": text},
            *[{"type": "image_url", "image_url": {"url": url}} for url in image_urls],
        ],
    }


def make_architecture_title(prompt: str) -> str:
    lower_prompt = prompt.lower()
    physical_process = bool(re.search(r"\b(bake|baking|cook|cooking|recipe|cake|chocolate|bread|food|manufactur|production|assembly)\b", lower_prompt))
    title_suffix = "Process" if physical_process else "Architecture" if re.search(r"\b(architecture|system|platform|api|database|cloud|network)\b", lower_prompt) else "Process"
    words = prompt
    words = re.sub(r"\band\s+then\b", " ", words, flags=re.I)
    words = re.sub(r"\bstep\s*[- ]?\s*by\s*[- ]?\s*step\b", " ", words, flags=re.I)
    words = re.sub(r"\b(process|procedure|workflow|flowchart|flow|architecture|diagram)\s+of\b", " ", words, flags=re.I)
    words = re.sub(
        r"\b(tree\s?map|treemap|tree|hierarchy|hierarchical|mind\s?map|mindmap|radial|hub\s?and\s?spoke|serpentine|snake|zigzag|s[- ]?curve|s shape|s-shaped|horizontal|vertical|left-to-right|top-to-bottom|landscape|portrait|lr|tb|circular|circle layout|layout|structure|way|style)\b",
        " ",
        words,
        flags=re.I,
    )
    words = re.sub(
        r"\b(create|generate|make|build|design|show|give|need|want|add|use|with|related|using|for|of|in|to|into|as|a|an|the|images?|photos?|pictures?|visuals?|pexels|diagram|flowchart|flow|architecture|process|procedure|workflow)\b",
        " ",
        words,
        flags=re.I,
    )
    words = re.sub(r"[^a-zA-Z0-9\s-]", " ", words)
    words = re.sub(r"\s+", " ", words).strip()
    if not words:
        return f"Generated {title_suffix}"

    title = words.title()
    if not re.search(rf"\b{title_suffix}\b$", title, re.I):
        title = f"{title} {title_suffix}"
    return title[:64]


def wants_related_images(prompt: str) -> bool:
    return bool(IMAGE_REQUEST_REGEX.search(prompt))


def looks_like_placeholder_label(label: str, description: str = "") -> bool:
    label_text = re.sub(r"\s+", " ", str(label or "")).strip().lower()
    description_text = re.sub(r"\s+", " ", str(description or "")).strip().lower()
    if not label_text:
        return True

    placeholder_patterns = [
        r"^(main\s+heading|subtopic|detail|section|topic|phase|part|level|category|component|item|entry|node|element)\s*\d*(?:\.\d+)*$",
        r"^step\s*\d+$",
        r"^(step|phase|stage)\s*[a-z]$",
        r"^(example|sample|template|placeholder|todo|dummy)\s*\d*$",
    ]
    if any(re.match(pattern, label_text, re.I) for pattern in placeholder_patterns):
        return True

    if label_text == description_text and any(
        re.match(pattern, description_text, re.I) for pattern in placeholder_patterns
    ):
        return True

    return bool(GENERIC_DESCRIPTION_REGEX.search(description_text))


def image_search_query(prompt: str) -> str:
    cleaned = re.sub(r"\band\s+then\b", " ", prompt, flags=re.I)
    cleaned = re.sub(r"\b(create|generate|make|build|design|show|give|need|want|architecture|diagram|flow|flowchart|process|workflow|with|related|images?|photos?|pictures?|visuals?|pexels)\b", " ", cleaned, flags=re.I)
    cleaned = re.sub(r"[^a-zA-Z0-9\s-]", " ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned or "business process"


def model_diagram_prompt(prompt: str) -> str:
    cleaned = re.sub(r"\band\s+then\b", " ", prompt, flags=re.I)
    cleaned = re.sub(
        r"\b(with|add|include|using|use|show|give|need|want|related)?\s*(pexels|images?|photos?|pictures?|visuals?)\b",
        " ",
        cleaned,
        flags=re.I,
    )
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned or prompt


def prompt_visual_data_uri(query: str, index: int) -> str:
    title = query.title()[:34] or "Related Visual"
    subtitle = f"Visual reference {index}"
    gradients = [
        ("#0f172a", "#2563eb", "#f8fafc"),
        ("#064e3b", "#10b981", "#ecfdf5"),
        ("#7c2d12", "#f97316", "#fff7ed"),
    ]
    start, end, text = gradients[(index - 1) % len(gradients)]
    svg = f"""
    <svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">
      <defs>
        <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stop-color="{start}"/>
          <stop offset="1" stop-color="{end}"/>
        </linearGradient>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#020617" flood-opacity="0.25"/>
        </filter>
      </defs>
      <rect width="640" height="420" fill="url(#bg)"/>
      <circle cx="88" cy="82" r="70" fill="#ffffff" opacity="0.12"/>
      <circle cx="548" cy="344" r="110" fill="#ffffff" opacity="0.12"/>
      <rect x="76" y="92" width="488" height="236" rx="28" fill="#ffffff" opacity="0.15" filter="url(#shadow)"/>
      <text x="320" y="188" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="38" font-weight="800" fill="{text}">
        {title}
      </text>
      <text x="320" y="240" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="600" fill="{text}" opacity="0.9">
        {subtitle}
      </text>
    </svg>
    """
    return f"data:image/svg+xml;charset=utf-8,{quote(svg)}"


def pexels_images(query: str, count: int = 3) -> list[dict[str, str]]:
    api_key = os.getenv("PEXELS_API_KEY", "").strip()
    if not api_key:
        return []

    try:
        with httpx.Client(timeout=15) as client:
            response = client.get(
                "https://api.pexels.com/v1/search",
                params={"query": query, "per_page": count, "orientation": "landscape"},
                headers={"Authorization": api_key, "User-Agent": "FlowMindAI/1.0"},
            )
        if response.status_code >= 400:
            return []
        data = response.json()
    except Exception:
        return []

    images: list[dict[str, str]] = []
    for photo in data.get("photos", [])[:count]:
        src = photo.get("src") or {}
        url = src.get("medium") or src.get("large") or src.get("original")
        if url:
            images.append({
                "url": url,
                "label": photo.get("alt") or query.title(),
            })
    return images


def placeholder_images(query: str, count: int = 2) -> list[dict[str, str]]:
    label = query.title()
    return [
        {
            "url": prompt_visual_data_uri(query, index + 1),
            "label": f"{label} Visual {index + 1}",
        }
        for index in range(count)
    ]


def normalize_base_url(base_url: str) -> str:
    raw_url = str(base_url or "").strip()
    if not raw_url:
        raise RuntimeError("AI base URL is not configured.")

    if not raw_url.lower().startswith(("http://", "https://")):
        raw_url = f"https://{raw_url}"

    raw_url = raw_url.rstrip("/")
    try:
        return str(httpx.URL(f"{raw_url}/chat/completions"))
    except Exception as exc:
        raise RuntimeError(f"Invalid AI base URL: {raw_url}") from exc


def post_chat_completion(payload: dict[str, Any]) -> dict[str, Any]:
    config = get_active_config()
    if not config.get("apiKey"):
        raise RuntimeError("AI API Key not configured. Please open Settings in the toolbar to configure it.")

    url = normalize_base_url(config.get("baseUrl", ""))
    headers = {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "User-Agent": "FlowMindAI/1.0",
        "Authorization": f"Bearer {config.get('apiKey')}",
    }
    if "openrouter.ai" in url:
        headers["HTTP-Referer"] = os.getenv("APP_URL", "http://localhost:5173")
        headers["X-Title"] = "FlowMind AI"

    try:
        with httpx.Client(timeout=120) as client:
            response = client.post(url, headers=headers, json=payload)
    except (httpx.RequestError, OSError) as exc:
        log_ai_debug(
            f"ai_request_error_{int(time.time())}.txt",
            f"URL: {url}\nHEADERS: {headers}\nPAYLOAD: {json.dumps(payload, default=str)[:8000]}\nERROR: {repr(exc)}\n",
        )
        raise RuntimeError(f"AI request failed: {exc}") from exc

    if response.status_code >= 400:
        detail = response.text
        try:
            parsed = json.loads(detail)
            detail = parsed.get("error", {}).get("message") or detail
        except json.JSONDecodeError:
            pass
        log_ai_debug(
            f"ai_request_error_{int(time.time())}.txt",
            f"URL: {url}\nSTATUS: {response.status_code}\nHEADERS: {headers}\nBODY: {response.text}\nDETAIL: {detail}\n",
        )
        raise RuntimeError(detail)

    try:
        data = response.json()
    except json.JSONDecodeError:
        raise RuntimeError("AI provider returned invalid JSON.")

    if data.get("error"):
        raise RuntimeError(data["error"].get("message") or "AI provider error")
    return data


def infer_node_type(label: str, description: str, requested_flowchart: bool) -> str:
    text = f"{label} {description}".lower()
    if re.search(r"\b(decision|choose|check|verify|validate|inspect|available|approved|pass|fail|yes|no)\b", text):
        return "diamond"
    if re.search(r"\b(start|end|finish|complete|customer|user|client|entry|output|final)\b", text):
        return "rectangle" if requested_flowchart else "circle"
    if requested_flowchart:
        return "rectangle"
    if re.search(r"\b(service|api|database|server|platform|gateway|queue|storage|cloud|system|module)\b", text):
        return "architecture"
    return "rectangle"


def should_drop_model_node(label: str, description: str, prompt: str) -> bool:
    text = f"{label} {description}".lower()
    prompt_text = prompt.lower()
    media_domain = bool(re.search(r"\b(photo|photography|camera|media|image processing|graphic design|video)\b", prompt_text))
    if not media_domain and re.search(r"\b(image|photo|picture)\s+(capture|edit|editing|upload|review|approval|storage|retrieval|sharing|analytics|improvement|success|marketing)\b", text):
        return True

    physical_process = bool(re.search(r"\b(bake|baking|cook|cooking|recipe|cake|chocolate|bread|food|manufactur|production|assembly|factory|plant|product|bulb|lamp)\b", prompt_text))
    manufacturing_domain = prompt_domain(prompt) == "manufacturing"
    business_requested = bool(re.search(r"\b(business|customer|delivery|shipping|sales|marketing|support|ecommerce|store|shop)\b", prompt_text))
    unrelated_business_terms = (
        r"\b(customer|delivery|shipping|sales|marketing|support|analytics|payment|order)\b"
        if manufacturing_domain
        else r"\b(customer|delivery|shipping|sales|marketing|support|analytics|supplier|inventory|payment|order)\b"
    )
    if physical_process and not business_requested and re.search(unrelated_business_terms, text):
        return True
    software_requested = bool(re.search(r"\b(software|app|application|api|database|cloud|server|microservice|platform|code|saas|web)\b", prompt_text))
    if physical_process and not software_requested and re.search(
        r"\b(auth|token|permission|rate limit|schema|payload|api|gateway|database|cache|queue|worker|server|endpoint|session|deployment|observability|audit log)\b",
        text,
    ):
        return True

    return False


def prompt_domain(prompt: str) -> str:
    text = prompt.lower()
    if re.search(r"\b(bake|baking|cake|chocolate|recipe|cook|cooking|bread|food)\b", text):
        return "baking"
    if re.search(r"\b(manufactur|production|assembly|factory|plant|product|bulb|lamp|material|quality control|packaging)\b", text):
        return "manufacturing"
    if re.search(r"\b(flowers?|florists?|bouquets?)\b", text):
        return "flower"
    if re.search(r"\b(ecommerce|e-commerce|shop|store|retail|order|checkout|cart)\b", text):
        return "ecommerce"
    if re.search(r"\b(api|database|cloud|server|microservice|system|platform|architecture)\b", text):
        return "system"
    return "general"


def detect_structure_mode(prompt: str) -> str:
    text = prompt.lower()
    if any(w in text for w in ["serpentine", "snake", "zigzag", "s-curve", "s-shape"]):
        return "serpentine"
    return "hierarchy"



def build_layout_hint(prompt: str) -> str:
    structure_mode = detect_structure_mode(prompt)
    if structure_mode == "serpentine":
        return "Layout: SERPENTINE - a single sequential flow of steps (1 -> 2 -> 3 -> 4) with no branches. Every node connects only to the next node in sequence."
    return "Layout: TREE/HIERARCHY — root → major headings → sub-headings → details. Parent-to-child edges only."


def requested_complexity(prompt: str) -> str:
    text = prompt.lower()
    if re.search(r"\b(simple|small|basic|short|few|brief|summary|summarize|reduce|simplify|less information|compact)\b", text):
        return "small"
    if re.search(r"\b(overview|normal|standard|explain|balanced)\b", text) and not re.search(
        r"\b(complete|full|detailed|detail|details|in detail|indetail|in-depth|deep|more information|more nodes|maximum|large|expanded|add more|end-to-end|entire|everything|comprehensive|proper|accurate|effective|cover|covered)\b",
        text,
    ):
        return "normal"
    return "complete"


def minimum_flow_steps(prompt: str, token_budget: int | None = None) -> int:
    complexity = requested_complexity(prompt)
    if complexity == "small":
        return 8
    if token_budget is not None and token_budget <= 2000:
        return 10 if complexity == "normal" else 14
    if token_budget is not None and token_budget <= 3000:
        return 12 if complexity == "normal" else 16
    if token_budget is not None and token_budget <= 5000:
        return 14 if complexity == "normal" else 18
    if complexity == "normal":
        return 14
    return 20


def prompt_keywords(prompt: str) -> set[str]:
    stopwords = {
        "create", "generate", "make", "build", "design", "show", "give", "need", "want",
        "diagram", "flow", "flowchart", "architecture", "process", "workflow", "complete",
        "detailed", "detail", "details", "everything", "proper", "effective", "good",
        "with", "for", "from", "this", "that", "and", "the", "about", "related", "using",
        "user", "can", "should", "must", "all", "more", "nodes", "information",
        "horizontal", "vertical", "left-to-right", "top-to-bottom", "landscape", "portrait",
        "tree", "treemap", "tree-map", "mindmap", "mind-map", "serpentine", "snake",
        "zigzag", "way", "style", "structure", "layout",
    }
    words = {
        word.lower()
        for word in re.findall(r"[a-zA-Z][a-zA-Z0-9-]{2,}", prompt)
        if word.lower() not in stopwords
    }
    return words


def label_terms(label: str) -> set[str]:
    ignored = {
        "step", "steps", "phase", "stage", "process", "flow", "topic", "topics",
        "section", "sections", "detail", "details", "overview",
    }
    return {
        word
        for word in re.findall(r"[a-zA-Z][a-zA-Z0-9-]{2,}", label.lower())
        if word not in ignored
    }


def find_redundant_node(label: str, existing_nodes: list[dict[str, Any]]) -> dict[str, Any] | None:
    terms = label_terms(label)
    if not terms:
        return None

    for node in existing_nodes:
        if node.get("data", {}).get("isTitle"):
            continue
        existing_label = str(node.get("data", {}).get("label") or "")
        existing_terms = label_terms(existing_label)
        if not existing_terms:
            continue
        if terms == existing_terms:
            return node
        smaller, larger = (terms, existing_terms) if len(terms) <= len(existing_terms) else (existing_terms, terms)
        if len(smaller) >= 2 and smaller.issubset(larger):
            return node
    return None


def is_generic_filler_node(label: str, description: str, prompt: str) -> bool:
    label_text = label.strip().lower()
    combined = f"{label} {description}".lower()
    prompt_terms = prompt_keywords(prompt)
    if looks_like_placeholder_label(label, description):
        return True
    generic_labels = {
        "overview", "planning", "execution", "implementation", "process", "workflow",
        "metrics", "risks", "inputs", "outputs", "resources", "tools", "systems",
        "review", "analysis", "monitoring", "evaluation", "improvement", "strategy",
    }
    if label_text in generic_labels:
        matched = {term for term in prompt_terms if re.search(rf"\b{re.escape(term)}", combined)}
        return len(matched) == 0
    return False


def diagram_quality_score(nodes: list[dict[str, Any]], prompt: str) -> tuple[bool, str]:
    token_budget = ai_token_budget(get_active_config())
    flow_nodes = [node for node in nodes if not node.get("data", {}).get("isTitle")]
    structure_mode = detect_structure_mode(prompt)
    keywords = prompt_keywords(prompt)
    prompt_domain_name = prompt_domain(prompt)
    complexity = requested_complexity(prompt)

    if complexity == "small":
        minimum_nodes = 8
    elif complexity == "normal":
        minimum_nodes = 12
    else:
        minimum_nodes = 16

    if len(flow_nodes) < minimum_nodes:
        return False, f"too few nodes: got {len(flow_nodes)}, need at least {minimum_nodes}"

    if structure_mode in {"hierarchy", "mindmap", "architecture"}:
        hierarchical_nodes = [node for node in flow_nodes if "." in str(node.get("id") or "")]
        if len(hierarchical_nodes) < max(3, len(flow_nodes) // 5):
            return False, "diagram is not a proper heading/subheading hierarchy (use ids like 1, 1.1, 1.1.1)"

    # Check that labels exist and aren't empty
    labels_text = " ".join(
        str(node.get('data', {}).get('label', '')).strip() 
        for node in flow_nodes
    ).lower()

    placeholder_nodes = [
        node for node in flow_nodes
        if looks_like_placeholder_label(
            str(node.get("data", {}).get("label", "")),
            str(node.get("data", {}).get("description", "")),
        )
    ]
    if placeholder_nodes:
        return False, "diagram contains placeholder labels instead of topic-specific concepts"

    if len(labels_text) < 10:
        return False, "labels are too short"

    # Keywords check: allow paraphrases and accept substantive diagrams
    if keywords:
        matched_keywords = {word for word in keywords if re.search(rf"\b{re.escape(word)}", labels_text)}
        # If no keywords match, only fail when the diagram is very small.
        # This handles cases where the model paraphrases the prompt (e.g., "workflow").
        if not matched_keywords and len(flow_nodes) < 15:
            return False, "diagram is too small and doesn't mention the topic"

    if prompt_domain_name in {"flower", "baking", "manufacturing"}:
        generic_software = re.search(
            r"\b(auth|token|schema|payload|api gateway|cache|queue|worker|microservice|kubernetes|docker|serverless)\b",
            labels_text,
        )
        software_prompt = re.search(r"\b(software|app|api|database|cloud|server|platform|code|web|saas)\b", prompt, re.I)
        if generic_software and not software_prompt:
            return False, "unrelated software nodes appeared"

    weak_labels = {
        "overview", "introduction", "planning", "execution", "implementation",
        "process", "workflow", "metrics", "risks", "inputs", "outputs",
        "resources", "tools", "systems", "review", "analysis", "strategy",
        "phase", "step", "details", "topic",
    }
    generic_count = 0
    for node in flow_nodes:
        label = str(node.get("data", {}).get("label") or "").strip().lower()
        description = str(node.get("data", {}).get("description") or "").strip().lower()
        if label in weak_labels and not any(word in description for word in keywords):
            generic_count += 1
    if generic_count > max(2, len(flow_nodes) // 8):
        return False, "too many generic filler nodes"

    return True, "ok"


def normalize_diagram(raw: dict[str, Any], prompt: str) -> dict[str, Any]:
    requested_flowchart = bool(
        re.search(r"\b(flowchart|workflow|process|procedure|manufactur|production|assembly|inspection|quality|decision)\b", prompt, re.I)
    )
    structure_mode = detect_structure_mode(prompt)
    is_serpentine = structure_mode == "serpentine"
    is_flowchart = structure_mode == "flowchart"
    title = make_architecture_title(prompt)
    raw_nodes = raw.get("nodes") if isinstance(raw.get("nodes"), list) else []
    raw_edges = raw.get("edges") if isinstance(raw.get("edges"), list) else []
    id_map: dict[str, str] = {}
    used_ids: set[str] = set()

    nodes: list[dict[str, Any]] = [
        {
            "id": "title",
            "type": "textNode",
            "data": {
                "label": title,
                "description": "",
                "color": "slate",
                "isTitle": True,
            },
        }
    ]
    for index, node in enumerate(raw_nodes):
        if not isinstance(node, dict):
            continue
        original_id = str(node.get("id") or index + 1)
        node_id = re.sub(r"\s+", "-", original_id)
        if node_id == "title":
            node_id = f"step-{index + 1}"
        if not node_id or node_id in used_ids:
            node_id = f"{node_id or 'node'}-{index + 1}"
        used_ids.add(node_id)
        id_map[original_id] = node_id

        data = node.get("data") if isinstance(node.get("data"), dict) else {}
        label = re.sub(r"\s+", " ", str(data.get("label") or node.get("label") or f"Step {index + 1}")).strip()[:48]
        description = re.sub(r"\s+", " ", str(data.get("description") or node.get("description") or "")).strip()[:150]
        if should_drop_model_node(label, description, prompt):
            continue
        if is_generic_filler_node(label, description, prompt):
            continue
        redundant_node = find_redundant_node(label, nodes)
        if redundant_node:
            id_map[original_id] = redundant_node["id"]
            continue
        node_type = node.get("type") if node.get("type") in ALLOWED_NODE_TYPES else infer_node_type(label, description, requested_flowchart)

        nodes.append(
            {
                "id": node_id,
                "type": node_type,
                "data": {**data, "label": label, "description": description or label},
            }
        )

    def node_rank(node: dict[str, Any], index: int) -> tuple[int, int]:
        text = f"{node.get('data', {}).get('label', '')} {node.get('data', {}).get('description', '')}".lower()
        if node.get("id") == "1" or re.search(r"\b(root|main topic|overview)\b", text):
            return (0, index)
        if re.search(r"\b(idea|concept|start|entry|initial)\b", text):
            return (1, index)
        if re.search(r"\b(success|outcome|complete|completed|finish|served|serve|final product|delivered|closed|end)\b", text):
            return (3, index)
        return (2, index)

    def hierarchy_sort_key(node: dict[str, Any]) -> tuple:
        node_id = str(node.get("id") or "")
        parts: list[tuple[int, int | str]] = []
        for part in node_id.split("."):
            parts.append((0, int(part)) if part.isdigit() else (1, part))
        return tuple(parts)

    title_node = nodes[0]
    if is_serpentine:
        def serpentine_rank(item: tuple[int, dict[str, Any]]) -> tuple[int, int]:
            index, node = item
            node_id = str(node.get("id") or "")
            return (int(node_id), index) if node_id.isdigit() else (10_000 + index, index)

        flow_nodes = sorted(enumerate(nodes[1:]), key=serpentine_rank)
    elif any(str(node.get("id") or "").startswith("1.") for node in nodes[1:]):
        flow_nodes = sorted(enumerate(nodes[1:]), key=lambda item: hierarchy_sort_key(item[1]))
    else:
        flow_nodes = sorted(enumerate(nodes[1:]), key=lambda item: node_rank(item[1], item[0]))
    nodes = [title_node, *[node for _, node in flow_nodes]]

    if not is_serpentine:
        primary_hierarchy_count = sum(
            1 for node in nodes[1:] if str(node.get("id") or "").startswith("1.")
        )
        if primary_hierarchy_count >= 4 and any(node.get("id") == "1" for node in nodes[1:]):
            primary_nodes = [
                title_node,
                *[
                    node
                    for node in nodes[1:]
                    if str(node.get("id") or "") == "1" or str(node.get("id") or "").startswith("1.")
                ],
            ]
            if len(primary_nodes) >= 13:
                nodes = primary_nodes

    node_ids = {node["id"] for node in nodes}
    edge_keys: set[str] = set()
    node_order = {node["id"]: index for index, node in enumerate(nodes)}
    edges: list[dict[str, Any]] = []

    for index, edge in enumerate(raw_edges):
        if not isinstance(edge, dict):
            continue
        source = id_map.get(str(edge.get("source")), str(edge.get("source") or ""))
        target = id_map.get(str(edge.get("target")), str(edge.get("target") or ""))
        if source not in node_ids or target not in node_ids or source == target:
            continue

        source_index = next((i for i, node in enumerate(nodes) if node["id"] == source), 0)
        target_index = next((i for i, node in enumerate(nodes) if node["id"] == target), 0)
        label = " ".join(re.sub(r"\s+", " ", str(edge.get("label") or "")).strip().split(" ")[:3])[:24]
        is_backward_control_flow = bool(re.search(r"\b(retry|rework|return|repeat|again|loop)\b", label, re.I))
        if source_index > target_index and not is_backward_control_flow:
            source, target = target, source

        key = f"{source}->{target}"
        if key in edge_keys:
            duplicate_label = " ".join(re.sub(r"\s+", " ", str(edge.get("label") or "")).strip().split(" ")[:3])[:24]
            if duplicate_label and duplicate_label.lower() not in {"optional", "next", "flow", "process", "step"}:
                existing = next((item for item in edges if item["source"] == source and item["target"] == target), None)
                if existing and not existing.get("label"):
                    existing["label"] = duplicate_label
            continue
        edge_keys.add(key)

        if label.lower() in {"optional", "next", "flow", "process", "step", "approved", "valid"}:
            label = ""
        next_edge = {"id": str(edge.get("id") or f"e-{source}-{target}-{index + 1}"), "source": source, "target": target}
        if label:
            next_edge["label"] = label
        edges.append(next_edge)

    clean_edges: list[dict[str, Any]] = []
    clean_keys: set[str] = set()

    def add_clean_edge(source: str, target: str, label: str = "", edge_id: str | None = None) -> None:
        if source not in node_ids or target not in node_ids or source == target:
            return
        key = f"{source}->{target}"
        if key in clean_keys:
            if label:
                existing = next((edge for edge in clean_edges if edge["source"] == source and edge["target"] == target), None)
                if existing and not existing.get("label"):
                    existing["label"] = label
            return
        clean_keys.add(key)
        next_edge = {"id": edge_id or f"e-{source}-{target}", "source": source, "target": target}
        if label:
            next_edge["label"] = label
        clean_edges.append(next_edge)

    meaningful_branch_labels = re.compile(r"\b(yes|no|rejected|pass|fail|retry|rework|return|exception|alternate|invalid)\b", re.I)
    has_hierarchical_ids = sum(1 for node in nodes[1:] if "." in node["id"]) >= 4

    if has_hierarchical_ids:
        for node in nodes[1:]:
            node_id = node["id"]
            if node_id == "1":
                continue
            parent_id = node_id.rsplit(".", 1)[0] if "." in node_id else "1"
            if parent_id in node_ids:
                add_clean_edge(parent_id, node_id, edge_id=f"hier-{parent_id}-{node_id}")
    elif is_serpentine or is_flowchart:
        ordered_flow_ids = [node["id"] for node in nodes[1:]]
        for index in range(len(ordered_flow_ids) - 1):
            add_clean_edge(
                ordered_flow_ids[index],
                ordered_flow_ids[index + 1],
                edge_id=f"{'serpentine' if is_serpentine else 'flow'}-{ordered_flow_ids[index]}-{ordered_flow_ids[index + 1]}",
            )

    for edge in edges:
        source = edge["source"]
        target = edge["target"]
        source_index = node_order.get(source, 0)
        target_index = node_order.get(target, 0)
        distance = abs(target_index - source_index)
        label = str(edge.get("label") or "")
        is_meaningful_labeled_branch = bool(label and meaningful_branch_labels.search(label))
        is_short_retry = target_index < source_index and distance <= 3 and is_meaningful_labeled_branch

        if is_serpentine or is_flowchart or has_hierarchical_ids:
            continue
        if target_index > source_index or is_short_retry:
            add_clean_edge(source, target, label=label, edge_id=edge.get("id"))

    root_id = "1" if "1" in node_ids else (nodes[1]["id"] if len(nodes) > 1 else "")
    incoming_targets = {edge["target"] for edge in clean_edges}
    if not is_serpentine and not is_flowchart and not has_hierarchical_ids:
        unconnected_nodes = [
            node["id"]
            for node in nodes[1:]
            if node["id"] != root_id and node["id"] not in incoming_targets
        ]
        # If the model gives useful content with simple numeric IDs instead of
        # parent.child IDs, preserve the AI nodes but organize them into a clean
        # readable hierarchy. This avoids root-to-every-node clutter.
        if len(nodes) >= 14 and len(unconnected_nodes) >= max(4, len(nodes) // 4):
            clean_edges = []
            clean_keys = set()
            candidate_ids = [node["id"] for node in nodes[1:] if node["id"] != root_id]
            heading_count = min(9, max(4, (len(candidate_ids) + 5) // 6))
            headings = candidate_ids[:heading_count]
            details = candidate_ids[heading_count:]
            for heading_id in headings:
                add_clean_edge(root_id, heading_id, edge_id=f"group-{root_id}-{heading_id}")
            for index, detail_id in enumerate(details):
                parent_id = headings[index % len(headings)] if headings else root_id
                add_clean_edge(parent_id, detail_id, edge_id=f"group-{parent_id}-{detail_id}")
        else:
            for node_id in unconnected_nodes:
                add_clean_edge(root_id, node_id, edge_id=f"root-{root_id}-{node_id}")

    edges = clean_edges

    if not is_serpentine and not is_flowchart and has_hierarchical_ids and root_id:
        outgoing_by_source: dict[str, list[str]] = {}
        for edge in edges:
            outgoing_by_source.setdefault(edge["source"], []).append(edge["target"])
        reachable = {root_id}
        queue = [root_id]
        while queue:
            current = queue.pop(0)
            for target in outgoing_by_source.get(current, []):
                if target not in reachable:
                    reachable.add(target)
                    queue.append(target)
        pruned_nodes = [nodes[0], *[node for node in nodes[1:] if node["id"] in reachable]]
        if len(pruned_nodes) >= 13:
            nodes = pruned_nodes
            node_ids = {node["id"] for node in nodes}
            edges = [edge for edge in edges if edge["source"] in node_ids and edge["target"] in node_ids]

    return {"nodes": nodes, "edges": edges}


def fallback_expansion_steps(prompt: str, subject: str) -> list[tuple[str, str, str]]:
    domain = prompt_domain(prompt)
    subject_label = compact_subject_label(subject)
    if domain == "flower":
        return [
            ("Customer Segments", "Define weddings events subscriptions and walk-in buyers", "rectangle"),
            ("Competitor Scan", "Compare local florists prices and services", "rectangle"),
            ("Value Proposition", "Define freshness customization and delivery promise", "rectangle"),
            ("Location Choice", "Select shop area based on demand", "rectangle"),
            ("License Checklist", "Prepare tax trade and local permits", "rectangle"),
            ("Budget Forecast", "Estimate rent stock staff and marketing costs", "rectangle"),
            ("Revenue Streams", "Plan bouquets events subscriptions and online orders", "rectangle"),
            ("Supplier Contract", "Agree pricing delivery schedule and quality terms", "rectangle"),
            ("Backup Supplier", "Keep alternate vendors for shortage periods", "rectangle"),
            ("Freshness Check", "Inspect stems color fragrance and damage", "diamond"),
            ("Waste Control", "Track spoiled stock and reduce loss", "rectangle"),
            ("Hydration Process", "Trim stems and place in clean water", "rectangle"),
            ("Occasion Templates", "Create designs for birthdays weddings funerals", "rectangle"),
            ("Custom Design", "Capture colors budget message and preferences", "rectangle"),
            ("Price Estimate", "Calculate flowers labor packaging and delivery", "rectangle"),
            ("Order Confirm", "Confirm design price date and address", "rectangle"),
            ("Schedule Slot", "Reserve preparation and delivery time window", "rectangle"),
            ("Material Pick", "Select flowers fillers ribbon and wrapping", "rectangle"),
            ("Stem Preparation", "Clean trim hydrate and condition flowers", "rectangle"),
            ("Arrangement Build", "Assemble bouquet according to design", "rectangle"),
            ("Photo Approval", "Share preview for customer confirmation", "diamond"),
            ("Rework Design", "Adjust arrangement if customer rejects preview", "rectangle"),
            ("Care Card", "Add handling and freshness instructions", "rectangle"),
            ("Delivery Route", "Plan courier route and handling method", "rectangle"),
            ("Recipient Contact", "Confirm recipient availability and location", "rectangle"),
            ("Delivery Issue", "Handle address absence or damage problem", "diamond"),
            ("Replacement Flow", "Prepare replacement or refund when required", "rectangle"),
            ("Feedback Collect", "Collect rating comments and improvement notes", "rectangle"),
            ("Loyalty Program", "Offer repeat purchase discounts and reminders", "rectangle"),
            ("Demand Forecast", "Predict seasonal demand and festival spikes", "rectangle"),
            ("KPI Tracking", "Monitor sales waste margin and delivery success", "rectangle"),
            ("Staff Training", "Train design care sales and service skills", "rectangle"),
            ("Future Expansion", "Plan events corporate contracts and subscriptions", "rectangle"),
        ]
    if domain == "ecommerce":
        return [
            ("Traffic Source", "Track ads search social and direct visits", "rectangle"),
            ("Landing Page", "Present offer categories and trust signals", "rectangle"),
            ("Search Query", "Capture keywords filters and customer intent", "rectangle"),
            ("Recommendation", "Suggest related products and alternatives", "rectangle"),
            ("Wishlist Save", "Allow customer to save later items", "rectangle"),
            ("Promo Apply", "Validate coupons gift cards and discounts", "rectangle"),
            ("Fraud Screen", "Check suspicious payment or address patterns", "diamond"),
            ("Payment Failure", "Show retry and alternate payment options", "rectangle"),
            ("Invoice Generate", "Create tax invoice and payment receipt", "rectangle"),
            ("Warehouse Assign", "Choose fulfillment location with stock", "rectangle"),
            ("Pick Verify", "Scan item SKU and quantity accuracy", "diamond"),
            ("Pack Quality", "Check packaging safety and label accuracy", "rectangle"),
            ("Courier Handoff", "Transfer shipment to logistics partner", "rectangle"),
            ("Tracking Notify", "Send tracking updates to customer", "rectangle"),
            ("Delivery Exception", "Handle failed delivery or return attempt", "diamond"),
            ("Return Request", "Capture reason photos and eligibility", "rectangle"),
            ("Refund Process", "Issue refund replacement or store credit", "rectangle"),
            ("Review Request", "Ask customer for rating and feedback", "rectangle"),
            ("Conversion Metrics", "Analyze funnel cart and checkout drop-offs", "rectangle"),
            ("Inventory Forecast", "Predict reorder needs and fast movers", "rectangle"),
            ("Support SLA", "Track response time and resolution quality", "rectangle"),
            ("Growth Actions", "Improve catalog pricing campaigns and retention", "rectangle"),
        ]
    if domain == "system":
        return [
            ("Client UI", "Render screens and capture user actions", "architecture"),
            ("Session Store", "Maintain active user session state", "architecture"),
            ("Permission Policy", "Apply role based access rules", "diamond"),
            ("Request Trace", "Attach correlation id for debugging", "architecture"),
            ("Command Handler", "Map request to business command", "architecture"),
            ("Validation Error", "Return clear field-level validation messages", "architecture"),
            ("Domain Events", "Emit important state change events", "architecture"),
            ("Read Model", "Prepare optimized query response shape", "architecture"),
            ("Object Storage", "Store files images or large artifacts", "architecture"),
            ("Notification Job", "Send email push or webhook updates", "architecture"),
            ("Retry Policy", "Retry transient integration failures safely", "architecture"),
            ("Dead Letter", "Store failed async messages for review", "architecture"),
            ("Secrets Config", "Load keys from secure environment", "architecture"),
            ("Security Boundary", "Separate public private and data zones", "architecture"),
            ("Health Check", "Expose readiness and liveness endpoints", "architecture"),
            ("Alert Rules", "Notify team on errors latency or failures", "architecture"),
            ("Deployment Flow", "Build test deploy and rollback releases", "architecture"),
            ("Backup Plan", "Protect critical data and recovery path", "architecture"),
            ("Scale Strategy", "Scale services workers and database capacity", "architecture"),
            ("User Result", "Deliver final visible result to user", "circle"),
        ]
    if domain == "baking":
        return [
            ("Ingredient Quality", "Check freshness expiry and correct type", "diamond"),
            ("Pan Size", "Match batter quantity to pan size", "rectangle"),
            ("Oven Rack", "Place rack at correct middle position", "rectangle"),
            ("Dry Bowl", "Keep dry ingredients lump free", "rectangle"),
            ("Wet Bowl", "Combine liquids without overmixing", "rectangle"),
            ("Mix Timing", "Stop mixing when batter just combines", "rectangle"),
            ("Air Remove", "Tap pan gently to release bubbles", "rectangle"),
            ("Bake Rotate", "Rotate pan if oven heat is uneven", "rectangle"),
            ("Temperature Check", "Confirm internal temperature when needed", "diamond"),
            ("Crumb Coat", "Apply thin frosting layer before final coat", "rectangle"),
            ("Chill Cake", "Chill cake to set frosting cleanly", "rectangle"),
            ("Slice Clean", "Use warm knife for neat serving slices", "rectangle"),
            ("Storage Method", "Store cake based on frosting type", "rectangle"),
            ("Serving Notes", "Record serving size allergens and storage", "rectangle"),
            ("Waste Cleanup", "Clean tools surfaces and leftover materials", "rectangle"),
            ("Recipe Improve", "Note timing texture and flavor adjustments", "rectangle"),
            ("Final Product", "Finished cake ready for serving", "circle"),
        ]
    if domain == "manufacturing":
        return [
            ("Product Requirement", f"Define specifications for {subject.lower()}", "rectangle"),
            ("Design Review", "Confirm dimensions materials voltage and safety needs", "rectangle"),
            ("BOM Prepare", "List glass base filament LED and packaging parts", "rectangle"),
            ("Supplier Select", "Choose approved vendors for raw components", "rectangle"),
            ("Material Procure", "Purchase glass metal electronics and chemicals", "rectangle"),
            ("Incoming Inspect", "Check received materials against quality standards", "diamond"),
            ("Reject Material", "Return defective materials to supplier", "rectangle"),
            ("Inventory Store", "Store accepted materials in controlled bins", "rectangle"),
            ("Production Plan", "Schedule machines workers batches and line capacity", "rectangle"),
            ("Machine Setup", "Prepare forming assembly sealing and test machines", "rectangle"),
            ("Glass Forming", "Shape glass envelope to required bulb profile", "rectangle"),
            ("Glass Annealing", "Heat treat glass to reduce internal stress", "rectangle"),
            ("Stem Assembly", "Prepare stem wires support and mount structure", "rectangle"),
            ("Filament Mount", "Attach filament or LED module accurately", "rectangle"),
            ("Gas Filling", "Fill inert gas or create vacuum chamber", "rectangle"),
            ("Seal Bulb", "Seal glass envelope without leakage", "rectangle"),
            ("Base Attach", "Attach metal cap and electrical contacts", "rectangle"),
            ("Solder Contacts", "Connect lead wires to base contacts", "rectangle"),
            ("Electrical Test", "Test continuity wattage current and voltage", "diamond"),
            ("Burn In Test", "Run sample bulbs for early failure detection", "rectangle"),
            ("Light Output", "Measure brightness color and uniformity", "rectangle"),
            ("Heat Check", "Verify operating temperature stays within limits", "diamond"),
            ("Safety Inspect", "Check insulation leakage and physical defects", "diamond"),
            ("Rework Unit", "Repair or remove failed bulbs from line", "rectangle"),
            ("Batch Approval", "Approve batch after quality test results", "diamond"),
            ("Print Marking", "Print brand wattage voltage and certification", "rectangle"),
            ("Protective Pack", "Add separators sleeves and shock protection", "rectangle"),
            ("Label Package", "Apply barcode batch number and compliance label", "rectangle"),
            ("Final Audit", "Audit samples before warehouse transfer", "diamond"),
            ("Warehouse Store", "Store packed bulbs by batch and SKU", "rectangle"),
            ("Dispatch Order", "Ship finished bulbs to distributors or customers", "circle"),
        ]
    return [
        (f"{subject_label} Concepts", f"Explain main ideas behind {subject}", "rectangle"),
        (f"{subject_label} Definitions", f"Clarify important {subject.lower()} terms", "rectangle"),
        (f"{subject_label} Components", f"Break {subject.lower()} into building blocks", "rectangle"),
        (f"{subject_label} Stakeholders", f"Identify people and teams for {subject.lower()}", "rectangle"),
        (f"{subject_label} Inputs", f"List {subject.lower()} data resources and constraints", "rectangle"),
        (f"{subject_label} Stages", f"Organize {subject.lower()} into logical phases", "rectangle"),
        (f"{subject_label} Dependencies", f"Show what {subject.lower()} depends on", "rectangle"),
        (f"{subject_label} Decisions", f"Highlight {subject.lower()} checks and alternatives", "diamond"),
        (f"{subject_label} Outputs", f"List {subject.lower()} deliverables and results", "rectangle"),
        (f"{subject_label} Use Cases", f"Show practical {subject.lower()} applications", "rectangle"),
        (f"{subject_label} Examples", f"Add concrete {subject.lower()} examples", "rectangle"),
        (f"{subject_label} Implementation", f"Explain how {subject.lower()} can be applied", "rectangle"),
        (f"{subject_label} Practices", f"List recommended {subject.lower()} methods", "rectangle"),
        (f"{subject_label} Risks", f"Identify {subject.lower()} limitations and concerns", "rectangle"),
        (f"{subject_label} Security", f"Mention {subject.lower()} safety and controls", "rectangle"),
        (f"{subject_label} KPIs", f"Define {subject.lower()} success measurements", "rectangle"),
        (f"{subject_label} Optimization", f"Show ways to improve {subject.lower()}", "rectangle"),
        (f"{subject_label} Future", f"Describe {subject.lower()} expansion and trends", "rectangle"),
        (f"{subject_label} Complete", f"Complete knowledge map for {subject.lower()}", "circle"),
    ]


def compact_subject_label(subject: str) -> str:
    words = [
        word
        for word in re.sub(r"[^a-zA-Z0-9\s-]", " ", subject).split()
        if word.lower() not in {"complete", "detailed", "guide", "process", "architecture", "app", "system"}
    ]
    if not words:
        return "Topic"
    return " ".join(words[:3]).title()


def create_fallback_architecture(prompt: str) -> dict[str, Any]:
    is_baking = bool(re.search(r"\b(bake|baking|cake|chocolate|recipe|cook|cooking|bread|food)\b", prompt, re.I))
    is_manufacturing = prompt_domain(prompt) == "manufacturing"
    is_flower = bool(re.search(r"\b(flowers?|florists?|bouquets?)\b", prompt, re.I))
    is_ecommerce = bool(re.search(r"\b(ecommerce|e-commerce|shop|store|retail|order|checkout|cart)\b", prompt, re.I))
    is_system = not is_manufacturing and bool(re.search(r"\b(api|database|cloud|server|microservice|system|platform|architecture)\b", prompt, re.I))
    subject = make_architecture_title(prompt).replace(" Architecture", "").replace(" Process", "")
    subject_label = compact_subject_label(subject)
    labels = (
        [
            ("Start", "Confirm recipe and serving requirements", "circle"),
            ("Review Recipe", "Confirm quantities tools and bake time", "rectangle"),
            ("Prepare Tools", "Set bowls mixer spatula pan and rack", "rectangle"),
            ("Gather Ingredients", "Collect flour cocoa sugar eggs butter milk", "rectangle"),
            ("Measure Items", "Measure each ingredient accurately before mixing", "rectangle"),
            ("Room Temperature", "Bring eggs butter and milk to temperature", "rectangle"),
            ("Preheat Oven", "Set oven to required baking temperature", "rectangle"),
            ("Prepare Pan", "Grease and line the baking pan", "rectangle"),
            ("Sift Dry Items", "Sift flour cocoa powder and leavening", "rectangle"),
            ("Cream Butter", "Beat butter and sugar until fluffy", "rectangle"),
            ("Add Eggs", "Add eggs and vanilla gradually", "rectangle"),
            ("Add Dry Mix", "Add dry ingredients in portions", "rectangle"),
            ("Add Milk", "Alternate milk with dry ingredients", "rectangle"),
            ("Combine Batter", "Fold until batter is smooth and even", "rectangle"),
            ("Scrape Bowl", "Scrape sides to remove unmixed pockets", "rectangle"),
            ("Pour Batter", "Transfer batter evenly into pan", "rectangle"),
            ("Level Batter", "Smooth top for even baking", "rectangle"),
            ("Bake Cake", "Bake until center is properly set", "rectangle"),
            ("Doneness Check", "Test center with toothpick or skewer", "diamond"),
            ("Bake Longer", "Return cake briefly if center is wet", "rectangle"),
            ("Cool In Pan", "Let cake rest briefly in pan", "rectangle"),
            ("Demold Cake", "Remove cake and transfer to rack", "rectangle"),
            ("Cool Fully", "Cool completely before frosting", "rectangle"),
            ("Prepare Frosting", "Make frosting or ganache topping", "rectangle"),
            ("Decorate Cake", "Apply frosting and final toppings", "rectangle"),
            ("Final Check", "Inspect texture appearance and taste", "diamond"),
            ("Serve Cake", "Slice and serve finished cake", "circle"),
        ]
        if is_baking
        else
        [
            ("Start", "Confirm product specification and production target", "circle"),
            ("Requirement Review", "Review product safety function and quality needs", "rectangle"),
            ("Product Design", "Finalize dimensions materials and electrical rating", "rectangle"),
            ("BOM Create", "Define all raw materials and components", "rectangle"),
            ("Supplier Planning", "Select vendors for glass metals and electronics", "rectangle"),
            ("Material Purchase", "Procure components according to production plan", "rectangle"),
            ("Incoming Quality", "Inspect materials before factory acceptance", "diamond"),
            ("Material Storage", "Store accepted materials by batch and type", "rectangle"),
            ("Line Planning", "Plan production batch line and workers", "rectangle"),
            ("Machine Setup", "Configure forming assembly and test equipment", "rectangle"),
            ("Component Prep", "Prepare glass base wires and internal parts", "rectangle"),
            ("Core Assembly", "Assemble internal bulb lighting structure", "rectangle"),
            ("Envelope Process", "Form seal and prepare bulb enclosure", "rectangle"),
            ("Base Assembly", "Attach cap contacts and electrical terminals", "rectangle"),
            ("Electrical Check", "Verify continuity wattage and safe operation", "diamond"),
            ("Functional Test", "Confirm light output and operating stability", "diamond"),
            ("Defect Rework", "Repair reject or isolate failed units", "rectangle"),
            ("Batch Approval", "Approve completed batch after test results", "diamond"),
            ("Marking Label", "Print rating brand barcode and batch details", "rectangle"),
            ("Packaging", "Pack bulbs safely for handling and transport", "rectangle"),
            ("Warehouse", "Store finished goods by SKU and batch", "rectangle"),
            ("Dispatch", "Deliver approved products to distribution", "circle"),
        ]
        if is_manufacturing
        else
        [
            ("Idea", "Initial flower business concept", "circle"),
            ("Market Research", "Validate demand and customer segments", "rectangle"),
            ("Business Plan", "Define pricing operations and strategy", "rectangle"),
            ("Legal Setup", "Register business and obtain licenses", "rectangle"),
            ("Funding Setup", "Secure startup capital and budget", "rectangle"),
            ("Supplier Select", "Choose reliable flower and packaging suppliers", "rectangle"),
            ("Flower Procure", "Purchase fresh flowers from suppliers", "rectangle"),
            ("Cold Storage", "Store flowers under controlled temperature", "rectangle"),
            ("Inventory Track", "Track stem counts and freshness", "rectangle"),
            ("Storefront Setup", "Prepare shop website or marketplace", "rectangle"),
            ("Catalog Pricing", "Publish bouquets prices and options", "rectangle"),
            ("Marketing Launch", "Run campaigns across customer channels", "rectangle"),
            ("Customer Inquiry", "Receive order request and preferences", "circle"),
            ("Design Bouquet", "Select arrangement style and flowers", "rectangle"),
            ("Order Capture", "Record occasion address and delivery time", "rectangle"),
            ("Payment Request", "Collect payment from customer", "rectangle"),
            ("Payment Approved", "Confirm authorization or retry payment", "diamond"),
            ("Stock Reserve", "Reserve flowers and packaging materials", "rectangle"),
            ("Arrangement Prep", "Trim hydrate and arrange flowers", "rectangle"),
            ("Quality Inspect", "Check freshness design and order accuracy", "diamond"),
            ("Package Order", "Wrap bouquet and attach message card", "rectangle"),
            ("Dispatch Courier", "Assign courier and schedule dispatch", "rectangle"),
            ("Track Delivery", "Monitor courier route and status", "rectangle"),
            ("Delivery Confirm", "Confirm recipient received bouquet", "circle"),
            ("Support Returns", "Handle complaints refunds or replacements", "rectangle"),
            ("Sales Analytics", "Review sales demand and customer behavior", "rectangle"),
            ("Improve Ops", "Optimize sourcing pricing and fulfillment", "rectangle"),
            ("Business Success", "Achieve sustainable growth and retention", "circle"),
        ]
        if is_flower
        else
        [
            ("Customer Entry", "Customer opens store or product page", "circle"),
            ("Browse Catalog", "Display searchable products and categories", "rectangle"),
            ("Search Filter", "Filter products by category price and need", "rectangle"),
            ("Product Detail", "Show price stock images and variants", "rectangle"),
            ("Availability Check", "Confirm selected item is currently sellable", "diamond"),
            ("Add To Cart", "Customer adds selected item to cart", "rectangle"),
            ("Cart Review", "Validate quantities discounts and totals", "rectangle"),
            ("Account Check", "Sign in or continue as guest", "diamond"),
            ("Address Capture", "Collect shipping and contact details", "rectangle"),
            ("Inventory Reserve", "Reserve stock before payment attempt", "rectangle"),
            ("Shipping Quote", "Calculate delivery options and cost", "rectangle"),
            ("Tax Discount", "Apply tax coupons and promotional rules", "rectangle"),
            ("Payment Process", "Authorize card wallet or payment method", "rectangle"),
            ("Payment Approved", "Confirm payment authorization result", "diamond"),
            ("Payment Retry", "Retry failed authorization or choose alternative", "rectangle"),
            ("Order Create", "Create order and invoice records", "rectangle"),
            ("Customer Notify", "Send confirmation email and order summary", "rectangle"),
            ("Fulfillment Pick", "Pick items from warehouse inventory", "rectangle"),
            ("Stock Update", "Deduct reserved inventory from available stock", "rectangle"),
            ("Pack Shipment", "Pack items and generate shipping label", "rectangle"),
            ("Dispatch Order", "Hand package to courier service", "rectangle"),
            ("Track Delivery", "Update delivery status for customer", "rectangle"),
            ("Delivery Confirm", "Confirm order received by customer", "circle"),
            ("Support Returns", "Handle returns refunds and complaints", "rectangle"),
            ("Review Analytics", "Review conversion fulfillment and return metrics", "rectangle"),
            ("Order Complete", "Close order and update analytics", "circle"),
        ]
        if is_ecommerce
        else
        [
            ("Client Request", "Client sends request to entry point", "circle"),
            ("Edge Routing", "Route traffic through gateway or load balancer", "architecture"),
            ("Auth Check", "Validate identity tokens and permissions", "diamond"),
            ("Rate Limit", "Protect service from excessive traffic", "architecture"),
            ("Input Validate", "Check payload format and required fields", "diamond"),
            ("Schema Check", "Validate request contract and version compatibility", "diamond"),
            ("Request Normalize", "Convert input into internal command format", "architecture"),
            ("Config Load", "Load tenant settings flags and limits", "architecture"),
            ("Application Service", "Coordinate the requested business operation", "architecture"),
            ("Domain Logic", "Apply business rules and decisions", "architecture"),
            ("Policy Check", "Evaluate limits approvals and constraints", "diamond"),
            ("Data Access", "Read required records through repository layer", "architecture"),
            ("Database Store", "Persist transactional system state", "architecture"),
            ("Cache Update", "Refresh fast lookup data when needed", "architecture"),
            ("Event Publish", "Publish domain events for async work", "architecture"),
            ("Queue Worker", "Process background tasks and integrations", "architecture"),
            ("External Sync", "Call external systems when required", "architecture"),
            ("Failure Handler", "Handle errors retries and fallbacks", "architecture"),
            ("Audit Log", "Record security and business audit events", "architecture"),
            ("Observability", "Capture logs metrics traces and alerts", "architecture"),
            ("Response Build", "Prepare response payload and status", "rectangle"),
            ("Client Response", "Return completed result to client", "circle"),
        ]
        if is_system
        else [
            ("User Entry", "User submits request to workflow", "circle"),
            ("Define Scope", f"Clarify goal and boundaries for {subject}", "rectangle"),
            ("Identify Actors", "List people systems and responsibilities", "rectangle"),
            ("Gather Inputs", "Collect required data resources and constraints", "rectangle"),
            ("Validate Inputs", "Check completeness accuracy and readiness", "diamond"),
            ("Fix Missing Data", "Resolve incomplete or incorrect inputs", "rectangle"),
            ("Prepare Resources", "Set tools materials access and schedule", "rectangle"),
            ("Plan Sequence", "Arrange activities into executable order", "rectangle"),
            ("Assign Owner", "Identify responsibility for each activity", "rectangle"),
            ("Execute Phase", f"Perform first part of {subject.lower()} work", "rectangle"),
            ("Record Progress", "Capture status decisions and intermediate results", "rectangle"),
            ("Dependency Check", "Confirm next stage is ready", "diamond"),
            ("Resolve Blockers", "Handle waiting risks or exceptions", "rectangle"),
            ("Execute Core", f"Perform main {subject.lower()} work", "rectangle"),
            ("Quality Check", "Inspect result against expected output", "diamond"),
            ("Fix Issues", "Resolve gaps defects or exceptions", "rectangle"),
            ("Approval Check", "Confirm output is ready to deliver", "diamond"),
            ("Finalize Output", "Prepare final result for delivery", "rectangle"),
            ("Share Result", "Send output to user or next team", "rectangle"),
            ("Review Outcome", "Confirm result satisfies the request", "rectangle"),
            ("Archive Record", "Store final notes decisions and evidence", "rectangle"),
            ("Complete", "Workflow reaches completed state", "circle"),
        ]
    )
    labels = list(labels)
    complexity = requested_complexity(prompt)
    minimum_steps = 18 if complexity == "small" else 28 if complexity == "normal" else 36
    labels = labels[:minimum_steps]
    for extra in fallback_expansion_steps(prompt, subject):
        if len(labels) >= minimum_steps:
            break
        if not any(existing[0].lower() == extra[0].lower() for existing in labels):
            labels.append(extra)

    detail_topics = [
        (f"{subject_label} Context", f"Add deeper context directly about {subject.lower()}", "rectangle"),
        (f"{subject_label} Inputs", f"Clarify {subject.lower()} data materials and constraints", "rectangle"),
        (f"{subject_label} Actors", f"Show people teams or systems in {subject.lower()}", "rectangle"),
        (f"{subject_label} Actions", f"Break {subject.lower()} into practical execution steps", "rectangle"),
        (f"{subject_label} Checks", f"Add {subject.lower()} validation quality or approval checkpoint", "diamond"),
        (f"{subject_label} Outputs", f"Show {subject.lower()} result record or deliverable", "rectangle"),
        (f"{subject_label} Exceptions", f"Handle {subject.lower()} failure rework or escalation", "rectangle"),
        (f"{subject_label} Metrics", f"Define {subject.lower()} success measurement and tracking", "rectangle"),
        (f"{subject_label} Risks", f"Identify {subject.lower()} operational business or technical risk", "rectangle"),
        (f"{subject_label} Improvements", f"Show {subject.lower()} optimization learning or future improvement", "rectangle"),
    ]
    generated_index = 1
    while len(labels) < minimum_steps:
        base_label, description, node_type = detail_topics[(generated_index - 1) % len(detail_topics)]
        next_label = f"{base_label} {generated_index}"
        labels.append((next_label, description, node_type))
        generated_index += 1

    is_serpentine = bool(re.search(r"\b(serpentine|snake|zigzag|s[- ]?curve|s shape|s-shaped)\b", prompt, re.I))
    if is_serpentine:
        nodes = [
            {
                "id": str(index + 1),
                "type": node_type,
                "data": {"label": label, "description": description},
            }
            for index, (label, description, node_type) in enumerate(labels)
        ]
        pairs = [(str(index), str(index + 1), "next") for index in range(1, len(labels))]
    else:
        root_label, root_description, root_type = labels[0]
        remaining = labels[1:]
        heading_count = min(8, max(5, (len(remaining) + 4) // 5))
        headings = remaining[:heading_count]
        details = remaining[heading_count:]
        nodes = [
            {
                "id": "1",
                "type": root_type,
                "data": {"label": root_label, "description": root_description},
            }
        ]
        pairs = []

        for heading_index, (label, description, node_type) in enumerate(headings, start=1):
            heading_id = f"1.{heading_index}"
            nodes.append(
                {
                    "id": heading_id,
                    "type": node_type,
                    "data": {"label": label, "description": description},
                }
            )
            pairs.append(("1", heading_id, ""))

        for detail_index, (label, description, node_type) in enumerate(details):
            heading_index = detail_index % max(1, len(headings)) + 1
            child_index = detail_index // max(1, len(headings)) + 1
            detail_id = f"1.{heading_index}.{child_index}"
            nodes.append(
                {
                    "id": detail_id,
                    "type": node_type,
                    "data": {"label": label, "description": description},
                }
            )
            pairs.append((f"1.{heading_index}", detail_id, ""))
    edges = [{"id": f"fallback-{index + 1}", "source": source, "target": target, "label": label} for index, (source, target, label) in enumerate(pairs)]
    if is_baking:
        edges.extend(
            [
                {"id": "fallback-doneness-no", "source": "19", "target": "20", "label": "No"},
                {"id": "fallback-doneness-yes", "source": "19", "target": "21", "label": "Yes"},
                {"id": "fallback-recheck", "source": "20", "target": "19", "label": "Retry"},
                {"id": "fallback-final-pass", "source": "26", "target": "27", "label": "Pass"},
            ]
        )
    return {"nodes": nodes, "edges": edges}


def is_recoverable_provider_failure(error: Exception) -> bool:
    message = str(error).lower()
    recoverable_markers = (
        "urlopen error",
        "timed out",
        "failed to establish",
        "error code: 1010",
        "access denied",
        "forbidden",
        "temporarily unavailable",
        "service unavailable",
        "502",
        "bad gateway",
        "gateway timeout",
        "too many requests",
        "rate limit",
        "tokens per minute",
        "tpm",
        "request too large",
        "please reduce your message size",
    )
    return any(marker in message for marker in recoverable_markers)


def ai_token_budget(config: dict[str, Any]) -> int:
    model = str(config.get("model") or "").lower()
    provider = str(config.get("provider") or "").lower()
    base_url = str(config.get("baseUrl") or "").lower()
    if "integrate.api.nvidia.com" in base_url:
        if any(marker in model for marker in ("3b", "4b", "8b", "mini", "nano")):
            return 5600
        return 6400
    if provider == "groq" and ("8b" in model or "instant" in model):
        return 3200
    if provider == "groq":
        return 4800
    return 6400


def is_low_limit_ai(config: dict[str, Any]) -> bool:
    model = str(config.get("model") or "").lower()
    provider = str(config.get("provider") or "").lower()
    return provider == "groq" and ("8b" in model or "instant" in model)


def diagram_system_prompt(prompt_text: str, layout_hint: str, token_budget: int = 5000) -> str:
    complexity = requested_complexity(prompt_text)
    structure_mode = detect_structure_mode(f"{prompt_text} {layout_hint}")
    low_budget = token_budget <= 2000
    if complexity == "small":
        node_count = "10-15"
    elif complexity == "normal":
        node_count = "15-25"
    else:
        node_count = "20-30"

    universal_rules = f"""You are a universal AI diagram architect. Answer ONLY what the user asked — no unrelated topics, no filler, no invented modules.

User request: {prompt_text}
{layout_hint}

Universal rules:
- First identify the exact subject, audience, and domain from the prompt. Do not guess the topic.
- Extract 5-12 real concepts that belong to the prompt before creating the hierarchy.
- Every node must be directly useful for understanding "{prompt_text}". If a node would not help, omit it.
- CRITICAL NODE LIMITATION: You MUST NOT exceed {node_count} nodes under any circumstances. If the user request is extremely long, detailed, or contains multiple bullet points, you MUST group the details, features, widgets, modules, or screens into higher-level parent concepts to keep the total node count strictly below {node_count}. Exceeding this limit will cause truncation and completely break the output.
- Never use placeholder labels such as "Main Heading 1", "Subtopic 1.1", "Detail 1.1.1", "Section 1", "Step 1", or similar template text.
- Every label must be a real concept, component, role, object, decision, process, or entity from the requested topic.
- The root node label should be the actual topic title, not a generic heading.
- No generic filler (Overview, Planning, Execution, Metrics, Risks, Tools, Strategy) unless made specific to the user's topic.
- No duplicate ideas with different wording. No cross-links, retry loops, or root-to-all shortcuts.
- Labels: 2-6 topic-specific words. Descriptions: 6-14 words with concrete, self-contained information.
- If the topic is technical, prefer real technical elements, services, layers, roles, workflows, or artifacts.
- If the topic is business or domain-specific, prefer actual stakeholders, stages, inputs, outputs, or decision points.
- Make the diagram extremely detailed, rich, and full of nodes, containing strictly between 15 and {node_count.split('-')[-1]} nodes. Do not simplify or summarize the architecture beyond what is necessary to stay under the limit.
- Fill the diagram completely so the user does not need to search elsewhere for the basic structure.
- Return ONLY one valid JSON object. No markdown. No explanation."""

    if structure_mode == "serpentine":
        return f"""{universal_rules}

Structure: SERPENTINE sequential flow.
Return: {{"nodes":[{{"id":"1","type":"circle","data":{{"label":"Start","description":"Brief description"}}}}],"edges":[{{"id":"e1-2","source":"1","target":"2"}}]}}

Requirements:
- Total nodes: {node_count}. Never return only one node.
- Sequential ids only: "1", "2", "3", "4"…
- Edges: clean chain only — "1"→"2", "2"→"3". No branches, no cross-links.
- Use circle for start/end, rectangle for steps, diamond only for real checks.
- Each step must be a concrete stage or action from the prompt.
- Cover the full topic in logical order."""

    if structure_mode == "flowchart":
        return f"""{universal_rules}

Structure: FLOWCHART / process flow.
Return: {{"nodes":[{{"id":"1","type":"circle","data":{{"label":"Start","description":"Brief description"}}}}],"edges":[{{"id":"e1-2","source":"1","target":"2"}}]}}

Requirements:
- Total nodes: {node_count}. Never return only one node.
- Use sequential ids "1", "2", "3"… or hierarchical "1", "1.1", "1.1.1" for sub-processes.
- Maximum depth is 3 levels (e.g. 1.1.1). DO NOT generate 4-level ids like 1.1.1.1 or deeper under any circumstances.
- Edges follow process order: each step connects to the next. Decision diamonds may branch (Yes/No) but no random cross-links.
- Use circle for start/end, rectangle for actions/stages, diamond for real decisions/checks.
- Every label must describe a real step, actor, input, output, or check in the topic.
- Cover inputs, preparation, execution, quality checks, exceptions, and final output."""

    return f"""{universal_rules}

Structure: HIERARCHICAL concept tree.
Return: {{"nodes":[{{"id":"1","type":"circle","data":{{"label":"Actual Topic Title","description":"Short topic-specific description"}}}}],"edges":[{{"id":"e1-1.1","source":"1","target":"1.1"}}]}}

Requirements:
- Total nodes: {node_count}. Never return only the root node.
- Hierarchical ids: "1" (real topic), "1.1"–"1.8" (major concepts), "1.1.1"–"1.1.5" (details).
- Maximum depth is 3 levels (e.g. 1.1.1). DO NOT generate 4-level ids like 1.1.1.1 or deeper under any circumstances.
- Keep the diagram wide and clear.
- Root node "1" must use the actual topic title from the prompt.
- Every child label must be a real concept from the prompt, not a template.
- Edges: parent-to-child ONLY — "1"→"1.1", "1.1"→"1.1.1". No cross-links, no sequential chains across branches.
- Use circle for main topic, rectangle for headings/details, diamond only for real decisions, architecture only for real technical components.
- Be domain-specific: education, science, business, health, arts, software, manufacturing — whatever the user asked."""


def request_ai_diagram(prompt_text: str, diagram_prompt: str, image_urls: list[str], layout_hint: str, repair_reason: str = "") -> dict[str, Any]:
    config = get_active_config()
    max_tokens = ai_token_budget(config)
    effective_max_tokens = min(max_tokens, 4096)
    system_prompt = diagram_system_prompt(diagram_prompt, layout_hint, effective_max_tokens)
    
    if repair_reason:
        required_steps = minimum_flow_steps(prompt_text, effective_max_tokens)
        required_steps = min(max(required_steps, 14), 30)
        structure_mode = detect_structure_mode(f"{prompt_text} {layout_hint}")
        if structure_mode == "serpentine":
            system_prompt += f"""

REPAIR REQUIRED:
Previous output was rejected because: {repair_reason}.
Regenerate from scratch with at least {required_steps} nodes.
Use a clean serpentine sequence: 1 → 2 → 3 → 4. No branches. Infer everything from the user's prompt."""
            user_instruction = f"Regenerate a complete serpentine diagram with at least {required_steps} nodes for: {diagram_prompt}"
        elif structure_mode == "flowchart":
            system_prompt += f"""

REPAIR REQUIRED:
Previous output was rejected because: {repair_reason}.
Regenerate from scratch with at least {required_steps} nodes.
Use a logical process flow with sequential edges. Infer everything from the user's prompt."""
            user_instruction = f"Regenerate a complete flowchart with at least {required_steps} nodes for: {diagram_prompt}"
        else:
            system_prompt += f"""

REPAIR REQUIRED:
Previous output was rejected because: {repair_reason}.
Regenerate from scratch with at least {required_steps} nodes.
Use hierarchy: root "1" → major headings "1.1"–"1.8" → sub-headings "1.1.1"–"1.1.5". Parent-to-child edges only. Infer from the user's prompt."""
            user_instruction = f"Regenerate a complete hierarchical diagram with at least {required_steps} nodes for: {diagram_prompt}"
    else:
        structure_mode = detect_structure_mode(f"{prompt_text} {layout_hint}")
        if structure_mode == "serpentine":
            user_instruction = (
                f"Generate a complete serpentine diagram for: {diagram_prompt}. "
                f"Use real topic-specific steps, not placeholder labels. "
                f"Each node should represent a concrete stage or action in the request."
            )
        elif structure_mode == "flowchart":
            user_instruction = (
                f"Generate a complete flowchart for: {diagram_prompt}. "
                f"Use real topic-specific steps, decisions, and outputs. "
                f"Avoid generic labels like 'Step 1' or 'Main Heading'."
            )
        else:
            user_instruction = (
                f"Generate a complete hierarchical diagram for: {diagram_prompt}. "
                f"Use real concepts, components, roles, or categories from the topic. "
                f"Avoid placeholder labels such as 'Main Heading', 'Subtopic', or 'Detail'."
            )

    try:
        payload = {
            "model": config.get("model"),
            "messages": [
                {"role": "system", "content": system_prompt},
                build_user_message(user_instruction, image_urls),
            ],
            "temperature": 0.12 if repair_reason else 0.15,
            "max_tokens": effective_max_tokens,
        }
        
        # Only add response_format for providers that support it (OpenAI, not NVIDIA)
        provider = str(config.get("provider") or "").lower()
        if provider == "openai":
            payload["response_format"] = {"type": "json_object"}
        
        data = post_chat_completion(payload)
        content = data.get("choices", [{}])[0].get("message", {}).get("content") or "{}"
        # Attempt to parse and log raw AI content when parsing fails or returns empty
        try:
            parsed = parse_diagram_json(content)
        except Exception as exc:
            try:
                print(f"DEBUG: LOG_DIR={repr(LOG_DIR)}", file=__import__('sys').stderr)
                os.makedirs(LOG_DIR, exist_ok=True)
                fname = os.path.join(LOG_DIR, f"ai_response_error_{int(time.time())}.txt")
                print(f"DEBUG: fname={repr(fname)}", file=__import__('sys').stderr)
                with open(fname, "w", encoding="utf-8") as fh:
                    fh.write(content)
            except Exception as log_exc:
                print(f"DEBUG: Failed to write error log: {log_exc}", file=__import__('sys').stderr)
            raise RuntimeError(f"Failed to parse AI response: {exc}") from exc

        if not parsed.get("nodes"):
            try:
                print(f"DEBUG: LOG_DIR={repr(LOG_DIR)}", file=__import__('sys').stderr)
                os.makedirs(LOG_DIR, exist_ok=True)
                fname = os.path.join(LOG_DIR, f"ai_response_empty_{int(time.time())}.txt")
                print(f"DEBUG: fname={repr(fname)}", file=__import__('sys').stderr)
                with open(fname, "w", encoding="utf-8") as fh:
                    fh.write(content)
            except Exception as log_exc:
                print(f"DEBUG: Failed to write empty log: {log_exc}", file=__import__('sys').stderr)

        return normalize_diagram(parsed, prompt_text)
    except RuntimeError as exc:
        raise RuntimeError(f"Failed to generate diagram: {exc}") from exc


def generate_diagram_from_prompt(prompt: str) -> dict[str, Any]:
    prompt_text, image_urls = split_prompt_media(prompt)
    diagram_prompt = model_diagram_prompt(prompt_text)
    layout_hint = build_layout_hint(prompt_text)

    last_error = "AI did not return a valid diagram."
    last_normalized: dict[str, Any] | None = None
    for attempt in range(2):
        try:
            normalized = request_ai_diagram(
                prompt_text,
                diagram_prompt,
                image_urls,
                layout_hint,
                last_error if attempt > 0 else "",
            )
            last_normalized = normalized
            is_good, reason = diagram_quality_score(normalized["nodes"], prompt_text)
            if is_good:
                return normalized
            last_error = reason
        except RuntimeError as exc:
            last_error = str(exc)

    # Build helpful suggestion based on missing keywords and final diagram (if any)
    keywords = prompt_keywords(prompt_text)
    missing: set[str] = set()
    if last_normalized:
        labels_text = " ".join(str(n.get("data", {}).get("label") or "") for n in last_normalized.get("nodes", []))
        matched = {word for word in keywords if re.search(rf"\b{re.escape(word)}\b", labels_text, re.I)}
        missing = set(keywords) - matched

    suggested = []
    if missing:
        suggested.append(f"Include these terms in node labels: {', '.join(sorted(missing))}.")
    suggested.append("If the diagram is too broad, narrow the scope (e.g., 'focus on payment flow' or 'only convert to horizontal layout').")
    suggested_prompt = (
        f"Convert my diagram about '{prompt_text}' into a clear hierarchical (or requested) layout. "
        f"Make node labels explicitly include the user's key terms and use hierarchical ids (1, 1.1, 1.1.1). "
        f"Ensure 5-8 major headings with 3-6 sub-headings each. {(' '.join(suggested))}"
    )

    # Do not silently return placeholder content when the AI response is unusable.
    # Surface a real error so the UI can show a proper failure state.
    raise RuntimeError(
        f"AI generation failed to produce a usable diagram for '{prompt_text}'. "
        f"{last_error} {suggested_prompt}"
    )


def explain_diagram(nodes: list[Any], edges: list[Any]) -> str:
    config = get_active_config()
    explain_nodes = [
        {
            "id": n.get("id"),
            "label": (n.get("data") or {}).get("label") or n.get("type") or "Unknown Node",
            "description": (n.get("data") or {}).get("description") or "",
            "type": n.get("type"),
            "isTitle": bool((n.get("data") or {}).get("isTitle")),
        }
        for n in nodes
    ]
    explain_edges = [
        {"source": e.get("source"), "target": e.get("target"), "label": e.get("label") or ""}
        for e in edges
    ]
    prompt = f"""You are a precise process explainer. Explain this FlowMind AI diagram with exact, practical information for every node.

Nodes:
{json.dumps(explain_nodes, indent=2)}

Edges:
{json.dumps(explain_edges, indent=2)}

Return ONLY valid JSON with this exact shape:
{{
  "overview": "2-4 sentences explaining what the whole diagram is actually about.",
  "nodeExplanations": {{
    "node-id": [
      "Specific sentence 1 about what this node means or what is done here.",
      "Specific sentence 2 with exact actions, inputs, outputs, checks, tools, ingredients, data, or responsibilities.",
      "Specific sentence 3 explaining what should be completed before moving to the next connected node.",
      "Specific sentence 4 only if it adds useful diagram-related detail."
    ]
  }}
}}

Rules:
- Include one nodeExplanations entry for every non-title node id.
- Do not write generic hierarchy text like "sits under", "adds detail", "subnodes break this idea", or "final detail node".
- Do not merely repeat the node label or description. Expand it into the exact real-world process information implied by the diagram topic.
- Stay related to the diagram only. Do not introduce unrelated technologies, ingredients, departments, or steps.
- If a node is a process step, explain how it is performed, what input it uses, what output it creates, and what completion/quality signal matters.
- If a node is a decision/check, explain the pass/fail conditions and where each connected path goes.
- Every node explanation must contain 3 or 4 concise, non-repeated sentences.
- Each sentence must add new information related to that specific diagram node."""

    data = post_chat_completion(
        {
            "model": config.get("model"),
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.2,
            "max_tokens": 2400,
        }
    )
    return data.get("choices", [{}])[0].get("message", {}).get("content") or ""


def iterate_diagram(
    nodes: list[Any],
    edges: list[Any],
    target_node_id: str,
    prompt: str,
    flow_direction: str | None = None,
    is_layout_only: bool | None = None,
) -> dict[str, Any]:
    prompt_text, image_urls = split_prompt_media(prompt)
    diagram_prompt = model_diagram_prompt(prompt_text)
    config = get_active_config()
    max_tokens = ai_token_budget(config)

    if target_node_id == "GLOBAL":
        if is_layout_only:
            system_prompt = "Return the exact same nodes and edges unchanged as strict JSON."
        else:
            system_prompt = f"""You are a precise diagram JSON editor. Modify this existing diagram per the user request.
User Request: "{diagram_prompt}"
If the request asks for images/photos/visuals/Pexels, do not add image-production process steps unless the actual domain is photography/media production. Visual references are handled outside the process diagram.
Preserve the existing title/header node exactly. Do not create a second title, headline, main heading, duplicate root card, or extra node that repeats the diagram title.
For edit requests, change only the relevant nodes, descriptions, branches, edges, or layout semantics requested by the user. Do not rebuild the whole diagram unless the user explicitly asks to regenerate everything.
Keep existing context and expand the diagram when the user asks for add more, detail, completeness, better flow, accuracy, or coverage.
Use intelligent diagram selection: mind map for broad topics, flowchart for workflows, architecture layout for systems, tree for classifications, timeline for chronological topics, and comparison structure for versus prompts.
For detailed/add more requests, expand every major branch with child detail nodes covering concepts, subtopics, relationships, examples, implementation, business value, risks, best practices, optimization, security, and future scope where relevant.
For reduce/summary requests, remove low-priority detail while preserving key concepts.
Never use placeholder labels like Step 1, Step 57, Main Heading, Subtopic, Detail, Section, Topic, Phase, Node, or Item. Every new node must have a real domain-specific label from the user's requested topic.
Keep all nodes connected and return strict JSON with nodes and edges arrays only."""
    else:
        target = next((node for node in nodes if node.get("id") == target_node_id), None)
        if not target:
            raise RuntimeError("Target node not found in diagram.")
        system_prompt = f"""You are a precise diagram JSON editor. Modify or expand node {target_node_id}.
User Request: "{diagram_prompt}"
If the request asks for images/photos/visuals/Pexels, do not add image-production process steps unless the actual domain is photography/media production. Visual references are handled outside the process diagram.
Preserve the existing title/header node exactly. Do not create a second title, headline, main heading, duplicate root card, or extra node that repeats the diagram title.
Never use placeholder labels like Step 1, Step 57, Main Heading, Subtopic, Detail, Section, Topic, Phase, Node, or Item. Every new node must have a real domain-specific label from the user's requested topic.
Keep the rest of the diagram coherent and connected. Add child/detail nodes around the target when needed for complete coverage. Return strict JSON with nodes and edges arrays only."""

    try:
        payload = {
            "model": config.get("model"),
            "messages": [
                {"role": "system", "content": system_prompt},
                build_user_message(
                    f"Current Diagram JSON:\n{json.dumps({'nodes': nodes, 'edges': edges})}\n\nApply this edit: {diagram_prompt}",
                    image_urls,
                ),
            ],
            "temperature": 0.1,
            "max_tokens": max_tokens,
        }
        
        # Only add response_format for providers that support it (OpenAI, not NVIDIA)
        provider = str(config.get("provider") or "").lower()
        if provider == "openai":
            payload["response_format"] = {"type": "json_object"}
        
        data = post_chat_completion(payload)
    except RuntimeError as exc:
        if is_recoverable_provider_failure(exc):
            raise RuntimeError(f"AI provider could not modify the diagram: {exc}")
        raise

    parsed = parse_diagram_json(data.get("choices", [{}])[0].get("message", {}).get("content") or "{}")
    normalized = normalize_diagram(parsed, prompt_text)
    is_good, reason = diagram_quality_score(normalized["nodes"], prompt_text)
    if not is_good:
        raise RuntimeError(f"AI modified diagram is incomplete: {reason}")
    placeholder_nodes = [
        node for node in normalized.get("nodes", [])
        if not node.get("data", {}).get("isTitle")
        and looks_like_placeholder_label(
            str(node.get("data", {}).get("label", "")),
            str(node.get("data", {}).get("description", "")),
        )
    ]
    if placeholder_nodes:
        raise RuntimeError("AI returned placeholder nodes instead of real topic-specific changes. Please try the request again with the exact branch or node names.")
    return normalized
