import { Handle, Position } from "reactflow";

export default function OutputNode({ data }: any) {
  return (
    <div
      className="
      min-w-[240px]
      rounded-2xl
      border border-white/10
      bg-black
      text-white
      px-5 py-4
      shadow-none
    "
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-white !w-3 !h-3 !border-2 !border-black !rounded-full"
      />

      <div className="text-xs text-slate-400 mb-2 uppercase tracking-wider font-semibold">
        Output Node
      </div>

      <div className="text-lg font-bold">
        {data.label}
      </div>
    </div>
  );
}