import { useState } from "react";
import { Handle, Position, useReactFlow } from "reactflow";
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
  blue: { border: "border-blue-500/50 hover:border-blue-400", bg: "bg-gradient-to-br from-[#0f172a]/90 to-[#1e3a8a]/40", shadow: "shadow-[0_0_20px_rgba(59,130,246,0.2)] hover:shadow-[0_0_30px_rgba(59,130,246,0.5)]", iconBg: "bg-blue-500/20 text-blue-400", handle: "!bg-blue-400" },
  emerald: { border: "border-emerald-500/50 hover:border-emerald-400", bg: "bg-gradient-to-br from-[#0f172a]/90 to-[#064e3b]/40", shadow: "shadow-[0_0_20px_rgba(16,185,129,0.2)] hover:shadow-[0_0_30px_rgba(16,185,129,0.5)]", iconBg: "bg-emerald-500/20 text-emerald-400", handle: "!bg-emerald-400" },
  fuchsia: { border: "border-fuchsia-500/50 hover:border-fuchsia-400", bg: "bg-gradient-to-br from-[#0f172a]/90 to-[#701a75]/40", shadow: "shadow-[0_0_20px_rgba(217,70,239,0.2)] hover:shadow-[0_0_30px_rgba(217,70,239,0.5)]", iconBg: "bg-fuchsia-500/20 text-fuchsia-400", handle: "!bg-fuchsia-400" },
  amber: { border: "border-amber-500/50 hover:border-amber-400", bg: "bg-gradient-to-br from-[#0f172a]/90 to-[#78350f]/40", shadow: "shadow-[0_0_20px_rgba(245,158,11,0.2)] hover:shadow-[0_0_30px_rgba(245,158,11,0.5)]", iconBg: "bg-amber-500/20 text-amber-400", handle: "!bg-amber-400" },
  rose: { border: "border-rose-500/50 hover:border-rose-400", bg: "bg-gradient-to-br from-[#0f172a]/90 to-[#881337]/40", shadow: "shadow-[0_0_20px_rgba(244,63,94,0.2)] hover:shadow-[0_0_30px_rgba(244,63,94,0.5)]", iconBg: "bg-rose-500/20 text-rose-400", handle: "!bg-rose-400" },
  violet: { border: "border-violet-500/50 hover:border-violet-400", bg: "bg-gradient-to-br from-[#0f172a]/90 to-[#4c1d95]/40", shadow: "shadow-[0_0_20px_rgba(139,92,246,0.2)] hover:shadow-[0_0_30px_rgba(139,92,246,0.5)]", iconBg: "bg-violet-500/20 text-violet-400", handle: "!bg-violet-400" },
};

export default function ArchitectureNode({ id, data }: any) {
  const Icon = data?.icon && iconMap[data.icon] ? iconMap[data.icon] : Box;
  
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(data?.label || "Architecture Node");
  const { setNodes } = useReactFlow();

  const handleBlur = () => {
    setIsEditing(false);
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === id) {
          n.data = { ...n.data, label };
        }
        return n;
      })
    );
  };

  const theme = data?.color && themes[data.color] ? themes[data.color] : themes.violet;

  return (
    <div
      onDoubleClick={() => setIsEditing(true)}
      className={`
      min-w-[240px]
      min-h-[80px]
      ${theme.bg}
      backdrop-blur-xl
      border ${theme.border}
      rounded-2xl
      flex items-center gap-4 px-5 py-2
      text-white
      font-semibold
      ${theme.shadow}
      hover:scale-[1.02]
      transition-all duration-300
      cursor-pointer
      `}
    >
      <Handle type="target" position={Position.Top} className={`${theme.handle} !w-3 !h-3 !border-2 !border-gray-900 !-mt-1.5`} />
      <Handle type="source" position={Position.Bottom} className={`${theme.handle} !w-3 !h-3 !border-2 !border-gray-900 !-mb-1.5`} />
      <Handle type="source" position={Position.Right} className={`${theme.handle} !w-3 !h-3 !border-2 !border-gray-900 !-mr-1.5`} />
      <Handle type="target" position={Position.Left} className={`${theme.handle} !w-3 !h-3 !border-2 !border-gray-900 !-ml-1.5`} />

      <div className={`w-14 h-14 rounded-xl ${theme.iconBg} flex items-center justify-center shrink-0 shadow-inner border border-white/5`}>
        <Icon size={26} />
      </div>

      <div className="flex flex-col w-full">
        {isEditing ? (
          <input
            autoFocus
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={(e) => { if (e.key === "Enter") handleBlur(); }}
            className="bg-transparent border-b border-violet-400 outline-none text-left w-full min-w-[100px] text-white text-sm font-bold"
          />
        ) : (
          <div className="flex flex-col">
            <span className="text-sm font-bold text-slate-200">{label}</span>
            {data?.description && (
              <span className="text-xs text-slate-400 font-normal mt-0.5 leading-tight">{data.description}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
