import { useState } from "react";
import { Handle, Position, useReactFlow } from "reactflow";

export default function CircleNode({ id, data }: any) {
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(data?.label || "Node");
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
      className="relative flex items-center justify-center w-[120px] h-[120px] bg-[#0a0f1c] border border-emerald-500/40 rounded-full shadow-[0_0_15px_rgba(16,185,129,0.2)] hover:shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:border-emerald-500 hover:scale-[1.02] transition-all group p-4 break-words text-center cursor-pointer"
    >
      <Handle type="target" position={Position.Top} className="!bg-emerald-500 !w-3 !h-3 !-mt-0.5" />
      <Handle type="source" position={Position.Bottom} className="!bg-emerald-500 !w-3 !h-3 !-mb-0.5" />
      <Handle type="source" position={Position.Right} className="!bg-emerald-500 !w-3 !h-3 !-mr-0.5" />
      <Handle type="target" position={Position.Left} className="!bg-emerald-500 !w-3 !h-3 !-ml-0.5" />

      <span className="text-white font-semibold text-sm relative z-10 w-full">
        {isEditing ? (
          <input
            autoFocus
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={(e) => { if (e.key === "Enter") handleBlur(); }}
            className="bg-transparent border-b border-emerald-400 outline-none text-center w-full min-w-[60px] text-white"
          />
        ) : (
          <div className="flex flex-col items-center justify-center">
            <span>{label}</span>
            {data?.description && (
              <span className="text-[10px] text-emerald-200/70 font-normal mt-0.5 leading-tight break-words text-center">{data.description}</span>
            )}
          </div>
        )}
      </span>
    </div>
  );
}