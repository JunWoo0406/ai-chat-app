"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Loader2,
  Wrench,
} from "lucide-react";
import type { MessagePart } from "@/lib/types";

interface ToolCallCardProps {
  callPart: Extract<MessagePart, { type: "tool_call" }>;
  resultPart?: Extract<MessagePart, { type: "tool_result" }>;
  isStreaming?: boolean;
}

export function ToolCallCard({
  callPart,
  resultPart,
  isStreaming,
}: ToolCallCardProps) {
  const [expanded, setExpanded] = useState(false);
  const isPending = !resultPart && isStreaming;
  const isError = resultPart?.isError;

  let borderColor = "border-gray-200 dark:border-gray-700";
  if (isPending) borderColor = "border-blue-300 dark:border-blue-700";
  else if (isError) borderColor = "border-red-300 dark:border-red-700";
  else if (resultPart) borderColor = "border-green-200 dark:border-green-800";

  return (
    <div
      className={`my-2 rounded-lg border ${borderColor} bg-gray-50 text-sm transition-colors dark:bg-gray-900`}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left"
      >
        {isPending ? (
          <Loader2 size={14} className="shrink-0 animate-spin text-blue-500" />
        ) : isError ? (
          <XCircle size={14} className="shrink-0 text-red-500" />
        ) : resultPart ? (
          <CheckCircle2 size={14} className="shrink-0 text-green-500" />
        ) : (
          <Wrench size={14} className="shrink-0 text-gray-400" />
        )}

        <span className="flex-1 truncate font-mono text-xs font-medium text-gray-800 dark:text-gray-200">
          {callPart.name}
          <span className="ml-1.5 font-sans text-[10px] font-normal text-gray-400 dark:text-gray-500">
            {callPart.serverName}
          </span>
        </span>

        {isPending && (
          <span className="text-[10px] text-blue-500">실행 중…</span>
        )}

        {expanded ? (
          <ChevronDown size={14} className="shrink-0 text-gray-400" />
        ) : (
          <ChevronRight size={14} className="shrink-0 text-gray-400" />
        )}
      </button>

      {expanded && (
        <div className="border-t border-gray-200 px-3 py-2 dark:border-gray-700">
          <div className="mb-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Arguments
            </span>
            <pre className="mt-1 max-h-40 overflow-auto rounded bg-gray-100 p-2 font-mono text-[11px] text-gray-700 dark:bg-gray-800 dark:text-gray-300">
              {formatJson(callPart.args)}
            </pre>
          </div>

          {resultPart && (
            <div>
              <span
                className={`text-[10px] font-semibold uppercase tracking-wider ${
                  isError ? "text-red-400" : "text-gray-400"
                }`}
              >
                {isError ? "Error" : "Result"}
              </span>
              <pre
                className={`mt-1 max-h-48 overflow-auto rounded p-2 font-mono text-[11px] ${
                  isError
                    ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
                    : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                }`}
              >
                {formatResult(resultPart.result)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function formatJson(obj: unknown): string {
  try {
    return JSON.stringify(obj, null, 2);
  } catch {
    return String(obj);
  }
}

function formatResult(result: unknown): string {
  if (typeof result === "string") return result;
  if (Array.isArray(result)) {
    return result
      .map((item) => {
        if (typeof item === "object" && item !== null && "text" in item) {
          return (item as { text: string }).text;
        }
        return formatJson(item);
      })
      .join("\n");
  }
  return formatJson(result);
}
