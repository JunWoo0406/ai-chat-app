"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import type {
  McpServerConfig,
  McpTool,
  McpPrompt,
  McpResource,
} from "@/lib/types";
import { useMcpInspector } from "@/hooks/use-mcp-inspector";

export type InspectorMode = "tool" | "prompt" | "resource";

export interface InspectorTarget {
  mode: InspectorMode;
  item: McpTool | McpPrompt | McpResource;
}

interface McpInspectorDialogProps {
  open: boolean;
  onClose: () => void;
  server: McpServerConfig;
  target: InspectorTarget | null;
}

export function McpInspectorDialog({
  open,
  onClose,
  server,
  target,
}: McpInspectorDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        {open && target && (
          <InspectorBody
            key={`${target.mode}-${getTargetKey(target)}`}
            server={server}
            target={target}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function getTargetKey(target: InspectorTarget): string {
  if (target.mode === "resource") {
    return (target.item as McpResource).uri;
  }
  return (target.item as McpTool | McpPrompt).name;
}

function InspectorBody({
  server,
  target,
}: {
  server: McpServerConfig;
  target: InspectorTarget;
}) {
  const { loading, result, callTool, getPrompt, readResource } =
    useMcpInspector();

  switch (target.mode) {
    case "tool":
      return (
        <ToolInspector
          server={server}
          tool={target.item as McpTool}
          loading={loading}
          result={result}
          onExecute={callTool}
        />
      );
    case "prompt":
      return (
        <PromptInspector
          server={server}
          prompt={target.item as McpPrompt}
          loading={loading}
          result={result}
          onExecute={getPrompt}
        />
      );
    case "resource":
      return (
        <ResourceInspector
          server={server}
          resource={target.item as McpResource}
          loading={loading}
          result={result}
          onExecute={readResource}
        />
      );
  }
}

// ---------- Schema Helpers ----------

interface SchemaProperty {
  type?: string;
  description?: string;
  default?: unknown;
  examples?: unknown[];
  enum?: unknown[];
  items?: { type?: string };
}

interface ToolSchema {
  properties?: Record<string, SchemaProperty>;
  required?: string[];
}

function getExampleValue(prop: SchemaProperty): string {
  if (prop.default !== undefined) return String(prop.default);
  if (prop.examples && prop.examples.length > 0) return String(prop.examples[0]);
  if (prop.enum && prop.enum.length > 0) return String(prop.enum[0]);

  switch (prop.type) {
    case "string":
      return "example";
    case "number":
    case "integer":
      return "0";
    case "boolean":
      return "true";
    case "array":
      return "[]";
    case "object":
      return "{}";
    default:
      return "";
  }
}

function getPlaceholder(prop: SchemaProperty): string {
  const parts: string[] = [];
  if (prop.enum && prop.enum.length > 0) {
    parts.push(`[${prop.enum.join(" | ")}]`);
  }
  if (prop.examples && prop.examples.length > 0) {
    parts.push(`예: ${prop.examples.slice(0, 2).join(", ")}`);
  }
  if (prop.default !== undefined) {
    parts.push(`기본값: ${JSON.stringify(prop.default)}`);
  }
  if (parts.length > 0) return parts.join("  ");

  switch (prop.type) {
    case "string":
      return "문자열을 입력하세요";
    case "number":
    case "integer":
      return "숫자를 입력하세요";
    case "boolean":
      return "true 또는 false";
    default:
      return prop.type ?? "값을 입력하세요";
  }
}

function buildExampleJson(
  properties: Record<string, SchemaProperty>,
  requiredFields: string[]
): string {
  const example: Record<string, unknown> = {};
  for (const [key, prop] of Object.entries(properties)) {
    const val = getExampleValue(prop);
    if (val === "" && !requiredFields.includes(key)) continue;

    if (prop.type === "number" || prop.type === "integer") {
      example[key] = Number(val) || 0;
    } else if (prop.type === "boolean") {
      example[key] = val === "true";
    } else if (prop.type === "array") {
      try { example[key] = JSON.parse(val); } catch { example[key] = []; }
    } else if (prop.type === "object") {
      try { example[key] = JSON.parse(val); } catch { example[key] = {}; }
    } else {
      example[key] = val;
    }
  }
  return JSON.stringify(example, null, 2);
}

// ---------- Tool Inspector ----------

interface ToolInspectorProps {
  server: McpServerConfig;
  tool: McpTool;
  loading: boolean;
  result: { success: boolean; data?: unknown; error?: string } | null;
  onExecute: (
    server: McpServerConfig,
    toolName: string,
    args?: Record<string, unknown>
  ) => Promise<unknown>;
}

function ToolInspector({
  server,
  tool,
  loading,
  result,
  onExecute,
}: ToolInspectorProps) {
  const schema = tool.inputSchema as ToolSchema | null;
  const properties = schema?.properties ?? {};
  const requiredFields = schema?.required ?? [];
  const propertyEntries = Object.entries(properties);

  const [useJsonMode, setUseJsonMode] = useState(propertyEntries.length === 0);
  const [jsonInput, setJsonInput] = useState(() =>
    buildExampleJson(properties, requiredFields)
  );
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const [key, prop] of Object.entries(properties)) {
      init[key] = getExampleValue(prop);
    }
    return init;
  });

  const handleExecute = () => {
    let args: Record<string, unknown>;
    if (useJsonMode) {
      try {
        args = JSON.parse(jsonInput);
      } catch {
        return;
      }
    } else {
      args = {};
      for (const [key, val] of Object.entries(fieldValues)) {
        if (val.trim() !== "") {
          const propType = properties[key]?.type;
          if (propType === "number" || propType === "integer") {
            args[key] = Number(val);
          } else if (propType === "boolean") {
            args[key] = val === "true";
          } else {
            args[key] = val;
          }
        }
      }
    }
    onExecute(server, tool.name, args);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Badge variant="secondary">Tool</Badge>
          {tool.name}
        </DialogTitle>
        {tool.description && (
          <DialogDescription>{tool.description}</DialogDescription>
        )}
      </DialogHeader>

      <div className="space-y-4">
        {propertyEntries.length > 0 && (
          <div className="flex items-center gap-2">
            <Button
              variant={useJsonMode ? "outline" : "default"}
              size="sm"
              onClick={() => setUseJsonMode(false)}
            >
              폼 입력
            </Button>
            <Button
              variant={useJsonMode ? "default" : "outline"}
              size="sm"
              onClick={() => setUseJsonMode(true)}
            >
              JSON 입력
            </Button>
          </div>
        )}

        {useJsonMode ? (
          <div className="space-y-2">
            <Label>Arguments (JSON)</Label>
            <Textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              className="font-mono text-xs"
              rows={Math.max(6, Object.keys(properties).length * 2 + 2)}
              placeholder='{"key": "value"}'
            />
          </div>
        ) : (
          propertyEntries.map(([key, prop]) => (
            <div key={key} className="space-y-1">
              <Label className="flex items-center gap-1">
                {key}
                {requiredFields.includes(key) && (
                  <span className="text-destructive">*</span>
                )}
                {prop.type && (
                  <Badge variant="outline" className="ml-1 text-[10px]">
                    {prop.type}
                  </Badge>
                )}
              </Label>
              {prop.description && (
                <p className="text-xs text-muted-foreground">
                  {prop.description}
                </p>
              )}
              {prop.enum && prop.enum.length > 0 && (
                <p className="text-[11px] text-muted-foreground">
                  선택: {prop.enum.map((v) => `"${v}"`).join(", ")}
                </p>
              )}
              <Input
                value={fieldValues[key] ?? ""}
                onChange={(e) =>
                  setFieldValues((prev) => ({ ...prev, [key]: e.target.value }))
                }
                placeholder={getPlaceholder(prop)}
              />
            </div>
          ))
        )}

        {propertyEntries.length === 0 && !useJsonMode && (
          <p className="text-sm text-muted-foreground">
            이 Tool은 인수가 필요하지 않습니다.
          </p>
        )}

        <Button onClick={handleExecute} disabled={loading} className="w-full">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          실행
        </Button>

        <ResultDisplay result={result} />
      </div>
    </>
  );
}

// ---------- Prompt Inspector ----------

interface PromptInspectorProps {
  server: McpServerConfig;
  prompt: McpPrompt;
  loading: boolean;
  result: { success: boolean; data?: unknown; error?: string } | null;
  onExecute: (
    server: McpServerConfig,
    promptName: string,
    args?: Record<string, string>
  ) => Promise<unknown>;
}

function PromptInspector({
  server,
  prompt,
  loading,
  result,
  onExecute,
}: PromptInspectorProps) {
  const args = prompt.arguments ?? [];
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const a of args) {
      init[a.name] = a.description
        ? `example ${a.name}`
        : "example";
    }
    return init;
  });

  const handleExecute = () => {
    const filteredArgs: Record<string, string> = {};
    for (const [key, val] of Object.entries(fieldValues)) {
      if (val.trim() !== "") {
        filteredArgs[key] = val;
      }
    }
    onExecute(server, prompt.name, filteredArgs);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Badge variant="secondary">Prompt</Badge>
          {prompt.name}
        </DialogTitle>
        {prompt.description && (
          <DialogDescription>{prompt.description}</DialogDescription>
        )}
      </DialogHeader>

      <div className="space-y-4">
        {args.map((arg) => (
          <div key={arg.name} className="space-y-1">
            <Label className="flex items-center gap-1">
              {arg.name}
              {arg.required && <span className="text-destructive">*</span>}
            </Label>
            {arg.description && (
              <p className="text-xs text-muted-foreground">
                {arg.description}
              </p>
            )}
            <Input
              value={fieldValues[arg.name] ?? ""}
              onChange={(e) =>
                setFieldValues((prev) => ({
                  ...prev,
                  [arg.name]: e.target.value,
                }))
              }
              placeholder={arg.description ?? `${arg.name} 값을 입력하세요`}
            />
          </div>
        ))}

        {args.length === 0 && (
          <p className="text-sm text-muted-foreground">
            이 Prompt는 인수가 필요하지 않습니다.
          </p>
        )}

        <Button onClick={handleExecute} disabled={loading} className="w-full">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          조회
        </Button>

        <ResultDisplay result={result} />
      </div>
    </>
  );
}

// ---------- Resource Inspector ----------

interface ResourceInspectorProps {
  server: McpServerConfig;
  resource: McpResource;
  loading: boolean;
  result: { success: boolean; data?: unknown; error?: string } | null;
  onExecute: (server: McpServerConfig, uri: string) => Promise<unknown>;
}

function ResourceInspector({
  server,
  resource,
  loading,
  result,
  onExecute,
}: ResourceInspectorProps) {
  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Badge variant="secondary">Resource</Badge>
          {resource.name ?? resource.uri}
        </DialogTitle>
        {resource.description && (
          <DialogDescription>{resource.description}</DialogDescription>
        )}
      </DialogHeader>

      <div className="space-y-4">
        <div className="space-y-1">
          <Label>URI</Label>
          <Input value={resource.uri} readOnly className="bg-muted" />
        </div>

        {resource.mimeType && (
          <div className="flex items-center gap-2">
            <Label>MIME Type:</Label>
            <Badge variant="outline">{resource.mimeType}</Badge>
          </div>
        )}

        <Button
          onClick={() => onExecute(server, resource.uri)}
          disabled={loading}
          className="w-full"
        >
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          읽기
        </Button>

        <ResultDisplay result={result} />
      </div>
    </>
  );
}

// ---------- Result Display ----------

function ResultDisplay({
  result,
}: {
  result: { success: boolean; data?: unknown; error?: string } | null;
}) {
  if (!result) return null;

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2">
        결과
        <Badge variant={result.success ? "default" : "destructive"}>
          {result.success ? "성공" : "오류"}
        </Badge>
      </Label>
      <pre className="max-h-80 overflow-auto rounded-lg border bg-muted/50 p-3 text-xs">
        {result.error
          ? result.error
          : JSON.stringify(result.data, null, 2)}
      </pre>
    </div>
  );
}
