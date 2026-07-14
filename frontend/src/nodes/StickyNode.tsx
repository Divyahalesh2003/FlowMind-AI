import PerimeterHandles from "./PerimeterHandles";

const themeStyles: Record<string, { bg: string; border: string; fold: string; text: string; shadow: string; handleBg: string; desc: string }> = {
  blue: { bg: "bg-sky-50/95", border: "border-sky-200", fold: "bg-sky-200/60", text: "text-sky-900", shadow: "shadow-[0_4px_12px_rgba(14,165,233,0.06)]", handleBg: "!bg-white !border-sky-400", desc: "text-sky-700" },
  fuchsia: { bg: "bg-fuchsia-50/95", border: "border-fuchsia-200", fold: "bg-fuchsia-200/60", text: "text-fuchsia-900", shadow: "shadow-[0_4px_12px_rgba(217,70,239,0.06)]", handleBg: "!bg-white !border-fuchsia-400", desc: "text-fuchsia-700" },
  emerald: { bg: "bg-emerald-50/95", border: "border-emerald-200", fold: "bg-emerald-200/60", text: "text-emerald-900", shadow: "shadow-[0_4px_12px_rgba(16,185,129,0.06)]", handleBg: "!bg-white !border-emerald-400", desc: "text-emerald-700" },
  amber: { bg: "bg-amber-50/95", border: "border-amber-200", fold: "bg-amber-200/60", text: "text-amber-900", shadow: "shadow-[0_4px_12px_rgba(245,158,11,0.06)]", handleBg: "!bg-white !border-amber-400", desc: "text-amber-700" },
  rose: { bg: "bg-rose-50/95", border: "border-rose-200", fold: "bg-rose-200/60", text: "text-rose-900", shadow: "shadow-[0_4px_12px_rgba(244,63,94,0.06)]", handleBg: "!bg-white !border-rose-400", desc: "text-rose-700" },
  violet: { bg: "bg-violet-50/95", border: "border-violet-200", fold: "bg-violet-200/60", text: "text-violet-900", shadow: "shadow-[0_4px_12px_rgba(139,92,246,0.06)]", handleBg: "!bg-white !border-violet-400", desc: "text-violet-700" },
};

export default function StickyNode({ data }: any) {
  const theme = data?.color && themeStyles[data.color] ? themeStyles[data.color] : themeStyles.violet;

  return (
    <div
      className={`relative w-[160px] h-[160px] border flex flex-col p-4 cursor-pointer hover:scale-[1.02] transition-transform hover:-rotate-1 ${theme.bg} ${theme.border} ${theme.shadow} ${theme.text}`}
      style={{ borderBottomRightRadius: "24px 8px" }}
    >
      {/* Visual fold at the bottom right */}
      <div className={`absolute bottom-0 right-0 w-6 h-6 border-l border-t ${theme.border} ${theme.fold} rounded-tl-lg`} style={{ clipPath: "polygon(100% 0, 0 100%, 100% 100%)" }} />

      <div className="relative z-10 font-medium text-sm flex-1 w-full h-full overflow-hidden break-words whitespace-pre-wrap flex flex-col items-start justify-start select-none pointer-events-none">
        <span className="font-sans leading-snug font-bold">{data?.label || "Sticky Note"}</span>
        {data?.description && (
          <span className={`text-[11px] ${theme.desc} font-normal mt-2 leading-tight break-words`}>{data.description}</span>
        )}
      </div>

      <PerimeterHandles handleClass={`!border-2 ${theme.handleBg}`} />
    </div>
  );
}
