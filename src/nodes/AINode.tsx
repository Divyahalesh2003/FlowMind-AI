import { Handle, Position } from "reactflow";
import { useState } from "react";

export default function AINode({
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
        shadow-2xl
        transition-all
        duration-500

        ${
          running
            ? "bg-violet-500/30 border-4 border-violet-300 scale-105 shadow-[0_0_60px_#8b5cf6]"
            : selected
            ? "bg-[#120022] border-4 border-violet-400 shadow-[0_0_40px_#7c3aed]"
            : "bg-[#120022] border border-violet-700"
        }
      `}
    >
      <Handle
        type="target"
        position={Position.Top}
      />

      <div className="text-violet-200 text-sm mb-3">
        AI Node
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
      />
    </div>
  );
}