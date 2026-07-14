import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
} from "reactflow";

interface Props {
  id: string;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  sourcePosition: any;
  targetPosition: any;
  data?: any;
}

export default function CustomEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: Props) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  return (
    <>
      <BaseEdge
        path={edgePath}
        style={{
          stroke: "#d4d4d8",
          strokeWidth: 3,
        }}
      />

      <EdgeLabelRenderer>
        <div
          onDoubleClick={(e) => {
            e.stopPropagation();

            data?.onEdgeDoubleClick?.({
              id,
              x: e.clientX,
              y: e.clientY,
            });
          }}
          className="
            absolute
            pointer-events-auto
            cursor-pointer
          "
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
          }}
        >
          <div
            className="
              px-3 py-1
              rounded-lg
              bg-zinc-900
              border border-zinc-700
              text-white
              text-sm
              shadow-xl
            "
          >
            {data?.label || "connect"}
          </div>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}