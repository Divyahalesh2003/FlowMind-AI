import { useState } from "react";
import { Handle, Position, useReactFlow } from "reactflow";

export default function PentagonNode({ id, data }: any) {
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(data?.label || "Pentagon");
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

  return (
    <div
      onDoubleClick={() => setIsEditing(true)}
      className="relative flex items-center justify-center w-[140px] h-[140px] group hover:scale-[1.02] transition-all cursor-pointer pt-6"
    >
      {/* Border Layer (Slightly larger) */}
      <div 
        className="absolute inset-0 bg-fuchsia-500/80 shadow-[0_0_20px_rgba(217,70,239,0.3)] group-hover:bg-fuchsia-400 group-hover:shadow-[0_0_30px_rgba(217,70,239,0.6)] transition-all z-0" 
        style={{ clipPath: "polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)" }} 
      />
      {/* Inner Background Layer */}
      <div 
        className="absolute inset-[2px] bg-gradient-to-br from-[#1e293b] to-[#0f172a] z-0 transition-all" 
        style={{ clipPath: "polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)" }} 
      />
      
      <div className="relative z-10 text-white font-bold text-center text-sm px-4 break-words w-full flex flex-col items-center">
        {isEditing ? (
          <input
            autoFocus
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={(e) => { if (e.key === "Enter") handleBlur(); }}
            className="bg-transparent border-b border-fuchsia-400 outline-none text-center w-full min-w-[60px] text-white"
          />
        ) : (
          <>
            <span>{label}</span>
            {data?.description && (
              <span className="text-[10px] text-fuchsia-200/70 font-normal mt-0.5 leading-tight break-words text-center">{data.description}</span>
            )}
          </>
        )}
      </div>

      <Handle type="target" position={Position.Top} className="!bg-fuchsia-400 !w-3 !h-3 !-mt-1 z-20 !border-2 !border-gray-900" />
      <Handle type="source" position={Position.Bottom} className="!bg-fuchsia-400 !w-3 !h-3 !-mb-1 z-20 !border-2 !border-gray-900" />
      <Handle type="source" position={Position.Right} className="!bg-fuchsia-400 !w-3 !h-3 !-mr-2 z-20 !border-2 !border-gray-900" />
      <Handle type="target" position={Position.Left} className="!bg-fuchsia-400 !w-3 !h-3 !-ml-2 z-20 !border-2 !border-gray-900" />
    </div>
  );
}
