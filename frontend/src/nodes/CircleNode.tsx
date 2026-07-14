import PerimeterHandles from "./PerimeterHandles";
import NodeEditableText from "./NodeEditableText";

const themeConfigs: any = {
  blue: { gradStart: "#ffffff", gradEnd: "#f0f9ff", stroke: "#0ea5e9", text: "#0369a1", desc: "text-slate-500" },
  fuchsia: { gradStart: "#ffffff", gradEnd: "#fdf4ff", stroke: "#d946ef", text: "#86198f", desc: "text-slate-500" },
  emerald: { gradStart: "#ffffff", gradEnd: "#ecfdf5", stroke: "#10b981", text: "#065f46", desc: "text-slate-500" },
  amber: { gradStart: "#ffffff", gradEnd: "#fffbeb", stroke: "#f59e0b", text: "#78350f", desc: "text-slate-500" },
  rose: { gradStart: "#ffffff", gradEnd: "#fff1f2", stroke: "#f43f5e", text: "#9f1239", desc: "text-slate-500" },
  violet: { gradStart: "#ffffff", gradEnd: "#faf5ff", stroke: "#8b5cf6", text: "#6b21a8", desc: "text-slate-500" },
};

export default function CircleNode({ id, data }: any) {
  const theme = themeConfigs[data?.color] || themeConfigs.violet;

  return (
    <div
      className="relative flex items-center justify-center w-[210px] h-[210px] transition-all duration-300 group cursor-pointer hover:scale-[1.01]"
    >
      {/* Responsive Inline SVG Circle Background */}
      <svg className="absolute inset-0 w-full h-full z-0 overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`circle-grad-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={theme.gradStart} stopOpacity="1" />
            <stop offset="100%" stopColor={theme.gradEnd} stopOpacity="1" />
          </linearGradient>
          <filter id={`circle-shadow-${id}`} x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#000000" floodOpacity="0.1" />
          </filter>
        </defs>
        <circle
          cx="50"
          cy="50"
          r="46"
          fill={`url(#circle-grad-${id})`}
          stroke={theme.stroke}
          strokeWidth="3.5"
          filter={`url(#circle-shadow-${id})`}
          className="group-hover:stroke-[3.5px] transition-all duration-300"
          style={{ vectorEffect: "non-scaling-stroke" }}
        />
      </svg>

      <PerimeterHandles
        handleClass="!rounded-full !border-2"
        style={{ backgroundColor: "#ffffff", borderColor: theme.stroke }}
      />

      <div className="relative z-10 text-center w-full px-6 flex flex-col items-center justify-center" style={{ color: theme.text }}>
        <NodeEditableText
          nodeId={id}
          label={data?.label || "Start / End"}
          description={undefined}
          labelClassName="tracking-wide font-bold block w-full text-[15px] mx-auto leading-tight"
          descriptionClassName="hidden"
          fontFamily={data?.fontFamily}
          fontWeight={data?.fontWeight}
          fontStyle={data?.fontStyle}
        />
      </div>
    </div>
  );
}
