import {
  StickyNote,
  Sparkles,
  SquarePlus,
  Image,
  GitBranch,
} from "lucide-react";

interface Props {
  addNode: () => void;
  addCondition: () => void;
}

export default function FloatingToolbar({
  addNode,
  addCondition,
}: Props) {
  return (
    <div
      className="
      absolute left-6 top-1/2 -translate-y-1/2
      z-50
      bg-zinc-900/80
      backdrop-blur-xl
      border border-zinc-800
      rounded-2xl
      p-3
      flex flex-col gap-3
      shadow-2xl
    "
    >
      <ToolbarButton
        icon={<SquarePlus size={18} />}
        onClick={addNode}
      />

      <ToolbarButton
        icon={<GitBranch size={18} />}
        onClick={addCondition}
      />

      <ToolbarButton
        icon={<StickyNote size={18} />}
      />

      <ToolbarButton
        icon={<Sparkles size={18} />}
      />

      <ToolbarButton
        icon={<Image size={18} />}
      />
    </div>
  );
}

function ToolbarButton({
  icon,
  onClick,
}: {
  icon: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="
      w-12 h-12
      rounded-xl
      bg-zinc-800
      hover:bg-violet-600
      transition-all
      flex items-center justify-center
      text-white
    "
    >
      {icon}
    </button>
  );
}