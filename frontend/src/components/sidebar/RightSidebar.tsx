import { useReactFlow } from "reactflow";
import { Settings, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";

const colors = [
  { name: "blue", bg: "bg-blue-400", border: "border-blue-400", label: "Blue" },
  { name: "fuchsia", bg: "bg-fuchsia-450", bgClass: "bg-fuchsia-400", border: "border-fuchsia-400", label: "Fuchsia" },
  { name: "emerald", bg: "bg-emerald-400", border: "border-emerald-400", label: "Emerald" },
  { name: "amber", bg: "bg-amber-400", border: "border-amber-400", label: "Amber" },
  { name: "rose", bg: "bg-rose-400", border: "border-rose-400", label: "Rose" },
  { name: "violet", bg: "bg-violet-400", border: "border-violet-400", label: "Violet" },
];

interface RightSidebarProps {
  selectedNode: any;
  onIterate: (nodeId: string, prompt: string) => void;
  isIterating: boolean;
}

export default function RightSidebar({ selectedNode, onIterate, isIterating }: RightSidebarProps) {
  const { setNodes } = useReactFlow();
  const [aiPrompt, setAiPrompt] = useState("");

  if (!selectedNode) return null;

  const handleDeleteNode = () => {
    setNodes((nds) => nds.filter((n) => n.id !== selectedNode.id));
  };

  const handleLabelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === selectedNode.id) {
          n.data = { ...n.data, label: e.target.value };
        }
        return n;
      })
    );
  };

  const handleColorChange = (colorName: string) => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === selectedNode.id) {
          n.data = { ...n.data, color: colorName };
        }
        return n;
      })
    );
  };

  const submitIterate = () => {
    if (!aiPrompt) return;
    onIterate(selectedNode.id, aiPrompt);
    setAiPrompt("");
  };

  return (
    <div className="w-80 h-full bg-white border-l border-gray-200 flex flex-col z-40 text-slate-800 shrink-0 shadow-sm">
      {/* Properties Title Header */}
      <div className="p-5 border-b border-gray-150 flex items-center justify-between">
        <div className="flex items-center gap-2 font-bold text-slate-800">
          <Settings size={18} className="text-slate-500" />
          Properties
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handleDeleteNode} className="text-red-500 hover:text-red-650 transition-colors" title="Delete Node">
            <Trash2 size={16} />
          </button>
          <span className="text-xs text-slate-400 font-mono">ID: {selectedNode.id}</span>
        </div>
      </div>

      {/* Editor Content Area */}
      <div className="p-5 flex flex-col gap-6 overflow-y-auto custom-scrollbar flex-1">

        {/* Label Editor Form */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Node Label</label>
          <input
            type="text"
            value={selectedNode.data?.label || ""}
            onChange={handleLabelChange}
            className="w-full bg-[#f4f5f7] border border-gray-250 rounded-lg px-3 py-2 text-sm text-slate-800 focus:outline-none focus:bg-white focus:border-[#00c4cc] transition-colors"
          />
        </div>

        {/* Color Palette Indicators */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Color Theme</label>
          <div className="flex flex-wrap gap-3 mt-1">
            {colors.map((c) => {
              const bgClass = c.name === "fuchsia" ? c.bgClass : c.bg;
              return (
                <button
                  key={c.name}
                  onClick={() => handleColorChange(c.name)}
                  className={`w-7 h-7 rounded-full ${bgClass} border-2 ${selectedNode.data?.color === c.name ? 'border-slate-850 scale-110 shadow-sm' : 'border-transparent opacity-60 hover:opacity-100'} transition-all`}
                  title={c.label}
                />
              );
            })}
          </div>
        </div>

      </div>

      {/* Canva Style Light AI Co-Pilot block */}
      <div className="p-5 bg-slate-50 border-t border-gray-200">
        <div className="flex items-center gap-2 font-bold mb-2 text-slate-700">
          <Sparkles size={16} className="text-fuchsia-500" />
          Magic AI Co-Pilot
        </div>
        <p className="text-xs text-slate-500 mb-3 leading-relaxed">
          Select this node and prompt the AI to expand or refine its details.
        </p>
        <textarea
          value={aiPrompt}
          onChange={(e) => setAiPrompt(e.target.value)}
          placeholder="e.g., Change into a clustered database configuration..."
          className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00c4cc] transition-colors min-h-[72px] resize-none mb-3 placeholder:text-slate-400"
        />
        {/* Magic AI glowing gradient button */}
        <button
          onClick={submitIterate}
          disabled={!aiPrompt || isIterating}
          className="magic-ai-button w-full py-2 rounded-lg font-bold text-xs transition-all shadow-sm disabled:opacity-40 disabled:hover:scale-100 flex items-center justify-center gap-1.5"
        >
          <Sparkles size={13} className="text-white fill-white/20" />
          <span>{isIterating ? "Iterating..." : "Modify Node"}</span>
        </button>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 4px;
        }
      `}</style>
    </div>
  );
}
