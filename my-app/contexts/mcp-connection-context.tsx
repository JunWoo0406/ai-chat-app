"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import type {
  McpServerConfig,
  McpTransportType,
  McpConnectionStatus,
  McpCapabilities,
  McpProbeResult,
} from "@/lib/types";
import { supabase } from "@/lib/supabase";

// ---------- Types ----------

export interface ConnectionState {
  status: McpConnectionStatus;
  capabilities?: McpCapabilities;
  error?: string;
  /** 마지막 probe 시각 (ms) */
  probedAt?: number;
}

export type ConnectionMap = Record<string, ConnectionState>;

interface McpConnectionContextValue {
  connectionMap: ConnectionMap;
  probe: (server: McpServerConfig) => Promise<void>;
  probeAll: (servers: McpServerConfig[]) => Promise<void>;
  getState: (id: string) => ConnectionState;
  clearConnection: (id: string) => void;
}

// ---------- Storage ----------

const CACHE_KEY = "mcp-connection-cache";
const STALE_MS = 5 * 60 * 1000; // 5분 이후 자동 재연결

function loadCache(): ConnectionMap {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as ConnectionMap) : {};
  } catch {
    return {};
  }
}

function saveCache(map: ConnectionMap) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(map));
  } catch {
    // 저장 실패 무시
  }
}

async function loadServersFromDb(): Promise<McpServerConfig[]> {
  try {
    const { data } = await supabase
      .from("mcp_servers")
      .select("*")
      .order("created_at", { ascending: true });

    if (!data) return [];
    return data.map(
      (row: {
        id: string;
        name: string;
        transport_type: McpTransportType;
        http_config: McpServerConfig["httpConfig"] | null;
        stdio_config: McpServerConfig["stdioConfig"] | null;
        enabled: boolean;
        created_at: number;
        updated_at: number;
      }) => ({
        id: row.id,
        name: row.name,
        transportType: row.transport_type,
        httpConfig: row.http_config ?? undefined,
        stdioConfig: row.stdio_config ?? undefined,
        enabled: row.enabled,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      })
    );
  } catch {
    return [];
  }
}

// ---------- Context ----------

const DEFAULT_STATE: ConnectionState = { status: "idle" };

const McpConnectionContext = createContext<McpConnectionContextValue | null>(
  null
);

export function McpConnectionProvider({ children }: { children: ReactNode }) {
  const [connectionMap, setConnectionMap] = useState<ConnectionMap>({});
  const initializedRef = useRef(false);

  // sessionStorage → state (mount 시 1회)
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const cached = loadCache();
    if (Object.keys(cached).length > 0) {
      setConnectionMap(cached);
    }

    // Supabase에서 서버 목록 로드 후 stale 항목 자동 재연결
    loadServersFromDb().then((servers) => {
      const enabledServers = servers.filter((s) => s.enabled);
      const staleServers = enabledServers.filter((s) => {
        const state = cached[s.id];
        if (!state || state.status === "idle" || state.status === "error")
          return true;
        if (state.probedAt && Date.now() - state.probedAt > STALE_MS)
          return true;
        return false;
      });

      if (staleServers.length > 0) {
        Promise.allSettled(staleServers.map((s) => probeInternal(s)));
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // state → sessionStorage (변경 시)
  useEffect(() => {
    if (!initializedRef.current) return;
    saveCache(connectionMap);
  }, [connectionMap]);

  async function probeInternal(server: McpServerConfig) {
    setConnectionMap((prev) => ({
      ...prev,
      [server.id]: { status: "connecting", probedAt: prev[server.id]?.probedAt },
    }));

    try {
      const res = await fetch("/api/mcp/probe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(server),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const msg = data?.error?.message ?? `HTTP ${res.status}`;
        setConnectionMap((prev) => ({
          ...prev,
          [server.id]: { status: "error", error: msg, probedAt: Date.now() },
        }));
        return;
      }

      const result: McpProbeResult = await res.json();
      const now = Date.now();

      if (result.status === "connected") {
        setConnectionMap((prev) => ({
          ...prev,
          [server.id]: {
            status: "connected",
            capabilities: result.capabilities,
            probedAt: now,
          },
        }));
      } else {
        setConnectionMap((prev) => ({
          ...prev,
          [server.id]: {
            status: "error",
            error: result.error ?? "연결 실패",
            probedAt: now,
          },
        }));
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "네트워크 오류";
      setConnectionMap((prev) => ({
        ...prev,
        [server.id]: { status: "error", error: message, probedAt: Date.now() },
      }));
    }
  }

  const probe = useCallback(async (server: McpServerConfig) => {
    await probeInternal(server);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const probeAll = useCallback(
    async (servers: McpServerConfig[]) => {
      const enabled = servers.filter((s) => s.enabled);
      await Promise.allSettled(enabled.map((s) => probeInternal(s)));
    },
    [] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const getState = useCallback(
    (id: string): ConnectionState => connectionMap[id] ?? DEFAULT_STATE,
    [connectionMap]
  );

  const clearConnection = useCallback((id: string) => {
    setConnectionMap((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  return (
    <McpConnectionContext.Provider
      value={{ connectionMap, probe, probeAll, getState, clearConnection }}
    >
      {children}
    </McpConnectionContext.Provider>
  );
}

export function useMcpConnectionContext(): McpConnectionContextValue {
  const ctx = useContext(McpConnectionContext);
  if (!ctx) {
    throw new Error(
      "useMcpConnectionContext must be used within McpConnectionProvider"
    );
  }
  return ctx;
}
