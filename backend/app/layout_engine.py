"""Layout engine for different diagram types and flow directions."""
from typing import Any
import math


class LayoutEngine:
    """Handles layout calculations for different diagram types."""
    
    NODE_WIDTH = 220
    NODE_HEIGHT = 80
    SPACING_X = 100
    SPACING_Y = 120

    @staticmethod
    def calculate_hierarchical_layout(
        nodes: list[dict[str, Any]], 
        edges: list[dict[str, Any]], 
        direction: str = "horizontal"
    ) -> list[dict[str, Any]]:
        """
        Calculate hierarchical/tree layout.
        Directions: 'horizontal', 'vertical', 'horizontal-rtl', 'vertical-btt'
        """
        if not nodes:
            return nodes
        
        # Build adjacency for tree structure
        children_map: dict[str, list[str]] = {}
        parent_map: dict[str, str] = {}
        all_nodes = set(n["id"] for n in nodes)
        
        for edge in edges:
            src, tgt = edge.get("source"), edge.get("target")
            if src and tgt:
                if src not in children_map:
                    children_map[src] = []
                children_map[src].append(tgt)
                parent_map[tgt] = src
        
        # Find roots
        roots = [n["id"] for n in nodes if n["id"] not in parent_map]

        # If there's a title node, prefer it as the single main root and attach other top-level nodes as its children.
        title_nodes = [n["id"] for n in nodes if n.get("data", {}).get("isTitle")]
        if title_nodes:
            main_title = title_nodes[0]
            # Attach other roots under the title if they are not already children
            other_roots = [r for r in roots if r != main_title]
            if other_roots:
                children_map.setdefault(main_title, [])
                for r in other_roots:
                    if r not in children_map[main_title]:
                        children_map[main_title].append(r)
            roots = [main_title]
        elif len(roots) > 1:
            # Fallback: choose the first root as the main root and attach other roots under it
            main_root = roots[0]
            other_roots = roots[1:]
            children_map.setdefault(main_root, [])
            for r in other_roots:
                if r not in children_map[main_root]:
                    children_map[main_root].append(r)
            roots = [main_root]

        # Calculate positions recursively
        positions: dict[str, tuple[float, float]] = {}
        
        def calculate_positions(node_id: str, x: float, y: float, level_height: float) -> None:
            positions[node_id] = (x, y)
            children = children_map.get(node_id, [])
            if children:
                if direction in ("horizontal", "horizontal-rtl"):
                    child_x = x + LayoutEngine.NODE_WIDTH + LayoutEngine.SPACING_X
                    total_height = len(children) * (LayoutEngine.NODE_HEIGHT + LayoutEngine.SPACING_Y)
                    start_y = y - total_height / 2
                    for i, child_id in enumerate(children):
                        child_y = start_y + i * (LayoutEngine.NODE_HEIGHT + LayoutEngine.SPACING_Y)
                        calculate_positions(child_id, child_x, child_y, level_height)
                else:  # vertical
                    child_y = y + LayoutEngine.NODE_HEIGHT + LayoutEngine.SPACING_Y
                    total_width = len(children) * (LayoutEngine.NODE_WIDTH + LayoutEngine.SPACING_X)
                    start_x = x - total_width / 2
                    for i, child_id in enumerate(children):
                        child_x = start_x + i * (LayoutEngine.NODE_WIDTH + LayoutEngine.SPACING_X)
                        calculate_positions(child_id, child_x, child_y, level_height)
        
        # Start layout from roots
        for i, root in enumerate(roots):
            if direction == "horizontal":
                start_x, start_y = 50, 50 + i * (LayoutEngine.NODE_HEIGHT + LayoutEngine.SPACING_Y) * 3
            elif direction == "horizontal-rtl":
                start_x, start_y = -50, 50 + i * (LayoutEngine.NODE_HEIGHT + LayoutEngine.SPACING_Y) * 3
            else:
                start_x, start_y = 50 + i * (LayoutEngine.NODE_WIDTH + LayoutEngine.SPACING_X) * 3, 50
            
            calculate_positions(root, start_x, start_y, 0)
        
        # Adjust for RTL
        if direction == "horizontal-rtl":
            max_x = max((pos[0] for pos in positions.values()), default=0)
            positions = {nid: (-pos[0] + max_x, pos[1]) for nid, pos in positions.items()}
        
        # Apply positions to nodes
        result = []
        for node in nodes:
            node_copy = node.copy()
            if node["id"] in positions:
                x, y = positions[node["id"]]
                node_copy["position"] = {"x": x, "y": y}
            result.append(node_copy)
        
        return result

    @staticmethod
    def calculate_grid_layout(
        nodes: list[dict[str, Any]], 
        edges: list[dict[str, Any]]
    ) -> list[dict[str, Any]]:
        """Calculate grid layout for balanced positioning."""
        if not nodes:
            return nodes
        
        count = len(nodes)
        cols = math.ceil(math.sqrt(count))
        rows = math.ceil(count / cols)
        
        result = []
        for idx, node in enumerate(nodes):
            node_copy = node.copy()
            row = idx // cols
            col = idx % cols
            x = col * (LayoutEngine.NODE_WIDTH + LayoutEngine.SPACING_X) + 50
            y = row * (LayoutEngine.NODE_HEIGHT + LayoutEngine.SPACING_Y) + 50
            node_copy["position"] = {"x": x, "y": y}
            result.append(node_copy)
        
        return result

    @staticmethod
    def calculate_serpentine_layout(
        nodes: list[dict[str, Any]], 
        edges: list[dict[str, Any]]
    ) -> list[dict[str, Any]]:
        """Calculate serpentine/snake-like layout."""
        if not nodes:
            return nodes
        
        count = len(nodes)
        items_per_row = max(1, int(math.sqrt(count) * 1.5))
        
        result = []
        for idx, node in enumerate(nodes):
            node_copy = node.copy()
            row = idx // items_per_row
            col = idx % items_per_row
            
            # Alternate direction for snake effect
            if row % 2 == 1:
                col = items_per_row - 1 - col
            
            x = col * (LayoutEngine.NODE_WIDTH + LayoutEngine.SPACING_X) + 50
            y = row * (LayoutEngine.NODE_HEIGHT + LayoutEngine.SPACING_Y) + 50
            node_copy["position"] = {"x": x, "y": y}
            result.append(node_copy)
        
        return result

    @staticmethod
    def calculate_circular_layout(
        nodes: list[dict[str, Any]], 
        edges: list[dict[str, Any]]
    ) -> list[dict[str, Any]]:
        """Calculate circular/radial layout."""
        if not nodes:
            return nodes
        
        count = len(nodes)
        radius = max(320, count * 45)
        center_x, center_y = 600, 300
        
        result = []
        for idx, node in enumerate(nodes):
            node_copy = node.copy()
            angle = (idx / count) * 2 * math.pi
            x = center_x + radius * math.cos(angle)
            y = center_y + radius * math.sin(angle)
            node_copy["position"] = {"x": x, "y": y}
            result.append(node_copy)
        
        return result

    @staticmethod
    def calculate_vertical_layout(
        nodes: list[dict[str, Any]], 
        edges: list[dict[str, Any]]
    ) -> list[dict[str, Any]]:
        """Calculate a top-to-bottom hierarchy layout for org charts and vertical trees."""
        return LayoutEngine.calculate_hierarchical_layout(nodes, edges, direction="vertical")

    @staticmethod
    def calculate_horizontal_layout(
        nodes: list[dict[str, Any]], 
        edges: list[dict[str, Any]]
    ) -> list[dict[str, Any]]:
        """Calculate a left-to-right layout for architecture diagrams."""
        return LayoutEngine.calculate_hierarchical_layout(nodes, edges, direction="horizontal")

    @staticmethod
    def apply_layout(
        nodes: list[dict[str, Any]], 
        edges: list[dict[str, Any]], 
        layout_type: str = "hierarchical",
        direction: str = "horizontal"
    ) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
        """
        Apply layout based on type.
        Supported types: hierarchical, horizontal, vertical, serpentine, circular, radial, grid.
        """
        layout_type = layout_type.lower()
        resolved_direction = direction.lower()

        # Separate title node
        title_node = None
        other_nodes = []
        for n in nodes:
            if n.get("id") == "title" or n.get("data", {}).get("isTitle"):
                title_node = n
            else:
                other_nodes.append(n)

        if not other_nodes:
            return nodes, edges

        # Check if nodes have hierarchical IDs (e.g. 1.1)
        has_hierarchical_ids = sum(1 for n in other_nodes if "." in str(n.get("id", ""))) >= 4

        # Dynamically resolve edges based on selected layout
        resolved_edges = edges
        if layout_type in {"hierarchical", "tree", "mindmap", "horizontal", "vertical"}:
            if has_hierarchical_ids:
                reconstructed = []
                node_ids = {n["id"] for n in other_nodes}
                for n in other_nodes:
                    nid = n["id"]
                    if nid == "1":
                        continue
                    parent_id = nid.rsplit(".", 1)[0] if "." in nid else "1"
                    if parent_id in node_ids:
                        reconstructed.append({
                            "id": f"hier-{parent_id}-{nid}",
                            "source": parent_id,
                            "target": nid
                        })
                resolved_edges = reconstructed
        elif layout_type == "serpentine":
            # Serpentine layout connects all nodes in a single sequential chain
            reconstructed = []
            node_ids = {n["id"] for n in other_nodes}
            # Sort nodes by hierarchical sort key to get correct sequential order
            def get_sort_key(node):
                node_id = str(node.get("id") or "")
                parts = []
                for part in node_id.split("."):
                    parts.append((0, int(part)) if part.isdigit() else (1, part))
                return tuple(parts)
            
            sorted_nodes = sorted(other_nodes, key=get_sort_key)
            for idx in range(len(sorted_nodes) - 1):
                src = sorted_nodes[idx]["id"]
                tgt = sorted_nodes[idx + 1]["id"]
                reconstructed.append({
                    "id": f"serpentine-{src}-{tgt}",
                    "source": src,
                    "target": tgt
                })
            resolved_edges = reconstructed

        if layout_type in {"hierarchical", "tree", "mindmap"}:
            result = LayoutEngine.calculate_hierarchical_layout(other_nodes, resolved_edges, resolved_direction)
            result = LayoutEngine._resolve_overlaps(result, resolved_direction)
        elif layout_type == "horizontal":
            result = LayoutEngine.calculate_horizontal_layout(other_nodes, resolved_edges)
            result = LayoutEngine._resolve_overlaps(result, "horizontal")
        elif layout_type == "vertical":
            result = LayoutEngine.calculate_vertical_layout(other_nodes, resolved_edges)
            result = LayoutEngine._resolve_overlaps(result, "vertical")
        elif layout_type == "serpentine":
            result = LayoutEngine.calculate_serpentine_layout(other_nodes, resolved_edges)
            result = LayoutEngine._resolve_overlaps(result, resolved_direction)
        elif layout_type in {"circular", "radial"}:
            result = LayoutEngine.calculate_circular_layout(other_nodes, resolved_edges)
            result = LayoutEngine._resolve_overlaps(result, resolved_direction)
        elif layout_type == "grid":
            result = LayoutEngine.calculate_grid_layout(other_nodes, resolved_edges)
            result = LayoutEngine._resolve_overlaps(result, resolved_direction)
        else:
            result = LayoutEngine.calculate_hierarchical_layout(other_nodes, resolved_edges, resolved_direction)
            result = LayoutEngine._resolve_overlaps(result, resolved_direction)

        if title_node:
            min_x = min(n.get("position", {}).get("x", 0) for n in result)
            max_x = max(n.get("position", {}).get("x", 0) + n.get("data", {}).get("width", LayoutEngine.NODE_WIDTH) for n in result)
            
            title_width = title_node.get("data", {}).get("width") or 400
            title_height = title_node.get("data", {}).get("height") or 88
            vertical_shift = title_height + 90

            for n in result:
                if "position" not in n:
                    n["position"] = {"x": 0, "y": 0}
                n["position"]["y"] += vertical_shift

            title_node["position"] = {
                "x": min_x + (max_x - min_x) / 2 - title_width / 2,
                "y": 50
            }
            return [title_node] + result, resolved_edges

        return result, resolved_edges

    @staticmethod
    def _resolve_overlaps(nodes: list[dict[str, Any]], direction: str = "horizontal") -> list[dict[str, Any]]:
        """Simple overlap resolver: for horizontal flows, ensure vertical spacing; for vertical flows, ensure horizontal spacing.
        Uses node-specific sizes from `data.width`/`data.height` when available, otherwise falls back to engine defaults.
        """
        if not nodes:
            return nodes

        # Build helper list with bounding info
        items = []
        for n in nodes:
            pos = n.get("position") or {"x": 0, "y": 0}
            width = n.get("data", {}).get("width") or LayoutEngine.NODE_WIDTH
            height = n.get("data", {}).get("height") or LayoutEngine.NODE_HEIGHT
            items.append({"node": n, "x": float(pos.get("x", 0)), "y": float(pos.get("y", 0)), "w": float(width), "h": float(height)})

        if direction in ("horizontal", "horizontal-rtl"):
            # Group by approximate x column
            cols: dict[int, list[dict]] = {}
            for it in items:
                key = int(round(it["x"]))
                cols.setdefault(key, []).append(it)

            for col_items in cols.values():
                col_items.sort(key=lambda i: i["y"])
                for i in range(1, len(col_items)):
                    prev = col_items[i-1]
                    cur = col_items[i]
                    min_y = prev["y"] + prev["h"] + LayoutEngine.SPACING_Y
                    if cur["y"] < min_y:
                        # shift current and all subsequent in this column down
                        delta = min_y - cur["y"]
                        for j in range(i, len(col_items)):
                            col_items[j]["y"] += delta

            # write back positions
            for it in items:
                it["node"]["position"]["y"] = it["y"]

        else:
            # vertical flow: group by y rows and enforce horizontal spacing
            rows: dict[int, list[dict]] = {}
            for it in items:
                key = int(round(it["y"]))
                rows.setdefault(key, []).append(it)

            for row_items in rows.values():
                row_items.sort(key=lambda i: i["x"])
                for i in range(1, len(row_items)):
                    prev = row_items[i-1]
                    cur = row_items[i]
                    min_x = prev["x"] + prev["w"] + LayoutEngine.SPACING_X
                    if cur["x"] < min_x:
                        delta = min_x - cur["x"]
                        for j in range(i, len(row_items)):
                            row_items[j]["x"] += delta

            for it in items:
                it["node"]["position"]["x"] = it["x"]

        return nodes


class EdgeOptimizer:
    """Handles edge optimization and cleanup."""
    
    @staticmethod
    def remove_duplicate_edges(edges: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Remove duplicate edges (same source and target)."""
        seen = set()
        result = []
        
        for edge in edges:
            key = (edge.get("source"), edge.get("target"))
            if key not in seen:
                seen.add(key)
                result.append(edge)
        
        return result

    @staticmethod
    def remove_redundant_edges(
        edges: list[dict[str, Any]], 
        nodes: list[dict[str, Any]]
    ) -> list[dict[str, Any]]:
        """Remove redundant edges (transitive edges in hierarchies)."""
        edges = EdgeOptimizer.remove_duplicate_edges(edges)
        
        # Build adjacency
        direct: dict[str, set[str]] = {}
        for edge in edges:
            src, tgt = edge.get("source"), edge.get("target")
            if src and tgt:
                if src not in direct:
                    direct[src] = set()
                direct[src].add(tgt)
        
        # Find transitive closure
        redundant = set()
        for src in direct:
            for tgt in list(direct[src]):
                # Check if there's a path from src to tgt through other nodes
                if EdgeOptimizer._has_alternative_path(src, tgt, direct):
                    redundant.add((src, tgt))
        
        # Remove redundant edges
        result = [
            e for e in edges 
            if (e.get("source"), e.get("target")) not in redundant
        ]
        
        return result

    @staticmethod
    def _has_alternative_path(
        src: str, 
        tgt: str, 
        adjacency: dict[str, set[str]], 
        visited: set[str] | None = None
    ) -> bool:
        """Check if there's a path from src to tgt through other nodes."""
        if visited is None:
            visited = {src}
        
        for next_node in adjacency.get(src, set()):
            if next_node == tgt:
                if len(visited) > 1:  # Path exists through other nodes
                    return True
            elif next_node not in visited:
                visited.add(next_node)
                if EdgeOptimizer._has_alternative_path(next_node, tgt, adjacency, visited):
                    return True
                visited.remove(next_node)
        
        return False

    @staticmethod
    def optimize_edges(
        edges: list[dict[str, Any]], 
        nodes: list[dict[str, Any]],
        remove_redundant: bool = True
    ) -> list[dict[str, Any]]:
        """Optimize edges by removing duplicates and redundant connections."""
        if remove_redundant:
            return EdgeOptimizer.remove_redundant_edges(edges, nodes)
        else:
            return EdgeOptimizer.remove_duplicate_edges(edges)
