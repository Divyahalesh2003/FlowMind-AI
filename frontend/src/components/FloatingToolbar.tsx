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
      bg-black
      border border-white/10
      rounded-lg
      p-2
      flex flex-col gap-2
      shadow-none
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
      w-11 h-11
      rounded-lg
      bg-black
      border border-white/10
      hover:bg-white hover:text-black hover:border-white
      text-white/80
      transition-all
      flex items-center justify-center
    "
    >
      {icon}
    </button>
  );
}