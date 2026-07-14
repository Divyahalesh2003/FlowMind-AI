import dagre from "dagre";

const nodeWidth = 220;
const nodeHeight = 80;

// Hierarchical layout (LR, TB, RL, BT)
export const getHierarchicalLayout = (
  nodes: any[],
  edges: any[],
  direction: string = "horizontal"
) => {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));

  const rankDirMap: Record<string, string> = {
    horizontal: "LR",
    "horizontal-rtl": "RL",
    vertical: "TB",
    "vertical-btt": "BT",
  };

  dagreGraph.setGraph({
    rankdir: rankDirMap[direction] || "LR",
    nodesep: 80,
    ranksep: 180,
    marginx: 50,
    marginy: 50,
  });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, {
      width: node.type === "main" ? 320 : nodeWidth,
      height: node.type === "main" ? 100 : nodeHeight,
    });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    return {
      ...node,
      position: {
        x: nodeWithPosition.x - nodeWidth / 2,
        y: nodeWithPosition.y - nodeHeight / 2,
      },
    };
  });

  return layoutedNodes;
};

// Grid layout
export const getGridLayout = (nodes: any[], _edges: any[]) => {
  const cols = Math.ceil(Math.sqrt(nodes.length));
  const spacing = { x: 280, y: 180 };

  return nodes.map((node, idx) => ({
    ...node,
    position: {
      x: (idx % cols) * spacing.x + 50,
      y: Math.floor(idx / cols) * spacing.y + 50,
    },
  }));
};

// Circular/Radial layout
export const getCircularLayout = (nodes: any[], _edges: any[]) => {
  const radius = Math.max(300, nodes.length * 50);
  const centerX = 500;
  const centerY = 300;

  return nodes.map((node, idx) => {
    const angle = (idx / nodes.length) * 2 * Math.PI;
    return {
      ...node,
      position: {
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle),
      },
    };
  });
};

// Serpentine/Snake layout
export const getSerpentineLayout = (nodes: any[], _edges: any[]) => {
  const itemsPerRow = Math.max(1, Math.floor(Math.sqrt(nodes.length) * 1.5));
  const spacing = { x: 280, y: 180 };

  return nodes.map((node, idx) => {
    const row = Math.floor(idx / itemsPerRow);
    let col = idx % itemsPerRow;

    // Alternate direction for snake effect
    if (row % 2 === 1) {
      col = itemsPerRow - 1 - col;
    }

    return {
      ...node,
      position: {
        x: col * spacing.x + 50,
        y: row * spacing.y + 50,
      },
    };
  });
};

// Apply layout based on type
export const applyLayoutByType = (
  nodes: any[],
  edges: any[],
  layoutType: string = "hierarchical",
  direction: string = "horizontal"
) => {
  const titleNode = nodes.find((n) => n.id === "title" || n.data?.isTitle);
  const otherNodes = nodes.filter((n) => n.id !== "title" && !n.data?.isTitle);

  const type = layoutType.toLowerCase();
  let resultNodes: any[] = [];

  if (type === "hierarchical") {
    resultNodes = getHierarchicalLayout(otherNodes, edges, direction);
  } else if (type === "grid") {
    resultNodes = getGridLayout(otherNodes, edges);
  } else if (type === "circular") {
    resultNodes = getCircularLayout(otherNodes, edges);
  } else if (type === "serpentine") {
    resultNodes = getSerpentineLayout(otherNodes, edges);
  } else {
    resultNodes = getHierarchicalLayout(otherNodes, edges, direction);
  }

  if (titleNode) {
    if (resultNodes.length > 0) {
      const minX = Math.min(...resultNodes.map((n) => n.position.x));
      const maxX = Math.max(...resultNodes.map((n) => n.position.x + (n.width || 250)));
      
      const titleWidth = 1000; // standard width for title
      const titleHeight = 88;
      const verticalShift = titleHeight + 90;

      // Shift other nodes down
      resultNodes.forEach((n) => {
        n.position.y += verticalShift;
      });

      titleNode.position = {
        x: minX + (maxX - minX) / 2 - titleWidth / 2,
        y: 50,
      };
      titleNode.data = {
        ...titleNode.data,
        titleWidth,
      };
      titleNode.targetPosition = undefined;
      titleNode.sourcePosition = undefined;
    } else {
      titleNode.position = { x: 50, y: 50 };
    }
    return [titleNode, ...resultNodes];
  }

  return resultNodes;
};
