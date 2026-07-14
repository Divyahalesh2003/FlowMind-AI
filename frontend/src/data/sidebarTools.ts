import {
  Square,
  Circle,
  Diamond,
  Triangle,
  Database,
  Cloud,
  Router,
  GitBranch,
  Box,
  StickyNote,
  ArrowRight,
} from "lucide-react";

export const sidebarTools = [
  {
    category: "Basic Shapes",
    tools: [
      {
        type: "rectangle",
        label: "Rectangle",
        icon: Square,
      },
      {
        type: "circle",
        label: "Circle",
        icon: Circle,
      },
      {
        type: "diamond",
        label: "Diamond",
        icon: Diamond,
      },
      {
        type: "triangle",
        label: "Triangle",
        icon: Triangle,
      },
    ],
  },

  {
    category: "Cloud",
    tools: [
      {
        type: "aws",
        label: "AWS",
        icon: Cloud,
      },
      {
        type: "database",
        label: "Database",
        icon: Database,
      },
      {
        type: "router",
        label: "Router",
        icon: Router,
      },
      {
        type: "git",
        label: "Git",
        icon: GitBranch,
      },
    ],
  },

  {
    category: "Extra",
    tools: [
      {
        type: "box",
        label: "Box",
        icon: Box,
      },
      {
        type: "note",
        label: "Note",
        icon: StickyNote,
      },
      {
        type: "arrow",
        label: "Arrow",
        icon: ArrowRight,
      },
    ],
  },
];