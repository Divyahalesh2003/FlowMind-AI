import type { Node } from "reactflow";

interface HierarchyNode extends Node {
  data: any & { level?: number; parentId?: string };
}

/**
 * Compute tree layout positions for hierarchical diagrams
 * 3 levels: Title (center top) -> Level 1 (main) -> Level 2 (subs) -> Level 3 (details)
 */
export function layoutHierarchy(nodes: HierarchyNode[]): Node[] {
  const nodeMap = new Map<string, HierarchyNode>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  const positions: Map<string, { x: number; y: number }> = new Map();

  // Title node at top center
  const titleNode = nodes.find((n) => n.data?.isTitle);
  if (titleNode) {
    positions.set(titleNode.id, { x: 0, y: -150 });
  }

  // Level 1 (main) nodes
  const level1Nodes = nodes.filter((n) => n.data?.level === 1 && !n.data?.isTitle);
  const level1Count = level1Nodes.length;
  const level1Spacing = level1Count > 1 ? 300 : 200;

  level1Nodes.forEach((node, index) => {
    const xOffset = (index - (level1Count - 1) / 2) * level1Spacing;
    positions.set(node.id, { x: xOffset, y: 50 });
  });

  // Level 2 (sub-heading) nodes - positioned under their parents
  const level2Nodes = nodes.filter((n) => n.data?.level === 2);
  const parentGroups = new Map<string, HierarchyNode[]>();

  level2Nodes.forEach((node) => {
    const parentId = node.data?.parentId || level1Nodes[0]?.id;
    if (!parentGroups.has(parentId)) {
      parentGroups.set(parentId, []);
    }
    parentGroups.get(parentId)!.push(node);
  });

  parentGroups.forEach((children, parentId) => {
    const parentPos = positions.get(parentId);
    if (!parentPos) return;

    const childCount = children.length;
    const childSpacing = Math.max(200, 500 / childCount);

    children.forEach((child, index) => {
      const xOffset = (index - (childCount - 1) / 2) * childSpacing;
      positions.set(child.id, {
        x: parentPos.x + xOffset,
        y: parentPos.y + 150,
      });
    });
  });

  // Level 3 (detail) nodes - positioned under their parents (level 2)
  const level3Nodes = nodes.filter((n) => n.data?.level === 3);
  const level2Groups = new Map<string, HierarchyNode[]>();

  level3Nodes.forEach((node) => {
    const parentId = node.data?.parentId;
    if (!parentId) return;
    if (!level2Groups.has(parentId)) {
      level2Groups.set(parentId, []);
    }
    level2Groups.get(parentId)!.push(node);
  });

  level2Groups.forEach((children, parentId) => {
    const parentPos = positions.get(parentId);
    if (!parentPos) return;

    const childCount = children.length;
    const childSpacing = Math.max(120, 250 / childCount);

    children.forEach((child, index) => {
      const xOffset = (index - (childCount - 1) / 2) * childSpacing;
      positions.set(child.id, {
        x: parentPos.x + xOffset,
        y: parentPos.y + 120,
      });
    });
  });

  // Update node positions
  return nodes.map((node) => ({
    ...node,
    position: positions.get(node.id) || { x: 0, y: 0 },
  }));
}
