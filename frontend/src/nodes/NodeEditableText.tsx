interface NodeEditableTextProps {
  nodeId: string;
  label: string;
  description?: string;
  labelClassName?: string;
  descriptionClassName?: string;
  fontFamily?: string;
  fontStyle?: string;
  fontWeight?: number;
}

export function openNodeTextEditor(nodeId: string) {
  window.dispatchEvent(
    new CustomEvent("flowmind-edit-node-text", { detail: { nodeId } })
  );
}

export default function NodeEditableText({
  nodeId,
  label,
  description,
  labelClassName = "",
  descriptionClassName = "",
  fontFamily,
  fontStyle,
  fontWeight,
}: NodeEditableTextProps) {
  const textStyle: React.CSSProperties = {
    fontFamily,
    fontStyle,
    fontWeight,
  };

  return (
    <div className="flex flex-col items-center justify-center pointer-events-none select-none">
      <span
        className={`pointer-events-auto cursor-text ${labelClassName}`}
        style={textStyle}
        onDoubleClick={(e) => {
          e.stopPropagation();
          openNodeTextEditor(nodeId);
        }}
      >
        {label}
      </span>
      {description && (
        <span
          className={`pointer-events-auto cursor-text ${descriptionClassName}`}
          style={textStyle}
          onDoubleClick={(e) => {
            e.stopPropagation();
            openNodeTextEditor(nodeId);
          }}
        >
          {description}
        </span>
      )}
    </div>
  );
}
