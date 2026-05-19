import { useState } from "react";
import { Handle, Position, useReactFlow } from "reactflow";

export default function DiamondNode({ id, data }: any) {
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(data?.label || "Decision");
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
      className="relative flex items-center justify-center w-[160px] h-[160px] group hover:scale-[1.02] transition-all cursor-pointer"
    >
      <div className="absolute inset-0 rotate-45 bg-gradient-to-br from-[#1e293b] to-[#0f172a] border-2 border-fuchsia-500 rounded-2xl shadow-[0_0_20px_rgba(217,70,239,0.3)] group-hover:shadow-[0_0_30px_rgba(217,70,239,0.6)] group-hover:border-fuchsia-400 transition-all z-0" />
      
      <div className="relative z-10 text-white font-bold text-center text-base px-2 break-words w-full">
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
          <div className="flex flex-col items-center justify-center -rotate-0 max-w-[100px] mx-auto">
            <span>{label}</span>
            {data?.description && (
              <span className="text-[10px] text-fuchsia-200/70 font-normal mt-0.5 leading-tight break-words text-center">{data.description}</span>
            )}
          </div>
        )}
      </div>

      <Handle type="target" position={Position.Top} className="!bg-fuchsia-400 !w-3.5 !h-3.5 !-mt-2.5 z-20 !border-2 !border-gray-900" />
      <Handle type="source" position={Position.Bottom} className="!bg-fuchsia-400 !w-3.5 !h-3.5 !-mb-2.5 z-20 !border-2 !border-gray-900" />
      <Handle type="source" position={Position.Right} className="!bg-fuchsia-400 !w-3.5 !h-3.5 !-mr-2.5 z-20 !border-2 !border-gray-900" />
      <Handle type="target" position={Position.Left} className="!bg-fuchsia-400 !w-3.5 !h-3.5 !-ml-2.5 z-20 !border-2 !border-gray-900" />
    </div>
  );
}