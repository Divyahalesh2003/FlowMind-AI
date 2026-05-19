import { Sparkles, Save, Share2 } from "lucide-react";

interface Props {
  children: React.ReactNode;
}

export default function EditorLayout({ children }: Props) {
  return (
    <div className="w-screen h-screen bg-zinc-950 text-white overflow-hidden">
      
      {/* Top Navbar */}
      <div className="absolute top-0 left-0 right-0 h-16 z-50
      border-b border-zinc-800
      bg-zinc-900/70 backdrop-blur-xl
      flex items-center justify-between px-6">

        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-violet-600
          flex items-center justify-center font-bold">
            F
          </div>

          <div>
            <h1 className="font-semibold text-lg">
              FlowMind AI
            </h1>

            <p className="text-xs text-zinc-400">
              Infinite AI Workflow Canvas
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">

          <button className="px-4 py-2 rounded-xl
          bg-zinc-800 hover:bg-zinc-700
          transition flex items-center gap-2">

            <Save size={16} />
            Save
          </button>

          <button className="px-4 py-2 rounded-xl
          bg-violet-600 hover:bg-violet-500
          transition flex items-center gap-2">

            <Sparkles size={16} />
            AI Generate
          </button>

          <button className="px-4 py-2 rounded-xl
          bg-zinc-800 hover:bg-zinc-700
          transition flex items-center gap-2">

            <Share2 size={16} />
            Share
          </button>

        </div>
      </div>

      {/* Canvas */}
      <div className="pt-16 w-full h-full">
        {children}
      </div>
    </div>
  );
}