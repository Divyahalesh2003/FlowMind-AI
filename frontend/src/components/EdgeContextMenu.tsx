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
      bg-black
      border border-white/10
      rounded-lg
      shadow-none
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
        bg-black
        hover:bg-white hover:text-black
        border border-white/10
        hover:border-transparent
        text-white
        text-left
        transition-all
        text-sm
        font-medium
      "
      >
        + Add Node
      </button>

      <button
        onClick={onDelete}
        className="
        px-4 py-2
        rounded-lg
        bg-black
        hover:bg-red-600 hover:text-white
        border border-white/10
        hover:border-transparent
        text-red-400
        text-left
        transition-all
        text-sm
        font-medium
      "
      >
        Delete Connection
      </button>
    </div>
  );
}