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
        bg-black
        border border-white/10
        rounded-lg
        p-2
        flex flex-col
        gap-2
        shadow-none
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
          bg-black
          hover:bg-white hover:text-black
          border border-white/10
          hover:border-transparent
          text-white
          transition-all
          text-sm
          font-medium
        "
      >
        Add Node
      </button>

      <button
        onClick={onRename}
        className="
          px-4 py-2
          rounded-lg
          bg-black
          hover:bg-white hover:text-black
          border border-white/10
          hover:border-transparent
          text-white/80
          transition-all
          text-sm
          font-medium
        "
      >
        Rename Label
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
          transition-all
          text-sm
          font-medium
        "
      >
        Delete Edge
      </button>
    </div>
  );
}