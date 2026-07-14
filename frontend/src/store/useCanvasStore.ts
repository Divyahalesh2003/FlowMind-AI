import { create } from "zustand";

import type {
  Node,
  Edge,
  Connection,
} from "reactflow";

import { addEdge } from "reactflow";
import { layoutHierarchy } from "../utils/hierarchyLayout";

interface CanvasState {
  nodes: Node[];
  edges: Edge[];

  setNodes: (nodes: Node[]) => void;
  setEdges: (edges: Edge[]) => void;

  addNode: () => void;

  onConnect: (connection: Connection) => void;
  
  loadHierarchy: (nodes: Node[], edges: Edge[]) => void;
}

export const useCanvasStore = create<CanvasState>(
  (set, get) => ({
    nodes: [
      {
        id: "1",
        position: { x: 100, y: 100 },
        data: { label: "FlowMind AI" },
        type: "default",
      },
    ],

    edges: [],

    setNodes: (nodes) => set({ nodes }),

    setEdges: (edges) => set({ edges }),

    addNode: () => {
      const newNode = {
        id: Date.now().toString(),

        position: {
          x: Math.random() * 400,
          y: Math.random() * 400,
        },

        data: {
          label: "New Node",
        },

        type: "default",
      };

      set({
        nodes: [...get().nodes, newNode],
      });
    },

    onConnect: (connection) => {
      set({
        edges: addEdge(connection, get().edges),
      });
    },

    loadHierarchy: (rawNodes: Node[], rawEdges: Edge[]) => {
      // Apply tree layout to position nodes hierarchically
      const layoutNodes = layoutHierarchy(rawNodes);
      set({
        nodes: layoutNodes,
        edges: rawEdges,
      });
    },
  })
);