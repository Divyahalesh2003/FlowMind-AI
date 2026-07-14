import { useState, useEffect } from "react";
import { X, Trash2, Check } from "lucide-react";

interface EdgeEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  edge: any;
  onSave: (edgeId: string, updatedParams: { color: string; size: number; animated: boolean; label?: string }) => void;
  onDelete: (edgeId: string) => void;
}

const colorThemes = [
  { id: "#8b5cf6", label: "Violet", bg: "bg-[#8b5cf6]", border: "border-[#c084fc]" },
  { id: "#0ea5e9", label: "Blue", bg: "bg-[#0ea5e9]", border: "border-[#7dd3fc]" },
  { id: "#10b981", label: "Emerald", bg: "bg-[#10b981]", border: "border-[#6ee7b7]" },
  { id: "#f59e0b", label: "Amber", bg: "bg-[#f59e0b]", border: "border-[#fde047]" },
  { id: "#f43f5e", label: "Rose", bg: "bg-[#f43f5e]", border: "border-[#fda4af]" },
  { id: "#d946ef", label: "Fuchsia", bg: "bg-[#d946ef]", border: "border-[#f5d0fe]" },
];

const widthOptions = [
  { value: 1.5, label: "Thin (1.5px)" },
  { value: 3, label: "Medium (3px)" },
  { value: 5, label: "Bold (5px)" },
];

export default function EdgeEditModal({ isOpen, onClose, edge, onSave, onDelete }: EdgeEditModalProps) {
  const [selectedColor, setSelectedColor] = useState("#8b5cf6");
  const [selectedSize, setSelectedSize] = useState(1.5);
  const [isAnimated, setIsAnimated] = useState(false);
  const [label, setLabel] = useState("");

  useEffect(() => {
    if (edge) {
      setSelectedColor(edge.style?.stroke || "#8b5cf6");
      setSelectedSize(edge.style?.strokeWidth || 1.5);
      setIsAnimated(!!edge.animated);
      setLabel(edge.label || "");
    }
  }, [edge, isOpen]);

  if (!isOpen || !edge) return null;

  const handleSave = () => {
    onSave(edge.id, {
      color: selectedColor,
      size: selectedSize,
      animated: isAnimated,
      label: label.trim() || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-gray-100 overflow-hidden transform scale-100 transition-all duration-300">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="text-base font-bold text-slate-800">Edit Connection Flow</h3>
            <p className="text-[11px] text-slate-450 mt-0.5 font-medium uppercase tracking-wide">ID: {edge.id}</p>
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
          
          {/* Optional Label Tag */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Connection Label (Optional)</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Enter tag (e.g. Yes, No, Request)..."
              className="w-full bg-[#f4f5f7] border border-gray-250 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#00c4cc] focus:ring-2 focus:ring-[#00c4cc]/20 transition-all"
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSave();
              }}
            />
          </div>

          {/* Color Palette */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Line Theme Color</label>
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
                      <Check size={16} className="text-white stroke-[3]" />
                    )}
                    <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[9px] font-bold py-1 px-2 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-150 whitespace-nowrap shadow-md">
                      {theme.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stroke Width Options */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Line Thickness</label>
            <div className="flex gap-2">
              {widthOptions.map((opt) => {
                const isSelected = selectedSize === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() => setSelectedSize(opt.value)}
                    className={`flex-1 py-2 px-3 border rounded-xl text-xs font-bold transition-all ${
                      isSelected
                        ? "bg-slate-800 text-white border-slate-900 shadow-sm"
                        : "bg-slate-50 border-gray-200 text-slate-650 hover:bg-slate-100 hover:border-gray-300"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Animation Toggle */}
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <div>
              <span className="text-xs font-bold text-slate-800 block">Animated Flow</span>
              <span className="text-[10px] text-slate-450 mt-0.5 block">Visualize moving items along this line</span>
            </div>
            <button
              onClick={() => setIsAnimated(!isAnimated)}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-300 focus:outline-none ${
                isAnimated ? "bg-emerald-500" : "bg-slate-200"
              }`}
            >
              <div
                className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform duration-300 ${
                  isAnimated ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50/50 border-t border-gray-100 flex items-center justify-between">
          <button
            onClick={() => onDelete(edge.id)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-red-500 hover:bg-red-50 hover:text-red-650 transition-colors font-bold text-xs"
            title="Delete this connection line"
          >
            <Trash2 size={15} />
            <span>Delete Line</span>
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
