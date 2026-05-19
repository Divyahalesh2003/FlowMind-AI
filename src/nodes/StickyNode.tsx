import { useState } from "react";
import { Handle, Position, useReactFlow } from "reactflow";

export default function StickyNode({ id, data }: any) {
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(data?.label || "Sticky Note");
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
      className="relative w-[160px] h-[160px] bg-[#fef08a] border border-[#fde047] shadow-[2px_4px_12px_rgba(0,0,0,0.5)] flex flex-col p-4 cursor-pointer hover:scale-[1.02] transition-transform hover:-rotate-1"
      style={{ borderBottomRightRadius: "24px 8px" }}
    >
      {/* Visual fold at the bottom right */}
      <div className="absolute bottom-0 right-0 w-6 h-6 bg-[#fde047] rounded-tl-lg" style={{ clipPath: "polygon(100% 0, 0 100%, 100% 100%)" }} />

      <div className="relative z-10 text-zinc-800 font-medium text-sm flex-1 w-full h-full overflow-hidden break-words whitespace-pre-wrap flex flex-col items-start justify-start">
        {isEditing ? (
          <textarea
            autoFocus
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) handleBlur(); }}
            className="w-full h-full bg-transparent outline-none resize-none placeholder:text-zinc-500 font-sans"
            placeholder="Type note here..."
          />
        ) : (
          <>
            <span className="font-sans leading-snug">{label}</span>
            {data?.description && (
              <span className="text-[11px] text-zinc-600 font-normal mt-2 leading-tight break-words">{data.description}</span>
            )}
          </>
        )}
      </div>

      <Handle type="target" position={Position.Top} className="!bg-zinc-800 !w-3 !h-3 !-mt-1.5 z-20 !border-none" />
      <Handle type="source" position={Position.Bottom} className="!bg-zinc-800 !w-3 !h-3 !-mb-1.5 z-20 !border-none" />
      <Handle type="source" position={Position.Right} className="!bg-zinc-800 !w-3 !h-3 !-mr-1.5 z-20 !border-none" />
      <Handle type="target" position={Position.Left} className="!bg-zinc-800 !w-3 !h-3 !-ml-1.5 z-20 !border-none" />
    </div>
  );
}
