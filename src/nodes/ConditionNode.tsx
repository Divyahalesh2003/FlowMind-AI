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
        shadow-2xl
        transition-all
        duration-500

        ${
          running
            ? "bg-orange-500/30 border-4 border-orange-300 scale-105 shadow-[0_0_60px_#f97316]"
            : selected
            ? "bg-[#2a1200] border-4 border-orange-400 shadow-[0_0_40px_#f97316]"
            : "bg-[#2a1200] border border-orange-700"
        }
      `}
    >
      <Handle
        type="target"
        position={Position.Top}
      />

      <div className="text-orange-200 text-sm mb-3">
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
      />
    </div>
  );
}