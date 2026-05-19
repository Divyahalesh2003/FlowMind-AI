import { useReactFlow } from "reactflow";
import { Settings, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";

const colors = [
  { name: "blue", bg: "bg-blue-500", border: "border-blue-500", shadow: "rgba(59,130,246,0.3)" },
  { name: "fuchsia", bg: "bg-fuchsia-500", border: "border-fuchsia-500", shadow: "rgba(217,70,239,0.3)" },
  { name: "emerald", bg: "bg-emerald-500", border: "border-emerald-500", shadow: "rgba(16,185,129,0.3)" },
  { name: "amber", bg: "bg-amber-500", border: "border-amber-500", shadow: "rgba(245,158,11,0.3)" },
  { name: "rose", bg: "bg-rose-500", border: "border-rose-500", shadow: "rgba(244,63,94,0.3)" },
  { name: "violet", bg: "bg-violet-500", border: "border-violet-500", shadow: "rgba(139,92,246,0.3)" },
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
    <div className="w-80 h-full bg-[#0a0a0f] border-l border-zinc-800 flex flex-col z-40 text-white shrink-0">
      <div className="p-5 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-2 font-bold">
          <Settings size={18} className="text-slate-400" />
          Properties
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handleDeleteNode} className="text-red-500 hover:text-red-400 transition-colors" title="Delete Node">
            <Trash2 size={16} />
          </button>
          <span className="text-xs text-slate-500 font-mono">ID: {selectedNode.id}</span>
        </div>
      </div>

      <div className="p-5 flex flex-col gap-6 overflow-y-auto custom-scrollbar flex-1">

        {/* Label Editor */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Node Label</label>
          <input
            type="text"
            value={selectedNode.data?.label || ""}
            onChange={handleLabelChange}
            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 transition-colors"
          />
        </div>

        {/* Color Theme Editor */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Color Theme</label>
          <div className="flex flex-wrap gap-3 mt-1">
            {colors.map((c) => (
              <button
                key={c.name}
                onClick={() => handleColorChange(c.name)}
                className={`w-8 h-8 rounded-full ${c.bg} border-2 ${selectedNode.data?.color === c.name ? `border-white scale-110 shadow-[0_0_10px_${c.shadow}]` : 'border-transparent opacity-50 hover:opacity-100'} transition-all`}
                title={c.name}
              />
            ))}
          </div>
        </div>

      </div>

      {/* AI Co-Pilot Section */}
      <div className="p-5 bg-gradient-to-b from-[#1a1528] to-[#120a1f] border-t border-purple-900/30">
        <div className="flex items-center gap-2 font-bold mb-3 text-purple-300">
          <Sparkles size={18} />
          AI Co-Pilot
        </div>
        <p className="text-xs text-purple-200/60 mb-3 leading-relaxed">
          Select this node and tell the AI how to modify or expand it.
        </p>
        <textarea
          value={aiPrompt}
          onChange={(e) => setAiPrompt(e.target.value)}
          placeholder="e.g., Expand this database into a master-replica setup..."
          className="w-full bg-black/40 border border-purple-500/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 transition-colors min-h-[80px] resize-none mb-3 placeholder:text-purple-300/30"
        />
        <button
          onClick={submitIterate}
          disabled={!aiPrompt || isIterating}
          className="w-full py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm shadow-[0_0_15px_rgba(168,85,247,0.3)] hover:shadow-[0_0_20px_rgba(168,85,247,0.5)] transition-all disabled:opacity-50 disabled:hover:bg-purple-600 disabled:shadow-none"
        >
          {isIterating ? "Iterating..." : "Modify Node"}
        </button>
      </div>
    </div>
  );
}
