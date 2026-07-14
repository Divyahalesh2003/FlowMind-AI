import type{ Node, Edge } from "reactflow";

interface DiagramNode {
  id: string;
  label: string;
  type: string;
  parent: string | null;
}

interface LayoutResult {
  nodes: Node[];
  edges: Edge[];
}

const NODE_HEIGHT = 80;

const HORIZONTAL_GAP = 100;
const VERTICAL_GAP = 160;

interface TreeNode extends DiagramNode {
  children: TreeNode[];
}

function getNodeColor(type: string) {
  switch (type) {
    case "root":
      return "#9333ea";

    case "category":
      return "#2563eb";

    case "service":
      return "#0f766e";

    case "database":
      return "#ea580c";

    case "process":
      return "#16a34a";

    case "security":
      return "#dc2626";

    case "api":
      return "#0891b2";

    case "storage":
      return "#ca8a04";

    case "ai":
      return "#c026d3";

    case "frontend":
      return "#7c3aed";

    case "backend":
      return "#1d4ed8";

    case "analytics":
      return "#0d9488";

    default:
      return "#334155";
  }
}

function buildTree(
  diagramNodes: DiagramNode[]
): TreeNode | null {
  const map = new Map<string, TreeNode>();

  diagramNodes.forEach((node) => {
    map.set(node.id, {
      ...node,
      children: [],
    });
  });

  let root: TreeNode | null = null;

  diagramNodes.forEach((node) => {
    const current = map.get(node.id)!;

    if (node.parent === null) {
      root = current;
    } else {
      const parent = map.get(node.parent);

      if (parent) {
        parent.children.push(current);
      }
    }
  });

  return root;
}

function getNodeWidth(label: string) {
  return Math.max(220, label.length * 11);
}

function calculateSubtreeWidth(
  node: TreeNode
): number {
  const currentWidth =
    getNodeWidth(node.label);

  if (node.children.length === 0) {
    return currentWidth;
  }

  let width = 0;

  node.children.forEach((child) => {
    width += calculateSubtreeWidth(child);
  });

  width +=
    (node.children.length - 1) *
    HORIZONTAL_GAP;

  return Math.max(width, currentWidth);
}

export function generateTreeLayout(
  diagramNodes: DiagramNode[]
): LayoutResult {
  const root = buildTree(diagramNodes);

  if (!root) {
    return {
      nodes: [],
      edges: [],
    };
  }

  const nodes: Node[] = [];

  const edges: Edge[] = [];

  function layoutNode(
    node: TreeNode,
    x: number,
    y: number
  ) {
    const nodeWidth =
      getNodeWidth(node.label);

    nodes.push({
      id: node.id,

      type: "default",

      position: {
        x,
        y,
      },

      data: {
        label: node.label,
      },

      style: {
        width: nodeWidth,

        height: NODE_HEIGHT,

        borderRadius: 18,

        border: "1px solid #555",

        background:
          getNodeColor(node.type),

        color: "white",

        display: "flex",

        justifyContent: "center",

        alignItems: "center",

        textAlign: "center",

        fontWeight: 700,

        fontSize: 16,

        padding: 12,

        boxShadow:
          "0 4px 15px rgba(0,0,0,0.3)",
      },
    });

    if (node.children.length === 0) {
      return;
    }

    const childWidths =
      node.children.map((child) =>
        calculateSubtreeWidth(child)
      );

    const totalWidth =
      childWidths.reduce(
        (a, b) => a + b,
        0
      ) +
      (node.children.length - 1) *
        HORIZONTAL_GAP;

    let currentX =
      x - totalWidth / 2;

    node.children.forEach(
      (child, index) => {
        const subtreeWidth =
          childWidths[index];

        const childNodeWidth =
          getNodeWidth(child.label);

        const childX =
          currentX +
          subtreeWidth / 2 -
          childNodeWidth / 2;

        const childY =
          y +
          NODE_HEIGHT +
          VERTICAL_GAP;

        edges.push({
          id: `${node.id}-${child.id}`,

          source: node.id,

          target: child.id,

          type: "smoothstep",

          animated: true,

          style: {
            stroke: "#a855f7",
            strokeWidth: 2,
          },
        });

        layoutNode(
          child,
          childX,
          childY
        );

        currentX +=
          subtreeWidth +
          HORIZONTAL_GAP;
      }
    );
  }

  layoutNode(root, 1200, 100);

  return {
    nodes,
    edges,
  };
}