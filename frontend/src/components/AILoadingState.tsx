import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

interface Props {
  isLoading: boolean;
  status?: string;
}

export function AILoadingOverlay({ isLoading, status }: Props) {
  const [progress, setProgress] = useState(1);
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    if (isLoading) {
      setShouldRender(true);
      setProgress(1);
    }
  }, [isLoading]);

  useEffect(() => {
    if (!shouldRender) return;

    if (!isLoading && progress >= 100) {
      const hideTimer = window.setTimeout(() => {
        setShouldRender(false);
        setProgress(1);
      }, 250);

      return () => window.clearTimeout(hideTimer);
    }

    if (isLoading && progress >= 95) return;

    const timer = window.setTimeout(() => {
      setProgress((prev) => {
        const maxProgress = isLoading ? 95 : 100;
        if (prev >= maxProgress) return prev;

        if (prev < 70) {
          return Math.min(70, maxProgress, prev + 5);
        }

        return Math.min(maxProgress, prev + 1);
      });
    }, progress < 70 ? 90 : 320);

    return () => window.clearTimeout(timer);
  }, [isLoading, progress, shouldRender]);

  if (!shouldRender) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center z-[200]"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-8 max-w-sm w-full mx-4"
      >
        <div className="flex flex-col items-center gap-5 w-full">
          <div className="relative h-24 w-24 rounded-full bg-gradient-to-tr from-violet-100 to-indigo-50 border border-violet-200 flex items-center justify-center shadow-inner">
            <Sparkles className="absolute -top-1 -right-1 w-5 h-5 text-fuchsia-500 animate-pulse" />
            <span className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-violet-700 to-indigo-600">
              {progress}%
            </span>
          </div>

          <div className="text-center">
            <p className="text-xs text-slate-500 font-medium">
              {status || (
                progress < 80 
                  ? "Structuring core components..." 
                  : progress < 90 
                  ? "Optimizing edge connections..." 
                  : "Polishing layout details..."
              )}
            </p>
          </div>

          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50 p-[2px]">
            <motion.div
              className="h-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-indigo-500 rounded-full"
              style={{ width: `${progress}%` }}
              transition={{ ease: "easeInOut", duration: 0.3 }}
            />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function GenerationStatusBadge({
  status,
}: {
  status: "generating" | "optimizing" | "layouting" | "complete";
}) {
  const statusConfig = {
    generating: {
      label: "Generating...",
      color: "bg-blue-100 text-blue-700",
    },
    optimizing: {
      label: "Optimizing edges...",
      color: "bg-purple-100 text-purple-700",
    },
    layouting: {
      label: "Applying layout...",
      color: "bg-green-100 text-green-700",
    },
    complete: {
      label: "Complete",
      color: "bg-emerald-100 text-emerald-700",
    },
  };

  const config = statusConfig[status];

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`px-3 py-1 rounded-full text-xs font-medium ${config.color}`}
    >
      {config.label}
    </motion.div>
  );
}
