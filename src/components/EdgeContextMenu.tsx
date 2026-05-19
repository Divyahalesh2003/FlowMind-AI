interface Props {
  x: number;
  y: number;
  onAddNode: () => void;
  onDelete: () => void;
}

export default function EdgeContextMenu({
  x,
  y,
  onAddNode,
  onDelete,
}: Props) {
  return (
    <div
      style={{
        left: x,
        top: y,
      }}
      className="
      fixed
      z-[999]
      bg-zinc-900
      border border-zinc-700
      rounded-xl
      shadow-2xl
      p-2
      flex flex-col
      gap-2
      min-w-[180px]
    "
    >
      <button
        onClick={onAddNode}
        className="
        px-4 py-2
        rounded-lg
        bg-violet-600
        hover:bg-violet-500
        text-white
        text-left
      "
      >
        + Add Node
      </button>

      <button
        onClick={onDelete}
        className="
        px-4 py-2
        rounded-lg
        bg-red-600
        hover:bg-red-500
        text-white
        text-left
      "
      >
        Delete Connection
      </button>
    </div>
  );
}