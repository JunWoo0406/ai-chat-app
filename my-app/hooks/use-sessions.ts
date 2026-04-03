"use client";

import { useState, useEffect, useCallback } from "react";
import type { ChatSession } from "@/lib/types";
import { supabase } from "@/lib/supabase";

interface SessionRow {
  id: string;
  title: string;
  created_at: number;
  updated_at: number;
}

function toSession(row: SessionRow): ChatSession {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function useSessions() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>("");

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from("chat_sessions")
        .select("*")
        .order("updated_at", { ascending: false });

      if (error || !data || data.length === 0) {
        const now = Date.now();
        const id = crypto.randomUUID();
        const { data: inserted } = await supabase
          .from("chat_sessions")
          .insert({ id, title: "새 대화", created_at: now, updated_at: now })
          .select()
          .single();

        if (inserted) {
          const session = toSession(inserted);
          setSessions([session]);
          setActiveSessionId(session.id);
        }
        return;
      }

      const mapped = data.map(toSession);
      setSessions(mapped);
      setActiveSessionId(mapped[0].id);
    }

    load();
  }, []);

  const createSession = useCallback(async () => {
    const now = Date.now();
    const id = crypto.randomUUID();
    const { data } = await supabase
      .from("chat_sessions")
      .insert({ id, title: "새 대화", created_at: now, updated_at: now })
      .select()
      .single();

    if (data) {
      const session = toSession(data);
      setSessions((prev) => [session, ...prev]);
      setActiveSessionId(session.id);
    }
  }, []);

  const selectSession = useCallback((id: string) => {
    setActiveSessionId(id);
  }, []);

  const deleteSession = useCallback(
    async (id: string) => {
      await supabase.from("chat_sessions").delete().eq("id", id);

      setSessions((prev) => {
        const next = prev.filter((s) => s.id !== id);

        if (id === activeSessionId) {
          if (next.length > 0) {
            setActiveSessionId(next[0].id);
          } else {
            const now = Date.now();
            const freshId = crypto.randomUUID();
            supabase
              .from("chat_sessions")
              .insert({
                id: freshId,
                title: "새 대화",
                created_at: now,
                updated_at: now,
              })
              .select()
              .single()
              .then(({ data }) => {
                if (data) {
                  const session = toSession(data);
                  setSessions([session]);
                  setActiveSessionId(session.id);
                }
              });
          }
        }

        return next;
      });
    },
    [activeSessionId]
  );

  const updateSessionTitle = useCallback(async (id: string, title: string) => {
    const now = Date.now();
    await supabase
      .from("chat_sessions")
      .update({ title, updated_at: now })
      .eq("id", id);

    setSessions((prev) => {
      const next = prev.map((s) =>
        s.id === id ? { ...s, title, updatedAt: now } : s
      );
      next.sort((a, b) => b.updatedAt - a.updatedAt);
      return next;
    });
  }, []);

  const touchSession = useCallback(async (id: string) => {
    const now = Date.now();
    await supabase
      .from("chat_sessions")
      .update({ updated_at: now })
      .eq("id", id);

    setSessions((prev) => {
      const next = prev.map((s) =>
        s.id === id ? { ...s, updatedAt: now } : s
      );
      next.sort((a, b) => b.updatedAt - a.updatedAt);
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
