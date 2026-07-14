import { Handle, Position } from "reactflow";

export default function PromptNode({ data }: any) {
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
        className="!bg-white !w-3 !h-3 !border-2 !border-black !rounded-full"
      />
    </div>
  );
}