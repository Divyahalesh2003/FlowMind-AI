import { useEffect, useState } from "react";
import { UserRound, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface Props {
  isOpen: boolean;
  currentUser: string;
  onClose: () => void;
  onSave: (userName: string) => void;
}

export default function UserWorkspaceModal({ isOpen, currentUser, onClose, onSave }: Props) {
  const [userName, setUserName] = useState(currentUser);

  useEffect(() => {
    if (isOpen) setUserName(currentUser);
  }, [isOpen, currentUser]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = userName.trim();
    if (!trimmed) return;
    onSave(trimmed);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[220] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4"
        >
          <motion.form
            initial={{ scale: 0.95, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 20 }}
            onSubmit={handleSubmit}
            className="relative w-full max-w-md bg-white border border-slate-200 rounded-3xl shadow-xl flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-600">
                  <UserRound size={20} />
                </div>
                <h2 className="text-lg font-bold text-slate-800">User Workspace</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-slate-50 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 bg-white space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500">
                Workspace user
              </label>
              <input
                value={userName}
                onChange={(event) => setUserName(event.target.value)}
                autoFocus
                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-800 outline-none focus:border-violet-400 focus:bg-white transition-colors"
                placeholder="Enter user name"
              />
              <p className="text-xs text-slate-500">
                Sheets and canvas data are saved separately for each user.
              </p>
            </div>

            <div className="p-5 border-t border-slate-100 flex justify-end gap-3 bg-white">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-50 border border-slate-200 bg-white transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-slate-800 hover:bg-slate-900 border border-transparent shadow-sm transition-all"
              >
                Switch
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
