import { useState } from "react";
import { Handle, Position, useReactFlow } from "reactflow";

const themeBorders: any = {
  blue: "border-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.3)] hover:shadow-[0_0_30px_rgba(59,130,246,0.6)] hover:border-blue-400",
  fuchsia: "border-fuchsia-500 shadow-[0_0_20px_rgba(217,70,239,0.3)] hover:shadow-[0_0_30px_rgba(217,70,239,0.6)] hover:border-fuchsia-400",
  emerald: "border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_30px_rgba(16,185,129,0.6)] hover:border-emerald-400",
  amber: "border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.3)] hover:shadow-[0_0_30px_rgba(245,158,11,0.6)] hover:border-amber-400",
  rose: "border-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.3)] hover:shadow-[0_0_30px_rgba(244,63,94,0.6)] hover:border-rose-400",
  violet: "border-violet-500 shadow-[0_0_20px_rgba(139,92,246,0.3)] hover:shadow-[0_0_30px_rgba(139,92,246,0.6)] hover:border-violet-400",
};

const handleBgs: any = {
  blue: "!bg-blue-400",
  fuchsia: "!bg-fuchsia-400",
  emerald: "!bg-emerald-400",
  amber: "!bg-amber-400",
  rose: "!bg-rose-400",
  violet: "!bg-violet-400",
};

export default function RectangleNode({ id, data }: any) {
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(data?.label || "Process");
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

  const themeClass = data?.color && themeBorders[data.color] ? themeBorders[data.color] : themeBorders.blue;
  const handleClass = data?.color && handleBgs[data.color] ? handleBgs[data.color] : handleBgs.blue;

  return (
    <div
      onDoubleClick={() => setIsEditing(true)}
      className={`relative min-w-[200px] min-h-[80px] bg-gradient-to-br from-[#1e293b] to-[#0f172a] border-2 rounded-2xl flex items-center justify-center text-white text-base font-bold px-6 py-4 transition-all group break-words text-center cursor-pointer ${themeClass}`}
    >
      <Handle type="target" position={Position.Top} className={`${handleClass} !w-3.5 !h-3.5 !-mt-1.5 !border-2 !border-gray-900`} />
      <Handle type="source" position={Position.Bottom} className={`${handleClass} !w-3.5 !h-3.5 !-mb-1.5 !border-2 !border-gray-900`} />
      <Handle type="source" position={Position.Right} className={`${handleClass} !w-3.5 !h-3.5 !-mr-1.5 !border-2 !border-gray-900`} />
      <Handle type="target" position={Position.Left} className={`${handleClass} !w-3.5 !h-3.5 !-ml-1.5 !border-2 !border-gray-900`} />

      {isEditing ? (
        <input
          autoFocus
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={(e) => { if (e.key === "Enter") handleBlur(); }}
          className="bg-transparent border-b border-blue-400 outline-none text-center w-full min-w-[80px] text-white"
        />
      ) : (
        <div className="flex flex-col items-center justify-center">
          <span>{label}</span>
          {data?.description && (
            <span className="text-xs text-slate-400 font-normal mt-1 leading-tight max-w-[160px] break-words">{data.description}</span>
          )}
        </div>
      )}
    </div>
  );
}