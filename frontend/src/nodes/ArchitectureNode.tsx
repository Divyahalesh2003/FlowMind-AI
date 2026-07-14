import PerimeterHandles from "./PerimeterHandles";
import { Server, Database, Cloud, Network, Box, Layers, Globe, Shield, Zap, Code, Settings, Workflow } from "lucide-react";

const iconMap: Record<string, any> = {
  server: Server,
  database: Database,
  cloud: Cloud,
  network: Network,
  box: Box,
  layers: Layers,
  globe: Globe,
  shield: Shield,
  zap: Zap,
  code: Code,
  settings: Settings,
  workflow: Workflow
};

const themes: any = {
  blue: { border: "border-sky-300 hover:border-sky-500", bg: "bg-white", text: "text-sky-950", descText: "text-slate-600", shadow: "shadow-[0_10px_26px_rgba(15,23,42,0.08)] hover:shadow-[0_14px_30px_rgba(14,165,233,0.13)]", iconBg: "bg-sky-50 border-sky-200 text-sky-700", handle: "!bg-white !border-sky-400" },
  emerald: { border: "border-emerald-300 hover:border-emerald-500", bg: "bg-white", text: "text-emerald-950", descText: "text-slate-600", shadow: "shadow-[0_10px_26px_rgba(15,23,42,0.08)] hover:shadow-[0_14px_30px_rgba(16,185,129,0.13)]", iconBg: "bg-emerald-50 border-emerald-200 text-emerald-700", handle: "!bg-white !border-emerald-400" },
  fuchsia: { border: "border-fuchsia-300 hover:border-fuchsia-500", bg: "bg-white", text: "text-fuchsia-950", descText: "text-slate-600", shadow: "shadow-[0_10px_26px_rgba(15,23,42,0.08)] hover:shadow-[0_14px_30px_rgba(217,70,239,0.13)]", iconBg: "bg-fuchsia-50 border-fuchsia-200 text-fuchsia-700", handle: "!bg-white !border-fuchsia-400" },
  amber: { border: "border-amber-300 hover:border-amber-500", bg: "bg-white", text: "text-amber-950", descText: "text-slate-600", shadow: "shadow-[0_10px_26px_rgba(15,23,42,0.08)] hover:shadow-[0_14px_30px_rgba(245,158,11,0.13)]", iconBg: "bg-amber-50 border-amber-200 text-amber-700", handle: "!bg-white !border-amber-400" },
  rose: { border: "border-rose-300 hover:border-rose-500", bg: "bg-white", text: "text-rose-950", descText: "text-slate-600", shadow: "shadow-[0_10px_26px_rgba(15,23,42,0.08)] hover:shadow-[0_14px_30px_rgba(244,63,94,0.13)]", iconBg: "bg-rose-50 border-rose-200 text-rose-700", handle: "!bg-white !border-rose-400" },
  violet: { border: "border-violet-300 hover:border-violet-500", bg: "bg-white", text: "text-violet-950", descText: "text-slate-600", shadow: "shadow-[0_10px_26px_rgba(15,23,42,0.08)] hover:shadow-[0_14px_30px_rgba(139,92,246,0.13)]", iconBg: "bg-violet-50 border-violet-200 text-violet-700", handle: "!bg-white !border-violet-400" },
};

export default function ArchitectureNode({ data }: any) {
  const Icon = data?.icon && iconMap[data.icon] ? iconMap[data.icon] : Box;
  const theme = data?.color && themes[data.color] ? themes[data.color] : themes.violet;

  return (
    <div
      className={`
      w-[280px]
      min-h-[96px]
      max-w-[280px]
      relative
      ${theme.bg}
      border-2 ${theme.border}
      rounded-xl
      flex items-center gap-3 px-4 py-3
      font-semibold
      ${theme.shadow}
      hover:scale-[1.02]
      transition-all duration-300
      cursor-pointer
      ${theme.text}
      `}
    >
      <PerimeterHandles handleClass={`${theme.handle} !border-2`} />

      <div className={`w-12 h-12 rounded-xl ${theme.iconBg} flex items-center justify-center shrink-0 border shadow-sm`}>
        <Icon size={23} />
      </div>

      <div className="flex flex-col w-full text-current select-none pointer-events-none">
        <span className="text-[15px] font-bold text-current leading-tight break-words">{data?.label || "Architecture Node"}</span>
        {data?.description && (
          <span className={`text-[12px] ${theme.descText} font-medium mt-1 leading-snug break-words whitespace-normal`}>{data.description}</span>
        )}
      </div>
    </div>
  );
}
