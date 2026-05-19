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
      bg-zinc-950
      border-l
      border-zinc-800
      z-50
      p-6
      overflow-y-auto
    "
    >
      <h2 className="text-white text-2xl font-bold mb-6">
        Node Settings
      </h2>

      {/* TITLE */}
      <div className="mb-5">
        <label className="text-zinc-400 text-sm">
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
          bg-zinc-900
          border border-zinc-700
          rounded-xl
          px-4 py-3
          text-white
          outline-none
        "
        />
      </div>

      {/* PROMPT */}
      <div className="mb-5">
        <label className="text-zinc-400 text-sm">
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
          bg-zinc-900
          border border-zinc-700
          rounded-xl
          px-4 py-3
          text-white
          outline-none
        "
        />
      </div>

      {/* MODEL */}
      <div className="mb-5">
        <label className="text-zinc-400 text-sm">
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
          bg-zinc-900
          border border-zinc-700
          rounded-xl
          px-4 py-3
          text-white
          outline-none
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
        <label className="text-zinc-400 text-sm">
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
          bg-zinc-900
          border border-zinc-700
          rounded-xl
          px-4 py-3
          text-white
          outline-none
        "
        />
      </div>
    </div>
  );
}