import { useState, useEffect } from "react";
import { X, Trash2, Check } from "lucide-react";

interface NodeEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  node: any;
  onSave: (nodeId: string, updatedData: any) => void;
  onDelete: (nodeId: string) => void;
}

const colorThemes = [
  { id: "blue", label: "Blue", bg: "bg-[#e0f2fe]", border: "border-[#0ea5e9]", text: "text-[#0369a1]" },
  { id: "fuchsia", label: "Fuchsia", bg: "bg-[#fdf4ff]", border: "border-[#d946ef]", text: "text-[#86198f]" },
  { id: "emerald", label: "Emerald", bg: "bg-[#ecfdf5]", border: "border-[#10b981]", text: "text-[#065f46]" },
  { id: "amber", label: "Amber", bg: "bg-[#fffbeb]", border: "border-[#f59e0b]", text: "text-[#78350f]" },
  { id: "rose", label: "Rose", bg: "bg-[#fff1f2]", border: "border-[#f43f5e]", text: "text-[#9f1239]" },
  { id: "violet", label: "Violet", bg: "bg-[#faf5ff]", border: "border-[#8b5cf6]", text: "text-[#6b21a8]" },
];

export default function NodeEditModal({ isOpen, onClose, node, onSave, onDelete }: NodeEditModalProps) {
  const [label, setLabel] = useState("");
  const [description, setDescription] = useState("");
  const [selectedColor, setSelectedColor] = useState("violet");

  useEffect(() => {
    if (node) {
      setLabel(node.data?.label || "");
      setDescription(node.data?.description || "");
      setSelectedColor(node.data?.color || "violet");
    }
  }, [node, isOpen]);

  if (!isOpen || !node) return null;

  const handleSave = () => {
    onSave(node.id, {
      label,
      description,
      color: selectedColor,
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-gray-100 overflow-hidden transform scale-100 transition-all duration-300">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="text-base font-bold text-slate-800">Edit Diagram Block</h3>
            <p className="text-[11px] text-slate-450 mt-0.5 font-medium uppercase tracking-wide">ID: {node.id}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Label Input */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Block Text</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Enter text..."
              className="w-full bg-[#f4f5f7] border border-gray-250 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#00c4cc] focus:ring-2 focus:ring-[#00c4cc]/20 transition-all"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSave();
              }}
            />
          </div>

          {/* Optional Description Input */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Description (Optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter description..."
              rows={2}
              className="w-full bg-[#f4f5f7] border border-gray-250 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#00c4cc] focus:ring-2 focus:ring-[#00c4cc]/20 transition-all resize-none"
            />
          </div>

          {/* Color Palette */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Color Theme</label>
            <div className="flex items-center gap-3">
              {colorThemes.map((theme) => {
                const isSelected = selectedColor === theme.id;
                return (
                  <button
                    key={theme.id}
                    onClick={() => setSelectedColor(theme.id)}
                    className={`w-9 h-9 rounded-full ${theme.bg} border-2 ${theme.border} flex items-center justify-center shadow-sm relative group hover:scale-110 transition-transform duration-200`}
                    title={theme.label}
                  >
                    {isSelected && (
                      <Check size={16} className={`${theme.text} stroke-[3]`} />
                    )}
                    <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[9px] font-bold py-1 px-2 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-150 whitespace-nowrap shadow-md">
                      {theme.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50/50 border-t border-gray-100 flex items-center justify-between">
          <button
            onClick={() => onDelete(node.id)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-red-500 hover:bg-red-50 hover:text-red-650 transition-colors font-bold text-xs"
            title="Delete this block"
          >
            <Trash2 size={15} />
            <span>Delete Block</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-slate-600 hover:bg-slate-50 font-bold text-xs transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2.5 rounded-xl bg-slate-800 text-white hover:bg-slate-900 font-bold text-xs transition-colors shadow-sm"
            >
              Save Changes
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
