import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface ExplainModalProps {
  isOpen: boolean;
  onClose: () => void;
  explanation: string;
}

export default function ExplainModal({ isOpen, onClose, explanation }: ExplainModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      >
        <motion.div
          initial={{ scale: 0.95, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, y: 20 }}
          className="relative w-full max-w-3xl max-h-[85vh] bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-zinc-800 bg-zinc-900/50">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                🧠 Architecture Analysis
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                AI-generated documentation of your current canvas.
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-zinc-800 text-slate-400 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto custom-scrollbar bg-[#0a0a0f]">
            <div className="prose prose-invert prose-violet max-w-none">
              {explanation ? (
                <div 
                  className="text-slate-300 leading-relaxed whitespace-pre-wrap"
                  style={{ fontFamily: 'system-ui, sans-serif' }}
                >
                  {explanation}
                </div>
              ) : (
                <div className="text-slate-500 text-center py-10">No explanation available.</div>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
