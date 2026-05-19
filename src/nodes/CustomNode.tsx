import { Handle, Position } from "reactflow";

export default function CustomNode({ data }: any) {
  return (
    <div
      className="
      min-w-[220px]
      rounded-2xl
      border border-zinc-700
      bg-zinc-900/90
      backdrop-blur-xl
      shadow-2xl
      text-white
      px-5 py-4
    "
    >
      <Handle
        type="target"
        position={Position.Top}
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
      />
    </div>
  );
}