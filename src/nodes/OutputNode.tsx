import { Handle, Position } from "reactflow";

export default function OutputNode({ data }: any) {
  return (
    <div
      className="
      min-w-[240px]
      rounded-2xl
      border border-green-500/30
      bg-green-500/10
      backdrop-blur-xl
      text-white
      px-5 py-4
      shadow-2xl
    "
    >
      <Handle
        type="target"
        position={Position.Top}
      />

      <div className="text-xs text-green-300 mb-2">
        Output Node
      </div>

      <div className="text-lg font-bold">
        {data.label}
      </div>
    </div>
  );
}