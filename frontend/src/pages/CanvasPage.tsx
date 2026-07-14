import { useCallback, useMemo, useState, useRef, useEffect } from "react";
import dagre from "dagre";
import ReactFlow, {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  Controls,
  MiniMap,
  useEdgesState,
  useNodesState,
  ReactFlowProvider,
  MarkerType,
  getNodesBounds,
  BackgroundVariant,
  ConnectionMode,
  EdgeLabelRenderer,
  getSmoothStepPath,
} from "reactflow";
import type { Connection, Edge, EdgeChange, NodeChange } from "reactflow";
import "reactflow/dist/style.css";
import { Copy, Download, Trash2, BookOpen, Loader2, Sparkles, Plus, Minus, ChevronDown, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import LeftSidebar from "../components/sidebar/LeftSidebar";
import AIGeneratorModal from "../components/AIGeneratorModal";
import ExplainModal from "../components/ExplainModal";
import ConfirmModal from "../components/ConfirmModal";
import AlertModal from "../components/AlertModal";
import EdgeBubbleToolbar from "../components/EdgeBubbleToolbar";
import type { EdgeLineStyle } from "../components/EdgeBubbleToolbar";
import NodeBubbleToolbar from "../components/NodeBubbleToolbar";
import { AILoadingOverlay } from "../components/AILoadingState";
import { applyLayout, generateAIFlowchart } from "../services/aiService";
import { applyLayoutByType } from "../utils/advancedLayouts";

import RectangleNode from "../nodes/RectangleNode";
import CircleNode from "../nodes/CircleNode";
import DiamondNode from "../nodes/DiamondNode";
import TextNode from "../nodes/TextNode";
import ArchitectureNode from "../nodes/ArchitectureNode";
import HexagonNode from "../nodes/HexagonNode";
import PentagonNode from "../nodes/PentagonNode";
import TriangleNode from "../nodes/TriangleNode";
import StickyNode from "../nodes/StickyNode";
import ImageNode from "../nodes/ImageNode";

const initialNodes: any[] = [];

interface CanvasSheet {
  id: string;
  name: string;
  nodes: any[];
  edges: any[];
  layoutDirection?: "LR" | "TB";
  layoutType?: string;
}

const createInitialSheet = (): CanvasSheet => ({
  id: `sheet_${Date.now()}`,
  name: "Sheet1",
  nodes: [],
  edges: [],
  layoutDirection: "LR",
  layoutType: "hierarchical",
});

const isDefaultSheetName = (name: string) => /^Sheet\d+$/i.test(name.trim());

const renumberDefaultSheets = (sheets: CanvasSheet[]) => {
  let defaultSheetNumber = 1;

  return sheets.map((sheet) => {
    if (!isDefaultSheetName(sheet.name)) return sheet;

    const nextSheet = {
      ...sheet,
      name: `Sheet${defaultSheetNumber}`,
    };
    defaultSheetNumber += 1;
    return nextSheet;
  });
};

const normalizeUserId = (value: string) =>
  (value || "Guest")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 32) || "Guest";

const inferIconFromLabel = (label: string) => {
  const l = label.toLowerCase();
  if (l.includes("aws") || l.includes("cloud")) return "cloud";
  if (l.includes("db") || l.includes("sql") || l.includes("redis") || l.includes("mongo")) return "database";
  if (l.includes("server") || l.includes("ec2") || l.includes("vm")) return "server";
  if (l.includes("network") || l.includes("router") || l.includes("gateway")) return "network";
  if (l.includes("docker") || l.includes("kubernetes")) return "box";
  if (l.includes("action") || l.includes("workflow")) return "workflow";
  return "box";
};

const inferColorFromIcon = (icon: string) => {
  if (icon === "database") return "amber";
  if (icon === "cloud" || icon === "globe" || icon === "network") return "blue";
  if (icon === "server" || icon === "box") return "emerald";
  if (icon === "zap" || icon === "workflow") return "rose";
  return "violet";
};

const EDGE_BRANCH_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#06b6d4",
  "#ec4899",
  "#84cc16",
  "#f97316",
  "#6366f1",
];

const makePromptTitle = (prompt: string) => {
  const suffix = /\b(architecture|system|platform|api|database|cloud|network)\b/i.test(prompt)
    ? "Architecture"
    : "Process";
  
  let cleaned = prompt
    .replace(/\bstep\s*[- ]?\s*by\s*[- ]?\s*step\b/gi, " ")
    .replace(/\b(process|procedure|workflow|flowchart|flow|architecture|diagram)\s+of\b/gi, " ")
    .replace(/\b(tree\s?map|treemap|tree|hierarchy|hierarchical|mind\s?map|mindmap|radial|hub\s?and\s?spoke|serpentine|snake|zigzag|s[- ]?curve|s shape|s-shaped|horizontal|vertical|left-to-right|top-to-bottom|landscape|portrait|lr|tb|circular|circle layout|layout|structure|way|style)\b/gi, " ")
    .replace(
      /\b(create|generate|make|build|design|show|give|need|want|add|use|with|related|using|for|of|in|to|into|as|a|an|the|images?|photos?|pictures?|visuals?|pexels|diagram|flowchart|flow|architecture|process|procedure|workflow)\b/gi,
      " "
    );

  // Truncate before subclauses
  const truncateIndex = cleaned.search(/\b(since|because|already|know|knowing|if|when|with|using|so|that|but|except|only|like|type|structure|formate|diagram|flowchart)\b/i);
  if (truncateIndex !== -1) {
    cleaned = cleaned.substring(0, truncateIndex);
  }

  cleaned = cleaned.replace(/[^a-zA-Z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return `Generated ${suffix}`;
  const title = cleaned
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");

  const hasConceptNoun = /\b(roadmap|plan|idea|strategy|map|design|overview|guide|schema|layout|db|dbms|control|operation|service|stream|streamline|system)\b/i.test(title);
  return (title.toLowerCase().endsWith(suffix.toLowerCase()) || hasConceptNoun) ? title : `${title} ${suffix}`;
};

const getSharedNodeDimensions = (node: any, compactLayout = false) => {
  let width = 260;
  let height = 100;
  const descLength = node.data?.description?.length || 0;

  if (node.type === "diamond") {
    width = compactLayout ? 230 : 260;
    height = compactLayout ? 230 : 260;
  } else if (node.type === "circle") {
    width = compactLayout ? 210 : 240;
    height = compactLayout ? 210 : 240;
  } else if (node.type === "triangle") {
    width = 280;
    height = 245;
  } else if (node.type === "hexagon") {
    width = 240;
    height = 140;
  } else if (node.type === "pentagon") {
    width = 260;
    height = 260;
  } else if (node.type === "image") {
    width = 280;
    height = 180;
  } else if (node.type === "architecture") {
    width = compactLayout ? 250 : 280;
    height = compactLayout ? 86 : 90;
    if (descLength > 30) {
      height += Math.min(50, Math.ceil(descLength / 35) * 12);
    }
  } else if (node.type === "sticky") {
    width = 160;
    height = 160;
  } else if (node.type === "textNode" || node.type === "freedraw") {
    width = node.data?.isTitle ? Number(node.data?.titleWidth || 1000) : 150;
    height = node.data?.isTitle ? 88 : 50;
  } else if (node.type === "rectangle" || !node.type) {
    width = compactLayout ? 250 : 280;
    height = compactLayout ? 92 : 100;
    if (descLength > 30) {
      height += Math.min(50, Math.ceil(descLength / 30) * 12);
    }
  }
  return { width, height };
};

const readImageFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

const hasDiagramEditChange = (changes: Array<NodeChange | EdgeChange>) =>
  changes.some((change) =>
    ["add", "remove", "position", "dimensions", "reset"].includes(change.type)
  );

const inferSavedLayoutDirection = (savedNodes: any[], savedEdges: any[]): "LR" | "TB" => {
  const positionedNodes = savedNodes.filter((node) => node?.position);
  const verticalNodeHints = positionedNodes.filter(
    (node) => node.sourcePosition === "bottom" || node.targetPosition === "top"
  ).length;
  const horizontalNodeHints = positionedNodes.filter(
    (node) => node.sourcePosition === "right" || node.targetPosition === "left"
  ).length;

  if (verticalNodeHints > horizontalNodeHints) return "TB";
  if (horizontalNodeHints > verticalNodeHints) return "LR";

  const verticalEdgeHints = savedEdges.filter(
    (edge) =>
      String(edge?.sourceHandle || "").startsWith("bottom-") ||
      String(edge?.targetHandle || "").startsWith("top-")
  ).length;
  const horizontalEdgeHints = savedEdges.filter(
    (edge) =>
      String(edge?.sourceHandle || "").startsWith("right-") ||
      String(edge?.targetHandle || "").startsWith("left-")
  ).length;

  return verticalEdgeHints > horizontalEdgeHints ? "TB" : "LR";
};

const isTypingTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName.toLowerCase();
  return (
    tagName === "input" ||
    tagName === "textarea" ||
    tagName === "select" ||
    target.isContentEditable ||
    target.closest('[contenteditable="true"]') !== null
  );
};

const assignDynamicHandles = (workingNodes: any[], edgesForRender: any[], isHorizontal: boolean) => {
  const getNodeDimensions = (node: any) => {
    let width = 260;
    let height = 100;
    const descLength = node.data?.description?.length || 0;
    const compactLayout = workingNodes.length >= 12;

    if (node.type === "diamond") {
      width = compactLayout ? 230 : 260;
      height = compactLayout ? 230 : 260;
    } else if (node.type === "circle") {
      width = compactLayout ? 210 : 240;
      height = compactLayout ? 210 : 240;
    } else if (node.type === "triangle") {
      width = 280;
      height = 245;
    } else if (node.type === "hexagon") {
      width = 240;
      height = 140;
    } else if (node.type === "pentagon") {
      width = 260;
      height = 260;
    } else if (node.type === "image") {
      width = 280;
      height = 180;
    } else if (node.type === "architecture") {
      width = compactLayout ? 250 : 280;
      height = compactLayout ? 86 : 90;
      if (descLength > 30) {
        height += Math.min(50, Math.ceil(descLength / 35) * 12);
      }
    } else if (node.type === "sticky") {
      width = 160;
      height = 160;
    } else if (node.type === "textNode" || node.type === "freedraw") {
      width = node.data?.isTitle ? Number(node.data?.titleWidth || 1000) : 150;
      height = node.data?.isTitle ? 88 : 50;
    } else if (node.type === "rectangle" || !node.type) {
      width = compactLayout ? 250 : 280;
      height = compactLayout ? 92 : 100;
      if (descLength > 30) {
        height += Math.min(50, Math.ceil(descLength / 30) * 12);
      }
    }
    return { width, height };
  };

  const getHandleIndex = (i: number, k: number) => {
    if (k <= 1) return 2;
    if (k === 2) return i === 0 ? 1 : 3;
    if (k === 3) return i === 0 ? 0 : i === 1 ? 2 : 4;
    if (k === 4) return i === 0 ? 0 : i === 1 ? 1 : i === 2 ? 3 : 4;
    return Math.min(4, Math.floor((i / (k - 1)) * 4));
  };

  const edgesWithFaces = edgesForRender.map((edge) => {
    const sourceNode = workingNodes.find((n) => n.id === edge.source);
    const targetNode = workingNodes.find((n) => n.id === edge.target);

    let sourceFace = isHorizontal ? "right" : "bottom";
    let targetFace = isHorizontal ? "left" : "top";

    if (sourceNode && targetNode) {
      const sourceWidth = getNodeDimensions(sourceNode).width;
      const sourceHeight = getNodeDimensions(sourceNode).height;
      const targetWidth = getNodeDimensions(targetNode).width;
      const targetHeight = getNodeDimensions(targetNode).height;

      const sx = sourceNode.position.x + sourceWidth / 2;
      const sy = sourceNode.position.y + sourceHeight / 2;
      const tx = targetNode.position.x + targetWidth / 2;
      const ty = targetNode.position.y + targetHeight / 2;

      const dx = tx - sx;
      const dy = ty - sy;

      const colGap = 120;
      const rowGap = 110;

      if (isHorizontal) {
        if (Math.abs(dx) < 30) {
          if (dy > 0) {
            sourceFace = "bottom";
            targetFace = "top";
          } else {
            sourceFace = "top";
            targetFace = "bottom";
          }
        } else {
          sourceFace = dx > 0 ? "right" : "left";
          targetFace = dx > 0 ? "left" : "right";
          
          if (Math.abs(dy) > Math.abs(dx)) {
            sourceFace = dy > 0 ? "bottom" : "top";
          }
        }
      } else {
        if (Math.abs(dx) < 30) {
          if (Math.abs(dy) < rowGap * 1.5) {
            if (dy > 0) {
              sourceFace = "bottom";
              targetFace = "top";
            } else {
              sourceFace = "top";
              targetFace = "bottom";
            }
          } else {
            const routeSide = "right";
            sourceFace = routeSide;
            targetFace = routeSide;
          }
        } else if (Math.abs(dy) < 30) {
          if (Math.abs(dx) < colGap * 1.5) {
            if (dx > 0) {
              sourceFace = "right";
              targetFace = "left";
            } else {
              sourceFace = "left";
              targetFace = "right";
            }
          } else {
            const routeSide = sy < 400 ? "bottom" : "top";
            sourceFace = routeSide;
            targetFace = routeSide;
          }
        } else {
          const isMultiRow = Math.abs(dy) >= rowGap * 1.5;
          if (dy > 0) {
            sourceFace = isMultiRow ? (dx > 0 ? "right" : "left") : "bottom";
            targetFace = "top";
          } else {
            sourceFace = isMultiRow ? (dx > 0 ? "right" : "left") : "top";
            targetFace = "bottom";
          }
        }
      }
    }

    return {
      edge,
      sourceFace,
      targetFace,
      sourceNode,
      targetNode,
    };
  });

  const outgoingGroups = new Map<string, Array<any>>();
  const incomingGroups = new Map<string, Array<any>>();

  edgesWithFaces.forEach((item) => {
    if (item.sourceNode) {
      const key = `${item.edge.source}-${item.sourceFace}`;
      const group = outgoingGroups.get(key) || [];
      group.push(item);
      outgoingGroups.set(key, group);
    }
    if (item.targetNode) {
      const key = `${item.edge.target}-${item.targetFace}`;
      const group = incomingGroups.get(key) || [];
      group.push(item);
      incomingGroups.set(key, group);
    }
  });

  outgoingGroups.forEach((group, key) => {
    const face = key.substring(key.lastIndexOf("-") + 1);
    if (face === "top" || face === "bottom") {
      group.sort((a, b) => {
        const ax = a.targetNode?.position?.x ?? 0;
        const bx = b.targetNode?.position?.x ?? 0;
        return ax - bx;
      });
    } else {
      group.sort((a, b) => {
        const ay = a.targetNode?.position?.y ?? 0;
        const by = b.targetNode?.position?.y ?? 0;
        return ay - by;
      });
    }
  });

  incomingGroups.forEach((group, key) => {
    const face = key.substring(key.lastIndexOf("-") + 1);
    if (face === "top" || face === "bottom") {
      group.sort((a, b) => {
        const ax = a.sourceNode?.position?.x ?? 0;
        const bx = b.sourceNode?.position?.x ?? 0;
        return ax - bx;
      });
    } else {
      group.sort((a, b) => {
        const ay = a.sourceNode?.position?.y ?? 0;
        const by = b.sourceNode?.position?.y ?? 0;
        return ay - by;
      });
    }
  });

  const sourceHandleMap = new Map<string, string>();
  const targetHandleMap = new Map<string, string>();

  outgoingGroups.forEach((group, key) => {
    const face = key.substring(key.lastIndexOf("-") + 1);
    const k = group.length;
    group.forEach((item, index) => {
      const handleIndex = getHandleIndex(index, k);
      sourceHandleMap.set(item.edge.id, `${face}-${handleIndex}-source`);
    });
  });

  incomingGroups.forEach((group, key) => {
    const face = key.substring(key.lastIndexOf("-") + 1);
    const k = group.length;
    group.forEach((item, index) => {
      const handleIndex = getHandleIndex(index, k);
      targetHandleMap.set(item.edge.id, `${face}-${handleIndex}-target`);
    });
  });

  return edgesForRender.map((edge) => {
    const sourceHandle = sourceHandleMap.get(edge.id) || (isHorizontal ? "right-2-source" : "bottom-2-source");
    const targetHandle = targetHandleMap.get(edge.id) || (isHorizontal ? "left-2-target" : "top-2-target");
    return {
      ...edge,
      sourceHandle,
      targetHandle,
    };
  });
};

interface CustomSmoothStepEdgeProps {
  id: string;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  sourcePosition: any;
  targetPosition: any;
  style?: React.CSSProperties;
  markerEnd?: string;
  label?: React.ReactNode;
  labelStyle?: React.CSSProperties;
  labelBgStyle?: React.CSSProperties;
}

const CustomSmoothStepEdge = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  label,
  labelStyle,
  labelBgStyle,
}: CustomSmoothStepEdgeProps) => {
  const getHash = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash);
  };

  const hash = getHash(id);
  // Expand routing slots to 13 to prevent parallel edges from sharing slots,
  // and use a compact 9px step size to keep them clearly separated in the gaps.
  const offset = ((hash % 13) - 6) * 9;

  const isVertical = sourcePosition === "bottom" || sourcePosition === "top";

  const centerY = isVertical
    ? sourceY + (targetY - sourceY) / 2 + offset
    : undefined;

  const centerX = !isVertical
    ? sourceX + (targetX - sourceX) / 2 + offset
    : undefined;

  const [path, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    centerY,
    centerX,
    borderRadius: 8,
  });

  return (
    <>
      <path
        d={path}
        fill="none"
        stroke="transparent"
        strokeWidth={28}
        className="react-flow__edge-interaction"
        style={{ cursor: "pointer", pointerEvents: "stroke" }}
      />
      <path
        id={id}
        style={style}
        className="react-flow__edge-path"
        d={path}
        fill="none"
        markerEnd={markerEnd}
      />
      {label ? (
        <EdgeLabelRenderer>
          <div
            className="nodrag nopan absolute rounded border px-2 py-1 text-[10px] font-bold shadow-sm"
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              background: "#ffffff",
              borderColor: "#cbd5e1",
              pointerEvents: "all",
              ...(labelBgStyle || {}),
              ...(labelStyle || {}),
            }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      ) : null}
    </>
  );
};

const edgeTypes = {
  smoothstep: CustomSmoothStepEdge,
};

const EXPORT_PADDING = 160;
const EXPORT_MAX_CANVAS_SIDE = 16000;
const EXPORT_TARGET_SCALE = 3;

const getDiagramExportConfig = (nodes: any[]) => {
  const nodesBounds = getNodesBounds(nodes);
  const contentWidth = Math.max(1, nodesBounds.width);
  const contentHeight = Math.max(1, nodesBounds.height);
  const width = Math.ceil(contentWidth + EXPORT_PADDING * 2);
  const height = Math.ceil(contentHeight + EXPORT_PADDING * 2);
  const maxPixelRatio = Math.max(1, Math.floor(EXPORT_MAX_CANVAS_SIDE / Math.max(width, height)));
  const pixelRatio = Math.min(EXPORT_TARGET_SCALE, maxPixelRatio);

  return {
    width,
    height,
    pixelRatio,
    style: {
      width: `${width}px`,
      height: `${height}px`,
      transform: `translate(${EXPORT_PADDING - nodesBounds.x}px, ${EXPORT_PADDING - nodesBounds.y}px)`,
      transformOrigin: "top left",
    },
  };
};

const normalizeTitleText = (value: unknown) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(architecture|process|workflow|flowchart|diagram)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();

const estimateTitleWidth = (label: unknown) => {
  const textLength = String(label || "").trim().length;
  return Math.min(900, Math.max(320, textLength * 30));
};

function FlowCanvas() {
  const [showAI, setShowAI] = useState(false);
  const [flowDirection] = useState<"TB" | "LR">("TB");
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null);

  const [nodes, setNodes] = useNodesState(initialNodes);
  const [edges, setEdges] = useEdgesState([]);

  const [isExplaining, setIsExplaining] = useState(false);
  const [explanation, setExplanation] = useState("");
  const [showExplainModal, setShowExplainModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [alertConfig, setAlertConfig] = useState<{isOpen: boolean, title: string, message: string, type: "info" | "error"}>({ isOpen: false, title: "", message: "", type: "info" });
  const [aiLoadingStatus, setAiLoadingStatus] = useState<"generating" | "optimizing" | "layouting" | "complete" | null>(null);
  const [currentLayout, setCurrentLayout] = useState<string>("hierarchical");
  const layoutDirectionRef = useRef<"LR" | "TB">("LR");

  // ChatGPT-style Generation History state and callbacks
  const [historyList, setHistoryList] = useState<any[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("flowmind_history");
      if (saved) {
        setHistoryList(JSON.parse(saved));
      }
    } catch (e) {
      console.error("Failed to load history list", e);
    }
  }, []);

  const addToHistory = useCallback((prompt: string, title: string, nodes: any[], edges: any[]) => {
    setHistoryList((prev) => {
      // De-duplicate: filter out previous entries with identical title or prompt
      const filtered = prev.filter(
        (item) => item.title.toLowerCase() !== title.toLowerCase() && item.prompt.toLowerCase() !== prompt.toLowerCase()
      );
      const newItem = {
        id: Date.now().toString(),
        prompt,
        title,
        nodes,
        edges,
        timestamp: Date.now(),
      };
      const updated = [newItem, ...filtered];
      localStorage.setItem("flowmind_history", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const handleSelectHistoryItem = useCallback((item: any) => {
    setNodes(item.nodes);
    setEdges(item.edges);
    setHistoryList((prev) => {
      const filtered = prev.filter((h) => h.id !== item.id);
      const updatedItem = {
        ...item,
        timestamp: Date.now(),
      };
      const updated = [updatedItem, ...filtered];
      localStorage.setItem("flowmind_history", JSON.stringify(updated));
      return updated;
    });
    setTimeout(() => {
      if (reactFlowInstance) {
        reactFlowInstance.fitView({ padding: 0.1 });
      }
    }, 150);
  }, [setNodes, setEdges, reactFlowInstance]);

  const handleDeleteHistoryItem = useCallback((id: string) => {
    setHistoryList((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      localStorage.setItem("flowmind_history", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistoryList([]);
    localStorage.removeItem("flowmind_history");
  }, []);

  const [activeEdgeType, setActiveEdgeType] = useState<"straight" | "smoothstep" | "default" | "animated" | "plain" | "step">("smoothstep");

  // Floating toolbars
  const [activeToolbarEdgeId, setActiveToolbarEdgeId] = useState<string | null>(null);
  const [edgeToolbarPos, setEdgeToolbarPos] = useState<{ x: number; y: number } | null>(null);
  const [nodeToolbarShowText, setNodeToolbarShowText] = useState(false);

  // Premium whiteboard features
  const diagramName = "FlowMind Architecture";
  const [zoomValue, setZoomValue] = useState(1);
  const [showExportDropdown, setShowExportDropdown] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isCopyingCanvas, setIsCopyingCanvas] = useState(false);
  const [activeToolbarNodeId, setActiveToolbarNodeId] = useState<string | null>(null);
  const hasCanvasContent = nodes.length > 0;
  const isCanvasBusy = isGeneratingAI || isExplaining || isExporting || isCopyingCanvas || Boolean(aiLoadingStatus);
  const actionLockRef = useRef(false);
  const beginExclusiveAction = useCallback(() => {
    if (actionLockRef.current || isCanvasBusy) return false;
    actionLockRef.current = true;
    return true;
  }, [isCanvasBusy]);
  const endExclusiveAction = useCallback(() => {
    actionLockRef.current = false;
  }, []);

  // Undo / Redo History States
  const historyRef = useRef<{ nodes: any[]; edges: any[] }[]>([]);
  const redoRef = useRef<{ nodes: any[]; edges: any[] }[]>([]);
  const isHistoryNavigating = useRef(false);
  const clipboardRef = useRef<{ nodes: any[]; edges: any[] } | null>(null);
  const isSwitchingSheetRef = useRef(false);
  const [activeUserId] = useState(() =>
    normalizeUserId(localStorage.getItem("flowmind_active_user") || "Guest")
  );
  const userStorageKey = useCallback(
    (key: string) => `flowmind_user_${activeUserId}_${key}`,
    [activeUserId]
  );
  const [sheets, setSheets] = useState<CanvasSheet[]>(() => {
    const userId = normalizeUserId(localStorage.getItem("flowmind_active_user") || "Guest");
    const keyFor = (key: string) => `flowmind_user_${userId}_${key}`;
    const savedSheets = localStorage.getItem(keyFor("sheets")) || localStorage.getItem("flowmind_sheets");
    if (savedSheets) {
      try {
        const parsed = JSON.parse(savedSheets);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        /* ignore corrupted saved sheets */
      }
    }

    const savedNodes = localStorage.getItem(keyFor("nodes")) || localStorage.getItem("flowmind_nodes");
    const savedEdges = localStorage.getItem(keyFor("edges")) || localStorage.getItem("flowmind_edges");
    return [
      {
        ...createInitialSheet(),
        nodes: savedNodes ? JSON.parse(savedNodes) : [],
        edges: savedEdges ? JSON.parse(savedEdges) : [],
        layoutDirection: inferSavedLayoutDirection(
          savedNodes ? JSON.parse(savedNodes) : [],
          savedEdges ? JSON.parse(savedEdges) : []
        ),
      },
    ];
  });
  const [activeSheetId, setActiveSheetId] = useState(() => {
    const userId = normalizeUserId(localStorage.getItem("flowmind_active_user") || "Guest");
    return localStorage.getItem(`flowmind_user_${userId}_active_sheet`) || localStorage.getItem("flowmind_active_sheet") || sheets[0]?.id || "sheet_1";
  });

  useEffect(() => {
    if (!hasCanvasContent) {
      setShowExportDropdown(false);
    }
  }, [hasCanvasContent]);
  const saveHistoryState = useCallback((newNodes: any[], newEdges: any[]) => {
    if (isHistoryNavigating.current) return;
    const maxHistory = 50;
    const lastState = historyRef.current[historyRef.current.length - 1];
    if (
      !lastState ||
      JSON.stringify(lastState.nodes) !== JSON.stringify(newNodes) ||
      JSON.stringify(lastState.edges) !== JSON.stringify(newEdges)
    ) {
      historyRef.current.push({
        nodes: JSON.parse(JSON.stringify(newNodes)),
        edges: JSON.parse(JSON.stringify(newEdges)),
      });
      if (historyRef.current.length > maxHistory) {
        historyRef.current.shift();
      }
      redoRef.current = [];
    }
  }, []);

  const undo = useCallback(() => {
    if (historyRef.current.length <= 1) return;
    isHistoryNavigating.current = true;
    const currentState = historyRef.current.pop();
    if (currentState) {
      redoRef.current.push(currentState);
    }
    const prevState = historyRef.current[historyRef.current.length - 1];
    if (prevState) {
      setNodes(JSON.parse(JSON.stringify(prevState.nodes)));
      setEdges(JSON.parse(JSON.stringify(prevState.edges)));
    }
    setTimeout(() => {
      isHistoryNavigating.current = false;
    }, 50);
  }, [setNodes, setEdges]);

  const redo = useCallback(() => {
    if (redoRef.current.length === 0) return;
    isHistoryNavigating.current = true;
    const nextState = redoRef.current.pop();
    if (nextState) {
      historyRef.current.push(nextState);
      setNodes(JSON.parse(JSON.stringify(nextState.nodes)));
      setEdges(JSON.parse(JSON.stringify(nextState.edges)));
    }
    setTimeout(() => {
      isHistoryNavigating.current = false;
    }, 50);
  }, [setNodes, setEdges]);

  const pushStateToHistory = useCallback((currentNodes = nodes, currentEdges = edges) => {
    saveHistoryState(currentNodes, currentEdges);
  }, [nodes, edges, saveHistoryState]);

  const handleNodesChange = useCallback((changes: NodeChange[]) => {
    setNodes((currentNodes) => {
      const nextNodes = applyNodeChanges(changes, currentNodes);
      if (hasDiagramEditChange(changes)) {
        setTimeout(() => pushStateToHistory(nextNodes, edges), 80);
      }
      return nextNodes;
    });
  }, [edges, pushStateToHistory, setNodes]);

  const handleEdgesChange = useCallback((changes: EdgeChange[]) => {
    setEdges((currentEdges) => {
      const nextEdges = applyEdgeChanges(changes, currentEdges);
      if (hasDiagramEditChange(changes)) {
        setTimeout(() => pushStateToHistory(nodes, nextEdges), 80);
      }
      return nextEdges;
    });
  }, [nodes, pushStateToHistory, setEdges]);

  // Image node update callback
  useEffect(() => {
    const handler = (e: any) => {
      const { nodeId, data: updatedData } = e.detail;
      setNodes((nds) => {
        const next = nds.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, ...updatedData } } : n));
        setTimeout(() => pushStateToHistory(next, edges), 50);
        return next;
      });
    };
    window.addEventListener("flowmind-update-node-data", handler);
    return () => window.removeEventListener("flowmind-update-node-data", handler);
  }, [setNodes, edges, pushStateToHistory]);

  const showAlert = (title: string, message: string, type: "info" | "error" = "info") => {
    setAlertConfig({ isOpen: true, title, message, type });
  };

  const fitDiagramToCanvas = useCallback((duration = 700) => {
    if (!reactFlowInstance) return;

    window.setTimeout(() => {
      reactFlowInstance.fitView({
        padding: 0.16,
        minZoom: 0.05,
        maxZoom: 0.9,
        duration,
      });
      const viewport = reactFlowInstance.getViewport?.();
      if (viewport?.zoom) {
        setZoomValue(viewport.zoom);
      }
    }, 120);
  }, [reactFlowInstance]);

  // Load active sheet from LocalStorage
  useEffect(() => {
    const activeSheet = sheets.find((sheet) => sheet.id === activeSheetId) || sheets[0];
    if (!activeSheet) return;

    if (activeSheet.id !== activeSheetId) {
      setActiveSheetId(activeSheet.id);
      return;
    }

    isSwitchingSheetRef.current = true;
    layoutDirectionRef.current =
      activeSheet.layoutDirection ||
      inferSavedLayoutDirection(activeSheet.nodes || [], activeSheet.edges || []);
    setNodes(JSON.parse(JSON.stringify(activeSheet.nodes || [])));
    setEdges(JSON.parse(JSON.stringify(activeSheet.edges || [])));
    setCurrentLayout(activeSheet.layoutType || "hierarchical");
    historyRef.current = [{
      nodes: JSON.parse(JSON.stringify(activeSheet.nodes || [])),
      edges: JSON.parse(JSON.stringify(activeSheet.edges || [])),
    }];
    redoRef.current = [];
    setActiveToolbarNodeId(null);
    setActiveToolbarEdgeId(null);
    setNodeToolbarShowText(false);
    setTimeout(() => {
      isSwitchingSheetRef.current = false;
    }, 0);
    fitDiagramToCanvas(650);
  }, [activeSheetId, fitDiagramToCanvas, setEdges, setNodes]);

  // Auto-Save active sheet to LocalStorage
  useEffect(() => {
    if (isSwitchingSheetRef.current) return;

    setSheets((currentSheets) => {
      const nextSheets = currentSheets.map((sheet) =>
        sheet.id === activeSheetId
          ? {
              ...sheet,
              nodes: JSON.parse(JSON.stringify(nodes)),
              edges: JSON.parse(JSON.stringify(edges)),
              layoutDirection: layoutDirectionRef.current,
              layoutType: currentLayout,
            }
          : sheet
      );
      localStorage.setItem(userStorageKey("sheets"), JSON.stringify(nextSheets));
      localStorage.setItem(userStorageKey("active_sheet"), activeSheetId);
      localStorage.setItem(userStorageKey("nodes"), JSON.stringify(nodes));
      localStorage.setItem(userStorageKey("edges"), JSON.stringify(edges));
      return nextSheets;
    });
  }, [nodes, edges, activeSheetId, userStorageKey, currentLayout]);

  useEffect(() => {
    localStorage.setItem(userStorageKey("sheets"), JSON.stringify(sheets));
  }, [sheets, userStorageKey]);

  // Dynamic edge branch coloring and stroke enhancement with handle distribution
  useEffect(() => {
    if (isSwitchingSheetRef.current) return;
    if (nodes.length === 0 || edges.length === 0) return;

    const isHorizontal = layoutDirectionRef.current === "LR";
    const generatedEdges = edges.filter((edge) => !edge.data?.manual);
    const manualEdges = edges.filter((edge) => edge.data?.manual);
    const dynamicEdges = [
      ...assignDynamicHandles(nodes, generatedEdges, isHorizontal),
      ...manualEdges,
    ];

    const branchColorByEdgeId = new Map<string, string>();
    const renderOutgoing = new Map<string, any[]>();
    const renderIndegree = new Map(nodes.map((node) => [node.id, 0]));

    dynamicEdges.forEach((edge) => {
      const outgoing = renderOutgoing.get(edge.source) || [];
      outgoing.push(edge);
      renderOutgoing.set(edge.source, outgoing);
      renderIndegree.set(edge.target, (renderIndegree.get(edge.target) || 0) + 1);
    });

    const renderRoots = nodes.filter(
      (node) => (renderIndegree.get(node.id) || 0) === 0 && (renderOutgoing.get(node.id) || []).length > 0
    );
    let nextBranchColor = 0;

    const colorBranch = (startEdge: any, color: string) => {
      const queue = [startEdge];
      const visitedEdges = new Set<string>();

      while (queue.length > 0) {
        const currentEdge = queue.shift();
        if (!currentEdge || visitedEdges.has(currentEdge.id)) continue;
        visitedEdges.add(currentEdge.id);

        if (!branchColorByEdgeId.has(currentEdge.id)) {
          branchColorByEdgeId.set(currentEdge.id, color);
        }

        (renderOutgoing.get(currentEdge.target) || []).forEach((childEdge) => {
          if (!branchColorByEdgeId.has(childEdge.id)) queue.push(childEdge);
        });
      }
    };

    renderRoots.forEach((root) => {
      (renderOutgoing.get(root.id) || []).forEach((edge) => {
        const color = EDGE_BRANCH_COLORS[nextBranchColor % EDGE_BRANCH_COLORS.length];
        nextBranchColor += 1;
        colorBranch(edge, color);
      });
    });

    dynamicEdges.forEach((edge) => {
      if (branchColorByEdgeId.has(edge.id)) return;
      const color = EDGE_BRANCH_COLORS[nextBranchColor % EDGE_BRANCH_COLORS.length];
      nextBranchColor += 1;
      colorBranch(edge, color);
    });

    let hasChanges = false;
    const nextEdges = dynamicEdges.map((edge) => {
      if (edge.data?.manual || edge.data?.customized) return edge;
      const labelText = String(edge.label || "").toLowerCase();
      const isFailure = /\b(fail|error|reject|invalid|cancel|no)\b/.test(labelText);
      const stroke = isFailure
        ? "#e11d48"
        : branchColorByEdgeId.get(edge.id) || "#64748b";
      const isDotted = isFailure;

      const currentStroke = edge.style?.stroke;
      const currentStrokeWidth = edge.style?.strokeWidth;
      const currentDash = edge.style?.strokeDasharray;
      const currentMarkerColor = typeof edge.markerEnd === "object" && edge.markerEnd !== null && "color" in edge.markerEnd
        ? (edge.markerEnd as any).color
        : undefined;

      const originalEdge = edges.find(e => e.id === edge.id);
      const handlesChanged = originalEdge?.sourceHandle !== edge.sourceHandle || originalEdge?.targetHandle !== edge.targetHandle;

      if (
        currentStroke !== stroke ||
        currentStrokeWidth !== 2.5 ||
        currentDash !== (isDotted ? "5,5" : undefined) ||
        currentMarkerColor !== stroke ||
        edge.animated ||
        handlesChanged
      ) {
        hasChanges = true;
        return {
          ...edge,
          animated: false,
          style: {
            ...edge.style,
            stroke,
            strokeWidth: 2.5,
            strokeDasharray: isDotted ? "5,5" : undefined,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: stroke,
            width: 10,
            height: 10,
          },
        };
      }
      return edge;
    });

    if (hasChanges) {
      setEdges(nextEdges);
    }
  }, [nodes, edges, setEdges]);

  const isInputFocused = () => {
    return isTypingTarget(document.activeElement);
  };

  // Listen for double-click on node text to open text editor
  useEffect(() => {
    const onEditNodeText = (e: Event) => {
      const nodeId = (e as CustomEvent<{ nodeId: string }>).detail?.nodeId;
      if (!nodeId) return;
      setActiveToolbarEdgeId(null);
      setNodeToolbarShowText(true);
      setActiveToolbarNodeId(nodeId);
    };
    window.addEventListener("flowmind-edit-node-text", onEditNodeText);
    return () => window.removeEventListener("flowmind-edit-node-text", onEditNodeText);
  }, []);

  // Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (isInputFocused() || isTypingTarget(e.target)) return;

      const isCtrl = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const latestNodes = reactFlowInstance?.getNodes?.() ?? nodes;
      const latestEdges = reactFlowInstance?.getEdges?.() ?? edges;
      const selectedNodes = latestNodes.filter((n: any) => n.selected);
      const selectedNodeIds = selectedNodes.map((n: any) => n.id);
      const selectedNodeIdSet = new Set(selectedNodeIds);
      const selectedEdges = latestEdges.filter(
        (edge: any) =>
          edge.selected ||
          (selectedNodeIdSet.has(edge.source) && selectedNodeIdSet.has(edge.target))
      );

      // Ctrl + A : Select All
      if (isCtrl && key === "a") {
        e.preventDefault();
        setNodes((nds) => nds.map((n) => ({ ...n, selected: true })));
        setEdges((eds) => eds.map((edge) => ({ ...edge, selected: true })));
        setActiveToolbarNodeId(null);
        setActiveToolbarEdgeId(null);
        setNodeToolbarShowText(false);
        return;
      }

      // Ctrl + C : Copy selected elements
      if (isCtrl && key === "c") {
        if (selectedNodes.length === 0 && selectedEdges.length === 0) return;
        e.preventDefault();
        clipboardRef.current = {
          nodes: JSON.parse(JSON.stringify(selectedNodes)),
          edges: JSON.parse(JSON.stringify(selectedEdges)),
        };
        return;
      }

      // Ctrl + X : Cut selected elements
      if (isCtrl && key === "x") {
        if (selectedNodes.length === 0 && selectedEdges.length === 0) return;
        e.preventDefault();
        clipboardRef.current = {
          nodes: JSON.parse(JSON.stringify(selectedNodes)),
          edges: JSON.parse(JSON.stringify(selectedEdges)),
        };
        const nextNodes = latestNodes.filter((n: any) => !selectedNodeIdSet.has(n.id));
        const nextEdges = latestEdges.filter(
          (edge: any) =>
            !edge.selected &&
            !selectedNodeIdSet.has(edge.source) &&
            !selectedNodeIdSet.has(edge.target)
        );
        setNodes(nextNodes);
        setEdges(nextEdges);
        setTimeout(() => pushStateToHistory(nextNodes, nextEdges), 50);
        return;
      }

      // Ctrl + V : Paste copied elements
      if (isCtrl && key === "v") {
        if (!clipboardRef.current || clipboardRef.current.nodes.length === 0) return;
        e.preventDefault();
        const timestamp = Date.now();
        const idMap = new Map<string, string>();
        const pastedNodes = clipboardRef.current.nodes.map((node: any, index: number) => {
          const nextId = `paste_${timestamp}_${index}_${node.id}`;
          idMap.set(node.id, nextId);
          return {
            ...node,
            id: nextId,
            selected: true,
            position: {
              x: (node.position?.x ?? 0) + 60,
              y: (node.position?.y ?? 0) + 60,
            },
            data: { ...(node.data || {}) },
          };
        });
        const pastedEdges = clipboardRef.current.edges
          .filter((edge: any) => idMap.has(edge.source) && idMap.has(edge.target))
          .map((edge: any, index: number) => ({
            ...edge,
            id: `paste_edge_${timestamp}_${index}_${edge.id}`,
            source: idMap.get(edge.source),
            target: idMap.get(edge.target),
            selected: true,
          }));
        const nextNodes = [
          ...latestNodes.map((node: any) => ({ ...node, selected: false })),
          ...pastedNodes,
        ];
        const nextEdges = [
          ...latestEdges.map((edge: any) => ({ ...edge, selected: false })),
          ...pastedEdges,
        ];
        setNodes(nextNodes);
        setEdges(nextEdges);
        setTimeout(() => pushStateToHistory(nextNodes, nextEdges), 50);
        return;
      }

      // Ctrl + D : Duplicate selected elements
      if (isCtrl && key === "d") {
        if (selectedNodes.length === 0) return;
        e.preventDefault();
        const timestamp = Date.now();
        const idMap = new Map<string, string>();
        const duplicatedNodes = selectedNodes.map((node: any, index: number) => {
          const nextId = `duplicate_${timestamp}_${index}_${node.id}`;
          idMap.set(node.id, nextId);
          return {
            ...JSON.parse(JSON.stringify(node)),
            id: nextId,
            selected: true,
            position: {
              x: (node.position?.x ?? 0) + 60,
              y: (node.position?.y ?? 0) + 60,
            },
          };
        });
        const duplicatedEdges = selectedEdges
          .filter((edge: any) => idMap.has(edge.source) && idMap.has(edge.target))
          .map((edge: any, index: number) => ({
            ...JSON.parse(JSON.stringify(edge)),
            id: `duplicate_edge_${timestamp}_${index}_${edge.id}`,
            source: idMap.get(edge.source),
            target: idMap.get(edge.target),
            selected: true,
          }));
        const nextNodes = [
          ...latestNodes.map((node: any) => ({ ...node, selected: false })),
          ...duplicatedNodes,
        ];
        const nextEdges = [
          ...latestEdges.map((edge: any) => ({ ...edge, selected: false })),
          ...duplicatedEdges,
        ];
        setNodes(nextNodes);
        setEdges(nextEdges);
        setTimeout(() => pushStateToHistory(nextNodes, nextEdges), 50);
        return;
      }

      // Ctrl + 0 : Fit diagram to screen
      if (isCtrl && key === "0") {
        e.preventDefault();
        reactFlowInstance?.fitView({ padding: 0.08, minZoom: 0.1, maxZoom: 1.2, duration: 500 });
        return;
      }

      // Ctrl + Z : Undo
      if (isCtrl && !e.shiftKey && key === "z") {
        e.preventDefault();
        if (e.repeat) return;
        undo();
        return;
      }

      // Ctrl + Y : Redo
      if (isCtrl && key === "y") {
        e.preventDefault();
        if (e.repeat) return;
        redo();
        return;
      }

      // Ctrl + Shift + Z : Redo (alternate)
      if (isCtrl && e.shiftKey && key === "z") {
        e.preventDefault();
        if (e.repeat) return;
        redo();
        return;
      }

      // Escape : Close toolbars
      if (e.key === "Escape") {
        setActiveToolbarNodeId(null);
        setActiveToolbarEdgeId(null);
        setNodeToolbarShowText(false);
        return;
      }

      // Delete or Backspace : Delete Selected Elements
      if (e.key === "Delete" || e.key === "Backspace") {
        if (e.repeat) return;
        const hasSelectedEdges = latestEdges.some((edge: any) => edge.selected);

        if (selectedNodeIds.length === 0 && !hasSelectedEdges) return;

        e.preventDefault();
        const nextNodes = latestNodes.filter((n: any) => !n.selected);
        const nextEdges = latestEdges.filter(
          (edge: any) =>
            !edge.selected &&
            !selectedNodeIdSet.has(edge.source) &&
            !selectedNodeIdSet.has(edge.target)
        );
        setNodes(nextNodes);
        setEdges(nextEdges);
        setActiveToolbarNodeId(null);
        setActiveToolbarEdgeId(null);
        setTimeout(() => pushStateToHistory(nextNodes, nextEdges), 50);
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [nodes, edges, reactFlowInstance, undo, redo, pushStateToHistory, setNodes, setEdges]);

  const getEdgeToolbarStyle = (): React.CSSProperties => {
    if (!activeToolbarEdgeId || !edgeToolbarPos) return { display: "none" };
    const bounds = reactFlowWrapper.current?.getBoundingClientRect();
    const canvasWidth = bounds?.width ?? window.innerWidth;
    const canvasHeight = bounds?.height ?? window.innerHeight;
    const x = Math.min(Math.max(edgeToolbarPos.x, 280), Math.max(280, canvasWidth - 280));
    const y = Math.min(Math.max(edgeToolbarPos.y, 80), Math.max(80, canvasHeight - 80));
    const shouldOpenAbove = y > canvasHeight - 190;

    return {
      position: "absolute",
      left: `${x}px`,
      top: `${y}px`,
      transform: shouldOpenAbove ? "translate(-50%, -110%)" : "translate(-50%, 12px)",
      zIndex: 1000,
      pointerEvents: "auto",
    };
  };

  const getToolbarStyle = () => {
    if (!activeToolbarNodeId || !reactFlowInstance) return { display: "none" };
    const node = nodes.find(n => n.id === activeToolbarNodeId);
    if (!node) return { display: "none" };

    const { x: vpX, y: vpY, zoom } = reactFlowInstance.getViewport();
    
    const getDimsHelper = (type: string) => {
      if (type === "diamond" || type === "circle" || type === "pentagon") return { w: 260, h: 260 };
      if (type === "triangle") return { w: 280, h: 245 };
      if (type === "hexagon") return { w: 240, h: 140 };
      if (type === "sticky") return { w: 160, h: 160 };
      if (type === "textNode" || type === "freedraw") return { w: 150, h: 50 };
      if (type === "image") return { w: 280, h: 180 };
      return { w: 260, h: 100 }; // rectangle / architecture
    };
    
    const dims = getDimsHelper(node.type || "rectangle");
    const nodeWidth = node.width || dims.w;
    const nodeHeight = node.height || dims.h;
    const bounds = reactFlowWrapper.current?.getBoundingClientRect();
    const canvasWidth = bounds?.width ?? window.innerWidth;
    const canvasHeight = bounds?.height ?? window.innerHeight;

    const nodeCenterX = node.position.x * zoom + vpX + (nodeWidth / 2) * zoom;
    const nodeTop = node.position.y * zoom + vpY;
    const nodeBottom = nodeTop + nodeHeight * zoom;
    const left = Math.min(Math.max(nodeCenterX, 260), Math.max(260, canvasWidth - 260));
    const shouldOpenBelow = nodeTop < 170;
    const top = shouldOpenBelow
      ? Math.min(Math.max(nodeBottom + 12, 80), Math.max(80, canvasHeight - 90))
      : Math.min(Math.max(nodeTop - 12, 170), Math.max(170, canvasHeight - 90));

    return {
      position: "absolute" as const,
      left: `${left}px`,
      top: `${top}px`,
      transform: shouldOpenBelow ? "translate(-50%, 0)" : "translate(-50%, -100%)",
      zIndex: 1000,
      pointerEvents: "auto" as const,
    };
  };

  const executeClearCanvas = () => {
    const activeSheetIndex = sheets.findIndex((sheet) => sheet.id === activeSheetId);
    const clearedSheetName = `Sheet${activeSheetIndex >= 0 ? activeSheetIndex + 1 : sheets.length + 1}`;

    setNodes([]);
    setEdges([]);
    setActiveToolbarNodeId(null);
    setActiveToolbarEdgeId(null);
    setNodeToolbarShowText(false);
    historyRef.current = [{ nodes: [], edges: [] }];
    redoRef.current = [];

    setSheets((currentSheets) => {
      const currentWithClearedSheet = currentSheets.map((sheet) =>
        sheet.id === activeSheetId
          ? {
              ...sheet,
              name: clearedSheetName,
              nodes: [],
              edges: [],
              layoutDirection: layoutDirectionRef.current,
              layoutType: currentLayout,
            }
          : sheet
      );
      const nextSheets = renumberDefaultSheets(currentWithClearedSheet);
      localStorage.setItem(userStorageKey("sheets"), JSON.stringify(nextSheets));
      localStorage.setItem(userStorageKey("active_sheet"), activeSheetId);
      localStorage.setItem(userStorageKey("nodes"), JSON.stringify([]));
      localStorage.setItem(userStorageKey("edges"), JSON.stringify([]));
      return nextSheets;
    });
    localStorage.removeItem("flowmind_nodes");
    localStorage.removeItem("flowmind_edges");
  };

  const handleClearCanvas = () => {
    setShowConfirmModal(true);
  };

  const persistCurrentSheet = useCallback(() => {
    setSheets((currentSheets) => {
      const nextSheets = currentSheets.map((sheet) =>
        sheet.id === activeSheetId
          ? {
              ...sheet,
              nodes: JSON.parse(JSON.stringify(nodes)),
              edges: JSON.parse(JSON.stringify(edges)),
              layoutDirection: layoutDirectionRef.current,
              layoutType: currentLayout,
            }
          : sheet
      );
      localStorage.setItem(userStorageKey("sheets"), JSON.stringify(nextSheets));
      return nextSheets;
    });
  }, [activeSheetId, nodes, edges, userStorageKey, currentLayout]);

  const switchSheet = useCallback((sheetId: string) => {
    if (isCanvasBusy) return;
    if (sheetId === activeSheetId) return;
    persistCurrentSheet();
    localStorage.setItem(userStorageKey("active_sheet"), sheetId);
    setActiveSheetId(sheetId);
  }, [activeSheetId, isCanvasBusy, persistCurrentSheet, userStorageKey]);

  const addSheet = useCallback(() => {
    if (isCanvasBusy) return;
    persistCurrentSheet();
    const nextSheet: CanvasSheet = {
      id: `sheet_${Date.now()}_${sheets.length + 1}`,
      name: `Sheet${sheets.length + 1}`,
      nodes: [],
      edges: [],
      layoutDirection: "LR",
      layoutType: "hierarchical",
    };
    setSheets((currentSheets) => {
      const nextSheets = renumberDefaultSheets([...currentSheets, nextSheet]);
      localStorage.setItem(userStorageKey("sheets"), JSON.stringify(nextSheets));
      return nextSheets;
    });
    localStorage.setItem(userStorageKey("active_sheet"), nextSheet.id);
    setActiveSheetId(nextSheet.id);
  }, [isCanvasBusy, persistCurrentSheet, sheets.length, userStorageKey]);

  const placeGeneratedDiagramInSheet = useCallback((
    nextNodes: any[],
    nextEdges: any[],
    title: string,
    layoutStyle: string,
    layoutDirection: "LR" | "TB",
    createNewSheetWhenOccupied = true
  ) => {
    const shouldCreateNewSheet = createNewSheetWhenOccupied && (nodes.length > 0 || edges.length > 0);
    const savedNodes = JSON.parse(JSON.stringify(nextNodes));
    const savedEdges = JSON.parse(JSON.stringify(nextEdges));
    const previousLayoutDirection = layoutDirectionRef.current;
    const targetSheetId = shouldCreateNewSheet
      ? `sheet_${Date.now()}_${sheets.length + 1}`
      : activeSheetId;

    if (shouldCreateNewSheet) {
      isSwitchingSheetRef.current = true;
    }
    layoutDirectionRef.current = layoutDirection;
    setCurrentLayout(layoutStyle);
    setNodes(savedNodes);
    setEdges(savedEdges);

    setSheets((currentSheets) => {
      const currentWithLatestCanvas = currentSheets.map((sheet) =>
        sheet.id === activeSheetId
          ? {
              ...sheet,
              nodes: JSON.parse(JSON.stringify(nodes)),
              edges: JSON.parse(JSON.stringify(edges)),
              layoutDirection: previousLayoutDirection,
              layoutType: currentLayout,
            }
          : sheet
      );

      const targetSheet: CanvasSheet = shouldCreateNewSheet
        ? {
            id: targetSheetId,
            name: title || `Sheet${currentWithLatestCanvas.length + 1}`,
            nodes: savedNodes,
            edges: savedEdges,
            layoutDirection,
            layoutType: layoutStyle,
          }
        : {
            ...(currentWithLatestCanvas.find((sheet) => sheet.id === activeSheetId) || createInitialSheet()),
            name: title || currentWithLatestCanvas.find((sheet) => sheet.id === activeSheetId)?.name || "Sheet1",
            nodes: savedNodes,
            edges: savedEdges,
            layoutDirection,
            layoutType: layoutStyle,
          };

      const nextSheets = renumberDefaultSheets(shouldCreateNewSheet
        ? [...currentWithLatestCanvas, targetSheet]
        : currentWithLatestCanvas.map((sheet) => (sheet.id === activeSheetId ? targetSheet : sheet)));

      localStorage.setItem(userStorageKey("sheets"), JSON.stringify(nextSheets));
      localStorage.setItem(userStorageKey("active_sheet"), targetSheet.id);
      return nextSheets;
    });

    localStorage.setItem(userStorageKey("active_sheet"), targetSheetId);
    if (shouldCreateNewSheet) {
      setActiveSheetId(targetSheetId);
      setTimeout(() => {
        isSwitchingSheetRef.current = false;
      }, 0);
    }

    historyRef.current = [{ nodes: savedNodes, edges: savedEdges }];
    redoRef.current = [];
  }, [activeSheetId, currentLayout, edges, nodes, setEdges, setNodes, sheets.length, userStorageKey]);

  const getCurrentDiagramTitle = useCallback(() => {
    const existingTitle = nodes.find((node) => node.data?.isTitle);
    if (existingTitle?.data?.label) return String(existingTitle.data.label);
    const rootNode = nodes.find((node) => !node.data?.isTitle && String(node.id).endsWith("_1"));
    return rootNode?.data?.label ? String(rootNode.data.label) : "";
  }, [nodes]);

  const sanitizeAIResponseNodes = useCallback((incomingNodes: any[], title: string) => {
    const desiredTitle = title || getCurrentDiagramTitle() || "Generated Diagram";
    const normalizedDesiredTitle = normalizeTitleText(desiredTitle);
    let keptTitle = false;

    return incomingNodes
      .filter((node) => {
        const label = String(node?.data?.label || node?.label || "");
        const normalizedLabel = normalizeTitleText(label);
        const isTitleNode = Boolean(node?.data?.isTitle);
        const isDuplicateTitleCard =
          !isTitleNode &&
          normalizedDesiredTitle &&
          normalizedLabel === normalizedDesiredTitle &&
          node?.type !== "circle";

        if (isTitleNode && keptTitle) return false;
        if (isTitleNode) {
          keptTitle = true;
          return true;
        }
        return !isDuplicateTitleCard;
      })
      .map((node) => {
        if (!node?.data?.isTitle) return node;
        return {
          ...node,
          id: "title",
          type: "textNode",
          data: {
            ...(node.data || {}),
            label: desiredTitle,
            description: "",
            color: "slate",
            isTitle: true,
          },
        };
      });
  }, [getCurrentDiagramTitle]);

  const deleteSheet = useCallback((sheetId: string) => {
    if (isCanvasBusy) return;
    setSheets((currentSheets) => {
      const currentIndex = currentSheets.findIndex((sheet) => sheet.id === sheetId);
      if (currentIndex === -1) return currentSheets;

      const currentWithLatestCanvas = currentSheets.map((sheet) =>
        sheet.id === activeSheetId
          ? {
              ...sheet,
              nodes: JSON.parse(JSON.stringify(nodes)),
              edges: JSON.parse(JSON.stringify(edges)),
              layoutDirection: layoutDirectionRef.current,
              layoutType: currentLayout,
            }
          : sheet
      );
      const nextSheets = renumberDefaultSheets(currentWithLatestCanvas.filter((sheet) => sheet.id !== sheetId));

      if (nextSheets.length === 0) {
        const blankSheet = createInitialSheet();
        localStorage.setItem(userStorageKey("sheets"), JSON.stringify([blankSheet]));
        localStorage.setItem(userStorageKey("active_sheet"), blankSheet.id);
        setActiveSheetId(blankSheet.id);
        setNodes([]);
        setEdges([]);
        return [blankSheet];
      }

      if (sheetId === activeSheetId) {
        const nextActiveSheet = nextSheets[Math.min(currentIndex, nextSheets.length - 1)];
        localStorage.setItem(userStorageKey("active_sheet"), nextActiveSheet.id);
        setActiveSheetId(nextActiveSheet.id);
      }

      localStorage.setItem(userStorageKey("sheets"), JSON.stringify(nextSheets));
      return nextSheets;
    });
  }, [activeSheetId, currentLayout, edges, isCanvasBusy, nodes, setEdges, setNodes, userStorageKey]);

  const handleExplain = async () => {
    if (nodes.length === 0 || !beginExclusiveAction()) return;
    setIsExplaining(true);
    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodes, edges }),
      });
      const data = await res.json();
      
      if (!res.ok || data.error) {
        setExplanation(`❌ Error: ${data.error || 'Failed to explain diagram'}`);
      } else {
        setExplanation(data.explanation || "No explanation returned from AI.");
      }
      setShowExplainModal(true);
    } catch (err: any) {
      console.error("Explain error", err);
      setExplanation(`❌ Network Error: ${err.message}`);
      setShowExplainModal(true);
    } finally {
      setIsExplaining(false);
      endExclusiveAction();
    }
  };

  const handleAutoLayout = () => {
    if (nodes.length === 0) return;
    const { layoutedNodes, layoutedEdges } = getLayoutedElements(nodes, edges, flowDirection);
    setNodes([...layoutedNodes]);
    setEdges([...layoutedEdges]);
    setTimeout(() => pushStateToHistory(layoutedNodes, layoutedEdges), 80);
    setTimeout(() => {
      if (reactFlowInstance) reactFlowInstance.fitView({ padding: 0.08, minZoom: 0.1, maxZoom: 1.2, duration: 850 });
    }, 50);
  };

  const handleSaveNode = (nodeId: string, updatedData: any) => {
    setNodes((nds) => {
      const next = nds.map((n) => {
        if (n.id === nodeId) {
          let extra: any = {};
          if (n.type === "architecture") {
            const iconName = inferIconFromLabel(updatedData.label || "");
            extra = { icon: iconName };
          }
          return {
            ...n,
            data: {
              ...n.data,
              ...updatedData,
              ...extra,
            },
          };
        }
        return n;
      });
      setTimeout(() => pushStateToHistory(next, edges), 50);
      return next;
    });
  };

  const handleDeleteNode = (nodeId: string) => {
    const nextNodes = nodes.filter((n) => n.id !== nodeId);
    const nextEdges = edges.filter((e) => e.source !== nodeId && e.target !== nodeId);
    setNodes(nextNodes);
    setEdges(nextEdges);
    setActiveToolbarNodeId(null);
    setTimeout(() => pushStateToHistory(nextNodes, nextEdges), 50);
  };

  const handleSaveEdge = (
    edgeId: string,
    updatedParams: {
      color: string;
      size: number;
      animated: boolean;
      label?: string;
      type: EdgeLineStyle;
      fontSize: number;
      fontWeight: number;
      labelColor: string;
      showArrow: boolean;
    },
    options: { closeToolbar?: boolean } = { closeToolbar: true }
  ) => {
    const isDotted = updatedParams.type === "dotted";
    const edgeType: "straight" | "smoothstep" | "default" | "step" =
      updatedParams.type === "dotted"
        ? "smoothstep"
        : updatedParams.type === "step"
          ? "step"
        : updatedParams.type === "default"
          ? "default"
          : updatedParams.type;

    setEdges((eds) => {
      const next = eds.map((e) => {
        if (e.id === edgeId) {
          return {
            ...e,
            data: {
              ...(e.data || {}),
              customized: true,
            },
            type: edgeType,
            interactionWidth: 28,
            animated: isDotted || updatedParams.animated,
            label: updatedParams.label || "",
            labelStyle: updatedParams.label
              ? {
                  fill: updatedParams.labelColor,
                  fontWeight: updatedParams.fontWeight,
                  fontSize: updatedParams.fontSize,
                }
              : undefined,
            labelBgStyle: updatedParams.label
              ? { fill: "#ffffff", fillOpacity: 0.92, stroke: "#cbd5e1", strokeWidth: 1 }
              : undefined,
            labelBgPadding: updatedParams.label ? ([7, 4] as [number, number]) : undefined,
            labelBgBorderRadius: updatedParams.label ? 4 : undefined,
            style: {
              ...e.style,
              stroke: updatedParams.color,
              strokeWidth: updatedParams.size,
              strokeDasharray: isDotted ? "6 4" : undefined,
            },
            markerEnd:
              updatedParams.showArrow
                ? {
                    type: MarkerType.ArrowClosed,
                    width: 12,
                    height: 12,
                    color: updatedParams.color,
                  }
                : undefined,
          };
        }
        return e;
      });
      setTimeout(() => pushStateToHistory(nodes, next), 50);
      return next;
    });
    if (options.closeToolbar !== false) {
      setActiveToolbarEdgeId(null);
    }
  };

  const handleDeleteEdge = (edgeId: string) => {
    setEdges((eds) => {
      const next = eds.filter((e) => e.id !== edgeId);
      setTimeout(() => pushStateToHistory(nodes, next), 50);
      return next;
    });
    setActiveToolbarEdgeId(null);
  };

  const handleQuickUpdateEdge = useCallback((edgeId: string, patch: Partial<Edge>) => {
    setEdges((currentEdges) => {
      const nextEdges = currentEdges.map((edge) =>
        edge.id === edgeId
          ? {
              ...edge,
              ...patch,
              interactionWidth: 28,
              data: {
                ...(edge.data || {}),
                ...(patch.data || {}),
                customized: true,
              },
            }
          : edge
      );
      setTimeout(() => pushStateToHistory(nodes, nextEdges), 50);
      return nextEdges;
    });
  }, [nodes, pushStateToHistory, setEdges]);

  const handleInsertNodeOnEdge = useCallback((edgeId: string) => {
    const edge = edges.find((item) => item.id === edgeId);
    if (!edge) return;

    const sourceNode = nodes.find((node) => node.id === edge.source);
    const targetNode = nodes.find((node) => node.id === edge.target);
    if (!sourceNode || !targetNode) return;

    const sourceDims = getSharedNodeDimensions(sourceNode, nodes.length >= 12);
    const targetDims = getSharedNodeDimensions(targetNode, nodes.length >= 12);
    const newNodeId = `edge_node_${Date.now()}`;
    const newNode = {
      id: newNodeId,
      type: "rectangle",
      position: {
        x: (sourceNode.position.x + sourceDims.width / 2 + targetNode.position.x + targetDims.width / 2) / 2 - 130,
        y: (sourceNode.position.y + sourceDims.height / 2 + targetNode.position.y + targetDims.height / 2) / 2 - 48,
      },
      data: {
        label: "New step",
        description: "",
        color: "violet",
      },
      selected: true,
    };

    const baseEdge = {
      type: edge.type || "smoothstep",
      animated: edge.animated,
      data: {
        ...(edge.data || {}),
        manual: true,
        customized: true,
      },
      style: { ...(edge.style || {}) },
      markerEnd: typeof edge.markerEnd === "object" ? { ...edge.markerEnd } : edge.markerEnd,
    };

    const nextNodes = [
      ...nodes.map((node) => ({ ...node, selected: false })),
      newNode,
    ];
    const nextEdges = [
      ...edges.filter((item) => item.id !== edgeId).map((item) => ({ ...item, selected: false })),
      {
        ...baseEdge,
        id: `${edgeId}-to-${newNodeId}`,
        source: edge.source,
        target: newNodeId,
        sourceHandle: edge.sourceHandle,
        targetHandle: undefined,
        selected: false,
      },
      {
        ...baseEdge,
        id: `${newNodeId}-to-${edge.target}`,
        source: newNodeId,
        target: edge.target,
        sourceHandle: undefined,
        targetHandle: edge.targetHandle,
        selected: false,
      },
    ];

    setNodes(nextNodes);
    setEdges(nextEdges);
    setActiveToolbarEdgeId(null);
    setActiveToolbarNodeId(newNodeId);
    setNodeToolbarShowText(true);
    setTimeout(() => pushStateToHistory(nextNodes, nextEdges), 50);
  }, [edges, nodes, pushStateToHistory, setEdges, setNodes]);

  const handleExportPNG = async () => {
    if (!reactFlowInstance || !beginExclusiveAction()) return;

    try {
      setIsExporting(true);

      const nodes = reactFlowInstance.getNodes();
      if (nodes.length === 0) return;

      const viewportElement = document.querySelector(".react-flow__viewport") as HTMLElement;

      if (viewportElement) {
        const { toPng } = await import("html-to-image");
        const exportConfig = getDiagramExportConfig(nodes);
        const dataUrl = await toPng(viewportElement, {
          backgroundColor: "#ffffff",
          ...exportConfig,
        });
        const a = document.createElement("a");
        a.setAttribute("download", `${diagramName.toLowerCase().replace(/\s+/g, "-")}.png`);
        a.setAttribute("href", dataUrl);
        a.click();
        showAlert("Export Successful", "PNG (HD) downloaded successfully.", "info");
      }
    } catch (err: any) {
      console.error("Export error", err);
      showAlert("Export Failed", `Failed to generate PNG: ${err.message}`, "error");
    } finally {
      setIsExporting(false);
      endExclusiveAction();
    }
  };

  const handleCopyCanvas = async () => {
    if (!reactFlowInstance || !beginExclusiveAction()) return;

    try {
      setIsCopyingCanvas(true);

      if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
        throw new Error("Your browser does not support copying images to the clipboard.");
      }

      const nodes = reactFlowInstance.getNodes();
      if (nodes.length === 0) {
        showAlert("Nothing to Copy", "Create a diagram first, then copy it.", "info");
        return;
      }

      const viewportElement = document.querySelector(".react-flow__viewport") as HTMLElement;
      if (!viewportElement) throw new Error("Canvas viewport was not found.");

      const exportConfig = getDiagramExportConfig(nodes);
      const blobPromise = import("html-to-image")
        .then(({ toBlob }) =>
          toBlob(viewportElement, {
            backgroundColor: "#ffffff",
            ...exportConfig,
          })
        )
        .then((blob) => {
          if (!blob) throw new Error("Failed to create image from the canvas.");
          return blob;
        });

      await navigator.clipboard.write([
        new ClipboardItem({
          "image/png": blobPromise,
        }),
      ]);

      showAlert("Copied", "Diagram copied. You can paste it wherever images are supported.", "info");
    } catch (err: any) {
      console.error("Copy canvas error", err);
      showAlert("Copy Failed", err.message || "Failed to copy diagram.", "error");
    } finally {
      setIsCopyingCanvas(false);
      endExclusiveAction();
    }
  };

  const handleExportSVG = async () => {
    if (!reactFlowInstance || !beginExclusiveAction()) return;

    try {
      setIsExporting(true);

      const nodes = reactFlowInstance.getNodes();
      if (nodes.length === 0) return;

      const nodesBounds = getNodesBounds(nodes);
      const svgWidth = 4200;
      const svgHeight = 2970;
      const padding = 160;

      const paddedWidth = nodesBounds.width + padding * 2;
      const paddedHeight = nodesBounds.height + padding * 2;

      const scaleX = svgWidth / paddedWidth;
      const scaleY = svgHeight / paddedHeight;
      const scale = Math.min(scaleX, scaleY, 5);

      const centerX = (svgWidth - nodesBounds.width * scale) / 2;
      const centerY = (svgHeight - nodesBounds.height * scale) / 2;

      const x = centerX - nodesBounds.x * scale;
      const y = centerY - nodesBounds.y * scale;

      const viewportElement = document.querySelector(".react-flow__viewport") as HTMLElement;
      if (!viewportElement) return;

      const { toSvg } = await import("html-to-image");
      const dataUrl = await toSvg(viewportElement, {
        backgroundColor: "#ffffff",
        width: svgWidth,
        height: svgHeight,
        pixelRatio: 4,
        style: {
          width: `${svgWidth}px`,
          height: `${svgHeight}px`,
          transform: `translate(${x}px, ${y}px) scale(${scale})`,
          transformOrigin: "top left",
        },
      });
      const a = document.createElement("a");
      a.setAttribute("download", `${diagramName.toLowerCase().replace(/\s+/g, "-")}.svg`);
      a.setAttribute("href", dataUrl);
      a.click();
      showAlert("Export Successful", "HD Vector SVG downloaded successfully.", "info");
    } catch (err: any) {
      console.error("SVG export error", err);
      showAlert("Export Failed", `Failed to generate SVG: ${err.message}`, "error");
    } finally {
      setIsExporting(false);
      endExclusiveAction();
    }
  };

  const handleExportPDF = async () => {
    if (!reactFlowInstance || !beginExclusiveAction()) return;

    try {
      setIsExporting(true);

      const viewportElement = document.querySelector(".react-flow__viewport") as HTMLElement;
      if (!viewportElement) return;

      const nodes = reactFlowInstance.getNodes();
      if (nodes.length === 0) return;

      const [{ toPng }, { jsPDF }] = await Promise.all([
        import("html-to-image"),
        import("jspdf"),
      ]);
      const exportConfig = getDiagramExportConfig(nodes);
      const dataUrl = await toPng(viewportElement, {
        backgroundColor: "#ffffff",
        ...exportConfig,
      });

      const pdf = new jsPDF("l", "mm", "a4");
      const imgWidth = 297;
      const imgHeight = Math.min(210, (exportConfig.height / exportConfig.width) * imgWidth);
      const yOffset = (210 - imgHeight) / 2;
      pdf.addImage(dataUrl, "PNG", 0, yOffset, imgWidth, imgHeight);
      pdf.save(`${diagramName.toLowerCase().replace(/\s+/g, "-")}.pdf`);
      showAlert("Export Successful", "HD PDF Document downloaded successfully.", "info");
    } catch (err: any) {
      console.error("PDF export error", err);
      showAlert("Export Failed", `Failed to generate PDF: ${err.message}`, "error");
    } finally {
      setIsExporting(false);
      endExclusiveAction();
    }
  };

  const nodeTypes = useMemo(
    () => ({
      rectangle: RectangleNode,
      circle: CircleNode,
      diamond: DiamondNode,
      textNode: TextNode,
      architecture: ArchitectureNode,
      triangle: TriangleNode,
      hexagon: HexagonNode,
      pentagon: PentagonNode,
      sticky: StickyNode,
      freedraw: TextNode,
      image: ImageNode,
    }),
    []
  );

  const onConnect = useCallback(
    (params: Connection | Edge) => {
      if (!params.source || !params.target || params.source === params.target) {
        return;
      }

      let edgeType = "smoothstep";
      let animated = false;
      let markerEnd: any = {
        type: MarkerType.ArrowClosed,
        width: 12,
        height: 12,
        color: "#475569",
      };

      if (activeEdgeType === "plain") {
        edgeType = "straight";
        markerEnd = undefined;
      } else if (activeEdgeType === "straight") {
        edgeType = "straight";
      } else if (activeEdgeType === "default") {
        edgeType = "default";
      } else if (activeEdgeType === "step") {
        edgeType = "step";
      } else if (activeEdgeType === "animated") {
        edgeType = "smoothstep";
        animated = true;
      }

      setEdges((eds) => {
        const next = addEdge(
          {
            ...params,
            id: `manual-edge-${Date.now()}-${Math.round(Math.random() * 100000)}`,
            animated: animated,
            type: edgeType,
            interactionWidth: 28,
            data: {
              ...(params as any).data,
              manual: true,
              customized: activeEdgeType === "plain",
            },
            style: { stroke: "#475569", strokeWidth: 2.4 },
            markerEnd,
          },
          eds
        );
        setTimeout(() => pushStateToHistory(nodes, next), 50);
        return next;
      });
    },
    [setEdges, activeEdgeType, nodes, pushStateToHistory]
  );

  const isValidConnection = useCallback(
    (connection: Connection) =>
      Boolean(
        connection.source &&
          connection.target &&
          connection.source !== connection.target
      ),
    []
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    async (event: React.DragEvent) => {
      event.preventDefault();

      if (!reactFlowInstance) return;

      const reactFlowBounds = reactFlowWrapper.current?.getBoundingClientRect();
      const droppedFiles = Array.from(event.dataTransfer.files || []).filter((file) =>
        file.type.startsWith("image/")
      );

      if (droppedFiles.length > 0) {
        const basePosition = reactFlowInstance.project({
          x: event.clientX - (reactFlowBounds?.left ?? 0),
          y: event.clientY - (reactFlowBounds?.top ?? 0),
        });
        const timestamp = Date.now();

        const imageNodes = await Promise.all(
          droppedFiles.map(async (file, index) => ({
            id: `imagenode_${timestamp}_${index}`,
            type: "image",
            position: {
              x: basePosition.x + index * 32,
              y: basePosition.y + index * 32,
            },
            data: {
              label: file.name.replace(/\.[^.]+$/, ""),
              color: "violet",
              description: "",
              imageUrl: await readImageFileAsDataUrl(file),
            },
          }))
        );

        setNodes((nds) => {
          const next = nds.concat(imageNodes);
          setTimeout(() => pushStateToHistory(next, edges), 50);
          return next;
        });
        return;
      }

      const rawData = event.dataTransfer.getData("text/plain");
      let type = "";
      let label = "";

      try {
        if (rawData && rawData.trim().startsWith("{")) {
          const parsed = JSON.parse(rawData);
          type = parsed.type;
          label = parsed.label;
        }
      } catch (err) {
        console.error("JSON parse error for dropped node data", err);
      }

      // Legacy fallback
      if (!type) {
        type = event.dataTransfer.getData("application/reactflow");
        label = event.dataTransfer.getData("application/reactflow-label");
      }

      if (typeof type === "undefined" || !type) {
        return;
      }

      if (type === "connector" || type === "ai-tool") {
        if (type === "ai-tool" && label === "Generate Diagram") {
          setShowAI(true);
        }
        return;
      }

      const position = reactFlowInstance.project({
        x: event.clientX - (reactFlowBounds?.left ?? 0),
        y: event.clientY - (reactFlowBounds?.top ?? 0),
      });

      let extra: any = {};
      if (type === "architecture") {
        const iconName = inferIconFromLabel(label || "Architecture Node");
        const themeColor = inferColorFromIcon(iconName);
        extra = { icon: iconName, color: themeColor };
      }

      const newNode = {
        id: `dndnode_${Date.now()}`,
        type,
        position,
        data: { 
          label: label || `${type} node`, 
          color: "violet", 
          description: "",
          ...extra
        },
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [reactFlowInstance, setNodes, edges, pushStateToHistory]
  );

  const getLayoutedElements = (
    nodes: any[],
    edges: any[],
    direction = "TB",
    layoutStyle: "auto" | "serpentine" | "tree" | "mindmap" = "auto"
  ) => {
    layoutDirectionRef.current = direction === "LR" ? "LR" : "TB";
    const cleanText = (value: unknown, fallback: string, maxLength: number) =>
      String(value || fallback)
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, maxLength);

    const workingNodes = nodes.map((node) => {
      const isTitleNode = Boolean(node.data?.isTitle);
      const nodeType = node.type || "architecture";
      
      let defaultColor = "violet";
      if (!isTitleNode) {
        if (nodeType === "circle") defaultColor = "rose";
        else if (nodeType === "diamond") defaultColor = "amber";
        else if (nodeType === "rectangle" || nodeType === "process" || nodeType === "architecture") defaultColor = "blue";
      } else {
        defaultColor = "slate";
      }

      const iconName = node.data?.icon || (nodeType === "architecture" && !isTitleNode ? inferIconFromLabel(node.data?.label || "") : undefined);

      return {
        ...node,
        type: nodeType,
        position: { ...(node.position || { x: 0, y: 0 }) },
        data: {
          ...(node.data || {}),
          color: isTitleNode ? "slate" : node.data?.color || defaultColor,
          ...(iconName ? { icon: iconName } : {}),
          label: cleanText(node.data?.label, "Untitled", node.data?.isTitle ? 120 : 120),
          description: cleanText(node.data?.description, "", 400),
        },
      };
    });
    const nodeIds = new Set(workingNodes.map((node) => node.id));
    const titleNodeIds = new Set(
      workingNodes.filter((node) => node.data?.isTitle).map((node) => node.id)
    );
    const nodeIndex = new Map(workingNodes.map((node, index) => [node.id, index]));
    let workingEdges = edges
      .filter(
        (edge) =>
          nodeIds.has(edge.source) &&
          nodeIds.has(edge.target) &&
          !titleNodeIds.has(edge.source) &&
          !titleNodeIds.has(edge.target)
      )
      .map((edge) => {
        const sourceIndex = nodeIndex.get(edge.source) ?? 0;
        const targetIndex = nodeIndex.get(edge.target) ?? 0;
        if (sourceIndex > targetIndex) {
          return {
            ...edge,
            source: edge.target,
            target: edge.source,
          };
        }
        return { ...edge };
      })
      .filter((edge) => edge.source !== edge.target);

    const getFrameOrder = () => {
      const flowNodes = workingNodes.filter((node) => !node.data?.isTitle && node.type !== "image");
      const nodeMap = new Map(flowNodes.map((node) => [node.id, node]));
      const indegree = new Map(flowNodes.map((node) => [node.id, 0]));
      const outgoing = new Map<string, string[]>();

      workingEdges.forEach((edge) => {
        if (!nodeMap.has(edge.source) || !nodeMap.has(edge.target)) return;
        indegree.set(edge.target, (indegree.get(edge.target) || 0) + 1);
        const next = outgoing.get(edge.source) || [];
        next.push(edge.target);
        outgoing.set(edge.source, next);
      });

      const orderedIds: string[] = [];
      const queued = new Set<string>();
      const queue = flowNodes
        .filter((node) => (indegree.get(node.id) || 0) === 0)
        .map((node) => node.id);

      queue.forEach((id) => queued.add(id));

      while (queue.length > 0) {
        const id = queue.shift()!;
        orderedIds.push(id);

        (outgoing.get(id) || []).forEach((targetId) => {
          indegree.set(targetId, (indegree.get(targetId) || 0) - 1);
          if ((indegree.get(targetId) || 0) === 0 && !queued.has(targetId)) {
            queued.add(targetId);
            queue.push(targetId);
          }
        });
      }

      flowNodes.forEach((node) => {
        if (!orderedIds.includes(node.id)) orderedIds.push(node.id);
      });

      return orderedIds
        .map((id) => nodeMap.get(id))
        .filter(Boolean) as any[];
    };

    const flowOnlyNodes = workingNodes.filter((node) => !node.data?.isTitle && node.type !== "image");
    const hasHierarchicalIds = flowOnlyNodes.some((node) => /\d+\.\d+/.test(String(node.id)));

    if (hasHierarchicalIds) {
      const reconstructedEdges: any[] = [];
      flowOnlyNodes.forEach((node) => {
        const nodeId = node.id;
        if (nodeId === "1") return;
        const parentId = nodeId.includes(".") ? nodeId.substring(0, nodeId.lastIndexOf(".")) : "1";
        if (nodeIds.has(parentId)) {
          reconstructedEdges.push({
            id: `hier-${parentId}-${nodeId}`,
            source: parentId,
            target: nodeId,
            type: "smoothstep",
            animated: false,
            style: { stroke: "#475569", strokeWidth: 2.2 },
          });
        }
      });
      workingEdges = reconstructedEdges;
    }

    const edgeKeys = new Set(workingEdges.map((edge) => `${edge.source}->${edge.target}`));

    if (edges.length === 0 && flowOnlyNodes.length > 1) {
      flowOnlyNodes.slice(1).forEach((node, index) => {
        const hasIncoming = workingEdges.some((edge) => edge.target === node.id);
        if (hasIncoming) return;

        const previous = flowOnlyNodes[index];
        const key = `${previous.id}->${node.id}`;
        if (edgeKeys.has(key)) return;

        edgeKeys.add(key);
        workingEdges.push({
          id: `auto-incoming-${previous.id}-${node.id}`,
          source: previous.id,
          target: node.id,
          type: "smoothstep",
          animated: false,
          style: { stroke: "#475569", strokeWidth: 2.2 },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 10,
            height: 10,
            color: "#475569",
          },
        });
      });
    }

    if (edges.length === 0 && flowOnlyNodes.length > 1) {
      const indexByNodeId = new Map(flowOnlyNodes.map((node, index) => [node.id, index]));
      const parent = new Map(flowOnlyNodes.map((node) => [node.id, node.id]));
      const find = (id: string): string => {
        const current = parent.get(id);
        if (!current || current === id) return id;
        const root = find(current);
        parent.set(id, root);
        return root;
      };
      const union = (a: string, b: string) => {
        const rootA = find(a);
        const rootB = find(b);
        if (rootA !== rootB) parent.set(rootB, rootA);
      };

      workingEdges.forEach((edge) => union(edge.source, edge.target));

      const orderedNodes = [...flowOnlyNodes].sort((a, b) => {
        const aIndex = indexByNodeId.get(a.id) ?? 0;
        const bIndex = indexByNodeId.get(b.id) ?? 0;
        return aIndex - bIndex;
      });

      let previousConnected = orderedNodes[0];
      orderedNodes.slice(1).forEach((node) => {
        if (find(previousConnected.id) !== find(node.id)) {
          workingEdges.push({
            id: `auto-connect-${previousConnected.id}-${node.id}`,
            source: previousConnected.id,
            target: node.id,
            type: "smoothstep",
            animated: false,
            style: { stroke: "#475569", strokeWidth: 2.2 },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              width: 10,
              height: 10,
              color: "#475569",
            },
          });
          union(previousConnected.id, node.id);
        }
        previousConnected = node;
      });
    }

    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));
    const isHorizontal = direction === "LR";

    const compactLayout = workingNodes.length >= 12;
    const nodesep = isHorizontal ? (compactLayout ? 110 : 130) : (compactLayout ? 125 : 150);
    const ranksep = isHorizontal ? (compactLayout ? 180 : 220) : (compactLayout ? 170 : 210);
    const margin = compactLayout ? 70 : 90;

    // Keep generated architectures compact enough to fit as one canvas frame.
    dagreGraph.setGraph({
      rankdir: direction,
      nodesep,
      ranksep,
      edgesep: compactLayout ? 24 : 40,
      marginx: margin,
      marginy: margin,
      ranker: "network-simplex",
      acyclicer: "greedy",
    });

    const getNodeDimensions = (node: any) => getSharedNodeDimensions(node, compactLayout);

    let serpentineEdges: any[] | null = null;

    const applySerpentineFrameLayout = () => {
      const flowNodes = workingNodes.filter((node) => !node.data?.isTitle && node.type !== "image");
      if (flowNodes.length === 0) return;

      // Find root node (node with no incoming edges or lowest ID)
      const nodeMap = new Map(flowNodes.map((node) => [node.id, node]));
      const incoming = new Map<string, string[]>();
      const outgoing = new Map<string, string[]>();
      
      workingEdges.forEach((edge) => {
        if (!nodeMap.has(edge.source) || !nodeMap.has(edge.target)) return;
        
        const inc = incoming.get(edge.target) || [];
        inc.push(edge.source);
        incoming.set(edge.target, inc);

        const out = outgoing.get(edge.source) || [];
        out.push(edge.target);
        outgoing.set(edge.source, out);
      });

      // Find root
      const roots = flowNodes.filter((node) => (incoming.get(node.id) || []).length === 0);
      const rootNode = roots.find((r) => r.id === "1" || r.id === "root") || roots[0] || flowNodes[0];

      // Find level 1 nodes (children of root)
      const level1Ids = outgoing.get(rootNode.id) || [];
      const level1Nodes = level1Ids.map((id) => nodeMap.get(id)!).filter(Boolean);

      // If no children, fall back to simple list
      if (level1Nodes.length === 0) {
        let currentPos = 150;
        flowNodes.forEach((node) => {
          const { width, height } = getNodeDimensions(node);
          if (isHorizontal) {
            node.position = { x: currentPos, y: 300 - height / 2 };
            node.sourcePosition = "right";
            node.targetPosition = "left";
            currentPos += width + (compactLayout ? 68 : 88);
          } else {
            node.position = { x: 300 - width / 2, y: currentPos };
            node.sourcePosition = "bottom";
            node.targetPosition = "top";
            currentPos += height + (compactLayout ? 60 : 80);
          }
        });
        return;
      }

      // Group all other nodes into branches under each level 1 node
      const branches: any[][] = [];
      const visited = new Set<string>();
      visited.add(rootNode.id);
      level1Nodes.forEach((node) => visited.add(node.id));

      level1Nodes.forEach((l1Node) => {
        const branch: any[] = [l1Node];
        const queue = [l1Node.id];
        
        while (queue.length > 0) {
          const currId = queue.shift()!;
          const children = outgoing.get(currId) || [];
          children.forEach((childId) => {
            if (!visited.has(childId) && nodeMap.has(childId)) {
              visited.add(childId);
              const childNode = nodeMap.get(childId)!;
              branch.push(childNode);
              queue.push(childId);
            }
          });
        }
        branches.push(branch);
      });

      // Add any remaining unvisited flow nodes to the last branch
      flowNodes.forEach((node) => {
        if (!visited.has(node.id)) {
          branches[branches.length - 1].push(node);
          visited.add(node.id);
        }
      });

      // Position the branches
      const numBranches = branches.length;
      const colGap = isHorizontal
        ? (compactLayout ? 170 : 210)
        : (compactLayout ? 68 : 88);
      const rowGap = isHorizontal
        ? (compactLayout ? 160 : 200)
        : (compactLayout ? 36 : 48);
      const leftPadding = compactLayout ? 60 : 80;
      const topPadding = isHorizontal
        ? (compactLayout ? 210 : 260)
        : (compactLayout ? 380 : 440);

      if (!isHorizontal) {
        // Vertical Subtree Column Layout (TB)
        const colWidths = branches.map((branch) => {
          return Math.max(...branch.map((node) => getNodeDimensions(node).width));
        });

        const colXPositions: number[] = [];
        let currentX = leftPadding;
        for (let i = 0; i < numBranches; i++) {
          colXPositions.push(currentX);
          currentX += colWidths[i] + colGap;
        }

        branches.forEach((branch, colIdx) => {
          let currentY = topPadding;
          branch.forEach((node) => {
            const { width, height } = getNodeDimensions(node);
            node.position = {
              x: colXPositions[colIdx] + (colWidths[colIdx] - width) / 2,
              y: currentY,
            };
            node.sourcePosition = "bottom";
            node.targetPosition = "top";
            currentY += height + rowGap;
          });
        });

        const totalWidth = currentX - colGap - leftPadding;
        const rootDimensions = getNodeDimensions(rootNode);
        rootNode.position = {
          x: leftPadding + (totalWidth - rootDimensions.width) / 2,
          y: compactLayout ? 80 : 100,
        };
        rootNode.sourcePosition = "bottom";
        rootNode.targetPosition = "top";

        const titleNode = workingNodes.find((node) => node.data?.isTitle);
        if (titleNode) {
          const titleDimensions = getNodeDimensions(titleNode);
          titleNode.position = {
            x: leftPadding + (totalWidth - titleDimensions.width) / 2,
            y: 20,
          };
        }
      } else {
        // Horizontal Subtree Row Layout (LR)
        const rowHeights = branches.map((branch) => {
          return Math.max(...branch.map((node) => getNodeDimensions(node).height));
        });

        const rowYPositions: number[] = [];
        let currentY = topPadding - 100;
        for (let i = 0; i < numBranches; i++) {
          rowYPositions.push(currentY);
          currentY += rowHeights[i] + rowGap;
        }

        branches.forEach((branch, rowIdx) => {
          let currentX = leftPadding + 380;
          branch.forEach((node) => {
            const { width, height } = getNodeDimensions(node);
            node.position = {
              x: currentX,
              y: rowYPositions[rowIdx] + (rowHeights[rowIdx] - height) / 2,
            };
            node.sourcePosition = "right";
            node.targetPosition = "left";
            currentX += width + colGap;
          });
        });

        const totalHeight = currentY - rowGap - (topPadding - 100);
        const rootDimensions = getNodeDimensions(rootNode);
        rootNode.position = {
          x: leftPadding,
          y: (topPadding - 100) + (totalHeight - rootDimensions.height) / 2,
        };
        rootNode.sourcePosition = "right";
        rootNode.targetPosition = "left";

        const titleNode = workingNodes.find((node) => node.data?.isTitle);
        if (titleNode) {
          titleNode.position = {
            x: leftPadding + 380,
            y: 20,
          };
        }
      }

      serpentineEdges = null;
    };

    const applyOnePageFrameLayout = () => {
      const orderedNodes = getFrameOrder();
      const count = orderedNodes.length;
      const verticalRows = Math.min(6, Math.max(4, Math.ceil(Math.sqrt(count * 1.25))));
      const columns = isHorizontal
        ? Math.min(7, Math.max(4, Math.ceil(Math.sqrt(count * 1.35))))
        : Math.max(2, Math.ceil(count / verticalRows));
      const rowGap = compactLayout ? (isHorizontal ? 112 : 104) : (isHorizontal ? 140 : 124);
      const columnGap = compactLayout ? (isHorizontal ? 82 : 104) : (isHorizontal ? 104 : 132);

      const getFrameCell = (index: number) => {
        if (isHorizontal) {
          const row = Math.floor(index / columns);
          const columnInFlow = index % columns;
          return {
            row,
            column: row % 2 === 0 ? columnInFlow : columns - 1 - columnInFlow,
            rowSize: columns,
          };
        }

        const column = Math.floor(index / verticalRows);
        const rowInFlow = index % verticalRows;
        return {
          row: column % 2 === 0 ? rowInFlow : verticalRows - 1 - rowInFlow,
          column,
          rowSize: verticalRows,
        };
      };

      const rows = isHorizontal ? Math.ceil(count / columns) : verticalRows;
      const widestByColumn = Array.from({ length: columns }, () => 0);
      const tallestByRow = Array.from({ length: rows }, () => 0);

      orderedNodes.forEach((node, index) => {
        const { row, column } = getFrameCell(index);
        const { width, height } = getNodeDimensions(node);
        widestByColumn[Math.floor(column)] = Math.max(widestByColumn[Math.floor(column)], width);
        tallestByRow[row] = Math.max(tallestByRow[row], height);
      });

      const columnX = widestByColumn.reduce<number[]>((positions, _width, index) => {
        const previous = index === 0 ? padding : positions[index - 1] + widestByColumn[index - 1] + columnGap;
        positions.push(previous);
        return positions;
      }, []);

      const rowY = tallestByRow.reduce<number[]>((positions, _height, index) => {
        const previous = index === 0 ? padding : positions[index - 1] + tallestByRow[index - 1] + rowGap;
        positions.push(previous);
        return positions;
      }, []);

      orderedNodes.forEach((node, index) => {
        const { row, column } = getFrameCell(index);
        const columnFloor = Math.floor(column);
        const columnOffset = column - columnFloor;
        const { width, height } = getNodeDimensions(node);
        const centeredX =
          columnX[columnFloor] +
          columnOffset * (widestByColumn[columnFloor] + columnGap) +
          (widestByColumn[columnFloor] - width) / 2;

        node.position = {
          x: centeredX,
          y: rowY[row] + (tallestByRow[row] - height) / 2,
        };

        if (isHorizontal) {
          node.targetPosition = row % 2 === 0 ? "left" : "right";
          node.sourcePosition = row % 2 === 0 ? "right" : "left";
        } else {
          node.targetPosition = Math.floor(column) % 2 === 0 ? "top" : "bottom";
          node.sourcePosition = Math.floor(column) % 2 === 0 ? "bottom" : "top";
        }
      });

      // Preserving original semantic connections for serpentine layout instead of blind linear chains
    };

    let informationMapEdges: any[] | null = null;
    let hierarchyFrameEdges: any[] | null = null;


    const outgoingCounts = new Map<string, number>();
    const incomingCounts = new Map<string, number>();
    workingEdges.forEach((edge) => {
      outgoingCounts.set(edge.source, (outgoingCounts.get(edge.source) || 0) + 1);
      incomingCounts.set(edge.target, (incomingCounts.get(edge.target) || 0) + 1);
    });
    const hasBranchingRoot = flowOnlyNodes.some(
      (node) => (incomingCounts.get(node.id) || 0) === 0 && (outgoingCounts.get(node.id) || 0) >= 3
    );

    const applyHierarchyFrameLayout = () => {
      const orderedNodes = getFrameOrder();
      if (orderedNodes.length === 0) return;

      const nodeById = new Map(orderedNodes.map((node) => [node.id, node]));
      const orderById = new Map(orderedNodes.map((node, index) => [node.id, index]));
      const childrenById = new Map<string, any[]>();
      const parentById = new Map<string, string>();

      workingEdges.forEach((edge) => {
        const source = nodeById.get(edge.source);
        const target = nodeById.get(edge.target);
        if (!source || !target || source.id === target.id || parentById.has(target.id)) return;

        const children = childrenById.get(source.id) || [];
        children.push(target);
        childrenById.set(source.id, children);
        parentById.set(target.id, source.id);
      });

      childrenById.forEach((children) => {
        children.sort((a, b) => (orderById.get(a.id) ?? 0) - (orderById.get(b.id) ?? 0));
      });

      const roots = orderedNodes.filter((node) => !parentById.has(node.id));
      const rootNode = roots[0] || orderedNodes[0];
      roots.slice(1).forEach((node) => {
        const rootChildren = childrenById.get(rootNode.id) || [];
        if (!rootChildren.some((child) => child.id === node.id)) {
          rootChildren.push(node);
          parentById.set(node.id, rootNode.id);
        }
        childrenById.set(rootNode.id, rootChildren);
      });

      const nodeSep = compactLayout ? 24 : 36;
      const levelGap = compactLayout ? 120 : 160;

      const getSubtreeSize = (n: any, seen = new Set<string>()): { width: number; height: number } => {
        if (seen.has(n.id)) return { width: 0, height: 0 };
        seen.add(n.id);
        const { width, height } = getNodeDimensions(n);
        const children = childrenById.get(n.id) || [];
        if (children.length === 0) return { width, height };

        const childSizes = children.map(c => getSubtreeSize(c, new Set(seen)));
        if (isHorizontal) {
          const totalHeight = childSizes.reduce((sum, s) => sum + s.height, 0) + (children.length - 1) * nodeSep;
          return { width: width + levelGap + Math.max(...childSizes.map(s => s.width)), height: Math.max(height, totalHeight) };
        } else {
          const totalWidth = childSizes.reduce((sum, s) => sum + s.width, 0) + (children.length - 1) * nodeSep;
          return { width: Math.max(width, totalWidth), height: height + levelGap + Math.max(...childSizes.map(s => s.height)) };
        }
      };

      const placeSubtree = (n: any, depth: number, startX: number, startY: number, availableWidth: number, availableHeight: number, seen = new Set<string>()) => {
        if (seen.has(n.id)) return;
        seen.add(n.id);
        const { width, height } = getNodeDimensions(n);
        const children = childrenById.get(n.id) || [];

        if (isHorizontal) {
          const centerY = startY + availableHeight / 2;
          n.position = { x: startX, y: centerY - height / 2 };
          n.targetPosition = "left";
          n.sourcePosition = "right";

          if (children.length === 0) return;
          const childSizes = children.map(c => getSubtreeSize(c, new Set(seen)));
          const totalChildHeight = childSizes.reduce((sum, s) => sum + s.height, 0) + (children.length - 1) * nodeSep;
          let childY = centerY - totalChildHeight / 2;
          const nextX = startX + width + levelGap;

          children.forEach((child, index) => {
            placeSubtree(child, depth + 1, nextX, childY, childSizes[index].width, childSizes[index].height, new Set(seen));
            childY += childSizes[index].height + nodeSep;
          });
        } else {
          const centerX = startX + availableWidth / 2;
          n.position = { x: centerX - width / 2, y: startY };
          n.targetPosition = "top";
          n.sourcePosition = "bottom";

          if (children.length === 0) return;
          const childSizes = children.map(c => getSubtreeSize(c, new Set(seen)));
          const totalChildWidth = childSizes.reduce((sum, s) => sum + s.width, 0) + (children.length - 1) * nodeSep;
          let childX = centerX - totalChildWidth / 2;
          const nextY = startY + height + levelGap;

          children.forEach((child, index) => {
            placeSubtree(child, depth + 1, childX, nextY, childSizes[index].width, childSizes[index].height, new Set(seen));
            childX += childSizes[index].width + nodeSep;
          });
        }
      };

      const rootSize = getSubtreeSize(rootNode);
      placeSubtree(rootNode, 0, padding, padding, rootSize.width, rootSize.height);
      hierarchyFrameEdges = workingEdges;
    };

    const applyInformationMapLayout = () => {
      const orderedNodes = getFrameOrder();
      const count = orderedNodes.length;
      if (count === 0) return;

      const rootNode = orderedNodes[0];
      const remainingNodes = orderedNodes.slice(1);
      const nodeById = new Map(orderedNodes.map((node) => [node.id, node]));
      const childrenById = new Map<string, any[]>();
      const parentById = new Map<string, string>();
      const orderById = new Map(orderedNodes.map((node, index) => [node.id, index]));

      workingEdges.forEach((edge) => {
        const source = nodeById.get(edge.source);
        const target = nodeById.get(edge.target);
        if (!source || !target || source.id === target.id) return;
        const sourceOrder = orderById.get(source.id) ?? 0;
        const targetOrder = orderById.get(target.id) ?? 0;
        if (source.id !== rootNode.id && sourceOrder > targetOrder) return;
        if (parentById.has(target.id)) return;
        parentById.set(target.id, source.id);
        const children = childrenById.get(source.id) || [];
        if (!children.some((child) => child.id === target.id)) {
          children.push(target);
        }
        childrenById.set(source.id, children);
      });

      remainingNodes.forEach((node) => {
        if (parentById.has(node.id)) return;
        parentById.set(node.id, rootNode.id);
        const rootChildren = childrenById.get(rootNode.id) || [];
        rootChildren.push(node);
        childrenById.set(rootNode.id, rootChildren);
      });

      childrenById.forEach((children) => {
        children.sort((a, b) => (orderById.get(a.id) ?? 0) - (orderById.get(b.id) ?? 0));
      });

      const rootX = padding;
      const columnGap = 520;
      const leafGap = 76;
      const branchGap = 150;
      const maxDepth = 5;

      const mapEdges: any[] = [];
      const addMapEdge = (source: string, target: string, label = "") => {
        if (!source || !target || source === target) return;
        mapEdges.push({
          id: `map-${source}-${target}`,
          source,
          target,
          label,
          type: "smoothstep",
          animated: false,
          style: { stroke: "#475569", strokeWidth: 2.2 },
          markerEnd: { type: MarkerType.ArrowClosed, width: 10, height: 10, color: "#475569" },
        });
      };

      const subtreeHeight = (node: any, depth = 0, seen = new Set<string>()): number => {
        if (seen.has(node.id)) return 0;
        seen.add(node.id);
        const dimensions = getNodeDimensions(node);
        const children = depth >= maxDepth ? [] : childrenById.get(node.id) || [];
        if (children.length === 0) return dimensions.height;
        const childrenHeight = children.reduce((sum, child, index) => {
          return sum + subtreeHeight(child, depth + 1, new Set(seen)) + (index > 0 ? leafGap : 0);
        }, 0);
        return Math.max(dimensions.height, childrenHeight);
      };

      const placeNode = (node: any, depth: number, topY: number, availableHeight: number, seen = new Set<string>()) => {
        if (seen.has(node.id)) return;
        seen.add(node.id);

        const dimensions = getNodeDimensions(node);
        const children = depth >= maxDepth ? [] : childrenById.get(node.id) || [];
        const centerY = topY + availableHeight / 2;

        node.position = {
          x: rootX + depth * columnGap,
          y: centerY - dimensions.height / 2,
        };
        node.targetPosition = depth === 0 ? "left" : "left";
        node.sourcePosition = "right";

        if (children.length === 0) return;

        const childHeights = children.map((child) => subtreeHeight(child, depth + 1, new Set(seen)));
        const totalChildHeight =
          childHeights.reduce((sum, height) => sum + height, 0) +
          Math.max(0, children.length - 1) * leafGap;
        let childTop = centerY - totalChildHeight / 2;

        children.forEach((child, index) => {
          addMapEdge(node.id, child.id);
          placeNode(child, depth + 1, childTop, childHeights[index], new Set(seen));
          childTop += childHeights[index] + leafGap;
        });
      };

      const totalHeight = subtreeHeight(rootNode) + branchGap;
      placeNode(rootNode, 0, padding, totalHeight);

      informationMapEdges = mapEdges;
    };

    const shouldUseSerpentine = layoutStyle === "serpentine";
    const shouldUseVerticalBranchColumns =
      !shouldUseSerpentine &&
      layoutStyle === "tree" &&
      !isHorizontal &&
      hasBranchingRoot;
    const shouldUseInformationMap =
      !shouldUseSerpentine && layoutStyle === "mindmap" && flowOnlyNodes.length >= 10;
    const shouldUseHierarchyFrame =
      !shouldUseSerpentine &&
      !shouldUseInformationMap &&
      layoutStyle !== "tree" &&
      layoutStyle !== "auto" &&
      (layoutStyle === "mindmap" ||
        hasHierarchicalIds ||
        hasBranchingRoot ||
        flowOnlyNodes.length >= 6);
    const shouldUseOnePageFrame =
      !shouldUseInformationMap &&
      !shouldUseHierarchyFrame &&
      layoutStyle !== "tree" &&
      layoutStyle !== "auto" &&
      workingNodes.length >= 8;

    // Set all nodes in the graph
    workingNodes.forEach((node) => {
      const { width, height } = getNodeDimensions(node);
      dagreGraph.setNode(node.id, { width, height });
    });

    // Set all edges in the graph
    workingEdges.forEach((edge) => {
      dagreGraph.setEdge(edge.source, edge.target);
    });

    // Center diagram at origin with padding
    const padding = compactLayout ? 40 : 60;
    let minX = Infinity, minY = Infinity;

    if (shouldUseSerpentine) {
      applySerpentineFrameLayout();
    } else if (shouldUseVerticalBranchColumns) {
      applySerpentineFrameLayout();
    } else if (shouldUseInformationMap) {
      applyInformationMapLayout();
    } else if (shouldUseHierarchyFrame) {
      applyHierarchyFrameLayout();
    } else if (shouldUseOnePageFrame) {
      applyOnePageFrameLayout();
    } else {
      // Apply the layout
      dagre.layout(dagreGraph);

      // Update node positions and calculate bounds
      workingNodes.forEach((node) => {
        const nodeWithPosition = dagreGraph.node(node.id);
        if (!nodeWithPosition) return;

        node.targetPosition = isHorizontal ? "left" : "top";
        node.sourcePosition = isHorizontal ? "right" : "bottom";

        const { width, height } = getNodeDimensions(node);

        node.position = {
          x: nodeWithPosition.x - width / 2,
          y: nodeWithPosition.y - height / 2,
        };
      });
    }

    workingNodes.forEach((node) => {
      minX = Math.min(minX, node.position.x);
      minY = Math.min(minY, node.position.y);
    });

    if (workingNodes.length > 0 && isFinite(minX)) {
      workingNodes.forEach((node) => {
        node.position.x = node.position.x - minX + padding;
        node.position.y = node.position.y - minY + padding;
      });
    }

    const preventVerticalOverlaps = () => {
      const overlapGap = shouldUseInformationMap ? 84 : 44;
      const columns = new Map<number, any[]>();

      workingNodes
        .filter((node) => !node.data?.isTitle)
        .forEach((node) => {
          const key = Math.round(node.position.x / 180);
          const column = columns.get(key) || [];
          column.push(node);
          columns.set(key, column);
        });

      columns.forEach((columnNodes) => {
        columnNodes.sort((a, b) => a.position.y - b.position.y);
        let nextY = -Infinity;
        columnNodes.forEach((node) => {
          const dimensions = getNodeDimensions(node);
          if (node.position.y < nextY) {
            node.position.y = nextY;
          }
          nextY = node.position.y + dimensions.height + overlapGap;
        });
      });
    };

    preventVerticalOverlaps();

    const titleNode = workingNodes.find((node) => node.data?.isTitle);
    const imageNodes = workingNodes.filter((node) => node.type === "image" && !node.data?.isTitle);
    const contentNodes = workingNodes.filter((node) => node.id !== titleNode?.id && node.type !== "image");

    if (titleNode) {
      const titleDimensions = getNodeDimensions(titleNode);

      if (contentNodes.length > 0) {
        const contentMinX = Math.min(...contentNodes.map((node) => node.position.x));
        const contentMaxX = Math.max(
          ...contentNodes.map((node) => node.position.x + getNodeDimensions(node).width)
        );
        const contentMidX = contentMinX + (contentMaxX - contentMinX) / 2;
        const titleWidth = estimateTitleWidth(titleNode.data?.label);
        const contentStartY = padding + titleDimensions.height + 90;
        const verticalShift = contentStartY - Math.min(...contentNodes.map((node) => node.position.y));

        contentNodes.forEach((node) => {
          node.position.y += verticalShift;
        });

        titleNode.position = {
          x: contentMidX - titleWidth / 2,
          y: padding,
        };
        titleNode.data = {
          ...titleNode.data,
          titleWidth,
          diagramMidX: contentMidX,
        };
        titleNode.targetPosition = undefined;
        titleNode.sourcePosition = undefined;
      } else {
        titleNode.position = { x: padding, y: padding };
      }
    }

    const leftOverflow = Math.min(...workingNodes.map((node) => node.position.x));
    if (Number.isFinite(leftOverflow) && leftOverflow < padding) {
      const shiftX = padding - leftOverflow;
      workingNodes.forEach((node) => {
        node.position.x += shiftX;
      });
    }

    if (imageNodes.length > 0) {
      const anchorNodes = contentNodes.length > 0 ? contentNodes : workingNodes.filter((node) => node.type !== "image");
      const minContentX = anchorNodes.length > 0 ? Math.min(...anchorNodes.map((node) => node.position.x)) : padding;
      const maxContentX = anchorNodes.length > 0
        ? Math.max(...anchorNodes.map((node) => node.position.x + getNodeDimensions(node).width))
        : padding + imageNodes.length * 320;
      const maxContentY = anchorNodes.length > 0
        ? Math.max(...anchorNodes.map((node) => node.position.y + getNodeDimensions(node).height))
        : padding + 120;
      const imageGap = 36;
      const imageWidth = getNodeDimensions(imageNodes[0]).width;
      const totalImageWidth = imageNodes.length * imageWidth + (imageNodes.length - 1) * imageGap;
      const startX = minContentX + Math.max(0, (maxContentX - minContentX - totalImageWidth) / 2);

      imageNodes.forEach((node, index) => {
        node.position = {
          x: startX + index * (imageWidth + imageGap),
          y: maxContentY + 90,
        };
        node.targetPosition = "top";
        node.sourcePosition = "bottom";
      });
    }

    if (titleNode && contentNodes.length > 0) {
      const contentMinX = Math.min(...contentNodes.map((node) => node.position.x));
      const contentMaxX = Math.max(
        ...contentNodes.map((node) => node.position.x + getNodeDimensions(node).width)
      );
      const contentTopY = Math.min(...contentNodes.map((node) => node.position.y));
      const contentWidth = Math.max(320, contentMaxX - contentMinX);
      const titleHeight = getNodeDimensions(titleNode).height;
      const titleGap = 90;
      const diagramMidX = contentMinX + (contentMaxX - contentMinX) / 2;
      const titleWidth = Math.min(contentWidth, estimateTitleWidth(titleNode.data?.label));

      titleNode.position = {
        x: diagramMidX - titleWidth / 2,
        y: Math.max(padding, contentTopY - titleHeight - titleGap),
      };
      titleNode.data = {
        ...titleNode.data,
        titleWidth,
        diagramMidX,
      };
      titleNode.targetPosition = undefined;
      titleNode.sourcePosition = undefined;
    }

    const centerTitleOverDiagram = () => {
      const currentTitleNode = workingNodes.find((node) => node.data?.isTitle);
      if (!currentTitleNode) return;

      const nodesBelowTitle = workingNodes.filter(
        (node) => node.id !== currentTitleNode.id && node.type !== "image"
      );
      if (nodesBelowTitle.length === 0) {
        currentTitleNode.position = { x: padding, y: padding };
        return;
      }

      const contentMinX = Math.min(...nodesBelowTitle.map((node) => node.position.x));
      const contentMaxX = Math.max(
        ...nodesBelowTitle.map((node) => node.position.x + getNodeDimensions(node).width)
      );
      const contentTopY = Math.min(...nodesBelowTitle.map((node) => node.position.y));
      const diagramMidX = contentMinX + (contentMaxX - contentMinX) / 2;
      const titleWidth = estimateTitleWidth(currentTitleNode.data?.label);
      const titleHeight = getNodeDimensions(currentTitleNode).height;
      const titleY = padding;
      const requiredContentTop = titleY + titleHeight + 100;

      if (contentTopY < requiredContentTop) {
        const shiftY = requiredContentTop - contentTopY;
        workingNodes
          .filter((node) => node.id !== currentTitleNode.id && !node.data?.isTitle)
          .forEach((node) => {
            node.position.y += shiftY;
          });
      }

      currentTitleNode.position = {
        x: diagramMidX - titleWidth / 2,
        y: titleY,
      };
      currentTitleNode.data = {
        ...currentTitleNode.data,
        titleWidth,
        diagramMidX,
      };
      currentTitleNode.targetPosition = undefined;
      currentTitleNode.sourcePosition = undefined;
    };

    centerTitleOverDiagram();

    const edgesForRender = serpentineEdges || informationMapEdges || hierarchyFrameEdges || workingEdges;
    const branchColorByEdgeId = new Map<string, string>();
    const renderOutgoing = new Map<string, any[]>();
    const renderIndegree = new Map(workingNodes.map((node) => [node.id, 0]));

    edgesForRender.forEach((edge) => {
      const outgoing = renderOutgoing.get(edge.source) || [];
      outgoing.push(edge);
      renderOutgoing.set(edge.source, outgoing);
      renderIndegree.set(edge.target, (renderIndegree.get(edge.target) || 0) + 1);
    });

    const renderRoots = workingNodes.filter(
      (node) => (renderIndegree.get(node.id) || 0) === 0 && (renderOutgoing.get(node.id) || []).length > 0
    );
    let nextBranchColor = 0;

    const colorBranch = (startEdge: any, color: string) => {
      const queue = [startEdge];
      const visitedEdges = new Set<string>();

      while (queue.length > 0) {
        const currentEdge = queue.shift();
        if (!currentEdge || visitedEdges.has(currentEdge.id)) continue;
        visitedEdges.add(currentEdge.id);

        if (!branchColorByEdgeId.has(currentEdge.id)) {
          branchColorByEdgeId.set(currentEdge.id, color);
        }

        (renderOutgoing.get(currentEdge.target) || []).forEach((childEdge) => {
          if (!branchColorByEdgeId.has(childEdge.id)) queue.push(childEdge);
        });
      }
    };

    renderRoots.forEach((root) => {
      (renderOutgoing.get(root.id) || []).forEach((edge) => {
        const color = EDGE_BRANCH_COLORS[nextBranchColor % EDGE_BRANCH_COLORS.length];
        nextBranchColor += 1;
        colorBranch(edge, color);
      });
    });

    // Color any disconnected or cyclic paths that were not reached from a root.
    edgesForRender.forEach((edge) => {
      if (branchColorByEdgeId.has(edge.id)) return;
      const color = EDGE_BRANCH_COLORS[nextBranchColor % EDGE_BRANCH_COLORS.length];
      nextBranchColor += 1;
      colorBranch(edge, color);
    });

    const dynamicEdges = assignDynamicHandles(workingNodes, edgesForRender, isHorizontal);

    const layoutedEdges = dynamicEdges.map((edge) => {
      const labelText = String(edge.label || "").toLowerCase();
      const isFailure = /\b(fail|error|reject|invalid|cancel|no)\b/.test(labelText);
      const stroke = isFailure
        ? "#e11d48"
        : branchColorByEdgeId.get(edge.id) || "#64748b";
      const isDotted = isFailure;

      return {
        ...edge,
        label: "",
        labelStyle: undefined,
        labelBgStyle: undefined,
        labelBgPadding: undefined,
        labelBgBorderRadius: undefined,
        type: edge.type === "straight" || edge.type === "step" ? edge.type : "smoothstep",
        animated: false,
        style: {
          ...(edge.style || {}),
          stroke,
          strokeWidth: isFailure ? 2.6 : 3.2,
          opacity: 1,
          strokeDasharray: isDotted ? "6 4" : undefined,
        },
        markerEnd: {
          ...(typeof edge.markerEnd === "object" ? edge.markerEnd : {}),
          type: MarkerType.ArrowClosed,
          width: 13,
          height: 13,
          color: stroke,
        },
      };
    });

    return { layoutedNodes: workingNodes, layoutedEdges };
  };

  const layoutAllDiagrams = (allNodes: any[], allEdges: any[], direction = "TB", layoutStyle: "auto" | "serpentine" | "tree" | "mindmap" = "auto") => {
    const groups: { [diagramId: string]: { nodes: any[]; edges: any[] } } = {};

    allNodes.forEach((node) => {
      let diagramId = node.data?.diagramId;
      if (!diagramId) {
        const match = node.id.match(/^new_(\d+)_/);
        diagramId = match ? match[1] : "initial";
      }
      if (!groups[diagramId]) {
        groups[diagramId] = { nodes: [], edges: [] };
      }
      groups[diagramId].nodes.push({
        ...node,
        data: {
          ...node.data,
          diagramId,
        }
      });
    });

    const nodeToDiagram = new Map<string, string>();
    allNodes.forEach((node) => {
      let diagramId = node.data?.diagramId;
      if (!diagramId) {
        const match = node.id.match(/^new_(\d+)_/);
        diagramId = match ? match[1] : "initial";
      }
      nodeToDiagram.set(node.id, diagramId);
    });

    allEdges.forEach((edge) => {
      const diagramId = nodeToDiagram.get(edge.source) || "initial";
      if (groups[diagramId]) {
        groups[diagramId].edges.push({
          ...edge,
          data: {
            ...edge.data,
            diagramId,
          }
        });
      }
    });

    const sortedDiagramIds = Object.keys(groups).sort((a, b) => {
      if (a === "initial") return -1;
      if (b === "initial") return 1;
      return Number(a) - Number(b);
    });

    let currentXOffset = 0;
    const finalNodes: any[] = [];
    const finalEdges: any[] = [];

    sortedDiagramIds.forEach((diagramId) => {
      const group = groups[diagramId];
      if (group.nodes.length === 0) return;

      const { layoutedNodes, layoutedEdges } = getLayoutedElements(
        group.nodes,
        group.edges,
        direction,
        layoutStyle
      );

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      const groupCompact = group.nodes.length >= 12;

      layoutedNodes.forEach((node) => {
        const { width } = getSharedNodeDimensions(node, groupCompact);
        if (node.position.x < minX) minX = node.position.x;
        if (node.position.x + width > maxX) maxX = node.position.x + width;
        if (node.position.y < minY) minY = node.position.y;
      });

      const groupWidth = isFinite(maxX) && isFinite(minX) ? (maxX - minX) : 500;
      const shiftX = isFinite(minX) ? (currentXOffset - minX) : currentXOffset;
      const shiftY = isFinite(minY) ? (20 - minY) : 20;

      const shiftedNodes = layoutedNodes.map((node) => ({
        ...node,
        position: {
          x: node.position.x + shiftX,
          y: node.position.y + shiftY,
        },
      }));

      finalNodes.push(...shiftedNodes);
      finalEdges.push(...layoutedEdges);

      const horizontalGap = 240;
      currentXOffset += groupWidth + horizontalGap;
    });

    const finalTitleNodes = finalNodes.filter((node) => node.data?.isTitle);
    finalTitleNodes.forEach((titleNode) => {
      const titleDiagramId = titleNode.data?.diagramId;
      const diagramNodes = finalNodes.filter(
        (node) =>
          node.id !== titleNode.id &&
          !node.data?.isTitle &&
          node.type !== "image" &&
          node.data?.diagramId === titleDiagramId
      );
      const contentNodes = diagramNodes.length > 0
        ? diagramNodes
        : finalNodes.filter((node) => node.id !== titleNode.id && !node.data?.isTitle && node.type !== "image");

      if (contentNodes.length === 0) return;

      const contentMinX = Math.min(...contentNodes.map((node) => node.position.x));
      const contentMaxX = Math.max(
        ...contentNodes.map((node) => node.position.x + getSharedNodeDimensions(node, contentNodes.length >= 12).width)
      );
      const contentTopY = Math.min(...contentNodes.map((node) => node.position.y));
      const titleWidth = estimateTitleWidth(titleNode.data?.label);
      const titleHeight = getSharedNodeDimensions(titleNode, contentNodes.length >= 12).height;
      const diagramMidX = contentMinX + (contentMaxX - contentMinX) / 2;
      const titleY = 20;
      const titleGap = 140;
      const requiredContentTop = titleY + titleHeight + titleGap;
      const contentNodeIds = new Set(contentNodes.map((node) => node.id));

      if (contentTopY < requiredContentTop) {
        const shiftY = requiredContentTop - contentTopY;
        finalNodes
          .filter(
            (node) =>
              node.id !== titleNode.id &&
              !node.data?.isTitle &&
              contentNodeIds.has(node.id)
          )
          .forEach((node) => {
            node.position.y += shiftY;
          });
      }

      titleNode.position = {
        x: diagramMidX - titleWidth / 2,
        y: titleY,
      };
      titleNode.data = {
        ...titleNode.data,
        titleWidth,
        diagramMidX,
      };
      titleNode.targetPosition = undefined;
      titleNode.sourcePosition = undefined;
    });

    return { layoutedNodes: finalNodes, layoutedEdges: finalEdges };
  };

  const handleGenerateAI = async (prompt: string, mode: "new" | "modify") => {
    if (!beginExclusiveAction()) return;

    const inferPromptLayout = (text: string) => {
      const lower = text.toLowerCase();
      const layoutStyle: "auto" | "serpentine" | "tree" | "mindmap" =
        /\b(serpentine|snake|zigzag|s[-\s]?curve|s shape|s-shaped)\b/i.test(text)
          ? "serpentine"
          : /\b(mind\s?map|mindmap|radial|hub\s?and\s?spoke|brainstorm|concept map)\b/i.test(text)
            ? "mindmap"
            : /\b(tree\s?map|treemap|tree|hierarchy|hierarchical|classification|taxonomy|org chart)\b/i.test(text)
              ? "tree"
              : "auto";
      const direction: "TB" | "LR" =
        layoutStyle === "serpentine"
          ? "LR"
          : lower.includes("horizontal") ||
            lower.includes("left-to-right") ||
            lower.includes("left to right") ||
            lower.includes("lr") ||
            lower.includes("landscape") ||
            lower.includes("sideways") ||
            lower.includes("row")
            ? "TB"
            : "LR";

      return { direction, layoutStyle };
    };

    const promptLayout = inferPromptLayout(prompt);
    setIsGeneratingAI(true);
    setAiLoadingStatus("generating");
    setShowAI(false);
    const effectiveMode = mode === "modify" && nodes.length === 0 ? "new" : mode;
    const shouldInheritCurrentArchitecture = effectiveMode === "new" && (nodes.length > 0 || edges.length > 0);

    // Let React paint the loader before starting the network request.
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    
    try {
      // Generation mode 'new' - use new universal AI service
      if (effectiveMode === "new") {
        setAiLoadingStatus("generating");
        const data = await generateAIFlowchart(prompt);
        
        if (!data || !data.nodes) {
          throw new Error("AI returned no diagram nodes.");
        }

        setAiLoadingStatus("optimizing");
        
        const timestamp = Date.now();
        const responseNodes = Array.isArray(data.nodes) ? [...data.nodes] : [];
        let titleNode = responseNodes.find((node: any) => node?.data?.isTitle);

        const incomingCount = new Map<string, number>();
        (data.edges || []).forEach((edge: any) => {
          incomingCount.set(edge.target, (incomingCount.get(edge.target) || 0) + 1);
        });
        const rootCandidate = responseNodes.find((n: any) => {
          const isL1Node = !n.data?.isTitle && n.type !== "image";
          return isL1Node && !incomingCount.has(n.id);
        }) || responseNodes.find((n: any) => n.id === "1" || n.id === "root");

        const shortTitle = rootCandidate?.data?.label || makePromptTitle(prompt).slice(0, 64);

        if (!titleNode) {
          titleNode = {
            id: "title",
            type: "textNode",
            data: {
              label: shortTitle,
              description: "",
              color: "slate",
              isTitle: true,
            },
          };
          responseNodes.unshift(titleNode);
        } else {
          titleNode.data = {
            ...titleNode.data,
            label: shortTitle,
          };
        }

        const sanitizedResponseNodes = sanitizeAIResponseNodes(responseNodes, shortTitle);
        const rawNodes = sanitizedResponseNodes.map((n: any) => {
          const isTitleNode = Boolean(n.data?.isTitle);
          const iconName = inferIconFromLabel(n.data?.label || "");
          const themeColor = inferColorFromIcon(iconName);
          const rest = { ...n };
          delete rest.position;
          const nodeType = n.type || "architecture";
          const shouldAddIcon = nodeType === "architecture" && !isTitleNode;
          return {
            ...rest,
            id: `new_${timestamp}_${n.id}`,
            type: nodeType,
            data: {
              ...n.data,
              color: isTitleNode ? "slate" : n.data?.color || themeColor,
              ...(shouldAddIcon ? { icon: iconName } : {}),
            },
          };
        });
        
        const rawEdges = (data.edges || []).map((e: any) => ({
          ...e,
          id: `new_e_${timestamp}_${e.id}`,
          source: `new_${timestamp}_${e.source}`,
          target: `new_${timestamp}_${e.target}`,
          animated: true,
          type: "smoothstep",
          label: "",
          style: { stroke: "#475569", strokeWidth: 1.5 },
          markerEnd: { type: MarkerType.ArrowClosed, width: 10, height: 10, color: "#475569" },
        }));

        setAiLoadingStatus("layouting");
        
        let flowDirection: "TB" | "LR" = promptLayout.direction;
        let layoutStyle: "auto" | "serpentine" | "tree" | "mindmap" = promptLayout.layoutStyle;

        if (data.layoutInfo) {
          const { type: layoutType, direction } = data.layoutInfo;
          const normalizedType = String(layoutType || "hierarchical").toLowerCase();
          const explicitHorizontal = /^(horizontal|left-to-right|lr|landscape)$/i.test(String(direction || ""));
          const explicitVertical = /^(vertical|top-to-bottom|tb|portrait)$/i.test(String(direction || ""));
          
          if (normalizedType === "serpentine") {
            flowDirection = "LR";
            layoutStyle = "serpentine";
          } else if (normalizedType === "vertical" || explicitVertical) {
            flowDirection = "TB";
            layoutStyle = "tree";
          } else if (normalizedType === "horizontal" || explicitHorizontal) {
            flowDirection = "LR";
            layoutStyle = "tree";
          } else if (normalizedType === "mindmap") {
            flowDirection = "LR";
            layoutStyle = "mindmap";
          }
        }

        if (shouldInheritCurrentArchitecture) {
          flowDirection = layoutDirectionRef.current;
          layoutStyle = ["auto", "serpentine", "tree", "mindmap"].includes(currentLayout)
            ? (currentLayout as "auto" | "serpentine" | "tree" | "mindmap")
            : "tree";
        }

        const { layoutedNodes, layoutedEdges } = layoutAllDiagrams(
          rawNodes,
          rawEdges,
          flowDirection,
          layoutStyle
        );

        placeGeneratedDiagramInSheet(layoutedNodes, layoutedEdges, shortTitle, layoutStyle, flowDirection, true);
        setTimeout(() => pushStateToHistory(layoutedNodes, layoutedEdges), 100);
        addToHistory(prompt, shortTitle, layoutedNodes, layoutedEdges);

        setAiLoadingStatus("complete");
        setShowAI(false);
        
        setTimeout(() => {
          fitDiagramToCanvas(700);
          setAiLoadingStatus(null);
        }, 400);
      } else {
        // Mode 'modify' - use iterate endpoint
        setAiLoadingStatus("generating");
        const res = await fetch("/api/iterate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nodes,
            edges,
            targetNodeId: "GLOBAL",
            prompt,
            isLayoutOnly: false
          }),
        });
        const data = await res.json();

        if (!res.ok || data.error) throw new Error(data.error || "Failed to modify");

        const existingTitle = getCurrentDiagramTitle();
        const responseNodes = Array.isArray(data.nodes) ? [...data.nodes] : [];
        let titleNode = responseNodes.find((node: any) => node?.data?.isTitle);

        const incomingCount = new Map<string, number>();
        (data.edges || []).forEach((edge: any) => {
          incomingCount.set(edge.target, (incomingCount.get(edge.target) || 0) + 1);
        });
        const rootCandidate = responseNodes.find((n: any) => {
          const isL1Node = !n.data?.isTitle && n.type !== "image";
          return isL1Node && !incomingCount.has(n.id);
        }) || responseNodes.find((n: any) => n.id === "1" || n.id === "root");

        const shortTitle = existingTitle || rootCandidate?.data?.label || makePromptTitle(prompt).slice(0, 64);

        if (!titleNode) {
          titleNode = {
            id: "title",
            type: "textNode",
            data: {
              label: shortTitle,
              description: "",
              color: "slate",
              isTitle: true,
            },
          };
          responseNodes.unshift(titleNode);
        } else {
          titleNode.data = {
            ...titleNode.data,
            label: shortTitle,
          };
        }

        setAiLoadingStatus("layouting");
        const rawEdges = (data.edges || []).map((e: any) => ({
          ...e, animated: false, type: "smoothstep", style: { stroke: "#475569", strokeWidth: 2.2 },
          markerEnd: { type: MarkerType.ArrowClosed, width: 10, height: 10, color: "#475569" }
        }));

        let flowDirection: "TB" | "LR" = promptLayout.direction;
        let layoutStyle: "auto" | "serpentine" | "tree" | "mindmap" = promptLayout.layoutStyle;

        if (data.layoutInfo) {
          const { type: layoutType, direction } = data.layoutInfo;
          const normalizedType = String(layoutType || "hierarchical").toLowerCase();
          const explicitHorizontal = /^(horizontal|left-to-right|lr|landscape)$/i.test(String(direction || ""));
          const explicitVertical = /^(vertical|top-to-bottom|tb|portrait)$/i.test(String(direction || ""));
          
          if (normalizedType === "serpentine") {
            flowDirection = "LR";
            layoutStyle = "serpentine";
          } else if (normalizedType === "vertical" || explicitVertical) {
            flowDirection = "TB";
            layoutStyle = "tree";
          } else if (normalizedType === "horizontal" || explicitHorizontal) {
            flowDirection = "LR";
            layoutStyle = "tree";
          } else if (normalizedType === "mindmap") {
            flowDirection = "LR";
            layoutStyle = "mindmap";
          }
        }

        const sanitizedResponseNodes = sanitizeAIResponseNodes(responseNodes, shortTitle);
        const { layoutedNodes, layoutedEdges } = layoutAllDiagrams(
          sanitizedResponseNodes,
          rawEdges,
          flowDirection,
          layoutStyle
        );
        placeGeneratedDiagramInSheet(layoutedNodes, layoutedEdges, shortTitle, layoutStyle, flowDirection, false);
        addToHistory(prompt, shortTitle, layoutedNodes, layoutedEdges);
        setAiLoadingStatus("complete");
        setShowAI(false);
        
        setTimeout(() => {
          fitDiagramToCanvas(700);
          setTimeout(() => pushStateToHistory(layoutedNodes, layoutedEdges), 100);
          setAiLoadingStatus(null);
        }, 400);
      }
    } catch (err: any) {
      const message = err instanceof TypeError && /fetch/i.test(err.message)
        ? "Backend is not reachable. Start the backend on port 5000, then try again."
        : err.message || "Failed to generate";
      showAlert("AI Generation Error", message, "error");
      console.error("AI Generation Error", err);
      setAiLoadingStatus(null);
    } finally {
      setIsGeneratingAI(false);
      setShowAI(false);
      endExclusiveAction();
    }
  };

  const handleApplyLayout = async (layoutType: string, direction?: string) => {
    if (nodes.length === 0 || !beginExclusiveAction()) return;
    setAiLoadingStatus("layouting");
    try {
      const normalizedType = layoutType.toLowerCase();
      const structuredLayout = ["hierarchical", "tree", "mindmap", "serpentine", "horizontal", "vertical"].includes(normalizedType);
      const explicitHorizontal = /^(horizontal|left-to-right|lr|landscape)$/i.test(String(direction || ""));
      const explicitVertical = /^(vertical|top-to-bottom|tb|portrait)$/i.test(String(direction || ""));
      
      let flowDirection: "TB" | "LR" = "TB";
      if (normalizedType === "serpentine") {
        flowDirection = "LR";
      } else if (normalizedType === "hierarchical") {
        flowDirection = direction === "vertical" ? "TB" : "LR";
      } else if (normalizedType === "vertical" || explicitVertical) {
        flowDirection = "TB";
      } else if (normalizedType === "horizontal" || explicitHorizontal) {
        flowDirection = "LR";
      }

      setCurrentLayout(normalizedType);

      const structuredResult = structuredLayout
        ? layoutAllDiagrams(
            nodes,
            edges,
            flowDirection,
            normalizedType === "serpentine" ? "serpentine" : normalizedType === "mindmap" ? "mindmap" : "tree"
          )
        : null;
      const layoutedNodes = structuredResult?.layoutedNodes ||
        applyLayoutByType(nodes, edges, normalizedType, direction || "horizontal");
      const layoutedEdges = structuredResult?.layoutedEdges || edges;
      setNodes(layoutedNodes);
      setEdges(layoutedEdges);
      setAiLoadingStatus("complete");
      setTimeout(() => {
        reactFlowInstance?.fitView({ padding: 0.08, minZoom: 0.1, maxZoom: 1.2, duration: 600 });
        pushStateToHistory(layoutedNodes, layoutedEdges);
        setAiLoadingStatus(null);
      }, 200);
    } catch (err: any) {
      showAlert("Layout Error", err.message || "Failed to apply layout", "error");
      setAiLoadingStatus(null);
    } finally {
      endExclusiveAction();
    }
  };

  const handleOptimizeEdges = async () => {
    if (nodes.length === 0 || edges.length === 0 || !beginExclusiveAction()) return;
    setAiLoadingStatus("optimizing");
    try {
      // Call the backend to optimize edges
      const response = await applyLayout(nodes, edges, "hierarchical", "horizontal", true);
      setEdges(response.edges);
      setAiLoadingStatus("complete");
      setTimeout(() => {
        pushStateToHistory(nodes, response.edges);
        setAiLoadingStatus(null);
      }, 200);
    } catch (err: any) {
      showAlert("Optimization Error", err.message || "Failed to optimize edges", "error");
      setAiLoadingStatus(null);
    } finally {
      endExclusiveAction();
    }
  };


  const addNodeViaClick = (tool: any) => {
    if (isCanvasBusy) return;

    if (tool.type === "ai-tool") {
      if (tool.id === "ai-generate") setShowAI(true);
      if (tool.id === "ai-layout") handleAutoLayout();
      if (tool.id === "ai-align") handleAutoLayout();
      if (tool.id === "ai-explain") handleExplain();
      return;
    }
    if (tool.type === "connector") {
      if (tool.id === "conn-straight") {
        setActiveEdgeType("straight");
        showAlert("Connector Selected", "Straight connector is now active. Draw a line to test!", "info");
      } else if (tool.id === "conn-line") {
        setActiveEdgeType("plain");
        showAlert("Connector Selected", "Plain line connector is now active.", "info");
      } else if (tool.id === "conn-curved") {
        setActiveEdgeType("default");
        showAlert("Connector Selected", "Curved connector is now active. Draw a line to test!", "info");
      } else if (tool.id === "conn-orthogonal") {
        setActiveEdgeType("step");
        showAlert("Connector Selected", "Orthogonal connector is now active. Draw a line to test!", "info");
      } else if (tool.id === "conn-animated") {
        setActiveEdgeType("animated");
        showAlert("Connector Selected", "Animated Flow is now active. Draw a line to test!", "info");
      }
      return;
    }
    
    // Calculate elegant center projection
    const position = reactFlowInstance
      ? reactFlowInstance.project({ x: window.innerWidth / 2 - 100, y: window.innerHeight / 2 - 120 })
      : { x: Math.random() * 200 + 300, y: Math.random() * 200 + 200 };

    const getDims = (type: string) => {
      if (type === "diamond" || type === "circle" || type === "pentagon") return { w: 260, h: 260 };
      if (type === "triangle") return { w: 280, h: 245 };
      if (type === "hexagon") return { w: 240, h: 140 };
      if (type === "sticky") return { w: 160, h: 160 };
      if (type === "textNode" || type === "freedraw") return { w: 150, h: 50 };
      if (type === "image") return { w: 280, h: 180 };
      return { w: 260, h: 100 }; // rectangle / architecture
    };

    const newDims = getDims(tool.type || "rectangle");
    let attempts = 0;
    while (attempts < 50) {
      let hasOverlap = false;
      for (const n of nodes) {
        const nDims = getDims(n.type || "rectangle");
        const overlapX = position.x < n.position.x + nDims.w && position.x + newDims.w > n.position.x;
        const overlapY = position.y < n.position.y + nDims.h && position.y + newDims.h > n.position.y;
        if (overlapX && overlapY) {
          hasOverlap = true;
          break;
        }
      }
      if (!hasOverlap) break;
      
      // Cascade offset to avoid overlapping entirely
      position.x += 40;
      position.y += 110;
      attempts++;
    }

    const label = tool.type === "image" ? "" : tool.name === "Text" ? "Text" : `New ${tool.name}`;
    let extra: any = {};
    if (tool.type === "architecture") {
      const iconName = inferIconFromLabel(label);
      const themeColor = inferColorFromIcon(iconName);
      extra = { icon: iconName, color: themeColor };
    }

    const newNode = {
      id: `clicknode_${Date.now()}`,
      type: tool.type,
      position,
      data: { 
        label, 
        color: "violet", 
        description: "",
        ...extra
      },
    };
    setNodes((nds) => nds.concat(newNode));
  };

  return (
    <div className="w-screen h-screen bg-[#f4f5f7] flex flex-col overflow-hidden text-[#0f172a]">
      {isCanvasBusy && (
        <div className="fixed inset-0 z-[9999] cursor-wait bg-transparent">
          {(isExporting || isCopyingCanvas) && (
            <div className="flex h-full items-center justify-center bg-white/25 backdrop-blur-[1px]">
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-lg">
                <Loader2 size={16} className="animate-spin text-violet-600" />
                <span>{isCopyingCanvas ? "Copying diagram..." : "Preparing download..."}</span>
              </div>
            </div>
          )}
        </div>
      )}

      
      {/* FlowMind AI Rebranded White/Slate premium Header */}
      <div className="h-16 border-b border-gray-200 bg-white flex items-center justify-between px-6 z-50 shrink-0 select-none relative shadow-sm">
        
        {/* Brand / Logo - Standalone elegant FlowMind AI branding */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 via-fuchsia-600 to-blue-500 flex items-center justify-center font-bold text-white text-lg shadow-md select-none transform hover:scale-105 transition-transform">
              F
            </div>
            <h1 className="font-black text-lg tracking-wide text-slate-800 leading-none">
              FlowMind AI
            </h1>
          </div>
        </div>

        {/* Dynamic Global Action Toolbar */}
        <div className="flex items-center gap-3">
          {/* Clear Canvas */}
          {hasCanvasContent && (
            <button
              onClick={handleClearCanvas}
              disabled={isCanvasBusy}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white text-red-500 font-bold text-xs border border-gray-200 hover:bg-red-50 hover:text-red-650 hover:border-red-200 transition-all duration-300 shadow-sm disabled:cursor-wait disabled:opacity-50 disabled:hover:bg-white"
              title="Clear Canvas"
            >
              <Trash2 size={15} />
              <span>Clear</span>
            </button>
          )}

          {/* Copy Canvas */}
          <button
            onClick={handleCopyCanvas}
            disabled={isCanvasBusy || !hasCanvasContent}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white text-slate-700 font-bold text-xs border border-gray-200 hover:bg-gray-50 hover:text-slate-900 transition-all duration-300 shadow-sm disabled:cursor-wait disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-slate-700"
            title={isCopyingCanvas ? "Copying diagram" : "Copy diagram"}
          >
            {isCopyingCanvas ? <Loader2 size={15} className="animate-spin text-slate-500" /> : <Copy size={15} />}
            <span>{isCopyingCanvas ? "Copying" : "Copy"}</span>
          </button>

          {/* Export Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                if (isCanvasBusy || !hasCanvasContent) return;
                setShowExportDropdown(!showExportDropdown);
              }}
              disabled={isCanvasBusy || !hasCanvasContent}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white text-slate-700 font-bold text-xs border border-gray-200 hover:bg-gray-50 hover:text-slate-900 transition-all duration-300 disabled:opacity-70 disabled:cursor-wait disabled:hover:bg-white disabled:hover:text-slate-700 shadow-sm"
              title={!hasCanvasContent ? "Add content to export" : isExporting ? "Exporting diagram" : "Export options"}
            >
              {isExporting ? <Loader2 size={15} className="animate-spin text-slate-500" /> : <Download size={15} />}
              <span>{isExporting ? "Exporting" : "Export"}</span>
              <ChevronDown size={12} className={`transition-transform duration-200 ${showExportDropdown ? "rotate-180" : ""}`} />
            </button>
            <AnimatePresence>
              {showExportDropdown && !isCanvasBusy && hasCanvasContent && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-xl z-[100] py-1.5 overflow-hidden text-left"
                >
                  <button
                    onClick={() => {
                      handleExportPNG();
                      setShowExportDropdown(false);
                    }}
                    disabled={isCanvasBusy || !hasCanvasContent}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 text-xs font-bold text-slate-700 hover:text-slate-900 transition"
                  >
                    Export HD PNG
                  </button>
                  <button
                    onClick={() => {
                      handleExportSVG();
                      setShowExportDropdown(false);
                    }}
                    disabled={isCanvasBusy || !hasCanvasContent}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 text-xs font-bold text-slate-700 hover:text-slate-900 transition"
                  >
                    Export HD Vector SVG
                  </button>
                  <button
                    onClick={() => {
                      handleExportPDF();
                      setShowExportDropdown(false);
                    }}
                    disabled={isCanvasBusy || !hasCanvasContent}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 text-xs font-bold text-slate-700 hover:text-slate-900 transition"
                  >
                    Export HD Landscape A4 PDF
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Explain Architecture */}
          <button
            onClick={handleExplain}
            disabled={isCanvasBusy || !hasCanvasContent}
            className={`relative flex items-center gap-2 overflow-hidden rounded-lg border px-3 py-2 text-xs font-bold shadow-sm transition-all duration-300 ${
              isCanvasBusy
                ? "border-violet-200 bg-violet-50 text-violet-800 cursor-wait"
                : "border-gray-200 bg-white text-slate-700 hover:bg-gray-50 hover:text-slate-900 hover:scale-105 disabled:opacity-40 disabled:hover:scale-100 disabled:hover:bg-white disabled:cursor-not-allowed"
            }`}
            title={isCanvasBusy ? "Loading" : "Explain Diagram"}
          >
            {isExplaining && (
              <motion.span
                className="absolute inset-y-0 left-0 w-1/2 bg-white/45"
                initial={{ x: "-120%" }}
                animate={{ x: "240%" }}
                transition={{ repeat: Infinity, duration: 1.15, ease: "easeInOut" }}
              />
            )}
            <span className="relative flex h-5 w-5 items-center justify-center rounded-md bg-white">
              {isExplaining ? (
                <Loader2 size={14} className="animate-spin text-violet-700" />
              ) : (
                <BookOpen size={15} />
              )}
            </span>
            <span className="relative">{isExplaining ? "Explaining..." : "Explain"}</span>
          </button>

          {/* AI Generator Trigger - Magic AI Gradient Button */}
          <button
            onClick={() => !isCanvasBusy && setShowAI(true)}
            disabled={isCanvasBusy}
            className="magic-ai-button flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-xs hover:scale-105 transition-all duration-300 shadow-sm text-white bg-gradient-to-r from-violet-800 via-fuchsia-800 to-blue-700 disabled:cursor-wait disabled:opacity-60 disabled:hover:scale-100"
          >
            <Sparkles size={14} className="text-white fill-white/20" />
            <span>AI Generate</span>
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex relative overflow-hidden">
        <LeftSidebar 
          onToolClick={addNodeViaClick}
          showLayoutOptions={nodes.length > 0}
          onApplyLayout={handleApplyLayout}
          onOptimizeEdges={handleOptimizeEdges}
          currentLayout={currentLayout}
        />

        <div className="flex-1 h-full relative overflow-hidden bg-slate-50" ref={reactFlowWrapper}>

          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onNodesChange={handleNodesChange}
            onEdgesChange={handleEdgesChange}
            onConnect={onConnect}
            isValidConnection={isValidConnection}
            onInit={setReactFlowInstance}
            onDrop={onDrop}
            onDragOver={onDragOver}
            connectionMode={ConnectionMode.Loose}
            connectionRadius={28}
            snapToGrid={false}
            nodesConnectable={!isCanvasBusy}
            nodesDraggable={!isCanvasBusy}
            nodesFocusable={!isCanvasBusy}
            edgesFocusable={!isCanvasBusy}
            panOnDrag={!isCanvasBusy}
            zoomOnScroll={!isCanvasBusy}
            zoomOnPinch={!isCanvasBusy}
            zoomOnDoubleClick={!isCanvasBusy}
            elementsSelectable
            selectNodesOnDrag={false}
            deleteKeyCode={null}
            onNodeDoubleClick={(_event, node) => {
              if (isCanvasBusy) return;
              setActiveToolbarEdgeId(null);
              setNodeToolbarShowText(false);
              setActiveToolbarNodeId(node.id);
            }}
            onPaneClick={() => {
              if (isCanvasBusy) return;
              setActiveToolbarNodeId(null);
              setNodeToolbarShowText(false);
            }}
            onMove={(_event, viewport) => {
              setZoomValue(viewport.zoom);
            }}
            onEdgeClick={(event, edge) => {
              if (isCanvasBusy) return;
              setActiveToolbarNodeId(null);
              setNodeToolbarShowText(false);
              setActiveToolbarEdgeId(edge.id);
              const bounds = reactFlowWrapper.current?.getBoundingClientRect();
              if (bounds) {
                setEdgeToolbarPos({
                  x: event.clientX - bounds.left,
                  y: event.clientY - bounds.top,
                });
              }
            }}
            onEdgeDoubleClick={(event, edge) => {
              if (isCanvasBusy) return;
              setActiveToolbarNodeId(null);
              setNodeToolbarShowText(false);
              setActiveToolbarEdgeId(edge.id);
              const bounds = reactFlowWrapper.current?.getBoundingClientRect();
              if (bounds) {
                setEdgeToolbarPos({
                  x: event.clientX - bounds.left,
                  y: event.clientY - bounds.top,
                });
              }
            }}
            fitView
            minZoom={0.1}
            maxZoom={2}
            className="bg-transparent relative z-10"
          >
            <Background gap={25} size={2} color="#94a3b8" variant={BackgroundVariant.Dots} />
            <Controls className="!bg-white !border-gray-200 !shadow-sm !text-slate-700 [&_button]:!bg-transparent [&_button]:!border-gray-100 [&_button]:hover:!bg-slate-50 [&_svg]:!fill-slate-600" />
            <MiniMap className="!bg-white !border-gray-200 !shadow-sm" nodeColor="#e2e8f0" maskColor="rgba(241, 245, 249, 0.7)" />
          </ReactFlow>

          <AnimatePresence>
            {isExplaining && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-50 flex items-center justify-center bg-white/82 backdrop-blur-[2px]"
              >
                <motion.div
                  initial={{ scale: 0.94, y: 10, opacity: 0 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  exit={{ scale: 0.94, y: 10, opacity: 0 }}
                  className="flex w-[min(360px,calc(100%-32px))] flex-col items-center rounded-2xl border border-slate-200 bg-white px-7 py-6 shadow-xl"
                >
                  <div className="relative flex h-24 w-24 items-center justify-center">
                    <motion.div
                      className="absolute inset-0 rounded-full bg-violet-50"
                      animate={{ scale: [0.96, 1.04, 0.96], opacity: [0.7, 1, 0.7] }}
                      transition={{ repeat: Infinity, duration: 1.7, ease: "easeInOut" }}
                    />
                    <motion.span
                      className="absolute bottom-4 left-1/2 h-2 w-14 -translate-x-1/2 rounded-full bg-violet-200/80 blur-[1px]"
                      animate={{ opacity: [0.35, 0.8, 0.35], scaleX: [0.8, 1, 0.8] }}
                      transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
                    />
                    <BookOpen size={58} strokeWidth={1.7} className="relative text-violet-700" />
                  </div>

                  <div className="mt-2 text-sm font-black text-slate-900">Explaining diagram</div>
                  <div className="mt-1 text-xs font-semibold text-slate-500">Reading nodes and subnodes</div>

                  <div className="mt-5 h-2 w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100 p-[2px]">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-violet-600 via-fuchsia-500 to-blue-500"
                      initial={{ x: "-100%" }}
                      animate={{ x: ["-100%", "0%", "110%"] }}
                      transition={{ repeat: Infinity, duration: 1.45, ease: "easeInOut" }}
                    />
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Floating Bubble Toolbar */}
          {activeToolbarNodeId && (() => {
            const toolbarNode = nodes.find((n) => n.id === activeToolbarNodeId);
            if (!toolbarNode) return null;
            return (
              <NodeBubbleToolbar
                key={`${activeToolbarNodeId}-${nodeToolbarShowText ? "text" : "icons"}`}
                node={toolbarNode}
                onSave={handleSaveNode}
                onDelete={handleDeleteNode}
                onClose={() => {
                  setActiveToolbarNodeId(null);
                  setNodeToolbarShowText(false);
                }}
                initialShowText={nodeToolbarShowText}
                style={getToolbarStyle()}
              />
            );
          })()}

          {activeToolbarEdgeId && (() => {
            const toolbarEdge = edges.find((e) => e.id === activeToolbarEdgeId);
            if (!toolbarEdge) return null;
            return (
              <EdgeBubbleToolbar
                key={activeToolbarEdgeId}
                edge={toolbarEdge}
                onSave={handleSaveEdge}
                onQuickUpdate={handleQuickUpdateEdge}
                onDelete={handleDeleteEdge}
                onInsertNode={handleInsertNodeOnEdge}
                onClose={() => setActiveToolbarEdgeId(null)}
                style={getEdgeToolbarStyle()}
              />
            );
          })()}

          {/* Sleek Zoom Navigation Slider */}
          <div className="absolute bottom-16 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-md border border-slate-200 rounded-full px-4 py-2 flex items-center gap-3 shadow-lg z-30 select-none">
            <button
              onClick={() => reactFlowInstance?.zoomOut({ duration: 300 })}
              disabled={isCanvasBusy}
              className="p-1 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors disabled:cursor-wait disabled:opacity-40"
            >
              <Minus size={14} />
            </button>
            <input
              type="range"
              min="0.2"
              max="2"
              step="0.05"
              value={zoomValue}
              onChange={(e) => {
                if (isCanvasBusy) return;
                const zoom = parseFloat(e.target.value);
                setZoomValue(zoom);
                reactFlowInstance?.zoomTo(zoom);
              }}
              disabled={isCanvasBusy}
              className="w-32 h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-violet-600 focus:outline-none"
            />
            <button
              onClick={() => reactFlowInstance?.zoomIn({ duration: 300 })}
              disabled={isCanvasBusy}
              className="p-1 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors disabled:cursor-wait disabled:opacity-40"
            >
              <Plus size={14} />
            </button>
            <span className="text-[10px] font-bold text-slate-500 w-8 text-right">
              {Math.round(zoomValue * 100)}%
            </span>
          </div>

          <div className="absolute bottom-0 left-0 right-0 h-11 bg-white/95 backdrop-blur border-t border-slate-200 shadow-[0_-2px_10px_rgba(15,23,42,0.05)] z-40 flex items-center px-3 gap-1 select-none">
            <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar max-w-[calc(100%-52px)]">
              {sheets.map((sheet) => {
                const isActive = sheet.id === activeSheetId;
                return (
                  <button
                    key={sheet.id}
                    type="button"
                    onClick={() => switchSheet(sheet.id)}
                    disabled={isCanvasBusy}
                    className={`group h-8 px-3 rounded-t-lg rounded-b-md border text-xs font-bold transition-colors whitespace-nowrap flex items-center gap-2 ${
                      isActive
                        ? "bg-violet-50 border-violet-200 text-violet-700 shadow-sm"
                        : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                    } disabled:cursor-wait disabled:opacity-50`}
                    title={sheet.name}
                  >
                    <span>{sheet.name}</span>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(event) => {
                        event.stopPropagation();
                        if (isCanvasBusy) return;
                        deleteSheet(sheet.id);
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter" && event.key !== " ") return;
                        event.preventDefault();
                        event.stopPropagation();
                        if (isCanvasBusy) return;
                        deleteSheet(sheet.id);
                      }}
                      className={`rounded-full p-0.5 transition-colors ${
                        isActive
                          ? "text-violet-500 hover:bg-violet-100 hover:text-violet-800"
                          : "text-slate-400 opacity-0 group-hover:opacity-100 hover:bg-red-50 hover:text-red-600"
                      }`}
                      title={`Delete ${sheet.name}`}
                      aria-label={`Delete ${sheet.name}`}
                    >
                      <X size={12} />
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={addSheet}
              disabled={isCanvasBusy}
              className="ml-1 h-8 w-8 rounded-md border border-slate-200 bg-white text-slate-500 hover:text-violet-700 hover:bg-violet-50 hover:border-violet-200 flex items-center justify-center transition-colors disabled:cursor-wait disabled:opacity-50"
              title="Add sheet"
              aria-label="Add sheet"
            >
              <Plus size={15} />
            </button>
          </div>


          <AIGeneratorModal
            isOpen={showAI}
            hasDiagram={nodes.length > 0}
            onClose={() => {
              if (!isCanvasBusy) setShowAI(false);
            }}
            onGenerate={handleGenerateAI}
          />

          <AILoadingOverlay 
            isLoading={isGeneratingAI}
            status={aiLoadingStatus ? `${aiLoadingStatus.charAt(0).toUpperCase()}${aiLoadingStatus.slice(1)}...` : undefined}
          />

          <ExplainModal
            isOpen={showExplainModal}
            onClose={() => {
              if (!isCanvasBusy) setShowExplainModal(false);
            }}
            explanation={explanation}
            nodes={nodes}
            edges={edges}
          />
          
          <ConfirmModal
            isOpen={showConfirmModal}
            onClose={() => setShowConfirmModal(false)}
            onConfirm={executeClearCanvas}
            title="Clear Canvas"
            message="Are you sure you want to clear all nodes and edges from the canvas? This action cannot be undone."
          />
          
          <AlertModal
            isOpen={alertConfig.isOpen}
            onClose={() => setAlertConfig(prev => ({ ...prev, isOpen: false }))}
            title={alertConfig.title}
            message={alertConfig.message}
            type={alertConfig.type}
          />
        </div>
      </div>
    </div>
  );
}

export default function CanvasPage() {
  return (
    <ReactFlowProvider>
      <FlowCanvas />
    </ReactFlowProvider>
  );
}
