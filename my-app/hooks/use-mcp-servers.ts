"use client";

import { useState, useCallback, useEffect } from "react";
import type { McpServerConfig, McpTransportType } from "@/lib/types";
import { supabase } from "@/lib/supabase";

interface McpServerRow {
  id: string;
  name: string;
  transport_type: McpTransportType;
  http_config: McpServerConfig["httpConfig"] | null;
  stdio_config: McpServerConfig["stdioConfig"] | null;
  enabled: boolean;
  created_at: number;
  updated_at: number;
}

function toConfig(row: McpServerRow): McpServerConfig {
  return {
    id: row.id,
    name: row.name,
    transportType: row.transport_type,
    httpConfig: row.http_config ?? undefined,
    stdioConfig: row.stdio_config ?? undefined,
    enabled: row.enabled,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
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

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("mcp_servers")
        .select("*")
        .order("created_at", { ascending: true });

      if (data) setServers(data.map(toConfig));
    }
    load();
  }, []);

  const addServer = useCallback(async (data: McpServerFormData) => {
    const now = Date.now();
    const id = crypto.randomUUID();

    let httpConfig: McpServerConfig["httpConfig"] | null = null;
    let stdioConfig: McpServerConfig["stdioConfig"] | null = null;

    if (data.transportType === "streamable-http") {
      const headers: Record<string, string> = {};
      data.headers?.forEach(({ key, value }) => {
        if (key.trim()) headers[key.trim()] = value;
      });
      httpConfig = {
        url: data.url ?? "",
        ...(Object.keys(headers).length > 0 ? { headers } : {}),
      };
    } else {
      const env: Record<string, string> = {};
      data.env?.forEach(({ key, value }) => {
        if (key.trim()) env[key.trim()] = value;
      });
      stdioConfig = {
        command: data.command ?? "",
        ...(data.args && data.args.length > 0 ? { args: data.args } : {}),
        ...(Object.keys(env).length > 0 ? { env } : {}),
      };
    }

    const { data: inserted } = await supabase
      .from("mcp_servers")
      .insert({
        id,
        name: data.name,
        transport_type: data.transportType,
        http_config: httpConfig,
        stdio_config: stdioConfig,
        enabled: true,
        created_at: now,
        updated_at: now,
      })
      .select()
      .single();

    if (inserted) {
      setServers((prev) => [...prev, toConfig(inserted)]);
    }
  }, []);

  const updateServer = useCallback(
    async (id: string, data: McpServerFormData) => {
      let httpConfig: McpServerConfig["httpConfig"] | null = null;
      let stdioConfig: McpServerConfig["stdioConfig"] | null = null;

      if (data.transportType === "streamable-http") {
        const headers: Record<string, string> = {};
        data.headers?.forEach(({ key, value }) => {
          if (key.trim()) headers[key.trim()] = value;
        });
        httpConfig = {
          url: data.url ?? "",
          ...(Object.keys(headers).length > 0 ? { headers } : {}),
        };
      } else {
        const env: Record<string, string> = {};
        data.env?.forEach(({ key, value }) => {
          if (key.trim()) env[key.trim()] = value;
        });
        stdioConfig = {
          command: data.command ?? "",
          ...(data.args && data.args.length > 0 ? { args: data.args } : {}),
          ...(Object.keys(env).length > 0 ? { env } : {}),
        };
      }

      const now = Date.now();
      const { data: updated } = await supabase
        .from("mcp_servers")
        .update({
          name: data.name,
          transport_type: data.transportType,
          http_config: httpConfig,
          stdio_config: stdioConfig,
          updated_at: now,
        })
        .eq("id", id)
        .select()
        .single();

      if (updated) {
        setServers((prev) =>
          prev.map((s) => (s.id === id ? toConfig(updated) : s))
        );
      }
    },
    []
  );

  const deleteServer = useCallback(async (id: string) => {
    await supabase.from("mcp_servers").delete().eq("id", id);
    setServers((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const toggleServer = useCallback(async (id: string) => {
    setServers((prev) => {
      const target = prev.find((s) => s.id === id);
      if (!target) return prev;

      const newEnabled = !target.enabled;
      const now = Date.now();

      supabase
        .from("mcp_servers")
        .update({ enabled: newEnabled, updated_at: now })
        .eq("id", id)
        .then();

      return prev.map((s) =>
        s.id === id ? { ...s, enabled: newEnabled, updatedAt: now } : s
      );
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
