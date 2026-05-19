import { useCallback, useMemo, useState, useRef, useEffect } from "react";
import dagre from "dagre";
import ReactFlow, {
  addEdge,
  Background,
  Controls,
  MiniMap,
  useEdgesState,
  useNodesState,
  ReactFlowProvider,
  MarkerType,
  getNodesBounds,
  getViewportForBounds
} from "reactflow";
import type { Connection, Edge } from "reactflow";
import "reactflow/dist/style.css";
import { toPng } from "html-to-image";
import { Download, Trash2, BookOpen, Loader2 } from "lucide-react";

import LeftSidebar from "../components/sidebar/LeftSidebar";
import RightSidebar from "../components/sidebar/RightSidebar";
import AIGeneratorModal from "../components/AIGeneratorModal";
import ExplainModal from "../components/ExplainModal";
import ConfirmModal from "../components/ConfirmModal";
import AlertModal from "../components/AlertModal";

import RectangleNode from "../nodes/RectangleNode";
import CircleNode from "../nodes/CircleNode";
import DiamondNode from "../nodes/DiamondNode";
import TextNode from "../nodes/TextNode";
import ArchitectureNode from "../nodes/ArchitectureNode";
import HexagonNode from "../nodes/HexagonNode";
import PentagonNode from "../nodes/PentagonNode";
import TriangleNode from "../nodes/TriangleNode";
import StickyNode from "../nodes/StickyNode";

const initialNodes: any[] = [];

function FlowCanvas() {
  const [showAI, setShowAI] = useState(false);
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const [isExplaining, setIsExplaining] = useState(false);
  const [explanation, setExplanation] = useState("");
  const [showExplainModal, setShowExplainModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [alertConfig, setAlertConfig] = useState<{isOpen: boolean, title: string, message: string, type: "info" | "error"}>({ isOpen: false, title: "", message: "", type: "info" });

  const showAlert = (title: string, message: string, type: "info" | "error" = "info") => {
    setAlertConfig({ isOpen: true, title, message, type });
  };

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isIterating, setIsIterating] = useState(false);

  const selectedNode = useMemo(() => nodes.find(n => n.id === selectedNodeId), [nodes, selectedNodeId]);

  // Load from LocalStorage
  useEffect(() => {
    const savedNodes = localStorage.getItem("flowmind_nodes");
    const savedEdges = localStorage.getItem("flowmind_edges");
    if (savedNodes) setNodes(JSON.parse(savedNodes));
    if (savedEdges) setEdges(JSON.parse(savedEdges));
  }, []);

  // Auto-Save to LocalStorage
  useEffect(() => {
    if (nodes.length > 0 || edges.length > 0) {
      localStorage.setItem("flowmind_nodes", JSON.stringify(nodes));
      localStorage.setItem("flowmind_edges", JSON.stringify(edges));
    }
  }, [nodes, edges]);

  const executeClearCanvas = () => {
    setNodes([]);
    setEdges([]);
    localStorage.removeItem("flowmind_nodes");
    localStorage.removeItem("flowmind_edges");
  };

  const handleClearCanvas = () => {
    setShowConfirmModal(true);
  };

  const handleExplain = async () => {
    if (nodes.length === 0) return;
    setIsExplaining(true);
    try {
      const res = await fetch("http://localhost:5000/api/explain", {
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
    }
  };

  const onSelectionChange = useCallback(({ nodes }: { nodes: any[] }) => {
    if (nodes.length === 1) {
      setSelectedNodeId(nodes[0].id);
    } else {
      setSelectedNodeId(null);
    }
  }, []);

  const handleIterate = async (nodeId: string, prompt: string) => {
    setIsIterating(true);
    try {
      const res = await fetch("http://localhost:5000/api/iterate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodes, edges, targetNodeId: nodeId, prompt }),
      });
      const data = await res.json();
      
      if (!res.ok || data.error) {
        showAlert("Iteration Error", data.error || "Failed to iterate", "error");
        return;
      }

      const rawEdges = (data.edges || []).map((e: any) => ({
        ...e,
        animated: true,
        type: "smoothstep",
        label: e.label || "",
        labelStyle: { fill: "#d8b4fe", fontWeight: 700, fontSize: 13 },
        labelBgStyle: { fill: "#1a1528", fillOpacity: 0.9, stroke: "#6b21a8", strokeWidth: 1 },
        labelBgPadding: [8, 6],
        labelBgBorderRadius: 6,
        style: { stroke: "#c084fc", strokeWidth: 3 },
        markerEnd: { type: MarkerType.ArrowClosed, width: 15, height: 15, color: "#c084fc" },
      }));

      const { layoutedNodes, layoutedEdges } = getLayoutedElements(data.nodes || [], rawEdges);
      setNodes(layoutedNodes);
      setEdges(layoutedEdges);
      
      setTimeout(() => {
        if (reactFlowInstance) reactFlowInstance.fitView({ padding: 0.2, duration: 800 });
      }, 50);

    } catch (err: any) {
      showAlert("Network Error", err.message, "error");
    } finally {
      setIsIterating(false);
    }
  };

  const handleExport = () => {
    if (!reactFlowInstance) return;
    
    // Calculate the exact bounding box of all nodes
    const nodesBounds = getNodesBounds(reactFlowInstance.getNodes());
    const viewport = getViewportForBounds(
      nodesBounds,
      nodesBounds.width,
      nodesBounds.height,
      0.5,
      2
    );

    const viewportElement = document.querySelector(".react-flow__viewport") as HTMLElement;
    
    if (viewportElement) {
      toPng(viewportElement, {
        backgroundColor: "#05050a",
        width: nodesBounds.width,
        height: nodesBounds.height,
        style: {
          width: `${nodesBounds.width}px`,
          height: `${nodesBounds.height}px`,
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
        },
      })
        .then((dataUrl) => {
          const a = document.createElement("a");
          a.setAttribute("download", "flowmind-architecture.png");
          a.setAttribute("href", dataUrl);
          a.click();
        })
        .catch((err) => console.error("Export error", err));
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
    }),
    []
  );

  const onConnect = useCallback(
    (params: Connection | Edge) => {
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            animated: true,
            type: "smoothstep",
            style: { stroke: "#c084fc", strokeWidth: 3 },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              width: 15,
              height: 15,
              color: "#c084fc",
            },
          },
          eds
        )
      );
    },
    [setEdges]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      if (!reactFlowInstance) return;

      const type = event.dataTransfer.getData("application/reactflow");
      const label = event.dataTransfer.getData("application/reactflow-label");

      if (typeof type === "undefined" || !type) {
        return;
      }

      // If it's a connector or AI tool, handle differently or ignore drop
      if (type === "connector" || type === "ai-tool") {
        if (type === "ai-tool" && label === "Generate Architecture") {
          setShowAI(true);
        }
        return;
      }

      const reactFlowBounds = reactFlowWrapper.current?.getBoundingClientRect();

      const position = reactFlowInstance.project({
        x: event.clientX - (reactFlowBounds?.left ?? 0),
        y: event.clientY - (reactFlowBounds?.top ?? 0),
      });

      const newNode = {
        id: `dndnode_${Date.now()}`,
        type,
        position,
        data: { label: label || `${type} node`, icon: inferIconFromLabel(label) },
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [reactFlowInstance, setNodes]
  );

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

  const getLayoutedElements = (nodes: any[], edges: any[], direction = "TB") => {
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));
    
    // Configure layout
    dagreGraph.setGraph({ rankdir: direction, nodesep: 120, ranksep: 140, edgesep: 60 });

    nodes.forEach((node) => {
      let width = 200;
      let height = 80;
      
      if (node.type === "diamond") {
        width = 160;
        height = 160;
      } else if (node.type === "circle") {
        width = 120;
        height = 120;
      } else if (node.type === "architecture") {
        width = 280;
        height = 80;
      }

      dagreGraph.setNode(node.id, { width, height });
    });

    edges.forEach((edge) => {
      dagreGraph.setEdge(edge.source, edge.target);
    });

    dagre.layout(dagreGraph);

    nodes.forEach((node) => {
      const nodeWithPosition = dagreGraph.node(node.id);
      node.targetPosition = direction === "TB" ? "top" : "left";
      node.sourcePosition = direction === "TB" ? "bottom" : "right";

      let width = 200;
      let height = 80;
      if (node.type === "diamond") { width = 160; height = 160; }
      else if (node.type === "circle") { width = 120; height = 120; }
      else if (node.type === "architecture") { width = 280; height = 80; }

      // Shift slightly to center based on its EXACT size
      node.position = {
        x: nodeWithPosition.x - width / 2,
        y: nodeWithPosition.y - height / 2,
      };
      
      return node;
    });

    return { layoutedNodes: nodes, layoutedEdges: edges };
  };

  const inferColorFromIcon = (icon: string) => {
    if (icon === "database") return "amber";
    if (icon === "cloud" || icon === "globe" || icon === "network") return "blue";
    if (icon === "server" || icon === "box") return "emerald";
    if (icon === "zap" || icon === "workflow") return "rose";
    return "violet";
  };

  const handleGenerateAI = async (prompt: string, mode: "new" | "modify") => {
    try {
      if (mode === "modify") {
        if (nodes.length === 0) {
          showAlert("Notice", "No diagram exists to modify! Creating a new one instead.", "info");
          mode = "new";
        } else {
          // Trigger global iteration
          setIsIterating(true);
          const res = await fetch("http://localhost:5000/api/iterate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nodes, edges, targetNodeId: "GLOBAL", prompt }),
          });
          const data = await res.json();
          setIsIterating(false);
          
          if (!res.ok || data.error) throw new Error(data.error || "Failed to modify");

          const rawEdges = (data.edges || []).map((e: any) => ({
            ...e, animated: true, type: "smoothstep", style: { stroke: "#c084fc", strokeWidth: 3 },
            markerEnd: { type: MarkerType.ArrowClosed, width: 15, height: 15, color: "#c084fc" }
          }));

          const { layoutedNodes, layoutedEdges } = getLayoutedElements(data.nodes || [], rawEdges, "TB");
          setNodes(layoutedNodes);
          setEdges(layoutedEdges);
          setShowAI(false);
          return;
        }
      }

      // Generation mode 'new'
      const res = await fetch("http://localhost:5000/api/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      
      if (data && data.nodes) {
        const rawNodes = data.nodes.map((n: any) => {
          const iconName = inferIconFromLabel(n.data?.label || "");
          const themeColor = inferColorFromIcon(iconName);
          return {
            ...n,
            id: `new_${Date.now()}_${n.id}`, // ensure unique IDs when appending
            type: n.type || "architecture",
            data: { ...n.data, icon: iconName, color: themeColor }
          };
        });
        
        const rawEdges = (data.edges || []).map((e: any) => ({
          ...e,
          id: `new_e_${Date.now()}_${e.id}`,
          source: `new_${Date.now()}_${e.source}`,
          target: `new_${Date.now()}_${e.target}`,
          animated: true,
          type: "smoothstep",
          label: e.label || "",
          labelStyle: { fill: "#d8b4fe", fontWeight: 700, fontSize: 13 },
          labelBgStyle: { fill: "#1a1528", fillOpacity: 0.9, stroke: "#6b21a8", strokeWidth: 1 },
          labelBgPadding: [8, 6],
          labelBgBorderRadius: 6,
          style: { stroke: "#c084fc", strokeWidth: 3 },
          markerEnd: { type: MarkerType.ArrowClosed, width: 15, height: 15, color: "#c084fc" },
        }));

        // Apply Dagre auto-layout
        const { layoutedNodes, layoutedEdges } = getLayoutedElements(rawNodes, rawEdges, "TB");
        
        if (nodes.length > 0) {
          // Append beside existing canvas
          let maxExistingX = 0;
          nodes.forEach(n => {
            if (n.position.x > maxExistingX) maxExistingX = n.position.x;
          });
          
          const shiftX = maxExistingX + 400; // shift 400px to the right of the right-most node
          
          const shiftedNodes = layoutedNodes.map(n => ({
            ...n,
            position: { x: n.position.x + shiftX, y: n.position.y }
          }));

          setNodes((prev) => [...prev, ...shiftedNodes]);
          setEdges((prev) => [...prev, ...layoutedEdges]);
        } else {
          setNodes(layoutedNodes);
          setEdges(layoutedEdges);
        }
      }
    } catch (err) {
      console.error("AI Generation Error", err);
      setIsIterating(false);
    } finally {
      setShowAI(false);
    }
  };

  const addNodeViaClick = (tool: any) => {
    if (tool.type === "ai-tool") {
      if (tool.id === "ai-generate") setShowAI(true);
      return;
    }
    if (tool.type === "connector") return;
    
    const newNode = {
      id: `clicknode_${Date.now()}`,
      type: tool.type,
      position: { x: Math.random() * 300 + 300, y: Math.random() * 300 + 200 },
      data: { label: tool.name, icon: inferIconFromLabel(tool.name) },
    };
    setNodes((nds) => nds.concat(newNode));
  };

  return (
    <div className="w-screen h-screen bg-[#05050a] flex">
      <LeftSidebar onToolClick={addNodeViaClick} />

      <div className="flex-1 h-full relative">
        <div className="absolute top-6 right-6 z-50 flex gap-3 transition-all duration-300">
          <button
            onClick={handleClearCanvas}
            className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-500/10 text-red-500 font-bold text-sm border border-red-500/20 hover:bg-red-500/20 hover:scale-105 transition-all"
            title="Clear Canvas"
          >
            <Trash2 size={18} />
          </button>
          
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-3 rounded-xl bg-zinc-800 text-white font-bold text-sm border border-zinc-700 hover:bg-zinc-700 hover:scale-105 transition-all"
            title="Export as PNG"
          >
            <Download size={18} />
          </button>

          <button
            onClick={handleExplain}
            disabled={isExplaining || nodes.length === 0}
            className="flex items-center gap-2 px-4 py-3 rounded-xl bg-blue-600/20 text-blue-400 font-bold text-sm border border-blue-500/30 hover:bg-blue-600/30 hover:scale-105 transition-all disabled:opacity-50 disabled:hover:scale-100"
            title="Explain Architecture"
          >
            {isExplaining ? <Loader2 size={18} className="animate-spin" /> : <BookOpen size={18} />}
            Explain
          </button>
          
          <button
            onClick={() => setShowAI(true)}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 text-white font-bold text-sm shadow-[0_0_20px_rgba(168,85,247,0.4)] hover:scale-105 transition-all"
          >
            AI Generate
          </button>
        </div>

        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onSelectionChange={onSelectionChange}
          onConnect={onConnect}
          onInit={setReactFlowInstance}
          onDrop={onDrop}
          onDragOver={onDragOver}
          fitView
          className="bg-[#05050a]"
        >
          <Background gap={24} size={1} color="#1a1a24" />
          <Controls className="!bg-[#0a0a14] !border-[#2a2a35] !fill-slate-300" />
          <MiniMap className="!bg-[#0a0a14] !border-[#2a2a35] !mask-image-none" nodeColor="#a855f7" maskColor="rgba(0,0,0,0.7)" />
        </ReactFlow>

        <AIGeneratorModal
          isOpen={showAI}
          onClose={() => setShowAI(false)}
          onGenerate={handleGenerateAI}
        />
        
        <ExplainModal
          isOpen={showExplainModal}
          onClose={() => setShowExplainModal(false)}
          explanation={explanation}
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
      
      <RightSidebar
        selectedNode={selectedNode}
        onIterate={handleIterate}
        isIterating={isIterating}
      />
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