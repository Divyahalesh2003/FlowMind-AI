import { memo } from "react";
import PerimeterHandles from "./PerimeterHandles";

const colorStyles: Record<string, string> = {
  blue: "text-[#0369a1]",
  fuchsia: "text-[#86198f]",
  emerald: "text-[#065f46]",
  amber: "text-[#78350f]",
  rose: "text-[#9f1239]",
  violet: "text-[#6b21a8]",
};

const handleBgs: Record<string, string> = {
  blue: "!bg-white !border-[#0ea5e9]",
  fuchsia: "!bg-white !border-[#d946ef]",
  emerald: "!bg-white !border-[#10b981]",
  amber: "!bg-white !border-[#f59e0b]",
  rose: "!bg-white !border-[#f43f5e]",
  violet: "!bg-white !border-[#8b5cf6]",
};

export default memo(function TextNode({ data }: any) {
  const isTitle = Boolean(data?.isTitle);
  const titleWidth = Number(data?.titleWidth || 1000);

  return (
    <div
      className={`relative text-center select-none ${isTitle ? "whitespace-nowrap" : "break-words"}`}
      style={isTitle ? { width: titleWidth } : undefined}
    >
      {!isTitle && (
        <PerimeterHandles
          handleClass={`!border ${
            data?.color && handleBgs[data.color] ? handleBgs[data.color] : handleBgs.violet
          }`}
        />
      )}

      {isTitle ? (
        <div className="flex w-full justify-center">
          <h1
            className="m-0 w-full px-0 py-0 text-center text-[48px] font-extrabold tracking-tight text-slate-950 dark:text-white"
            style={{ background: "transparent", border: 0, boxShadow: "none", whiteSpace: "nowrap" }}
          >
            {data?.label || "Text"}
          </h1>
        </div>
      ) : (
        <div
          className={`px-6 py-2 cursor-pointer text-lg ${
            data?.color && colorStyles[data.color] ? colorStyles[data.color] : colorStyles.violet
          }`}
        >
          {data?.label || "Text"}
        </div>
      )}

      {!isTitle && data?.description && (
        <div className="text-xs text-slate-500 font-normal mt-1 max-w-[150px] break-words">{data.description}</div>
      )}
    </div>
  );
});
