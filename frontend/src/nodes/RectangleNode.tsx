import PerimeterHandles from "./PerimeterHandles";
import NodeEditableText from "./NodeEditableText";

const themeBorders: any = {
  blue: "border-sky-200 bg-white text-sky-900 hover:border-sky-400 hover:bg-sky-50/50 shadow-[0_4px_16px_rgba(14,165,233,0.04)] hover:shadow-[0_4px_20px_rgba(14,165,233,0.08)]",
  fuchsia: "border-fuchsia-200 bg-white text-fuchsia-900 hover:border-fuchsia-400 hover:bg-fuchsia-50/50 shadow-[0_4px_16px_rgba(217,70,239,0.04)] hover:shadow-[0_4px_20px_rgba(217,70,239,0.08)]",
  emerald: "border-emerald-200 bg-white text-emerald-900 hover:border-emerald-400 hover:bg-emerald-50/50 shadow-[0_4px_16px_rgba(16,185,129,0.04)] hover:shadow-[0_4px_20px_rgba(16,185,129,0.08)]",
  amber: "border-amber-200 bg-white text-amber-900 hover:border-amber-400 hover:bg-amber-50/50 shadow-[0_4px_16px_rgba(245,158,11,0.04)] hover:shadow-[0_4px_20px_rgba(245,158,11,0.08)]",
  rose: "border-rose-200 bg-white text-rose-900 hover:border-rose-400 hover:bg-rose-50/50 shadow-[0_4px_16px_rgba(244,63,94,0.04)] hover:shadow-[0_4px_20px_rgba(244,63,94,0.08)]",
  violet: "border-violet-200 bg-white text-violet-900 hover:border-violet-400 hover:bg-violet-50/50 shadow-[0_4px_16px_rgba(139,92,246,0.04)] hover:shadow-[0_4px_20px_rgba(139,92,246,0.08)]",
};

const handleBgs: any = {
  blue: "!bg-white !border-sky-400",
  fuchsia: "!bg-white !border-fuchsia-400",
  emerald: "!bg-white !border-emerald-400",
  amber: "!bg-white !border-amber-400",
  rose: "!bg-white !border-rose-400",
  violet: "!bg-white !border-violet-400",
};

export default function RectangleNode({ id, data }: any) {
  const themeClass = data?.color && themeBorders[data.color] ? themeBorders[data.color] : themeBorders.violet;
  const handleClass = data?.color && handleBgs[data.color] ? handleBgs[data.color] : handleBgs.violet;

  return (
    <div
      className={`relative w-[250px] min-h-[92px] border-2 rounded-xl flex items-center justify-center text-sm font-bold px-6 py-4 transition-all duration-300 group break-words text-center cursor-pointer hover:scale-[1.02] ${themeClass} shadow-[0_10px_26px_rgba(15,23,42,0.08)]`}
    >
      <PerimeterHandles handleClass={handleClass} />

      <NodeEditableText
        nodeId={id}
        label={data?.label || "Process"}
        description={data?.description}
        labelClassName="tracking-wide text-current transition-colors text-[15px]"
        descriptionClassName="text-[11px] text-slate-600 font-medium mt-1.5 leading-normal max-w-[185px] break-words"
        fontFamily={data?.fontFamily}
        fontWeight={data?.fontWeight}
        fontStyle={data?.fontStyle}
      />
    </div>
  );
}
