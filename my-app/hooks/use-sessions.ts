"use client";

import { useState, useEffect, useCallback } from "react";
import type { ChatSession } from "@/lib/types";

const SESSIONS_KEY = "chat-sessions";

function loadSessions(): ChatSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    return raw ? (JSON.parse(raw) as ChatSession[]) : [];
  } catch {
    return [];
  }
}

function saveSessions(sessions: ChatSession[]) {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {
    // 저장 실패 시 무시
  }
}

function makeSession(): ChatSession {
  return {
    id: crypto.randomUUID(),
    title: "새 대화",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function useSessions() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>("");

  useEffect(() => {
    const stored = loadSessions();
    if (stored.length > 0) {
      const sorted = [...stored].sort((a, b) => b.updatedAt - a.updatedAt);
      setSessions(sorted);
      setActiveSessionId(sorted[0].id);
    } else {
      const initial = makeSession();
      setSessions([initial]);
      saveSessions([initial]);
      setActiveSessionId(initial.id);
    }
  }, []);

  const createSession = useCallback(() => {
    const session = makeSession();
    setSessions((prev) => {
      const next = [session, ...prev];
      saveSessions(next);
      return next;
    });
    setActiveSessionId(session.id);
  }, []);

  const selectSession = useCallback((id: string) => {
    setActiveSessionId(id);
  }, []);

  const deleteSession = useCallback(
    (id: string) => {
      try {
        localStorage.removeItem(`chat-messages-${id}`);
      } catch {
        // 무시
      }
      setSessions((prev) => {
        const next = prev.filter((s) => s.id !== id);
        saveSessions(next);

        if (id === activeSessionId) {
          if (next.length > 0) {
            setActiveSessionId(next[0].id);
          } else {
            const fresh = makeSession();
            saveSessions([fresh]);
            setSessions([fresh]);
            setActiveSessionId(fresh.id);
          }
        }

        return next;
      });
    },
    [activeSessionId]
  );

  const updateSessionTitle = useCallback((id: string, title: string) => {
    setSessions((prev) => {
      const next = prev.map((s) =>
        s.id === id ? { ...s, title, updatedAt: Date.now() } : s
      );
      next.sort((a, b) => b.updatedAt - a.updatedAt);
      saveSessions(next);
      return next;
    });
  }, []);

  const touchSession = useCallback((id: string) => {
    setSessions((prev) => {
      const next = prev.map((s) =>
        s.id === id ? { ...s, updatedAt: Date.now() } : s
      );
      next.sort((a, b) => b.updatedAt - a.updatedAt);
      saveSessions(next);
      return next;
    });
  }, []);

  return {
    sessions,
    activeSessionId,
    createSession,
    selectSession,
    deleteSession,
    updateSessionTitle,
    touchSession,
  };
}
