interface Props {
  logs: string[];
}

export default function ExecutionConsole({
  logs,
}: Props) {
  return (
    <div
      className="
        absolute
        bottom-0
        left-0
        right-0
        h-[220px]
        bg-black
        border-t
        border-white/10
        z-50
        p-4
        overflow-y-auto
      "
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-white text-sm font-semibold uppercase tracking-wider">
          Execution Console
        </h2>

        <div className="text-white/40 text-xs font-mono">
          Live Workflow Logs
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {logs.length === 0 ? (
          <div className="text-white/40 text-sm font-mono">
            No execution logs yet...
          </div>
        ) : (
          logs.map((log, index) => (
            <div
              key={index}
              className="
                bg-black
                border border-white/10
                rounded-lg
                px-4 py-3
                text-white/80
                text-sm
                font-mono
              "
            >
              {log}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
