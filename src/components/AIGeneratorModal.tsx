import { useState, useEffect } from "react";
import { Upload, X, History, Trash2, FileText } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (prompt: string, mode: "new" | "modify") => void;
}

export default function AIGeneratorModal({ isOpen, onClose, onGenerate }: Props) {
  const [prompt, setPrompt] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [attachedFile, setAttachedFile] = useState<{name: string, content: string} | null>(null);
  const [generationMode, setGenerationMode] = useState<"new" | "modify">("new");

  // Load history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("flowmind_ai_history");
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {}
    } else {
      setHistory(["create an AWS architecture", "ecommerce checkout flow"]);
    }
  }, []);

  // Save history to localStorage whenever it changes
  useEffect(() => {
    if (history.length > 0) {
      localStorage.setItem("flowmind_ai_history", JSON.stringify(history));
    }
  }, [history]);

  const handleGenerate = () => {
    if (!prompt.trim() && !attachedFile) return;

    let finalPrompt = prompt;
    if (attachedFile) {
      finalPrompt += `\n\nContext from file '${attachedFile.name}':\n${attachedFile.content}`;
    }

    if (prompt.trim() && !history.includes(prompt.trim())) {
      setHistory((prev) => [prompt.trim(), ...prev].slice(0, 15)); // Keep last 15
    }

    onGenerate(finalPrompt, generationMode);
    setPrompt("");
    setAttachedFile(null);
  };

  const deleteHistory = (index: number) => {
    const updated = [...history];
    updated.splice(index, 1);
    setHistory(updated);
  };

  const useHistory = (text: string) => {
    setPrompt(text);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setAttachedFile({ name: file.name, content: content.substring(0, 2000) }); // Limit to 2000 chars
    };
    reader.readAsText(file);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-10">
      {/* BACKDROP */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* MODAL */}
      <div className="relative z-50 w-[560px] bg-[#071126] border border-[#1e293b] rounded-3xl shadow-[0_0_40px_rgba(0,0,0,0.8)] overflow-hidden">
        {/* TOP */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1e293b]">
          <div className="flex items-center gap-2">
            <History size={20} className="text-violet-400" />
            <h2 className="text-white font-semibold text-lg">AI Generator</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X size={22} />
          </button>
        </div>

        {/* HISTORY CAROUSEL */}
        <div className="flex gap-2 overflow-x-auto px-4 py-3 border-b border-[#1e293b] custom-scrollbar">
          {history.length === 0 && <span className="text-xs text-slate-500">No history yet...</span>}
          {history.map((item, index) => (
            <div
              key={index}
              className="min-w-fit px-4 py-2 bg-[#162338] hover:bg-[#1d2d46] rounded-xl text-sm text-white flex items-center gap-2 transition"
            >
              <button onClick={() => useHistory(item)} className="truncate max-w-[120px] text-left">
                {item}
              </button>
              <Trash2
                size={14}
                className="text-red-400/50 hover:text-red-400 cursor-pointer transition"
                onClick={() => deleteHistory(index)}
              />
            </div>
          ))}
        </div>

        {/* CONTENT */}
        <div className="p-5">
          <h1 className="text-2xl font-bold text-white mb-4">
            AI Visual Intelligence
          </h1>

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe your architecture or workflow..."
            className="w-full h-28 bg-[#0a0f1c] border border-violet-500/20 focus:border-violet-500/50 rounded-2xl p-4 text-white text-base outline-none resize-none transition"
          />

          {/* FILE UPLOAD */}
          <div className="mt-4 flex items-center gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#0a0f1c] border border-violet-500/20 text-violet-300 cursor-pointer hover:bg-violet-900/20 hover:border-violet-500/50 transition">
              <Upload size={18} />
              <span className="text-sm font-medium">Upload Context</span>
              <input type="file" accept=".txt,.json,.csv,.md" className="hidden" onChange={handleFileUpload} />
            </label>
            
            {attachedFile && (
              <div className="flex items-center gap-2 px-3 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-sm">
                <FileText size={16} />
                <span className="truncate max-w-[150px]">{attachedFile.name}</span>
                <button onClick={() => setAttachedFile(null)} className="ml-1 hover:text-emerald-300"><X size={14} /></button>
              </div>
            )}
          </div>

          {/* GENERATION MODE */}
          <div className="mt-5 flex gap-4 p-1 bg-[#0a0f1c] rounded-xl border border-[#1e293b]">
            <button
              onClick={() => setGenerationMode("new")}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${generationMode === "new" ? "bg-violet-600 text-white shadow-md" : "text-slate-400 hover:text-white"}`}
            >
              Create New Diagram
            </button>
            <button
              onClick={() => setGenerationMode("modify")}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${generationMode === "modify" ? "bg-violet-600 text-white shadow-md" : "text-slate-400 hover:text-white"}`}
            >
              Modify Current Canvas
            </button>
          </div>

          {/* GENERATE BUTTON */}
          <button
            onClick={handleGenerate}
            disabled={!prompt.trim() && !attachedFile}
            className="w-full mt-6 py-4 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white text-lg font-bold hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100 transition-all shadow-[0_0_20px_rgba(124,58,237,0.3)]"
          >
            {generationMode === "new" ? "Generate AI Diagram" : "Apply Global Modifications"}
          </button>
        </div>
      </div>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { height: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 4px; }
        .custom-scrollbar:hover::-webkit-scrollbar-thumb { background: #52525b; }
      `}</style>
    </div>
  );
}