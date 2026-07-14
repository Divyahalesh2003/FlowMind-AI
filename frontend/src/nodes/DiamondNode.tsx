import PerimeterHandles from "./PerimeterHandles";

const themeConfigs: any = {
  blue: { gradStart: "#ffffff", gradEnd: "#f0f9ff", stroke: "#0ea5e9", text: "#0369a1", desc: "text-slate-500" },
  fuchsia: { gradStart: "#ffffff", gradEnd: "#fdf4ff", stroke: "#d946ef", text: "#86198f", desc: "text-slate-500" },
  emerald: { gradStart: "#ffffff", gradEnd: "#ecfdf5", stroke: "#10b981", text: "#065f46", desc: "text-slate-500" },
  amber: { gradStart: "#ffffff", gradEnd: "#fffbeb", stroke: "#f59e0b", text: "#78350f", desc: "text-slate-500" },
  rose: { gradStart: "#ffffff", gradEnd: "#fff1f2", stroke: "#f43f5e", text: "#9f1239", desc: "text-slate-500" },
  violet: { gradStart: "#ffffff", gradEnd: "#faf5ff", stroke: "#8b5cf6", text: "#6b21a8", desc: "text-slate-500" },
};

export default function DiamondNode({ id, data }: any) {
  const theme = themeConfigs[data?.color] || themeConfigs.violet;

  return (
    <div
      className="relative flex items-center justify-center w-[230px] h-[230px] transition-all duration-300 group cursor-pointer hover:scale-[1.01]"
    >
      {/* Responsive Inline SVG Diamond Background */}
      <svg className="absolute inset-0 w-full h-full z-0 overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`diamond-grad-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={theme.gradStart} stopOpacity="1" />
            <stop offset="100%" stopColor={theme.gradEnd} stopOpacity="1" />
          </linearGradient>
          <filter id={`diamond-shadow-${id}`} x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#000000" floodOpacity="0.1" />
          </filter>
        </defs>
        <polygon
          points="50,3 97,50 50,97 3,50"
          fill={`url(#diamond-grad-${id})`}
          stroke={theme.stroke}
          strokeWidth="3.5"
          filter={`url(#diamond-shadow-${id})`}
          className="group-hover:stroke-[3.5px] transition-all duration-300"
          style={{ vectorEffect: "non-scaling-stroke" }}
        />
      </svg>

      <PerimeterHandles
        handleClass="!rounded-full !border-2"
        style={{ backgroundColor: "#ffffff", borderColor: theme.stroke }}
      />

      {/* Centered, Tightly Bounded Diamond Text Zone */}
      <div className="relative z-10 text-center w-full px-6 flex flex-col items-center justify-center pointer-events-none select-none" style={{ color: theme.text }}>
        <div className="flex flex-col items-center justify-center max-w-[122px] mx-auto p-1">
          <span className="tracking-wide text-[15px] font-bold block w-full leading-tight">
            {data?.label || "Decision"}
          </span>
          {data?.description && (
            <span className="text-[11px] text-slate-600 font-medium mt-1 leading-normal break-words text-center block w-full max-h-[70px] overflow-hidden">
              {data.description}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
