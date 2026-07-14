import { Handle, Position } from "reactflow";

const SIDE_OFFSETS = ["8%", "30%", "50%", "70%", "92%"] as const;

interface PerimeterHandlesProps {
  handleClass?: string;
  style?: React.CSSProperties;
}

function offsetStyle(position: Position, offset: string): React.CSSProperties {
  switch (position) {
    case Position.Top:
      return { left: offset, top: 0 };
    case Position.Bottom:
      return { left: offset, top: "100%" };
    case Position.Left:
      return { top: offset, left: 0 };
    case Position.Right:
      return { top: offset, left: "100%" };
    default:
      return {};
  }
}

/**
 * Many handles around the node perimeter so edges can attach from almost anywhere.
 */
export default function PerimeterHandles({ handleClass = "", style }: PerimeterHandlesProps) {
  const positions = [Position.Top, Position.Bottom, Position.Left, Position.Right];
  const baseClass = `!w-3 !h-3 !border-2 ${handleClass}`.trim();

  return (
    <>
      {positions.map((position) =>
        SIDE_OFFSETS.map((offset, index) => {
          const posStyle = { ...offsetStyle(position, offset), ...style };
          const idBase = `${position}-${index}`;
          return (
            <span key={idBase} className="contents">
              <Handle
                type="target"
                position={position}
                id={`${idBase}-target`}
                className={`${baseClass} !z-20`}
                style={posStyle}
                isConnectableEnd
              />
              <Handle
                type="source"
                position={position}
                id={`${idBase}-source`}
                className={`${baseClass} !z-30`}
                style={posStyle}
                isConnectableStart
                isConnectableEnd
              />
            </span>
          );
        })
      )}
    </>
  );
}
