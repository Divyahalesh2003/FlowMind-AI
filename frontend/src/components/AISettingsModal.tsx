import { useState, useEffect } from "react";
import { Settings, X, Shield, RefreshCw, CheckCircle2, AlertTriangle, Cpu, Globe, Key, Eye, EyeOff } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function AISettingsModal({ isOpen, onClose }: Props) {
  const [provider, setProvider] = useState<"groq" | "openai" | "custom">("groq");
  const [apiKey, setApiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [model, setModel] = useState("");
  

  const [keysStatus, setKeysStatus] = useState<Record<string, boolean>>({
    groq: false,
    openai: false,
    custom: false
  });
  
  const [isTesting, setIsTesting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [saveStatus, setSaveStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [showKey, setShowKey] = useState(false);

  // Fetch current settings on load
  useEffect(() => {
    if (isOpen) {
      fetchSettings();
    }
  }, [isOpen]);

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        setProvider(data.provider || "groq");
        setApiKey(data.apiKey || "");

        setBaseUrl(data.baseUrl || "");
        setModel(data.model || "");
        if (data.keysStatus) {
          setKeysStatus(data.keysStatus);
        }
      }
    } catch (err) {
      console.error("Failed to fetch settings", err);
    }
  };

  const handleProviderChange = (newProvider: "groq" | "openai" | "custom") => {
    setProvider(newProvider);
    setTestResult(null);
    setSaveStatus(null);
    if (newProvider === "groq") {
      setBaseUrl("https://api.groq.com/openai/v1");
      setModel("llama-3.3-70b-versatile");
    } else if (newProvider === "openai") {
      setBaseUrl("https://api.openai.com/v1");
      setModel("gpt-4o-mini");
    } else {
      setBaseUrl("");
      setModel("");
    }

    if (keysStatus && keysStatus[newProvider]) {
      setApiKey("__UNCHANGED_API_KEY__");
    } else {
      setApiKey("");
    }
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    setSaveStatus(null);
    try {
      const res = await fetch("/api/test-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, apiKey, baseUrl, model }),
      });
      const data = await res.json();
      setTestResult({ success: data.success, message: data.message });
    } catch (err: any) {
      setTestResult({ success: false, message: `Network error: ${err.message || "Failed to reach backend"}` });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    setSaveStatus(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, apiKey, baseUrl, model }),
      });
      const data = await res.json();
      if (data.success) {
        setSaveStatus({ success: true, message: "Settings saved successfully!" });
        await fetchSettings();
        setTimeout(() => {
          onClose();
          setSaveStatus(null);
          setTestResult(null);
        }, 1500);
      } else {
        setSaveStatus({ success: false, message: data.error || "Failed to save settings" });
      }
    } catch (err: any) {
      setSaveStatus({ success: false, message: `Network error: ${err.message || "Failed to save"}` });
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-300" onClick={onClose} />

      {/* Modal Container */}
      <div className="relative z-50 w-full max-w-[540px] bg-white border border-slate-200 rounded-3xl shadow-xl overflow-hidden transition-all duration-300 transform scale-100 animate-[fade-in_0.3s_ease-out]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
              <Settings size={20} className="text-slate-700" />
            </div>
            <div>
              <h2 className="text-slate-800 font-bold text-lg tracking-wide">AI Settings</h2>
              <p className="text-xs text-slate-500">Configure connection details for AI orchestration</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 flex flex-col gap-5 bg-white">
          
          {/* Provider Selector tabs */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
              <Shield size={12} className="text-slate-400" />
              AI Service Provider
            </span>
            <div className="grid grid-cols-3 gap-2 p-1 bg-slate-50 rounded-xl border border-slate-200">
              {(["groq", "openai", "custom"] as const).map((prov) => (
                <button
                  key={prov}
                  onClick={() => handleProviderChange(prov)}
                  className={`py-2 px-3 text-xs font-bold rounded-lg uppercase tracking-wider transition-all duration-300 ${
                    provider === prov
                      ? "bg-white text-slate-800 font-bold shadow-sm border border-slate-100"
                      : "text-slate-500 hover:text-slate-800 hover:bg-slate-100/50"
                  }`}
                >
                  {prov}
                </button>
              ))}
            </div>
          </div>

          {/* API Key */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
              <Key size={12} className="text-slate-400" />
              API Secret Key
            </label>
            <div className="relative">
              <input
                type={showKey ? "text" : "password"}
                placeholder={provider === "custom" ? "Enter Custom Endpoint API Key..." : `Enter ${provider.toUpperCase()} API Key...`}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                onFocus={() => {
                  if (apiKey === "__UNCHANGED_API_KEY__") {
                    setApiKey("");
                  }
                }}
                onBlur={() => {
                  if (apiKey === "" && keysStatus[provider]) {
                    setApiKey("__UNCHANGED_API_KEY__");
                  }
                }}
                className="w-full bg-slate-50 border border-slate-200 focus:border-slate-400 rounded-xl pl-4 pr-12 py-3 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-all duration-200"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                title={showKey ? "Hide API Key" : "Show API Key"}
              >
                {showKey ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {provider !== "custom" && (
              <p className="text-[10px] text-slate-400 leading-tight">
                Your key is stored securely in your local environment configuration file and masked during transmissions.
              </p>
            )}
          </div>

          {/* Base URL & Model Name grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Base URL */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                <Globe size={12} className="text-slate-400" />
                Base API URL
              </label>
              <input
                type="text"
                placeholder="e.g. https://api.openai.com/v1"
                value={baseUrl}
                disabled={provider !== "custom"}
                onChange={(e) => setBaseUrl(e.target.value)}
                className={`w-full bg-slate-50 border border-slate-200 focus:border-slate-400 rounded-xl px-4 py-3 text-sm text-slate-800 outline-none transition-all ${
                  provider !== "custom" ? "opacity-50 cursor-not-allowed bg-slate-100 border-slate-200" : "focus:ring-0"
                }`}
              />
            </div>

            {/* Model */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                <Cpu size={12} className="text-slate-400" />
                Model Identifier
              </label>
              <input
                type="text"
                placeholder="e.g. llama-3.3-70b-versatile"
                value={model}
                disabled={provider !== "custom"}
                onChange={(e) => setModel(e.target.value)}
                className={`w-full bg-slate-50 border border-slate-200 focus:border-slate-400 rounded-xl px-4 py-3 text-sm text-slate-800 outline-none transition-all ${
                  provider !== "custom" ? "opacity-50 cursor-not-allowed bg-slate-100 border-slate-200" : "focus:ring-0"
                }`}
              />
            </div>

          </div>

          {/* Test & Save Status Notifications */}
          {testResult && (
            <div className={`flex items-start gap-3 p-4 rounded-xl border text-sm animate-fade-in ${
              testResult.success 
                ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
                : "bg-red-50 border-red-200 text-red-800"
            }`}>
              {testResult.success ? (
                <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-emerald-600" />
              ) : (
                <AlertTriangle size={18} className="shrink-0 mt-0.5 text-red-600" />
              )}
              <div className="flex-1 flex flex-col gap-0.5">
                <span className="font-bold">{testResult.success ? "Connection Verified!" : "Connection Test Failed"}</span>
                <span className="text-xs opacity-90 break-words">{testResult.message}</span>
              </div>
            </div>
          )}

          {saveStatus && (
            <div className={`flex items-start gap-3 p-4 rounded-xl border text-sm bg-emerald-50 border-emerald-200 text-emerald-800 animate-fade-in`}>
              <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-emerald-600" />
              <div className="flex-1">
                <span className="font-bold">{saveStatus.message}</span>
              </div>
            </div>
          )}

          {/* Modal Actions */}
          <div className="flex gap-3 mt-4">
            
            {/* Test Connection Button */}
            <button
              onClick={handleTestConnection}
              disabled={isTesting || isSaving || !apiKey}
              className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-slate-700 font-semibold text-sm bg-white hover:bg-slate-50 hover:border-slate-300 transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 group"
            >
              {isTesting ? (
                <RefreshCw size={16} className="animate-spin text-slate-700" />
              ) : (
                <RefreshCw size={16} className="text-slate-400 group-hover:rotate-180 transition-transform duration-500" />
              )}
              {isTesting ? "Testing..." : "Test Connection"}
            </button>

            {/* Save Settings Button */}
            <button
              onClick={handleSaveSettings}
              disabled={isTesting || isSaving}
              className="flex-1 py-3 px-4 rounded-xl text-white font-semibold text-sm magic-ai-button hover:opacity-90 transition-all duration-300 border border-transparent shadow-none disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isSaving ? "Saving Settings..." : "Save Settings"}
            </button>

          </div>

        </div>

      </div>
    </div>
  );
}
