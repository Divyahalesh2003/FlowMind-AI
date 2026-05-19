import { AlertCircle, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  type?: "info" | "error";
}

export default function AlertModal({ isOpen, onClose, title, message, type = "info" }: AlertModalProps) {
  if (!isOpen) return null;

  const isError = type === "error";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      >
        <motion.div
          initial={{ scale: 0.95, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, y: 20 }}
          className="relative w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-zinc-800 bg-zinc-900/50">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isError ? "bg-red-500/10 text-red-500" : "bg-violet-500/10 text-violet-400"}`}>
                <AlertCircle size={20} />
              </div>
              <h2 className="text-lg font-bold text-white">{title}</h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-zinc-800 text-slate-400 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 bg-[#0a0a0f]">
            <p className="text-slate-300">{message}</p>
          </div>

          {/* Actions */}
          <div className="p-5 border-t border-zinc-800 flex justify-end gap-3 bg-zinc-900/50">
            <button
              onClick={onClose}
              className={`px-6 py-2.5 rounded-xl text-sm font-semibold text-white transition-all ${isError ? "bg-red-500 hover:bg-red-600 shadow-[0_0_15px_rgba(239,68,68,0.3)]" : "bg-violet-600 hover:bg-violet-500 shadow-[0_0_15px_rgba(124,58,237,0.3)]"}`}
            >
              OK
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
