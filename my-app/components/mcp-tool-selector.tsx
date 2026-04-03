"use client";

import { useState, useRef, useEffect } from "react";
import {
  Plug,
  ChevronDown,
  ChevronUp,
  Circle,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Wrench,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import type { McpServerConfig, McpTool } from "@/lib/types";
import type { ConnectionState } from "@/contexts/mcp-connection-context";

interface ServerEntry {
  config: McpServerConfig;
  state: ConnectionState;
}

interface McpToolSelectorProps {
  servers: ServerEntry[];
  enabledServerIds: Set<string>;
  onToggleServer: (serverId: string) => void;
}

export function McpToolSelector({
  servers,
  enabledServerIds,
  onToggleServer,
}: McpToolSelectorProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  const connectedServers = servers.filter(
    (s) => s.state.status === "connected"
  );
  const activeCount = connectedServers.filter((s) =>
    enabledServerIds.has(s.config.id)
  ).length;
  const totalToolCount = connectedServers
    .filter((s) => enabledServerIds.has(s.config.id))
    .reduce((sum, s) => sum + (s.state.capabilities?.tools.length ?? 0), 0);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
          activeCount > 0
            ? "bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300 dark:hover:bg-blue-900"
            : "text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
        }`}
      >
        <Plug size={14} />
        {activeCount > 0 && (
          <span>
            {totalToolCount}개 도구
          </span>
        )}
        {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
      </button>

      {open && (
        <div className="absolute bottom-full left-0 z-50 mb-2 w-80 rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-900">
          <div className="border-b border-gray-100 px-4 py-3 dark:border-gray-800">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              MCP 도구
            </h3>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              채팅에서 사용할 MCP 서버를 선택하세요
            </p>
          </div>

          <div className="max-h-64 overflow-y-auto p-2">
            {servers.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-gray-400 dark:text-gray-500">
                등록된 MCP 서버가 없습니다.
                <br />
                설정에서 서버를 추가하세요.
              </div>
            ) : (
              servers.map((entry) => (
                <ServerRow
                  key={entry.config.id}
                  entry={entry}
                  enabled={enabledServerIds.has(entry.config.id)}
                  onToggle={() => onToggleServer(entry.config.id)}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ServerRow({
  entry,
  enabled,
  onToggle,
}: {
  entry: ServerEntry;
  enabled: boolean;
  onToggle: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const { config, state } = entry;
  const isConnected = state.status === "connected";
  const tools: McpTool[] = state.capabilities?.tools ?? [];

  return (
    <div className="rounded-lg p-2 hover:bg-gray-50 dark:hover:bg-gray-800/50">
      <div className="flex items-center gap-2">
        <StatusIcon status={state.status} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium text-gray-800 dark:text-gray-200">
              {config.name}
            </span>
            {isConnected && tools.length > 0 && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <Wrench size={10} />
                {tools.length}
                {expanded ? (
                  <ChevronUp size={10} />
                ) : (
                  <ChevronDown size={10} />
                )}
              </button>
            )}
          </div>
          {state.status === "error" && state.error && (
            <p className="truncate text-[10px] text-red-500">{state.error}</p>
          )}
        </div>
        <Switch
          size="sm"
          checked={enabled && isConnected}
          onCheckedChange={onToggle}
          disabled={!isConnected}
        />
      </div>

      {expanded && tools.length > 0 && (
        <div className="mt-1.5 ml-6 space-y-0.5">
          {tools.map((tool) => (
            <div
              key={tool.name}
              className="rounded px-2 py-1 text-[11px] text-gray-600 dark:text-gray-400"
            >
              <span className="font-mono font-medium text-gray-700 dark:text-gray-300">
                {tool.name}
              </span>
              {tool.description && (
                <span className="ml-1.5 text-gray-400 dark:text-gray-500">
                  — {tool.description.slice(0, 60)}
                  {tool.description.length > 60 ? "…" : ""}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusIcon({ status }: { status: string }) {
  switch (status) {
    case "connected":
      return <CheckCircle2 size={14} className="shrink-0 text-green-500" />;
    case "connecting":
      return (
        <Loader2 size={14} className="shrink-0 animate-spin text-blue-500" />
      );
    case "error":
      return <AlertCircle size={14} className="shrink-0 text-red-500" />;
    default:
      return <Circle size={14} className="shrink-0 text-gray-300" />;
  }
}
