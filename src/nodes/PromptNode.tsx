import { Handle, Position } from "reactflow";

export default function PromptNode({ data }: any) {
  return (
    <div
      className="
      min-w-[240px]
      rounded-2xl
      border border-blue-500/30
      bg-blue-500/10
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

      <div className="text-xs text-blue-300 mb-2">
        Prompt Node
      </div>

      <textarea
        defaultValue={data.label}
        className="
          bg-transparent
          outline-none
          w-full
          resize-none
          text-sm
        "
      />

      <Handle
        type="source"
        position={Position.Bottom}
      />
    </div>
  );
}