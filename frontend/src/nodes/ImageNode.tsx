import { useRef } from "react";
import PerimeterHandles from "./PerimeterHandles";
import { Image, Upload, RefreshCw } from "lucide-react";

export default function ImageNode({ id, data, selected }: any) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const imageUrl = data?.imageUrl || data?.image || "";
  const fallbackImageUrl = data?.fallbackImageUrl || "";

  // Handle local file upload (convert to Base64)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      // In React Flow, we update the node data through custom events or direct store methods.
      // Since CanvasPage has node update routines, we can dispatch a custom DOM event 
      // or directly use a global callback. To keep it clean and robust, we dispatch a custom event
      // that the CanvasPage listener will intercept!
      const customEvent = new CustomEvent("flowmind-update-node-data", {
        detail: { nodeId: id, data: { imageUrl: base64 } }
      });
      window.dispatchEvent(customEvent);
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    const customEvent = new CustomEvent("flowmind-update-node-data", {
      detail: { nodeId: id, data: { imageUrl: "" } }
    });
    window.dispatchEvent(customEvent);
  };

  return (
    <div
      className={`relative min-w-[280px] min-h-[180px] bg-white border-2 rounded-2xl flex flex-col items-center justify-center p-3 transition-all duration-300 group ${
        selected
          ? "border-violet-500 shadow-[0_0_0_3px_rgba(139,92,246,0.2)]"
          : "border-slate-200 hover:border-slate-350 shadow-sm"
      }`}
    >
      <PerimeterHandles handleClass="!bg-white !border-slate-400 !border-2" />

      {imageUrl ? (
        // Render Image Viewport
        <div className="relative w-full h-full min-h-[160px] flex items-center justify-center rounded-xl overflow-hidden bg-slate-50 select-none">
          <img
            src={imageUrl}
            alt={data?.label || "Related visual"}
            className="w-full h-full object-contain max-h-[220px] rounded-xl"
            onError={(e) => {
              const image = e.target as HTMLImageElement;
              image.onerror = null;
              if (fallbackImageUrl && image.src !== fallbackImageUrl) {
                image.src = fallbackImageUrl;
              }
            }}
          />
          
          {/* Change Image Hover Button */}
          <button
            onClick={handleClearImage}
            className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 hover:bg-black/85 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-md flex items-center gap-1 text-[10px] font-bold"
            title="Change image asset"
          >
            <RefreshCw size={12} />
            <span>Change</span>
          </button>

        </div>
      ) : (
        // Render local upload selection.
        <div className="w-full flex flex-col items-center justify-center py-4 px-2 text-center">
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center mb-2.5">
            <Image size={20} />
          </div>
          <span className="text-xs font-bold text-slate-700 block mb-0.5">Custom Image Asset</span>
          <span className="text-[10px] text-slate-450 block mb-4">Upload Local Image</span>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold transition-all shadow-sm"
          >
            <Upload size={13} />
            <span>Upload File</span>
          </button>

          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept="image/*"
            onChange={handleFileUpload}
          />
        </div>
      )}
    </div>
  );
}
