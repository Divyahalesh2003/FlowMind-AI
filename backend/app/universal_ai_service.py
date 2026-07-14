"""Universal AI service for flexible prompt handling and diagram generation."""
import re
from typing import Any
from app.layout_engine import LayoutEngine, EdgeOptimizer


class UniversalAIPromptHandler:
    """Handles universal AI prompts with layout and format detection."""
    
    LAYOUT_KEYWORDS = {
        "serpentine": ["serpentine", "snake", "zigzag", "s-curve", "s curve", "s-shaped", "wave", "wavy"],
        "mindmap": ["mind map", "mindmap", "mind-map", "brainstorm", "concept map"],
        "tree": ["tree map", "treemap", "tree-map", "tree", "hierarchical", "hierarchy", "branch", "branching", "taxonomy", "org chart"],
        "horizontal": ["horizontal", "left to right", "left-to-right", "ltr", "left-right", "sideways", "landscape"],
        "vertical": ["vertical", "top to bottom", "top-to-bottom", "ttb", "top-bottom", "downward", "portrait"],
        "grid": ["grid", "matrix", "table", "square"],
        "circular": ["circular", "circle layout", "radial", "hub and spoke", "around"],
    }
    
    @staticmethod
    def detect_layout_type(prompt: str) -> str:
        """Detect requested layout type from prompt."""
        # Check longer/more specific keywords first to avoid partial matches
        priority_order = ["serpentine", "mindmap", "tree", "grid", "circular", "horizontal", "vertical"]
        prompt_lower = prompt.lower()

        for layout_type in priority_order:
            for keyword in UniversalAIPromptHandler.LAYOUT_KEYWORDS.get(layout_type, []):
                if keyword in prompt_lower:
                    return layout_type

        return "hierarchical"

    @staticmethod
    def detect_direction(prompt: str) -> str:
        """Detect requested direction for hierarchical layouts."""
        prompt_lower = prompt.lower()
        
        directions = {
            "vertical-btt": ["bottom to top", "btt", "bottom-up"],
            "horizontal-rtl": ["right to left", "rtl", "right-left"],
            "vertical": ["top to bottom", "ttb", "vertical", "downward"],
            "horizontal": ["left to right", "ltr", "horizontal", "sideways"],
        }
        
        for direction, keywords in directions.items():
            for keyword in keywords:
                if keyword in prompt_lower:
                    return direction
        
        return "horizontal"  # Default

    @staticmethod
    def extract_focus_area(prompt: str) -> str | None:
        """Extract specific focus area if user mentions zooming into a part."""
        focus_patterns = [
            r"focus on (\w+(?:\s+\w+)*)",
            r"zoom (?:into|on) (\w+(?:\s+\w+)*)",
            r"highlight (\w+(?:\s+\w+)*)",
            r"emphasize (\w+(?:\s+\w+)*)",
        ]
        
        for pattern in focus_patterns:
            match = re.search(pattern, prompt, re.I)
            if match:
                return match.group(1)
        
        return None

    @staticmethod
    def should_optimize_edges(prompt: str) -> bool:
        """Check if user wants edge optimization."""
        keywords = [
            "clean", "simple", "minimal", "remove extra", "remove overlapping",
            "organize", "neat", "tidy", "reduce lines", "fewer lines"
        ]
        
        prompt_lower = prompt.lower()
        return any(keyword in prompt_lower for keyword in keywords)

    @staticmethod
    def extract_layout_preferences(prompt: str) -> dict[str, Any]:
        """Extract all layout preferences from prompt."""
        return {
            "layout_type": UniversalAIPromptHandler.detect_layout_type(prompt),
            "direction": UniversalAIPromptHandler.detect_direction(prompt),
            "focus_area": UniversalAIPromptHandler.extract_focus_area(prompt),
            "optimize_edges": UniversalAIPromptHandler.should_optimize_edges(prompt),
        }

    @staticmethod
    def build_ai_system_prompt() -> str:
        """Build comprehensive system prompt for universal diagram generation."""
        return """You are an expert diagram and flowchart generator. Your role is to:

1. UNDERSTAND ANY REQUEST: Generate diagrams for ANY topic the user asks about:
   - Business processes, manufacturing workflows, software architectures
   - Organizational hierarchies, decision trees, data flows
   - Step-by-step procedures, timelines, state machines
   - Conceptual models, relationships, dependencies

2. GENERATE STRUCTURED JSON: Always return valid JSON with:
   {
     "nodes": [
       {"id": "unique-id", "label": "Node Label", "type": "rectangle|diamond|circle|etc", "shape": "shape-name"}
     ],
     "edges": [
       {"source": "id1", "target": "id2", "label": "optional-label"}
     ],
     "metadata": {
       "title": "Diagram Title",
       "description": "Brief description"
     }
   }

3. FLEXIBLE NODE TYPES: Use appropriate node types based on context:
   - "rectangle" or "process": Standard process/action steps
   - "diamond" or "decision": Decision points, conditions, questions
   - "circle" or "start": Start/end points
   - "ellipse": Specialized processes
   - "rectangle": Data/information
   - "hexagon": Complex processes
   - "pentagon": Special endpoints
   - "triangle": Warnings, alerts
   - "parallelogram": Input/output

4. SMART LABELING: 
   - Keep labels concise (3-8 words)
   - Use action verbs for processes
   - Ask "what?" for decisions
   - Include context but avoid redundancy

5. LOGICAL CONNECTIONS:
   - Create meaningful edges that show relationships
   - Include decision labels (Yes/No, True/False, etc.)
   - Avoid circular dependencies unless modeling loops

6. HANDLE SPECIAL REQUESTS:
   - "Clean/minimal": Remove redundant nodes/edges
   - "Detailed": Include more granular steps
   - "Simplified": Combine steps into higher-level blocks
   - "Emphasis on X": Highlight that component
   - Specific layout requests are handled by frontend

Return ONLY valid JSON, no markdown, no explanation. The JSON must be parseable."""

    @staticmethod
    def build_user_message(prompt: str, focus_area: str | None = None) -> str:
        """Build user message with context."""
        message = f"Generate a diagram for: {prompt}"
        
        if focus_area:
            message += f"\n\nSpecial focus on: {focus_area}"
        
        message += "\n\nReturn ONLY valid JSON with nodes and edges."
        
        return message


class DiagramEnhancer:
    """Post-processes generated diagrams for quality."""
    
    @staticmethod
    def normalize_node_types(nodes: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Normalize node types to supported shapes."""
        valid_types = {
            "rectangle", "diamond", "circle", "ellipse", "hexagon",
            "pentagon", "triangle", "parallelogram", "start", "end",
            "process", "decision", "data", "document", "textnode", "freedraw", "architecture"
        }
        
        result = []
        for node in nodes:
            node_copy = node.copy()
            node_type = node.get("type", "rectangle").lower()
            
            # Map common type names
            type_mapping = {
                "box": "rectangle",
                "square": "rectangle",
                "condition": "diamond",
                "conditional": "diamond",
                "ball": "circle",
                "round": "circle",
                "input": "parallelogram",
                "output": "parallelogram",
                "io": "parallelogram",
                "procedure": "rectangle",
                "task": "rectangle",
                "event": "pentagon",
                "warning": "triangle",
                "alert": "triangle",
            }
            
            node_type = type_mapping.get(node_type, node_type)
            
            if node_type not in valid_types:
                node_type = "rectangle"
            
            if node_type == "textnode":
                node_type = "textNode"
            
            node_copy["type"] = node_type
            result.append(node_copy)
        
        return result

    @staticmethod
    def ensure_unique_ids(nodes: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Ensure all node IDs are unique."""
        seen = set()
        result = []
        
        for idx, node in enumerate(nodes):
            node_copy = node.copy()
            node_id = node.get("id")
            
            if not node_id or node_id in seen:
                node_id = f"node-{idx}"
            
            seen.add(node_id)
            node_copy["id"] = node_id
            result.append(node_copy)
        
        return result

    @staticmethod
    def validate_edges(
        edges: list[dict[str, Any]], 
        nodes: list[dict[str, Any]]
    ) -> list[dict[str, Any]]:
        """Validate edges reference valid nodes."""
        node_ids = {node.get("id") for node in nodes}
        result = []
        
        for edge in edges:
            src, tgt = edge.get("source"), edge.get("target")
            
            if src in node_ids and tgt in node_ids and src != tgt:
                result.append(edge)
        
        return result

    @staticmethod
    def enhance_diagram(
        diagram: dict[str, Any],
        nodes: list[dict[str, Any]],
        edges: list[dict[str, Any]],
        optimize_edges: bool = True
    ) -> dict[str, Any]:
        """Enhance diagram quality."""
        # Normalize node types
        nodes = DiagramEnhancer.normalize_node_types(nodes)
        
        # Ensure unique IDs
        nodes = DiagramEnhancer.ensure_unique_ids(nodes)
        
        # Validate and optimize edges
        edges = DiagramEnhancer.validate_edges(edges, nodes)
        
        if optimize_edges:
            edges = EdgeOptimizer.optimize_edges(edges, nodes)
        
        diagram["nodes"] = nodes
        diagram["edges"] = edges
        
        return diagram
