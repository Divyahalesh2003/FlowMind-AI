import { useState } from "react";
import { Trash2, Check, X, Palette, Minus, Spline, CircleDashed, Type, Bold, ArrowRight, Play, Settings2, PlusCircle, MoveRight, CornerDownRight } from "lucide-react";
import type { Edge } from "reactflow";

export type EdgeLineStyle = "straight" | "smoothstep" | "default" | "dotted" | "step";

interface EdgeBubbleToolbarProps {
  edge: Edge;
  onSave: (
    edgeId: string,
    params: {
      color: string;
      size: number;
      animated: boolean;
      label?: string;
      type: EdgeLineStyle;
      fontSize: number;
      fontWeight: number;
      labelColor: string;
      showArrow: boolean;
    },
    options?: { closeToolbar?: boolean }
  ) => void;
  onQuickUpdate: (edgeId: string, patch: Partial<Edge>) => void;
  onDelete: (edgeId: string) => void;
  onInsertNode: (edgeId: string) => void;
  onClose: () => void;
  style: React.CSSProperties;
  initialShowLabel?: boolean;
}

const colorThemes = [
  { id: "#8b5cf6", dot: "bg-[#8b5cf6]" },
  { id: "#0ea5e9", dot: "bg-[#0ea5e9]" },
  { id: "#10b981", dot: "bg-[#10b981]" },
  { id: "#f59e0b", dot: "bg-[#f59e0b]" },
  { id: "#f43f5e", dot: "bg-[#f43f5e]" },
  { id: "#475569", dot: "bg-[#475569]" },
];

const labelColors = ["#0f172a", "#475569", "#8b5cf6", "#0ea5e9", "#10b981", "#f43f5e"];

function inferLineStyle(edge: Edge): EdgeLineStyle {
  const dash = edge.style?.strokeDasharray;
  if (dash) return "dotted";
  if (edge.type === "step") return "step";
  if (edge.type === "straight") return "straight";
  if (edge.type === "default") return "default";
  return "smoothstep";
}

function isPlainLine(edge: Edge) {
  return edge.type === "straight" && !edge.markerEnd && !edge.style?.strokeDasharray;
}

export default function EdgeBubbleToolbar({
  edge,
  onSave,
  onQuickUpdate,
  onDelete,
  onInsertNode,
  onClose,
  style,
  initialShowLabel = false,
}: EdgeBubbleToolbarProps) {
  const [label, setLabel] = useState(String(edge.label ?? ""));
  const [selectedColor, setSelectedColor] = useState(
    (edge.style?.stroke as string) || "#475569"
  );
  const [lineStyle, setLineStyle] = useState<EdgeLineStyle>(inferLineStyle(edge));
  const [isAnimated, setIsAnimated] = useState(!!edge.animated);
  const [lineWidth, setLineWidth] = useState(Number(edge.style?.strokeWidth || 2.4));
  const [fontSize, setFontSize] = useState(Number((edge.labelStyle as any)?.fontSize || 11));
  const [fontWeight, setFontWeight] = useState(Number((edge.labelStyle as any)?.fontWeight || 700));
  const [labelColor, setLabelColor] = useState(String((edge.labelStyle as any)?.fill || "#334155"));
  const [showArrow, setShowArrow] = useState(Boolean(edge.markerEnd));
  const [isPlain, setIsPlain] = useState(isPlainLine(edge));
  const [showLabel, setShowLabel] = useState(initialShowLabel);
  const [showColors, setShowColors] = useState(false);
  const [showMore, setShowMore] = useState(false);

  const buildSaveParams = (overrides: Partial<{
    color: string;
    size: number;
    animated: boolean;
    label?: string;
    type: EdgeLineStyle;
    fontSize: number;
    fontWeight: number;
    labelColor: string;
    showArrow: boolean;
  }> = {}) => ({
      color: selectedColor,
      size: lineWidth,
      animated: isAnimated || lineStyle === "dotted",
      label: label.trim() || undefined,
      type: lineStyle,
      fontSize,
      fontWeight,
      labelColor,
      showArrow,
      ...overrides,
    });

  const updateEdge = (patch: Partial<Edge>) => {
    onQuickUpdate(edge.id, patch);
  };

  const handleSave = () => {
    onSave(edge.id, buildSaveParams(), { closeToolbar: true });
    onClose();
  };

  const applyLineStyle = (styleType: EdgeLineStyle) => {
    setIsPlain(false);
    setLineStyle(styleType);
    const nextAnimated = styleType === "dotted" ? true : isAnimated;
    if (styleType === "dotted") setIsAnimated(true);
    updateEdge({
      type: styleType === "dotted" ? "smoothstep" : styleType,
      animated: nextAnimated,
      style: {
        ...(edge.style || {}),
        stroke: selectedColor,
        strokeWidth: lineWidth,
        strokeDasharray: styleType === "dotted" ? "6 4" : undefined,
      },
    });
  };

  return (
    <div
      style={style}
      className="flex flex-col items-center gap-2 animate-in fade-in duration-200"
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      {showLabel && (
        <div className="bg-white/95 border border-violet-200 rounded-xl px-3 py-2 shadow-lg backdrop-blur-md min-w-[260px]">
          <input
            type="text"
            value={label}
            onChange={(e) => {
              const nextLabel = e.target.value;
              setLabel(nextLabel);
              updateEdge({
                label: nextLabel.trim() || "",
                labelStyle: nextLabel.trim()
                  ? { fill: labelColor, fontWeight, fontSize }
                  : undefined,
                labelBgStyle: nextLabel.trim()
                  ? { fill: "#ffffff", fillOpacity: 0.92, stroke: "#cbd5e1", strokeWidth: 1 }
                  : undefined,
                labelBgPadding: nextLabel.trim() ? ([7, 4] as [number, number]) : undefined,
                labelBgBorderRadius: nextLabel.trim() ? 4 : undefined,
              });
            }}
            placeholder="Edge label (e.g. Yes, No)..."
            className="w-full bg-violet-50/80 border border-violet-200 text-violet-900 rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:border-violet-400"
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSave();
              if (e.key === "Escape") setShowLabel(false);
            }}
            autoFocus
          />
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const nextWeight = fontWeight >= 700 ? 500 : 700;
                setFontWeight(nextWeight);
                updateEdge({
                  labelStyle: { ...(edge.labelStyle || {}), fill: labelColor, fontSize, fontWeight: nextWeight },
                });
              }}
              className={`h-7 w-7 rounded-lg flex items-center justify-center ${
                fontWeight >= 700 ? "bg-violet-100 text-violet-700" : "text-slate-500 hover:bg-slate-50"
              }`}
              title="Bold label"
            >
              <Bold size={13} />
            </button>
            <input
              type="range"
              min="9"
              max="18"
              value={fontSize}
              onChange={(e) => {
                const nextSize = Number(e.target.value);
                setFontSize(nextSize);
                updateEdge({
                  labelStyle: { ...(edge.labelStyle || {}), fill: labelColor, fontWeight, fontSize: nextSize },
                });
              }}
              className="h-1 flex-1 accent-violet-600"
              title="Font size"
            />
            <span className="w-7 text-right text-[10px] font-black text-slate-400">{fontSize}px</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            {labelColors.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => {
                  setLabelColor(color);
                  updateEdge({
                    labelStyle: { ...(edge.labelStyle || {}), fill: color, fontWeight, fontSize },
                  });
                }}
                className={`h-5 w-5 rounded-full border transition-transform hover:scale-110 ${
                  labelColor === color ? "ring-2 ring-violet-500 ring-offset-1" : "border-white"
                }`}
                style={{ backgroundColor: color }}
                title="Label color"
              />
            ))}
          </div>
        </div>
      )}

      {showColors && (
        <div className="bg-white/95 border border-violet-200 rounded-xl px-3 py-2 shadow-lg flex items-center gap-2">
          {colorThemes.map((theme) => (
            <button
              key={theme.id}
              type="button"
              onClick={() => {
                setSelectedColor(theme.id);
                updateEdge({
                  style: { ...(edge.style || {}), stroke: theme.id, strokeWidth: lineWidth },
                  markerEnd: showArrow
                    ? { type: "arrowclosed" as any, width: 12, height: 12, color: theme.id }
                    : undefined,
                });
              }}
              className={`w-5 h-5 rounded-full ${theme.dot} transition-all hover:scale-110 ${
                selectedColor === theme.id ? "ring-2 ring-violet-500 ring-offset-2 scale-110" : ""
              }`}
            />
          ))}
        </div>
      )}

      {showMore && (
        <div className="bg-white/95 border border-violet-200 rounded-xl px-3 py-2 shadow-lg backdrop-blur-md min-w-[240px]">
          <div className="flex items-center gap-2">
            <span className="w-14 text-[10px] font-black uppercase text-slate-400">Width</span>
            <input
              type="range"
              min="1"
              max="6"
              step="0.5"
              value={lineWidth}
              onChange={(e) => {
                const nextWidth = Number(e.target.value);
                setLineWidth(nextWidth);
                updateEdge({
                  style: { ...(edge.style || {}), stroke: selectedColor, strokeWidth: nextWidth },
                });
              }}
              className="h-1 flex-1 accent-violet-600"
            />
            <span className="w-6 text-right text-[10px] font-black text-slate-500">{lineWidth}</span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const nextShowArrow = !showArrow;
                setShowArrow(nextShowArrow);
                updateEdge({
                  markerEnd: nextShowArrow
                    ? { type: "arrowclosed" as any, width: 12, height: 12, color: selectedColor }
                    : undefined,
                });
              }}
              className={`flex h-8 flex-1 items-center justify-center gap-1 rounded-lg text-xs font-bold ${
                showArrow ? "bg-violet-100 text-violet-700" : "bg-slate-50 text-slate-500 hover:bg-slate-100"
              }`}
            >
              <ArrowRight size={13} />
              Arrow
            </button>
            <button
              type="button"
              onClick={() => {
                const nextAnimated = !isAnimated;
                setIsAnimated(nextAnimated);
                updateEdge({ animated: nextAnimated });
              }}
              className={`flex h-8 flex-1 items-center justify-center gap-1 rounded-lg text-xs font-bold ${
                isAnimated ? "bg-violet-100 text-violet-700" : "bg-slate-50 text-slate-500 hover:bg-slate-100"
              }`}
            >
              <Play size={13} />
              Animate
            </button>
          </div>
          <button
            type="button"
            onClick={() => onDelete(edge.id)}
            className="mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-rose-50 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-100"
          >
            <Trash2 size={13} />
            Delete connection
          </button>
        </div>
      )}

      <div className="bg-white/95 border border-violet-200 rounded-2xl px-2 py-1.5 shadow-[0_8px_24px_-4px_rgba(139,92,246,0.2)] flex items-center gap-1 backdrop-blur-md">
        <button
          type="button"
          onClick={() => {
            setShowLabel((v) => !v);
            setShowColors(false);
          }}
          className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-extrabold transition-all ${
            showLabel ? "bg-violet-100 text-violet-700" : "text-violet-600 hover:bg-violet-50"
          }`}
          title="Edge label"
        >
          <Type size={15} />
        </button>

        <div className="w-px h-5 bg-violet-100 mx-0.5" />

        <button
          type="button"
          onClick={() => onInsertNode(edge.id)}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-violet-600 hover:bg-violet-50 transition-all"
          title="Add node between connection"
        >
          <PlusCircle size={15} />
        </button>

        <button
          type="button"
          onClick={() => {
            setIsPlain(true);
            setLineStyle("straight");
            setShowArrow(false);
            setIsAnimated(false);
            updateEdge({
              type: "straight",
              animated: false,
              markerEnd: undefined,
              style: {
                ...(edge.style || {}),
                stroke: selectedColor,
                strokeWidth: lineWidth,
                strokeDasharray: undefined,
              },
            });
          }}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
            isPlain ? "bg-violet-100 text-violet-700" : "text-violet-600 hover:bg-violet-50"
          }`}
          title="Plain line"
        >
          <Minus size={15} />
        </button>

        <button
          type="button"
          onClick={() => {
            setIsPlain(false);
            setLineStyle("straight");
            setShowArrow(true);
            updateEdge({
              type: "straight",
              markerEnd: { type: "arrowclosed" as any, width: 12, height: 12, color: selectedColor },
              style: {
                ...(edge.style || {}),
                stroke: selectedColor,
                strokeWidth: lineWidth,
                strokeDasharray: undefined,
              },
            });
          }}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
            lineStyle === "straight" && showArrow && !isPlain ? "bg-violet-100 text-violet-700" : "text-violet-600 hover:bg-violet-50"
          }`}
          title="Straight arrow"
        >
          <MoveRight size={15} />
        </button>

        <button
          type="button"
          onClick={() => applyLineStyle("smoothstep")}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
            !isPlain && (lineStyle === "smoothstep" || lineStyle === "default")
              ? "bg-violet-100 text-violet-700"
              : "text-violet-600 hover:bg-violet-50"
          }`}
          title="Curved line"
        >
          <Spline size={15} />
        </button>

        <button
          type="button"
          onClick={() => applyLineStyle("step")}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
            !isPlain && lineStyle === "step" ? "bg-violet-100 text-violet-700" : "text-violet-600 hover:bg-violet-50"
          }`}
          title="Orthogonal edge"
        >
          <CornerDownRight size={15} />
        </button>

        <button
          type="button"
          onClick={() => applyLineStyle("dotted")}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
            !isPlain && lineStyle === "dotted" ? "bg-violet-100 text-violet-700" : "text-violet-600 hover:bg-violet-50"
          }`}
          title="Dotted / animated line"
        >
          <CircleDashed size={14} />
        </button>

        <div className="w-px h-5 bg-violet-100 mx-0.5" />

        <button
          type="button"
          onClick={() => {
            setShowColors((v) => !v);
            setShowLabel(false);
            setShowMore(false);
          }}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
            showColors ? "bg-violet-100 text-violet-700" : "text-violet-600 hover:bg-violet-50"
          }`}
          title="Line color"
        >
          <Palette size={15} />
        </button>

        <button
          type="button"
          onClick={() => {
            setShowMore((v) => !v);
            setShowLabel(false);
            setShowColors(false);
          }}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
            showMore ? "bg-violet-100 text-violet-700" : "text-violet-600 hover:bg-violet-50"
          }`}
          title="More edge options"
        >
          <Settings2 size={15} />
        </button>

        <div className="w-px h-5 bg-violet-100 mx-0.5" />

        <button
          type="button"
          onClick={() => onDelete(edge.id)}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-rose-500 hover:bg-rose-50 transition-all"
          title="Delete edge"
        >
          <Trash2 size={15} />
        </button>

        <button
          type="button"
          onClick={handleSave}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-emerald-600 hover:bg-emerald-50 transition-all"
          title="Save"
        >
          <Check size={15} />
        </button>

        <div className="w-px h-5 bg-violet-100 mx-0.5" />

        <button
          type="button"
          onClick={onClose}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-all"
          title="Close"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
