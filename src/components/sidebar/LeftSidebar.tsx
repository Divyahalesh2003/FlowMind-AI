import { useState } from "react";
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
  PenTool,
  MoveRight,
  Minus,
  Spline,
  Cloud,
  Server,
  Database,
  Network,
  Layers,
  Box,
  Globe,
  Settings,
  Shield,
  Workflow,
  Sparkles,
  Zap,
  AlignLeft,
  Layout,
  Code,
  Lock,
  Menu,
  X,
  Plus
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
      { id: "sticky", name: "Sticky Note", icon: StickyNote, type: "rectangle" },
      { id: "freedraw", name: "Free Draw", icon: PenTool, type: "freedraw" },
    ],
  },
  {
    name: "Cloud Components",
    items: [
      { id: "aws-ec2", name: "EC2 (AWS)", icon: Server, type: "architecture" },
      { id: "aws-lambda", name: "Lambda (AWS)", icon: Zap, type: "architecture" },
      { id: "aws-s3", name: "S3 (AWS)", icon: Database, type: "architecture" },
      { id: "aws-rds", name: "RDS (AWS)", icon: Database, type: "architecture" },
      { id: "aws-api", name: "API Gateway", icon: Network, type: "architecture" },
      { id: "azure-vm", name: "Azure VM", icon: Server, type: "architecture" },
      { id: "gcp-compute", name: "Compute Engine", icon: Server, type: "architecture" },
      { id: "gcp-cloudrun", name: "Cloud Run", icon: Cloud, type: "architecture" },
    ],
  },
  {
    name: "DevOps Tools",
    items: [
      { id: "docker", name: "Docker", icon: Box, type: "architecture" },
      { id: "k8s", name: "Kubernetes", icon: Layers, type: "architecture" },
      { id: "jenkins", name: "Jenkins", icon: Settings, type: "architecture" },
      { id: "terraform", name: "Terraform", icon: Code, type: "architecture" },
      { id: "github-actions", name: "GitHub Actions", icon: Workflow, type: "architecture" },
      { id: "nginx", name: "NGINX", icon: Globe, type: "architecture" },
      { id: "redis", name: "Redis", icon: Database, type: "architecture" },
      { id: "grafana", name: "Grafana", icon: Layout, type: "architecture" },
    ],
  },
  {
    name: "Databases",
    items: [
      { id: "postgres", name: "PostgreSQL", icon: Database, type: "architecture" },
      { id: "mongodb", name: "MongoDB", icon: Database, type: "architecture" },
      { id: "mysql", name: "MySQL", icon: Database, type: "architecture" },
      { id: "firebase", name: "Firebase", icon: Zap, type: "architecture" },
      { id: "cassandra", name: "Cassandra", icon: Database, type: "architecture" },
      { id: "elasticsearch", name: "Elasticsearch", icon: Search, type: "architecture" },
    ],
  },
  {
    name: "Network Tools",
    items: [
      { id: "router", name: "Router", icon: Network, type: "architecture" },
      { id: "firewall", name: "Firewall", icon: Shield, type: "architecture" },
      { id: "vpn", name: "VPN", icon: Lock, type: "architecture" },
      { id: "gateway", name: "Gateway", icon: Network, type: "architecture" },
      { id: "switch", name: "Switch", icon: Network, type: "architecture" },
      { id: "dns", name: "DNS", icon: Globe, type: "architecture" },
      { id: "cdn", name: "CDN", icon: Cloud, type: "architecture" },
      { id: "lb", name: "Load Balancer", icon: Layers, type: "architecture" },
    ],
  },
  {
    name: "UML & Flowchart",
    items: [
      { id: "uml-class", name: "Class", icon: Box, type: "rectangle" },
      { id: "uml-sequence", name: "Sequence", icon: Layers, type: "rectangle" },
      { id: "uml-activity", name: "Activity", icon: Workflow, type: "rectangle" },
      { id: "uml-component", name: "Component", icon: Box, type: "rectangle" },
      { id: "uml-state", name: "State", icon: Circle, type: "circle" },
      { id: "uml-decision", name: "Decision", icon: Square, type: "diamond", rotate: 45 },
    ],
  },
  {
    name: "Connectors",
    items: [
      { id: "conn-straight", name: "Straight Edge", icon: Minus, type: "connector" },
      { id: "conn-curved", name: "Curved Edge", icon: Spline, type: "connector" },
      { id: "conn-orthogonal", name: "Orthogonal Edge", icon: Layout, type: "connector" },
      { id: "conn-animated", name: "Animated Flow", icon: MoveRight, type: "connector" },
    ],
  },
  {
    name: "AI Tools",
    items: [
      { id: "ai-generate", name: "Generate Architecture", icon: Sparkles, type: "ai-tool" },
      { id: "ai-layout", name: "Auto Layout", icon: Layout, type: "ai-tool" },
      { id: "ai-align", name: "Smart Alignment", icon: AlignLeft, type: "ai-tool" },
      { id: "ai-explain", name: "Explain Diagram", icon: Type, type: "ai-tool" },
    ],
  },
];

interface ToolCardProps {
  tool: any;
  isExpanded: boolean;
  onDragStart: (event: React.DragEvent, nodeType: string, label: string) => void;
  onClick?: (tool: any) => void;
}

function ToolCard({ tool, isExpanded, onDragStart, onClick }: ToolCardProps) {
  const Icon = tool.icon;
  return (
    <div
      className="group relative flex items-center gap-3 p-2 rounded-xl cursor-grab hover:bg-violet-600/20 hover:shadow-[0_0_12px_rgba(124,58,237,0.3)] border border-transparent hover:border-violet-500/30 transition-all duration-300"
      draggable
      onDragStart={(e) => onDragStart(e, tool.type, tool.name)}
      onClick={() => onClick && onClick(tool)}
      title={isExpanded ? "" : tool.name}
    >
      <div className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-lg bg-zinc-800 group-hover:bg-violet-600/40 text-slate-300 group-hover:text-violet-300 transition-colors">
        <Icon size={18} style={tool.rotate ? { transform: `rotate(${tool.rotate}deg)` } : {}} />
      </div>
      
      {isExpanded && (
        <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
          {tool.name}
        </span>
      )}

      {/* Tooltip for collapsed state */}
      {!isExpanded && (
        <div className="absolute left-full ml-4 px-2 py-1 bg-zinc-800 text-xs text-white rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
          {tool.name}
        </div>
      )}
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
    <div className="mb-4">
      {isExpanded ? (
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between px-2 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <span className="uppercase tracking-wider">{category.name}</span>
          {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>
      ) : (
        <div className="w-full flex justify-center py-2">
          <div className="w-6 h-[1px] bg-zinc-700" />
        </div>
      )}

      <AnimatePresence initial={false}>
        {(isOpen || !isExpanded) && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className={`grid gap-1 mt-1 ${isExpanded ? "grid-cols-1" : "grid-cols-1"}`}>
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
}

export default function LeftSidebar({ onToolClick }: LeftSidebarProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const onDragStart = (event: React.DragEvent, nodeType: string, label: string) => {
    event.dataTransfer.setData("application/reactflow", nodeType);
    event.dataTransfer.setData("application/reactflow-label", label);
    event.dataTransfer.effectAllowed = "move";
  };

  return (
    <motion.div
      initial={false}
      animate={{ width: isExpanded ? 280 : 72 }}
      className={`
        fixed left-0 top-16 bottom-0 z-40
        bg-[rgba(10,10,20,0.95)] backdrop-blur-xl
        border-r border-zinc-800
        flex flex-col
        shadow-[4px_0_24px_rgba(0,0,0,0.5)]
        transition-all duration-300 ease-in-out
      `}
    >
      {/* Sidebar Header */}
      <div className="p-4 border-b border-zinc-800 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          {isExpanded && (
            <div className="flex items-center gap-2 text-white font-semibold">
              <Layers size={18} className="text-violet-500" />
              <span>Design Tools</span>
            </div>
          )}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-slate-400 hover:text-white transition-colors mx-auto"
          >
            {isExpanded ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {isExpanded && (
          <div className="relative group">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-violet-400 transition-colors" />
            <input
              type="text"
              placeholder="Search tools..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all"
            />
          </div>
        )}
        
        {!isExpanded && (
          <button className="w-10 h-10 mx-auto rounded-xl bg-violet-600 hover:bg-violet-500 flex items-center justify-center text-white transition-colors" title="Quick Add">
            <Plus size={20} />
          </button>
        )}
      </div>

      {/* Tool Categories */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 custom-scrollbar">
        {SIDEBAR_CATEGORIES.map((category) => (
          <CollapsibleCategory
            key={category.name}
            category={category}
            isExpanded={isExpanded}
            searchQuery={searchQuery}
            onDragStart={onDragStart}
            onToolClick={onToolClick}
          />
        ))}
      </div>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #3f3f46;
          border-radius: 4px;
        }
        .custom-scrollbar:hover::-webkit-scrollbar-thumb {
          background: #52525b;
        }
      `}</style>
    </motion.div>
  );
}