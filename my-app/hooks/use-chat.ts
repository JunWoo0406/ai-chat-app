"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type {
  ChatMessage,
  MessagePart,
  McpServerConfig,
  McpTool,
} from "@/lib/types";

interface McpServerWithTools {
  config: McpServerConfig;
  tools: McpTool[];
}

interface SseTextEvent {
  type: "text";
  text: string;
}

interface SseToolStartEvent {
  type: "tool_start";
  toolCallId: string;
  name: string;
  serverName: string;
  args: Record<string, unknown>;
}

interface SseToolEndEvent {
  type: "tool_end";
  toolCallId: string;
  name: string;
  serverName: string;
  result: unknown;
  isError?: boolean;
}

interface SseErrorEvent {
  type: "error";
  error: string;
}

type SseEvent = SseTextEvent | SseToolStartEvent | SseToolEndEvent | SseErrorEvent;

function isTypedEvent(data: unknown): data is SseEvent {
  return typeof data === "object" && data !== null && "type" in data;
}

function storageKey(sessionId: string) {
  return `chat-messages-${sessionId}`;
}

function loadMessages(sessionId: string): ChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(storageKey(sessionId));
    return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

function saveMessages(sessionId: string, messages: ChatMessage[]) {
  try {
    localStorage.setItem(storageKey(sessionId), JSON.stringify(messages));
  } catch {
    // 저장 실패 시 무시
  }
}

export function useChat(
  sessionId: string,
  onTitleUpdate?: (title: string) => void,
  onTouch?: () => void
) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const sessionIdRef = useRef(sessionId);
  const mcpServersRef = useRef<McpServerWithTools[]>([]);

  useEffect(() => {
    abortControllerRef.current?.abort();
    setIsLoading(false);
    sessionIdRef.current = sessionId;
    if (sessionId) {
      setMessages(loadMessages(sessionId));
    }
  }, [sessionId]);

  const setMcpServers = useCallback((servers: McpServerWithTools[]) => {
    mcpServersRef.current = servers;
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isLoading || !sessionId) return;

      const isFirstMessage = messages.length === 0;

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: text.trim(),
        createdAt: Date.now(),
      };

      const updatedMessages = [...messages, userMessage];
      setMessages(updatedMessages);
      saveMessages(sessionId, updatedMessages);

      if (isFirstMessage && onTitleUpdate) {
        onTitleUpdate(text.trim().slice(0, 30));
      }
      onTouch?.();

      setIsLoading(true);

      const assistantId = crypto.randomUUID();
      const assistantMessage: ChatMessage = {
        id: assistantId,
        role: "model",
        content: "",
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      abortControllerRef.current = new AbortController();

      const activeMcpServers = mcpServersRef.current;
      const requestBody: Record<string, unknown> = {
        messages: updatedMessages,
      };
      if (activeMcpServers.length > 0) {
        requestBody.mcpServers = activeMcpServers;
      }

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
          signal: abortControllerRef.current.signal,
        });

        if (!response.ok || !response.body) {
          throw new Error(`HTTP ${response.status}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let accumulatedContent = "";
        let accumulatedParts: MessagePart[] = [];

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const payload = line.slice(6).trim();
            if (payload === "[DONE]") break;

            try {
              const parsed = JSON.parse(payload) as unknown;

              if (isTypedEvent(parsed)) {
                switch (parsed.type) {
                  case "text": {
                    accumulatedContent += parsed.text;
                    accumulatedParts = upsertTextPart(
                      accumulatedParts,
                      accumulatedContent
                    );
                    break;
                  }
                  case "tool_start": {
                    accumulatedParts = [
                      ...accumulatedParts,
                      {
                        type: "tool_call",
                        toolCallId: parsed.toolCallId,
                        name: parsed.name,
                        serverName: parsed.serverName,
                        args: parsed.args,
                      },
                    ];
                    break;
                  }
                  case "tool_end": {
                    accumulatedParts = [
                      ...accumulatedParts,
                      {
                        type: "tool_result",
                        toolCallId: parsed.toolCallId,
                        name: parsed.name,
                        result: parsed.result,
                        isError: parsed.isError,
                      },
                    ];
                    break;
                  }
                  case "error": {
                    throw new Error(parsed.error);
                  }
                }
              } else {
                const legacy = parsed as { text?: string; error?: string };
                if (legacy.error) throw new Error(legacy.error);
                if (legacy.text) {
                  accumulatedContent += legacy.text;
                  accumulatedParts = upsertTextPart(
                    accumulatedParts,
                    accumulatedContent
                  );
                }
              }

              const currentContent = accumulatedContent;
              const currentParts = [...accumulatedParts];
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: currentContent, parts: currentParts }
                    : m
                )
              );
            } catch (parseErr) {
              if (parseErr instanceof SyntaxError) continue;
              throw parseErr;
            }
          }
        }

        setMessages((prev) => {
          const final = prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: accumulatedContent,
                  parts:
                    accumulatedParts.length > 0 ? accumulatedParts : undefined,
                }
              : m
          );
          saveMessages(sessionIdRef.current, final);
          return final;
        });
        onTouch?.();
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          setMessages((prev) => {
            const aborted = prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: m.content || "(응답이 중단되었습니다.)" }
                : m
            );
            saveMessages(sessionIdRef.current, aborted);
            return aborted;
          });
        } else {
          const errMsg = err instanceof Error ? err.message : "알 수 없는 오류";
          setMessages((prev) => {
            const errored = prev.map((m) =>
              m.id === assistantId ? { ...m, content: `오류: ${errMsg}` } : m
            );
            saveMessages(sessionIdRef.current, errored);
            return errored;
          });
        }
      } finally {
        setIsLoading(false);
        abortControllerRef.current = null;
      }
    },
    [messages, isLoading, sessionId, onTitleUpdate, onTouch]
  );

  const clearMessages = useCallback(() => {
    abortControllerRef.current?.abort();
    setMessages([]);
    saveMessages(sessionId, []);
    setIsLoading(false);
  }, [sessionId]);

  const stopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  return {
    messages,
    isLoading,
    sendMessage,
    clearMessages,
    stopGeneration,
    setMcpServers,
  };
}

function upsertTextPart(parts: MessagePart[], fullText: string): MessagePart[] {
  const last = parts.at(-1);
  if (last && last.type === "text") {
    return [...parts.slice(0, -1), { type: "text", text: fullText }];
  }
  return [...parts, { type: "text", text: fullText }];
}
