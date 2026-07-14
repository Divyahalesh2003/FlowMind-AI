import { Handle, Position } from "reactflow";

export default function CustomNode({ data }: any) {
  return (
    <div
      className="
      min-w-[220px]
      rounded-2xl
      border border-white/10
      bg-black
      shadow-none
      text-white
      px-5 py-4
    "
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-white !w-3 !h-3 !border-2 !border-black !rounded-full"
      />

      <div className="text-sm text-zinc-400 mb-1">
        AI Node
      </div>

      <input
        defaultValue={data.label}
        className="
          bg-transparent
          outline-none
          text-lg
          font-semibold
          text-white
          w-full
        "
      />

      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-white !w-3 !h-3 !border-2 !border-black !rounded-full"
      />
    </div>
  );
}