"use client";

import type { ChatMessage, MessagePart } from "@/lib/types";
import { MarkdownRenderer } from "@/components/markdown-renderer";
import { ToolCallCard } from "@/components/tool-call-card";

interface ChatMessageProps {
  message: ChatMessage;
  isStreaming?: boolean;
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function ChatMessageBubble({
  message,
  isStreaming = false,
}: ChatMessageProps) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="mb-6 flex justify-end gap-2">
        <div className="flex max-w-[75%] flex-col items-end gap-1">
          <div className="whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-blue-600 px-4 py-3 text-sm leading-relaxed text-white">
            {message.content}
          </div>
          <span className="text-xs text-gray-400 dark:text-gray-500">
            {formatTime(message.createdAt)}
          </span>
        </div>
        <div className="mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gray-300 dark:bg-gray-600">
          <span className="text-xs font-bold text-gray-700 dark:text-gray-200">
            나
          </span>
        </div>
      </div>
    );
  }

  const hasParts =
    message.parts &&
    message.parts.length > 0 &&
    message.parts.some((p) => p.type === "tool_call" || p.type === "tool_result");

  return (
    <div className="mb-6 flex justify-start gap-3">
      <div className="mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-600">
        <span className="text-xs font-bold text-white">AI</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {hasParts ? (
          <PartsRenderer parts={message.parts!} isStreaming={isStreaming} />
        ) : message.content ? (
          <div className="leading-relaxed">
            <MarkdownRenderer
              content={isStreaming ? message.content + " ▌" : message.content}
            />
          </div>
        ) : (
          <LoadingDots />
        )}
        <span className="text-xs text-gray-400 dark:text-gray-500">
          {formatTime(message.createdAt)}
        </span>
      </div>
    </div>
  );
}

function PartsRenderer({
  parts,
  isStreaming,
}: {
  parts: MessagePart[];
  isStreaming: boolean;
}) {
  const elements: React.ReactNode[] = [];

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];

    switch (part.type) {
      case "text": {
        const isLast = i === parts.length - 1;
        const content =
          isStreaming && isLast ? part.text + " ▌" : part.text;
        if (content) {
          elements.push(
            <div key={`text-${i}`} className="leading-relaxed">
              <MarkdownRenderer content={content} />
            </div>
          );
        }
        break;
      }
      case "tool_call": {
        const resultPart = findToolResult(parts, part.toolCallId, i);
        elements.push(
          <ToolCallCard
            key={`tool-${part.toolCallId}`}
            callPart={part}
            resultPart={resultPart}
            isStreaming={isStreaming}
          />
        );
        break;
      }
      case "tool_result":
        break;
    }
  }

  if (elements.length === 0 && isStreaming) {
    return <LoadingDots />;
  }

  return <>{elements}</>;
}

function findToolResult(
  parts: MessagePart[],
  toolCallId: string,
  startIndex: number
): Extract<MessagePart, { type: "tool_result" }> | undefined {
  for (let i = startIndex + 1; i < parts.length; i++) {
    const p = parts[i];
    if (p.type === "tool_result" && p.toolCallId === toolCallId) {
      return p;
    }
  }
  return undefined;
}

function LoadingDots() {
  return (
    <div className="flex items-center gap-1 py-2">
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400 [animation-delay:0ms]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400 [animation-delay:150ms]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400 [animation-delay:300ms]" />
    </div>
  );
}
