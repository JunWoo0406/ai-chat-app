"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { Bot, Menu, Settings, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useSessions } from "@/hooks/use-sessions";
import { useChat } from "@/hooks/use-chat";
import { useMcpConnection } from "@/hooks/use-mcp-connection";
import { useMcpServers } from "@/hooks/use-mcp-servers";
import { ChatMessageBubble } from "@/components/chat-message";
import { ChatInput } from "@/components/chat-input";
import { ChatSidebar } from "@/components/chat-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { McpToolSelector } from "@/components/mcp-tool-selector";

const SAMPLE_PROMPTS = [
  "Python으로 피보나치 수열을 구현해줘",
  "React와 Next.js의 차이점을 설명해줘",
  "오늘 저녁 메뉴를 추천해줘",
];

export function ChatContainer() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [enabledServerIds, setEnabledServerIds] = useState<Set<string> | null>(
    null
  );
  const bottomRef = useRef<HTMLDivElement>(null);

  const {
    sessions,
    activeSessionId,
    createSession,
    selectSession,
    deleteSession,
    updateSessionTitle,
    touchSession,
  } = useSessions();

  const handleTitleUpdate = useCallback(
    (title: string) => {
      if (activeSessionId) updateSessionTitle(activeSessionId, title);
    },
    [activeSessionId, updateSessionTitle]
  );

  const handleTouch = useCallback(() => {
    if (activeSessionId) touchSession(activeSessionId);
  }, [activeSessionId, touchSession]);

  const {
    messages,
    isLoading,
    sendMessage,
    clearMessages,
    stopGeneration,
    setMcpServers,
  } = useChat(activeSessionId, handleTitleUpdate, handleTouch);

  const { servers } = useMcpServers();
  const { connectionMap, getState } = useMcpConnection();

  const serverEntries = useMemo(
    () =>
      servers
        .filter((s) => s.enabled)
        .map((config) => ({ config, state: getState(config.id) })),
    [servers, getState]
  );

  useEffect(() => {
    const connectedIds = new Set(
      serverEntries
        .filter((e) => e.state.status === "connected")
        .map((e) => e.config.id)
    );

    setEnabledServerIds((prev) => {
      if (prev === null) {
        return connectedIds;
      }
      const next = new Set<string>();
      for (const id of prev) {
        if (connectedIds.has(id)) next.add(id);
      }
      for (const id of connectedIds) {
        if (!prev.has(id)) next.add(id);
      }
      return next;
    });
  }, [serverEntries]);

  const safeEnabledIds = useMemo(
    () => enabledServerIds ?? new Set<string>(),
    [enabledServerIds]
  );

  useEffect(() => {
    const activeServers = serverEntries
      .filter(
        (e) =>
          safeEnabledIds.has(e.config.id) && e.state.status === "connected"
      )
      .map((e) => ({
        config: e.config,
        tools: e.state.capabilities?.tools ?? [],
      }));

    setMcpServers(activeServers);
  }, [safeEnabledIds, serverEntries, setMcpServers]);

  const handleToggleServer = useCallback((serverId: string) => {
    setEnabledServerIds((prev) => {
      const base = prev ?? new Set<string>();
      const next = new Set(base);
      if (next.has(serverId)) {
        next.delete(serverId);
      } else {
        next.add(serverId);
      }
      return next;
    });
  }, []);

  const lastMessageId = messages.at(-1)?.id;
  const isLastMessageAI = messages.at(-1)?.role === "model";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // suppress unused variable lint
  void connectionMap;

  const toolSelectorNode = serverEntries.length > 0 ? (
    <McpToolSelector
      servers={serverEntries}
      enabledServerIds={safeEnabledIds}
      onToggleServer={handleToggleServer}
    />
  ) : null;

  return (
    <div className="flex h-full flex-col">
      {/* 헤더 */}
      <header className="flex flex-shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-900">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
            aria-label={sidebarOpen ? "사이드바 닫기" : "사이드바 열기"}
          >
            {sidebarOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-600">
            <Bot size={16} className="text-white" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              AI 채팅
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              gemini-2.5-flash-lite
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              onClick={clearMessages}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-gray-500 transition-colors hover:bg-gray-100 hover:text-red-600 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-red-400"
              aria-label="대화 초기화"
            >
              초기화
            </button>
          )}
          <ThemeToggle />
          <Link
            href="/settings"
            aria-label="MCP 서버 설정"
            className={
              buttonVariants({ variant: "ghost", size: "icon" }) +
              " h-8 w-8 text-gray-500 dark:text-gray-400"
            }
          >
            <Settings size={16} />
          </Link>
        </div>
      </header>

      {/* 바디: 사이드바 + 채팅 영역 */}
      <div className="relative flex flex-1 overflow-hidden">
        {sidebarOpen && (
          <>
            <div
              className="absolute inset-0 z-10 bg-black/30 sm:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <div className="absolute inset-y-0 left-0 z-20 sm:relative sm:z-auto">
              <ChatSidebar
                sessions={sessions}
                activeSessionId={activeSessionId}
                onSelect={(id) => {
                  selectSession(id);
                  if (window.innerWidth < 640) setSidebarOpen(false);
                }}
                onCreate={() => {
                  createSession();
                  if (window.innerWidth < 640) setSidebarOpen(false);
                }}
                onDelete={deleteSession}
                onRename={updateSessionTitle}
              />
            </div>
          </>
        )}

        {/* 채팅 영역 */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <main className="flex-1 overflow-y-auto bg-white px-4 py-6 dark:bg-gray-950">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900">
                  <Bot
                    size={28}
                    className="text-blue-600 dark:text-blue-400"
                  />
                </div>
                <h2 className="mb-2 text-lg font-semibold text-gray-800 dark:text-gray-200">
                  무엇이든 물어보세요
                </h2>
                <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
                  AI와 대화를 시작해 보세요.
                </p>
                <div className="flex w-full max-w-sm flex-col gap-2">
                  {SAMPLE_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => sendMessage(prompt)}
                      className="rounded-xl border border-gray-200 px-4 py-3 text-left text-sm text-gray-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-gray-700 dark:text-gray-300 dark:hover:border-blue-600 dark:hover:bg-blue-950 dark:hover:text-blue-300"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-3xl">
                {messages.map((msg) => (
                  <ChatMessageBubble
                    key={msg.id}
                    message={msg}
                    isStreaming={
                      isLoading && isLastMessageAI && msg.id === lastMessageId
                    }
                  />
                ))}
                <div ref={bottomRef} />
              </div>
            )}
          </main>

          <ChatInput
            onSend={sendMessage}
            onStop={stopGeneration}
            isLoading={isLoading}
            toolSelector={toolSelectorNode}
          />
        </div>
      </div>
    </div>
  );
}
