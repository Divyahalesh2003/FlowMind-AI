import { useState, useEffect, useRef, useCallback } from "react";
import { X, Trash2, Sparkles, Plus, Mic, MicOff, FileText } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useSpeechToText } from "../hooks/useSpeechToText";

interface Props {
  isOpen: boolean;
  hasDiagram: boolean;
  onClose: () => void;
  onGenerate: (prompt: string, mode: "new" | "modify") => void;
}

interface UploadedFile {
  id: string;
  name: string;
  content: string;
}

const ACCEPTED_FILE_TYPES =
  "image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md,.json,.xml,.html,.ppt,.pptx";

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function extractFileContent(file: File): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";

  if (file.type.startsWith("image/")) {
    const dataUrl = await readFileAsDataUrl(file);
    return `[Uploaded image: ${file.name}]
${dataUrl}
[/Uploaded image]`;
  }

  const textExtensions = [
    "txt",
    "md",
    "json",
    "csv",
    "xml",
    "html",
    "js",
    "ts",
    "tsx",
    "jsx",
    "py",
    "yaml",
    "yml",
    "sql",
    "env",
  ];

  if (
    file.type.startsWith("text/") ||
    file.type === "application/json" ||
    file.type === "application/xml" ||
    textExtensions.includes(ext)
  ) {
    const text = await file.text();
    return text.slice(0, 12000);
  }

  if (ext === "csv" || file.type === "text/csv") {
    return (await file.text()).slice(0, 12000);
  }

  // Best-effort read for documents; may be partial for binary formats
  try {
    const text = await file.text();
    const printable = text.replace(/[^\x20-\x7E\n\r\t]/g, " ").trim();
    if (printable.length > 80) {
      return printable.slice(0, 12000);
    }
  } catch {
    /* ignore */
  }

  return `[Uploaded file: ${file.name} (${file.type || ext}). Infer a reasonable architecture from the filename and typical patterns for this document type.]`;
}

function loadHistoryFromStorage(): string[] {
  const saved = localStorage.getItem("flowmind_ai_history");
  if (!saved) return [];
  try {
    const parsed: unknown = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function stripImageDataForHistory(text: string) {
  return text.replace(
    /\[Uploaded image: ([^\]]+)\]\s*data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+\s*\[\/Uploaded image\]/g,
    "[Uploaded image: $1]"
  );
}

export default function AIGeneratorModal({ isOpen, hasDiagram, onClose, onGenerate }: Props) {
  const [prompt, setPrompt] = useState("");
  const [history, setHistory] = useState<string[]>(loadHistoryFromStorage);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [showFilesTooltip, setShowFilesTooltip] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [speechBase, setSpeechBase] = useState("");

  const {
    isListening,
    isSupported: speechSupported,
    error: speechError,
    liveTranscript,
    toggle: toggleVoiceInput,
    stopRecognition,
  } = useSpeechToText();

  useEffect(() => {
    if (history.length > 0) {
      localStorage.setItem("flowmind_ai_history", JSON.stringify(history));
    }
  }, [history]);

  useEffect(() => {
    if (!isOpen) stopRecognition();
  }, [isOpen, stopRecognition]);

  const displayPrompt = isListening ? speechBase + liveTranscript : prompt;

  const handleVoiceToggle = () => {
    if (isListening) {
      stopRecognition();
      setPrompt(speechBase + liveTranscript);
    } else {
      setSpeechBase(prompt);
      toggleVoiceInput();
    }
  };

  const detectMode = (text: string): "new" | "modify" => {
    if (!hasDiagram) return "new";

    const lowerText = text.toLowerCase();
    const modifyKeywords = [
      "make",
      "convert",
      "change",
      "turn",
      "add",
      "modify",
      "update",
      "transform",
      "reorient",
      "this",
      "existing",
      "current",
    ];
    const createKeywords = ["create", "build", "generate", "design", "new", "architect"];

    const modifyCount = modifyKeywords.filter((k) => lowerText.includes(k)).length;
    const createCount = createKeywords.filter((k) => lowerText.includes(k)).length;

    return modifyCount > createCount ? "modify" : "new";
  };

  const buildCombinedPrompt = useCallback(() => {
    const trimmed = prompt.trim();
    if (uploadedFiles.length === 0) return trimmed;

    const fileSections = uploadedFiles
      .map((f) => `--- ${f.name} ---\n${f.content}`)
      .join("\n\n");

    const instruction = trimmed
      ? trimmed
      : "Generate an architecture diagram based on the uploaded files below.";

    return `${instruction}\n\n[Uploaded files context]\n${fileSections}`;
  }, [prompt, uploadedFiles]);

  const handleGenerate = () => {
    const combined = buildCombinedPrompt();
    if (!combined.trim()) return;

    const historyText = stripImageDataForHistory(combined.trim());
    setHistory((prev) => {
      const filtered = prev.filter((item) => item !== historyText);
      return [historyText, ...filtered].slice(0, 30);
    });

    const detectedMode = detectMode(combined);
    stopRecognition();
    onGenerate(combined.trim(), detectedMode);
    setPrompt("");
    setUploadedFiles([]);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleGenerate();
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";

    if (files.length === 0) return;

    const extracted = await Promise.all(
      files.map(async (file) => ({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
        name: file.name,
        content: await extractFileContent(file),
      }))
    );

    setUploadedFiles((prev) => [...prev, ...extracted]);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const removeUploadedFile = (id: string) => {
    setUploadedFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const deleteHistory = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    setHistory((prev) => prev.filter((_, i) => i !== index));
  };

  const applyHistoryPrompt = (text: string) => {
    setPrompt(text);
    setUploadedFiles([]);
    setHistory((prev) => {
      const filtered = prev.filter((item) => item !== text);
      return [text, ...filtered].slice(0, 30);
    });
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const canGenerate = Boolean(prompt.trim() || uploadedFiles.length > 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ x: "100%", opacity: 0.95 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: "100%", opacity: 0.95 }}
          transition={{ type: "spring", damping: 25, stiffness: 220 }}
          className="fixed right-0 top-16 bottom-0 w-[360px] bg-white border-l border-slate-200 shadow-2xl flex flex-col z-40 select-none overflow-hidden"
        >
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-white">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-violet-600" />
              <h2 className="text-slate-800 font-bold text-sm">AI Generator</h2>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition"
              title="Close"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="p-5 space-y-4 border-b border-slate-100">
              <div className="space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept={ACCEPTED_FILE_TYPES}
                  className="hidden"
                  onChange={handleFileSelect}
                />

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    onMouseEnter={() => setShowFilesTooltip(true)}
                    onMouseLeave={() => setShowFilesTooltip(false)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 z-10 p-1.5 rounded-md text-slate-400 hover:text-violet-600 hover:bg-violet-50 transition-colors"
                    aria-label="Upload files"
                  >
                    <Plus size={16} strokeWidth={2.5} />
                  </button>

                  {showFilesTooltip && (
                    <div className="absolute left-0 -top-8 z-20 px-2 py-1 bg-slate-800 text-white text-[10px] font-semibold rounded shadow-lg pointer-events-none">
                      files
                    </div>
                  )}

                  <input
                    ref={inputRef}
                    type="text"
                    value={displayPrompt}
                    onChange={(e) => {
                      if (!isListening) setPrompt(e.target.value);
                    }}
                    onKeyPress={handleKeyPress}
                    readOnly={isListening}
                    placeholder="Describe your architecture..."
                    className="w-full pl-10 pr-10 py-3 bg-slate-50 border border-slate-200 focus:border-violet-400 focus:bg-white rounded-lg text-sm outline-none transition-all placeholder:text-slate-400"
                    autoFocus
                  />

                  <button
                    type="button"
                    onClick={handleVoiceToggle}
                    disabled={!speechSupported}
                    title={
                      speechSupported
                        ? isListening
                          ? "Stop listening"
                          : "Voice input"
                        : "Voice input not supported in this browser"
                    }
                    className={`absolute right-2 top-1/2 -translate-y-1/2 z-10 p-1.5 rounded-md transition-colors ${
                      isListening
                        ? "text-red-500 bg-red-50 animate-pulse"
                        : "text-slate-400 hover:text-violet-600 hover:bg-violet-50"
                    } disabled:opacity-40 disabled:pointer-events-none`}
                    aria-label="Voice input"
                  >
                    {isListening ? <MicOff size={16} /> : <Mic size={16} />}
                  </button>
                </div>

                {speechError && (
                  <p className="text-[10px] text-red-500 font-medium px-1">{speechError}</p>
                )}
                {isListening && (
                  <p className="text-[10px] text-violet-600 font-medium px-1 animate-pulse">
                    Listening… speak your architecture description
                  </p>
                )}

                {uploadedFiles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {uploadedFiles.map((file) => (
                      <span
                        key={file.id}
                        className="inline-flex items-center gap-1 max-w-full px-2 py-1 bg-violet-50 border border-violet-200 rounded-md text-[10px] text-violet-700 font-medium"
                      >
                        <FileText size={10} className="shrink-0" />
                        <span className="truncate">{file.name}</span>
                        <button
                          type="button"
                          onClick={() => removeUploadedFile(file.id)}
                          className="shrink-0 text-violet-400 hover:text-red-500 transition-colors"
                          aria-label={`Remove ${file.name}`}
                        >
                          <X size={10} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={handleGenerate}
                disabled={!canGenerate}
                className="w-full py-3 rounded-lg magic-ai-button text-sm font-bold text-white transition-all disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2"
              >
                <Sparkles size={14} />
                <span>Generate</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-2">
              {history.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-xs text-slate-400 font-medium">No history yet</p>
                  <p className="text-xs text-slate-300 mt-1">Your prompts will appear here</p>
                </div>
              ) : (
                <>
                  {history.map((item, index) => (
                    <div
                      key={index}
                      role="button"
                      tabIndex={0}
                      onClick={() => applyHistoryPrompt(item)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          applyHistoryPrompt(item);
                        }
                      }}
                      className="w-full text-left px-3 py-2.5 bg-slate-50 hover:bg-violet-50 border border-slate-200 hover:border-violet-200 rounded-lg text-xs text-slate-700 transition-all group flex items-center justify-between cursor-pointer"
                    >
                      <span className="truncate font-medium">{item}</span>
                      <button
                        type="button"
                        onClick={(e) => deleteHistory(e, index)}
                        className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 shrink-0 ml-2"
                        title="Delete"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
