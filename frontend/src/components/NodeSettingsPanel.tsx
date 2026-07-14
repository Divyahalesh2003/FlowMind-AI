interface Props {
  node: any;
  updateNode: (
    id: string,
    field: string,
    value: string
  ) => void;
}

export default function NodeSettingsPanel({
  node,
  updateNode,
}: Props) {
  if (!node) return null;

  return (
    <div
      className="
      absolute
      right-0
      top-0
      h-full
      w-[340px]
      bg-black
      border-l
      border-white/10
      z-50
      p-6
      overflow-y-auto
    "
    >
      <h2 className="text-white text-xl font-bold mb-6 tracking-wide">
        Node Settings
      </h2>

      {/* TITLE */}
      <div className="mb-5">
        <label className="text-white/60 text-xs font-semibold uppercase tracking-wider">
          Node Title
        </label>

        <input
          value={node.data.label}
          onChange={(e) =>
            updateNode(
              node.id,
              "label",
              e.target.value
            )
          }
          className="
          mt-2
          w-full
          bg-black
          border border-white/10
          focus:border-white
          rounded-lg
          px-4 py-3
          text-sm
          text-white
          outline-none
          transition-all
        "
        />
      </div>

      {/* PROMPT */}
      <div className="mb-5">
        <label className="text-white/60 text-xs font-semibold uppercase tracking-wider">
          Prompt
        </label>

        <textarea
          value={node.data.prompt || ""}
          onChange={(e) =>
            updateNode(
              node.id,
              "prompt",
              e.target.value
            )
          }
          rows={6}
          className="
          mt-2
          w-full
          bg-black
          border border-white/10
          focus:border-white
          rounded-lg
          px-4 py-3
          text-sm
          text-white
          outline-none
          transition-all
        "
        />
      </div>

      {/* MODEL */}
      <div className="mb-5">
        <label className="text-white/60 text-xs font-semibold uppercase tracking-wider">
          AI Model
        </label>

        <select
          value={node.data.model || "gpt-4"}
          onChange={(e) =>
            updateNode(
              node.id,
              "model",
              e.target.value
            )
          }
          className="
          mt-2
          w-full
          bg-black
          border border-white/10
          focus:border-white
          rounded-lg
          px-4 py-3
          text-sm
          text-white
          outline-none
          transition-all
        "
        >
          <option value="gpt-4">
            GPT-4
          </option>

          <option value="gemini-pro">
            Gemini Pro
          </option>

          <option value="claude">
            Claude
          </option>
        </select>
      </div>

      {/* TEMPERATURE */}
      <div className="mb-5">
        <label className="text-white/60 text-xs font-semibold uppercase tracking-wider">
          Temperature
        </label>

        <input
          type="number"
          step="0.1"
          value={node.data.temperature || 0.7}
          onChange={(e) =>
            updateNode(
              node.id,
              "temperature",
              e.target.value
            )
          }
          className="
          mt-2
          w-full
          bg-black
          border border-white/10
          focus:border-white
          rounded-lg
          px-4 py-3
          text-sm
          text-white
          outline-none
          transition-all
        "
        />
      </div>
    </div>
  );
}