import { useState, useRef, useEffect } from "react";
import { Trash2, Check, X, Palette, Type, Bold, Italic } from "lucide-react";
import type { Node } from "reactflow";

interface NodeData {
  label?: string;
  description?: string;
  color?: string;
  fontFamily?: string;
  fontWeight?: number;
  fontStyle?: string;
}

interface NodeBubbleToolbarProps {
  node: Node<NodeData>;
  onSave: (nodeId: string, updatedData: NodeData) => void;
  onDelete: (nodeId: string) => void;
  onClose: () => void;
  style: React.CSSProperties;
  initialShowText?: boolean;
}

const colorThemes = [
  { id: "blue", label: "Blue", dot: "bg-[#0ea5e9]" },
  { id: "fuchsia", label: "Fuchsia", dot: "bg-[#d946ef]" },
  { id: "emerald", label: "Emerald", dot: "bg-[#10b981]" },
  { id: "amber", label: "Amber", dot: "bg-[#f59e0b]" },
  { id: "rose", label: "Rose", dot: "bg-[#f43f5e]" },
  { id: "violet", label: "Violet", dot: "bg-[#8b5cf6]" },
];

const fontOptions = [
  { id: "Inter, ui-sans-serif, system-ui, sans-serif", label: "Clean" },
  { id: "Georgia, Cambria, serif", label: "Serif" },
  { id: "'Trebuchet MS', Arial, sans-serif", label: "Friendly" },
  { id: "'Courier New', monospace", label: "Mono" },
  { id: "'Brush Script MT', cursive", label: "Script" },
];

export default function NodeBubbleToolbar({
  node,
  onSave,
  onDelete,
  onClose,
  style,
  initialShowText = false,
}: NodeBubbleToolbarProps) {
  const [label, setLabel] = useState(node.data?.label ?? "");
  const [description, setDescription] = useState(node.data?.description ?? "");
  const [selectedColor, setSelectedColor] = useState(node.data?.color ?? "violet");
  const [fontFamily, setFontFamily] = useState(node.data?.fontFamily ?? fontOptions[0].id);
  const [fontWeight, setFontWeight] = useState(node.data?.fontWeight ?? 700);
  const [fontStyle, setFontStyle] = useState(node.data?.fontStyle ?? "normal");
  const [showTextEdit, setShowTextEdit] = useState(initialShowText);
  const [showColors, setShowColors] = useState(false);
  const [showFonts, setShowFonts] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialShowText) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [initialShowText]);

  const applyChanges = (extra: Record<string, unknown> = {}) => {
    onSave(node.id, {
      label,
      description,
      color: selectedColor,
      fontFamily,
      fontWeight,
      fontStyle,
      ...extra,
    });
  };

  const handleColorSelect = (colorId: string) => {
    setSelectedColor(colorId);
    onSave(node.id, { label, description, color: colorId, fontFamily, fontWeight, fontStyle });
  };

  const applyFont = (next: Partial<NodeData>) => {
    const nextFontFamily = next.fontFamily ?? fontFamily;
    const nextFontWeight = next.fontWeight ?? fontWeight;
    const nextFontStyle = next.fontStyle ?? fontStyle;
    setFontFamily(nextFontFamily);
    setFontWeight(nextFontWeight);
    setFontStyle(nextFontStyle);
    onSave(node.id, {
      label,
      description,
      color: selectedColor,
      fontFamily: nextFontFamily,
      fontWeight: nextFontWeight,
      fontStyle: nextFontStyle,
    });
  };

  const handleSave = () => {
    applyChanges();
    onClose();
  };

  const toggleTextEdit = () => {
    setShowTextEdit((v) => {
      const next = !v;
      if (next) {
        setShowColors(false);
        setTimeout(() => inputRef.current?.focus(), 50);
      }
      return next;
    });
  };

  return (
    <div
      style={style}
      className="flex flex-col items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200"
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      {showTextEdit && (
        <div className="bg-white/95 border border-violet-200 rounded-xl px-3 py-2 shadow-lg backdrop-blur-md min-w-[220px]">
          <input
            ref={inputRef}
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Block title..."
            className="w-full bg-violet-50/80 border border-violet-200 text-violet-900 rounded-lg px-2.5 py-1.5 text-xs font-bold focus:outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-300"
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSave();
              if (e.key === "Escape") setShowTextEdit(false);
            }}
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)..."
            className="w-full mt-1.5 bg-slate-50 border border-slate-200 text-slate-600 rounded-lg px-2.5 py-1 text-[10px] focus:outline-none focus:border-violet-300"
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSave();
            }}
          />
        </div>
      )}

      {showFonts && (
        <div className="bg-white/95 border border-violet-200 rounded-xl px-3 py-2 shadow-lg backdrop-blur-md min-w-[260px]">
          <div className="grid grid-cols-2 gap-1.5">
            {fontOptions.map((font) => (
              <button
                key={font.id}
                type="button"
                onClick={() => applyFont({ fontFamily: font.id })}
                className={`rounded-lg border px-2 py-1.5 text-left text-xs font-bold transition-colors ${
                  fontFamily === font.id
                    ? "border-violet-300 bg-violet-50 text-violet-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
                style={{ fontFamily: font.id }}
              >
                {font.label}
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => applyFont({ fontWeight: fontWeight >= 800 ? 600 : 800 })}
              className={`flex h-8 flex-1 items-center justify-center gap-1 rounded-lg text-xs font-bold ${
                fontWeight >= 800 ? "bg-violet-100 text-violet-700" : "bg-slate-50 text-slate-500 hover:bg-slate-100"
              }`}
            >
              <Bold size={13} />
              Bold
            </button>
            <button
              type="button"
              onClick={() => applyFont({ fontStyle: fontStyle === "italic" ? "normal" : "italic" })}
              className={`flex h-8 flex-1 items-center justify-center gap-1 rounded-lg text-xs font-bold ${
                fontStyle === "italic" ? "bg-violet-100 text-violet-700" : "bg-slate-50 text-slate-500 hover:bg-slate-100"
              }`}
            >
              <Italic size={13} />
              Italic
            </button>
          </div>
        </div>
      )}

      {showColors && (
        <div className="bg-white/95 border border-violet-200 rounded-xl px-3 py-2 shadow-lg backdrop-blur-md flex items-center gap-2">
          {colorThemes.map((theme) => {
            const isSelected = selectedColor === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => handleColorSelect(theme.id)}
                className={`w-5 h-5 rounded-full ${theme.dot} transition-all hover:scale-110 ${
                  isSelected ? "ring-2 ring-violet-500 ring-offset-2 scale-110" : ""
                }`}
                title={theme.label}
              />
            );
          })}
        </div>
      )}

      <div className="bg-white/95 border border-violet-200 rounded-2xl px-2 py-1.5 shadow-[0_8px_24px_-4px_rgba(139,92,246,0.2)] flex items-center gap-0.5 backdrop-blur-md">
        <button
          type="button"
          onClick={toggleTextEdit}
          className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold transition-all ${
            showTextEdit
              ? "bg-violet-100 text-violet-700"
              : "text-violet-600 hover:bg-violet-50"
          }`}
          title="Edit text"
        >
          T
        </button>

        <div className="w-px h-5 bg-violet-100 mx-0.5" />

        <button
          type="button"
          onClick={() => {
            setShowColors((v) => !v);
            setShowTextEdit(false);
            setShowFonts(false);
          }}
          className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
            showColors
              ? "bg-violet-100 text-violet-700"
              : "text-violet-600 hover:bg-violet-50"
          }`}
          title="Change color"
        >
          <Palette size={15} />
        </button>

        <button
          type="button"
          onClick={() => {
            setShowFonts((v) => !v);
            setShowTextEdit(false);
            setShowColors(false);
          }}
          className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
            showFonts
              ? "bg-violet-100 text-violet-700"
              : "text-violet-600 hover:bg-violet-50"
          }`}
          title="Text fonts"
        >
          <Type size={15} />
        </button>

        <div className="w-px h-5 bg-violet-100 mx-0.5" />

        <button
          type="button"
          onClick={() => onDelete(node.id)}
          className="w-8 h-8 rounded-xl flex items-center justify-center text-rose-500 hover:bg-rose-50 transition-all"
          title="Delete block"
        >
          <Trash2 size={15} />
        </button>

        <button
          type="button"
          onClick={handleSave}
          className="w-8 h-8 rounded-xl flex items-center justify-center text-emerald-600 hover:bg-emerald-50 transition-all"
          title="Save changes"
        >
          <Check size={15} />
        </button>

        <div className="w-px h-5 bg-violet-100 mx-0.5" />

        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all"
          title="Close"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
