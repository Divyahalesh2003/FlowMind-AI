import { motion } from "framer-motion";
import {
  GitBranch,
  Grid3x3,
  Circle,
  Zap,
  ChevronDown,
} from "lucide-react";
import { useState } from "react";

interface LayoutOption {
  type: string;
  direction?: string;
  label: string;
  description: string;
  icon: React.ReactNode;
}

interface Props {
  onApplyLayout: (layoutType: string, direction?: string) => void;
  isLoading?: boolean;
}

export function LayoutSelector({ onApplyLayout, isLoading }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedLayout, setSelectedLayout] = useState<string>("hierarchical");

  const layoutOptions: LayoutOption[] = [
    {
      type: "hierarchical",
      direction: "horizontal",
      label: "Horizontal Tree",
      description: "Left to right hierarchy",
      icon: <GitBranch className="w-4 h-4" />,
    },
    {
      type: "hierarchical",
      direction: "vertical",
      label: "Vertical Tree",
      description: "Top to bottom hierarchy",
      icon: <GitBranch className="w-4 h-4 rotate-90" />,
    },
    {
      type: "hierarchical",
      direction: "horizontal-rtl",
      label: "Reverse Horizontal",
      description: "Right to left hierarchy",
      icon: <GitBranch className="w-4 h-4 scale-x-[-1]" />,
    },
    {
      type: "hierarchical",
      direction: "vertical-btt",
      label: "Reverse Vertical",
      description: "Bottom to top hierarchy",
      icon: <GitBranch className="w-4 h-4 rotate-180" />,
    },
    {
      type: "grid",
      label: "Grid Layout",
      description: "Balanced grid arrangement",
      icon: <Grid3x3 className="w-4 h-4" />,
    },
    {
      type: "circular",
      label: "Circular Layout",
      description: "Radial arrangement",
      icon: <Circle className="w-4 h-4" />,
    },
    {
      type: "serpentine",
      label: "Serpentine Layout",
      description: "Snake-like pattern",
      icon: <Zap className="w-4 h-4" />,
    },
  ];

  const handleApplyLayout = (option: LayoutOption) => {
    setSelectedLayout(option.type);
    onApplyLayout(option.type, option.direction);
    setIsOpen(false);
  };

  const currentLayout = layoutOptions.find((opt) => opt.type === selectedLayout);

  return (
    <div className="relative">
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        disabled={isLoading}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-gray-200 hover:border-blue-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        <span className="text-sm font-medium text-gray-700">
          {currentLayout?.label || "Layout"}
        </span>
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="w-4 h-4 text-gray-500" />
        </motion.div>
      </motion.button>

      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{
          opacity: isOpen ? 1 : 0,
          y: isOpen ? 0 : -8,
          pointerEvents: isOpen ? "auto" : "none",
        }}
        transition={{ duration: 0.2 }}
        className="absolute top-full left-0 mt-2 w-56 bg-white rounded-lg border border-gray-200 shadow-lg z-40"
      >
        <div className="p-2">
          {layoutOptions.map((option, idx) => (
            <motion.button
              key={`${option.type}-${option.direction}-${idx}`}
              onClick={() => handleApplyLayout(option)}
              whileHover={{ x: 4 }}
              className="w-full flex items-start gap-3 px-3 py-2 rounded-lg hover:bg-blue-50 transition-colors text-left"
            >
              <div className="mt-1 text-blue-600">{option.icon}</div>
              <div>
                <div className="text-sm font-medium text-gray-900">
                  {option.label}
                </div>
                <div className="text-xs text-gray-500">{option.description}</div>
              </div>
            </motion.button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

export function LayoutControlsBar({
  onApplyLayout,
  onOptimizeEdges,
  isLoading,
}: {
  onApplyLayout: (layoutType: string, direction?: string) => void;
  onOptimizeEdges: () => void;
  isLoading?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-3 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-lg"
    >
      <LayoutSelector onApplyLayout={onApplyLayout} isLoading={isLoading} />

      <motion.button
        onClick={onOptimizeEdges}
        disabled={isLoading}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="px-3 py-2 rounded-lg bg-white border border-gray-200 hover:border-green-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium text-gray-700"
      >
        Clean Edges
      </motion.button>

      <div className="flex-1" />

      <span className="text-xs text-gray-600">
        Tip: Describe layout in your AI prompt (e.g., "vertical layout", "circular")
      </span>
    </motion.div>
  );
}
