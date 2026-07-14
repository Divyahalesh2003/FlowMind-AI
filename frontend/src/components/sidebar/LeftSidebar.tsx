import { useState, useEffect } from "react";
import {
  ChevronDown,
  ChevronRight,
  Search,
  Square,
  Circle,
  Triangle,
  Hexagon,
  Pentagon,
  Type,
  StickyNote,
  MoveRight,
  Minus,
  Spline,
  Sparkles,
  AlignLeft,
  Layout,
  X,
  Server,
  Image,
  Clock,
  Trash2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export const SIDEBAR_CATEGORIES = [
  {
    name: "Basic Shapes",
    items: [
      { id: "rect", name: "Rectangle", icon: Square, type: "rectangle" },
      { id: "circle", name: "Circle", icon: Circle, type: "circle" },
      { id: "diamond", name: "Diamond", icon: Square, type: "diamond", rotate: 45 },
      { id: "triangle", name: "Triangle", icon: Triangle, type: "triangle" },
      { id: "hexagon", name: "Hexagon", icon: Hexagon, type: "hexagon" },
      { id: "pentagon", name: "Pentagon", icon: Pentagon, type: "pentagon" },
      { id: "text", name: "Text", icon: Type, type: "textNode" },
      { id: "sticky", name: "Sticky Note", icon: StickyNote, type: "sticky" },
      { id: "architecture", name: "Architecture Card", icon: Server, type: "architecture" },
      { id: "image", name: "Image", icon: Image, type: "image" },
    ],
  },
  {
    name: "Connectors",
    items: [
      { id: "conn-straight", name: "Straight Edge", icon: Minus, type: "connector" },
      { id: "conn-line", name: "Plain Line", icon: Minus, type: "connector" },
      { id: "conn-curved", name: "Curved Edge", icon: Spline, type: "connector" },
      { id: "conn-orthogonal", name: "Orthogonal Edge", icon: Layout, type: "connector" },
      { id: "conn-animated", name: "Animated Flow", icon: MoveRight, type: "connector" },
    ],
  },
  {
    name: "AI Tools",
    items: [
      { id: "ai-generate", name: "Generate Diagram", icon: Sparkles, type: "ai-tool" },
      { id: "ai-layout", name: "Auto Layout", icon: Layout, type: "ai-tool" },
      { id: "ai-align", name: "Smart Alignment", icon: AlignLeft, type: "ai-tool" },
      { id: "ai-explain", name: "Explain Diagram", icon: Type, type: "ai-tool" },
    ],
  },
];

const CATEGORY_TABS = [
  { id: "shapes", label: "Elements", icon: Square, categories: ["Basic Shapes"] },
  { id: "connectors", label: "Edges", icon: Spline, categories: ["Connectors"] },
  { id: "ai", label: "Magic AI", icon: Sparkles, categories: ["AI Tools"] },
];

interface ToolCardProps {
  tool: any;
  isExpanded: boolean;
  onDragStart: (event: React.DragEvent, nodeType: string, label: string) => void;
  onClick?: (tool: any) => void;
}

function ToolCard({ tool, onDragStart, onClick }: ToolCardProps) {
  const Icon = tool.icon;
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, tool.type, tool.name)}
      onClick={() => onClick && onClick(tool)}
      className="group relative flex items-center gap-3 p-2.5 rounded-lg cursor-grab hover:bg-slate-100 border border-slate-200 hover:border-slate-300 transition-all duration-200 bg-white shadow-xs hover:shadow-sm active:bg-slate-50"
      title={tool.name}
    >
      <div className="flex-shrink-0 flex items-center justify-center w-7 h-7 rounded-md bg-slate-100 group-hover:bg-violet-100 text-slate-500 group-hover:text-violet-600 transition-colors">
        <Icon size={16} style={tool.rotate ? { transform: `rotate(${tool.rotate}deg)` } : {}} />
      </div>

      <span className="text-xs font-semibold text-slate-700 group-hover:text-slate-900 transition-colors">
        {tool.name}
      </span>
    </div>
  );
}

interface CollapsibleCategoryProps {
  category: any;
  isExpanded: boolean;
  searchQuery: string;
  onDragStart: (event: React.DragEvent, nodeType: string, label: string) => void;
  onToolClick?: (tool: any) => void;
}

function CollapsibleCategory({ category, isExpanded, searchQuery, onDragStart, onToolClick }: CollapsibleCategoryProps) {
  const [isOpen, setIsOpen] = useState(true);

  const filteredItems = category.items.filter((item: any) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (filteredItems.length === 0) return null;

  return (
    <div className="mb-3">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-2 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-700 transition-colors rounded hover:bg-slate-50"
      >
        <span className="uppercase tracking-wider font-extrabold text-[10px]">{category.name}</span>
        {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="grid gap-1.5 mt-1.5 grid-cols-1">
              {filteredItems.map((tool: any) => (
                <ToolCard
                  key={tool.id}
                  tool={tool}
                  isExpanded={isExpanded}
                  onDragStart={onDragStart}
                  onClick={onToolClick}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface LeftSidebarProps {
  onToolClick?: (tool: any) => void;
  showLayoutOptions: boolean;
  onApplyLayout: (layoutType: string, direction?: string) => void;
  onOptimizeEdges: () => void;
  currentLayout: string;
}

export default function LeftSidebar({
  onToolClick,
  showLayoutOptions,
  onApplyLayout,
  onOptimizeEdges,
  currentLayout,
}: LeftSidebarProps) {
  const [activeTab, setActiveTab] = useState<string | null>("shapes");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (showLayoutOptions) {
      setActiveTab("layout");
    } else {
      setActiveTab("shapes");
    }
  }, [showLayoutOptions]);

  const tabs = [...CATEGORY_TABS];
  if (showLayoutOptions) {
    tabs.push({ id: "layout", label: "Layout", icon: Layout, categories: [] });
  }

  const activeTabConfig = tabs.find(t => t.id === activeTab);
  const visibleCategories = activeTabConfig
    ? SIDEBAR_CATEGORIES.filter(c => activeTabConfig.categories.includes(c.name))
    : [];

  const onDragStart = (event: React.DragEvent, nodeType: string, label: string) => {
    // Robust text/plain payload serialization to work perfectly across all browsers
    event.dataTransfer.setData("text/plain", JSON.stringify({ type: nodeType, label }));
    // Legacy support
    event.dataTransfer.setData("application/reactflow", nodeType);
    event.dataTransfer.setData("application/reactflow-label", label);
    event.dataTransfer.effectAllowed = "move";
  };

  return (
    <div className="fixed left-0 top-16 bottom-0 z-40 flex select-none">
      {/* Light Navigation Rail - Matches Canvas */}
      <div className="w-[70px] h-full bg-gradient-to-b from-slate-50 via-slate-50 to-slate-100 border-r border-slate-200 flex flex-col items-center py-4 gap-3 shrink-0">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const isAI = tab.id === "ai";
          const isLayout = tab.id === "layout";
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(isActive ? null : tab.id);
                setSearchQuery("");
              }}
              className={`w-12 h-12 rounded-lg flex flex-col items-center justify-center gap-0.5 transition-all duration-300 relative group
                ${isActive
                  ? (isAI ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-600/30" : 
                     isLayout ? "bg-violet-600 text-white shadow-lg shadow-violet-600/30" : "bg-slate-200 text-slate-700")
                  : (isLayout ? "text-violet-600 hover:bg-violet-50" : "text-slate-500 hover:bg-slate-200/60 hover:text-slate-700")
                }
              `}
              title={tab.label}
            >
              <Icon size={18} className={isAI && !isActive ? "text-fuchsia-500 group-hover:animate-pulse" : isLayout && !isActive ? "text-violet-600 animate-pulse font-bold" : ""} />
              <span className="text-[9px] font-bold tracking-widest mt-0.5 truncate max-w-full px-0.5 leading-none">{tab.label}</span>
              {isActive && (
                <div className={`absolute right-0 top-1/4 bottom-1/4 w-[2px] rounded-l ${isAI || isLayout ? "bg-violet-600" : "bg-slate-700"}`} />
              )}
            </button>
          );
        })}
      </div>

      {/* Slide-out Drawer - Clean White */}
      <AnimatePresence>
        {activeTab && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 240, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="h-full bg-white border-r border-slate-200 flex flex-col shadow-lg overflow-hidden"
          >
            {/* Drawer Header */}
            <div className="p-4 border-b border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-widest">
                  {activeTabConfig?.label}
                </span>
                <button
                  onClick={() => setActiveTab(null)}
                  className="p-1 rounded-md hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Search input */}
              {activeTab !== "layout" && activeTab !== "history" && (
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-slate-300 focus:ring-1 focus:ring-slate-200 transition-all"
                  />
                </div>
              )}
            </div>

            {/* Categories List */}
            <div className="flex-1 overflow-y-auto p-3 custom-scrollbar text-slate-700">
              {activeTab === "layout" ? (
                <div className="flex flex-col gap-2.5">
                  <p className="text-[11px] text-slate-500 mb-2 leading-relaxed">
                    Select a layout structure for your generated flowchart or tree diagram.
                  </p>
                  
                  {/* Option 1: Horizontal Flowchart */}
                  <button
                    onClick={() => onApplyLayout("horizontal", "horizontal")}
                    className={`w-full p-3 rounded-lg border flex items-center gap-3 transition-all duration-200 text-left
                      ${currentLayout === "horizontal"
                        ? "border-violet-600 bg-violet-50 text-violet-700 shadow-xs"
                        : "border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-700"
                      }
                    `}
                  >
                    <div className="w-8 h-8 rounded-md bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-xs">
                      <ChevronRight className={`text-slate-500 ${currentLayout === "horizontal" ? "text-violet-600" : ""}`} size={16} />
                    </div>
                    <div>
                      <div className="text-xs font-extrabold">Horizontal Structure</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">Left-to-right flowchart</div>
                    </div>
                  </button>

                  {/* Option 2: Vertical Flowchart */}
                  <button
                    onClick={() => onApplyLayout("vertical", "vertical")}
                    className={`w-full p-3 rounded-lg border flex items-center gap-3 transition-all duration-200 text-left
                      ${currentLayout === "vertical"
                        ? "border-violet-600 bg-violet-50 text-violet-700 shadow-xs"
                        : "border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-700"
                      }
                    `}
                  >
                    <div className="w-8 h-8 rounded-md bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-xs">
                      <ChevronDown className={`text-slate-500 ${currentLayout === "vertical" ? "text-violet-600" : ""}`} size={16} />
                    </div>
                    <div>
                      <div className="text-xs font-extrabold">Vertical Structure</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">Top-to-bottom flowchart</div>
                    </div>
                  </button>



                  {/* Clean Edges Action */}
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <button
                      onClick={onOptimizeEdges}
                      className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:border-slate-300 active:bg-slate-200 rounded-lg text-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-xs"
                    >
                      <Sparkles size={13} className="text-violet-600" />
                      <span>Clean & Optimize Edges</span>
                    </button>
                  </div>
                </div>
              ) : (
                visibleCategories.map((category) => (
                  <CollapsibleCategory
                    key={category.name}
                    category={category}
                    isExpanded={true}
                    searchQuery={searchQuery}
                    onDragStart={onDragStart}
                    onToolClick={onToolClick}
                  />
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #d1d5db;
          border-radius: 4px;
        }
        .custom-scrollbar:hover::-webkit-scrollbar-thumb {
          background: #9ca3af;
          border-radius: 4px;
        }
      `}</style>
    </div>
  );
}
