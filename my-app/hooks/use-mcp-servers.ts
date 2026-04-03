"use client";

import { useState, useCallback, useEffect } from "react";
import type { McpServerConfig, McpTransportType } from "@/lib/types";

const STORAGE_KEY = "mcp-servers";

function loadServers(): McpServerConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as McpServerConfig[]) : [];
  } catch {
    return [];
  }
}

function saveServers(servers: McpServerConfig[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(servers));
  } catch {
    // 저장 실패 시 무시
  }
}

export interface McpServerFormData {
  name: string;
  transportType: McpTransportType;
  url?: string;
  headers?: { key: string; value: string }[];
  command?: string;
  args?: string[];
  env?: { key: string; value: string }[];
}

export function useMcpServers() {
  const [servers, setServers] = useState<McpServerConfig[]>([]);

  // SSR과 클라이언트 하이드레이션을 일치시키기 위해 mount 후 localStorage 로드
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setServers(loadServers()); }, []);

  const addServer = useCallback((data: McpServerFormData) => {
    const now = Date.now();
    const server: McpServerConfig = {
      id: crypto.randomUUID(),
      name: data.name,
      transportType: data.transportType,
      enabled: true,
      createdAt: now,
      updatedAt: now,
    };

    if (data.transportType === "streamable-http") {
      const headers: Record<string, string> = {};
      data.headers?.forEach(({ key, value }) => {
        if (key.trim()) headers[key.trim()] = value;
      });
      server.httpConfig = {
        url: data.url ?? "",
        ...(Object.keys(headers).length > 0 ? { headers } : {}),
      };
    } else {
      const env: Record<string, string> = {};
      data.env?.forEach(({ key, value }) => {
        if (key.trim()) env[key.trim()] = value;
      });
      server.stdioConfig = {
        command: data.command ?? "",
        ...(data.args && data.args.length > 0 ? { args: data.args } : {}),
        ...(Object.keys(env).length > 0 ? { env } : {}),
      };
    }

    setServers((prev) => {
      const next = [...prev, server];
      saveServers(next);
      return next;
    });
  }, []);

  const updateServer = useCallback(
    (id: string, data: McpServerFormData) => {
      setServers((prev) => {
        const next = prev.map((s) => {
          if (s.id !== id) return s;

          const updated: McpServerConfig = {
            ...s,
            name: data.name,
            transportType: data.transportType,
            updatedAt: Date.now(),
            httpConfig: undefined,
            stdioConfig: undefined,
          };

          if (data.transportType === "streamable-http") {
            const headers: Record<string, string> = {};
            data.headers?.forEach(({ key, value }) => {
              if (key.trim()) headers[key.trim()] = value;
            });
            updated.httpConfig = {
              url: data.url ?? "",
              ...(Object.keys(headers).length > 0 ? { headers } : {}),
            };
          } else {
            const env: Record<string, string> = {};
            data.env?.forEach(({ key, value }) => {
              if (key.trim()) env[key.trim()] = value;
            });
            updated.stdioConfig = {
              command: data.command ?? "",
              ...(data.args && data.args.length > 0 ? { args: data.args } : {}),
              ...(Object.keys(env).length > 0 ? { env } : {}),
            };
          }

          return updated;
        });
        saveServers(next);
        return next;
      });
    },
    []
  );

  const deleteServer = useCallback((id: string) => {
    setServers((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveServers(next);
      return next;
    });
  }, []);

  const toggleServer = useCallback((id: string) => {
    setServers((prev) => {
      const next = prev.map((s) =>
        s.id === id ? { ...s, enabled: !s.enabled, updatedAt: Date.now() } : s
      );
      saveServers(next);
      return next;
    });
  }, []);

  return {
    servers,
    addServer,
    updateServer,
    deleteServer,
    toggleServer,
  };
}
