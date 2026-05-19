import { useState } from "react";
import { Handle, Position, useReactFlow } from "reactflow";

export default function HexagonNode({ id, data }: any) {
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(data?.label || "Hexagon");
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
      className="relative flex items-center justify-center w-[180px] h-[100px] group hover:scale-[1.02] transition-all cursor-pointer"
    >
      {/* Border Layer (Slightly larger) */}
      <div 
        className="absolute inset-0 bg-blue-500/80 shadow-[0_0_20px_rgba(59,130,246,0.3)] group-hover:bg-blue-400 group-hover:shadow-[0_0_30px_rgba(59,130,246,0.6)] transition-all z-0" 
        style={{ clipPath: "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)" }} 
      />
      {/* Inner Background Layer */}
      <div 
        className="absolute inset-[2px] bg-gradient-to-br from-[#1e293b] to-[#0f172a] z-0 transition-all" 
        style={{ clipPath: "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)" }} 
      />
      
      <div className="relative z-10 text-white font-bold text-center text-sm px-6 break-words w-full flex flex-col items-center">
        {isEditing ? (
          <input
            autoFocus
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={(e) => { if (e.key === "Enter") handleBlur(); }}
            className="bg-transparent border-b border-blue-400 outline-none text-center w-full min-w-[60px] text-white"
          />
        ) : (
          <>
            <span>{label}</span>
            {data?.description && (
              <span className="text-[10px] text-blue-200/70 font-normal mt-0.5 leading-tight break-words text-center">{data.description}</span>
            )}
          </>
        )}
      </div>

      <Handle type="target" position={Position.Top} className="!bg-blue-400 !w-3 !h-3 !-mt-1 z-20 !border-2 !border-gray-900" />
      <Handle type="source" position={Position.Bottom} className="!bg-blue-400 !w-3 !h-3 !-mb-1 z-20 !border-2 !border-gray-900" />
      <Handle type="source" position={Position.Right} className="!bg-blue-400 !w-3 !h-3 !-mr-1 z-20 !border-2 !border-gray-900" />
      <Handle type="target" position={Position.Left} className="!bg-blue-400 !w-3 !h-3 !-ml-1 z-20 !border-2 !border-gray-900" />
    </div>
  );
}
