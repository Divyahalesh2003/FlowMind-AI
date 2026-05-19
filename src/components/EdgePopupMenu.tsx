interface Props {
  x: number;
  y: number;
  onAddNode: () => void;
  onDelete: () => void;
  onRename: () => void;
}

export default function EdgePopupMenu({
  x,
  y,
  onAddNode,
  onDelete,
  onRename,
}: Props) {
  return (
    <div
      className="
        fixed
        z-50
        bg-zinc-900
        border border-zinc-700
        rounded-xl
        p-2
        flex flex-col
        gap-2
        shadow-2xl
      "
      style={{
        left: x,
        top: y,
      }}
    >
      <button
        onClick={onAddNode}
        className="
          px-4 py-2
          rounded-lg
          bg-violet-600
          text-white
          hover:bg-violet-500
        "
      >
        Add Node
      </button>

      <button
        onClick={onRename}
        className="
          px-4 py-2
          rounded-lg
          bg-zinc-800
          text-white
        "
      >
        Rename Label
      </button>

      <button
        onClick={onDelete}
        className="
          px-4 py-2
          rounded-lg
          bg-red-600
          text-white
        "
      >
        Delete Edge
      </button>
    </div>
  );
}