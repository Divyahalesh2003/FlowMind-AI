import { Handle, Position } from "reactflow";
import { useState } from "react";

export default function ConditionNode({
  id,
  data,
}: any) {
  const [editing, setEditing] =
    useState(false);

  const [value, setValue] = useState(
    data.label
  );

  const selected = data.selected;
  const running = data.running;

  const saveLabel = () => {
    data.onChange(id, value);
    setEditing(false);
  };

  return (
    <div
      onDoubleClick={() =>
        setEditing(true)
      }
      className={`
        min-w-[260px]
        rounded-3xl
        px-8 py-6
        shadow-none
        transition-all
        duration-500

        ${
          running
            ? "bg-zinc-900 border-4 border-white scale-105"
            : selected
            ? "bg-black border-4 border-white"
            : "bg-black border border-white/20"
        }
      `}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-white !w-3 !h-3 !border-2 !border-black !rounded-full"
      />

      <div className="text-slate-400 text-sm mb-3 uppercase tracking-wider font-semibold">
        Condition Node
      </div>

      {editing ? (
        <input
          autoFocus
          value={value}
          onChange={(e) =>
            setValue(e.target.value)
          }
          onBlur={saveLabel}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              saveLabel();
            }
          }}
          className="
            bg-transparent
            outline-none
            text-white
            text-5xl
            font-bold
            w-full
          "
        />
      ) : (
        <div className="text-white text-5xl font-bold">
          {data.label}
        </div>
      )}

      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-white !w-3 !h-3 !border-2 !border-black !rounded-full"
      />
    </div>
  );
}