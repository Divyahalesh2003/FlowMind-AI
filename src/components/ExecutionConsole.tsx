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
        bg-zinc-950/95
        border-t
        border-zinc-800
        z-50
        backdrop-blur-xl
        p-4
        overflow-y-auto
      "
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-white text-lg font-semibold">
          Execution Console
        </h2>

        <div className="text-zinc-500 text-sm">
          Live Workflow Logs
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {logs.length === 0 ? (
          <div className="text-zinc-600 text-sm">
            No execution logs yet...
          </div>
        ) : (
          logs.map((log, index) => (
            <div
              key={index}
              className="
                bg-zinc-900
                border border-zinc-800
                rounded-lg
                px-4 py-3
                text-zinc-200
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
