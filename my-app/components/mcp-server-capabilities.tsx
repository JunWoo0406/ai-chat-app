"use client";

import { Wrench, MessageSquare, FileText, Play, Search, BookOpen } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { McpCapabilities, McpTool, McpPrompt, McpResource } from "@/lib/types";
import type { InspectorMode } from "./mcp-inspector-dialog";

interface McpServerCapabilitiesProps {
  capabilities: McpCapabilities;
  onInspect?: (mode: InspectorMode, item: McpTool | McpPrompt | McpResource) => void;
}

function EmptyNotice({ label }: { label: string }) {
  return (
    <p className="py-4 text-center text-xs text-muted-foreground">
      {label}이(가) 없습니다
    </p>
  );
}

export function McpServerCapabilities({
  capabilities,
  onInspect,
}: McpServerCapabilitiesProps) {
  const { tools, prompts, resources } = capabilities;

  return (
    <Tabs defaultValue="tools" className="w-full">
      <TabsList className="w-full justify-start">
        <TabsTrigger value="tools" className="gap-1 text-xs">
          <Wrench size={12} />
          Tools
          {tools.length > 0 && (
            <Badge variant="secondary" className="ml-0.5 h-4 px-1 text-[10px]">
              {tools.length}
            </Badge>
          )}
        </TabsTrigger>
        <TabsTrigger value="prompts" className="gap-1 text-xs">
          <MessageSquare size={12} />
          Prompts
          {prompts.length > 0 && (
            <Badge variant="secondary" className="ml-0.5 h-4 px-1 text-[10px]">
              {prompts.length}
            </Badge>
          )}
        </TabsTrigger>
        <TabsTrigger value="resources" className="gap-1 text-xs">
          <FileText size={12} />
          Resources
          {resources.length > 0 && (
            <Badge variant="secondary" className="ml-0.5 h-4 px-1 text-[10px]">
              {resources.length}
            </Badge>
          )}
        </TabsTrigger>
      </TabsList>

      <TabsContent value="tools" className="mt-2">
        {tools.length === 0 ? (
          <EmptyNotice label="Tool" />
        ) : (
          <ul className="space-y-1.5">
            {tools.map((tool) => (
              <li
                key={tool.name}
                className="flex items-start justify-between gap-2 rounded-md border border-gray-100 px-3 py-2 dark:border-gray-800"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-foreground">
                    {tool.name}
                  </p>
                  {tool.description && (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {tool.description}
                    </p>
                  )}
                </div>
                {onInspect && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 shrink-0 gap-1 px-2 text-[11px]"
                    onClick={() => onInspect("tool", tool)}
                  >
                    <Play size={10} />
                    실행
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </TabsContent>

      <TabsContent value="prompts" className="mt-2">
        {prompts.length === 0 ? (
          <EmptyNotice label="Prompt" />
        ) : (
          <ul className="space-y-1.5">
            {prompts.map((prompt) => (
              <li
                key={prompt.name}
                className="flex items-start justify-between gap-2 rounded-md border border-gray-100 px-3 py-2 dark:border-gray-800"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-foreground">
                    {prompt.name}
                  </p>
                  {prompt.description && (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {prompt.description}
                    </p>
                  )}
                  {prompt.arguments && prompt.arguments.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {prompt.arguments.map((arg) => (
                        <Badge
                          key={arg.name}
                          variant="outline"
                          className="text-[10px]"
                        >
                          {arg.name}
                          {arg.required && " *"}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                {onInspect && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 shrink-0 gap-1 px-2 text-[11px]"
                    onClick={() => onInspect("prompt", prompt)}
                  >
                    <Search size={10} />
                    조회
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </TabsContent>

      <TabsContent value="resources" className="mt-2">
        {resources.length === 0 ? (
          <EmptyNotice label="Resource" />
        ) : (
          <ul className="space-y-1.5">
            {resources.map((resource) => (
              <li
                key={resource.uri}
                className="flex items-start justify-between gap-2 rounded-md border border-gray-100 px-3 py-2 dark:border-gray-800"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-foreground">
                    {resource.name ?? resource.uri}
                  </p>
                  {resource.description && (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {resource.description}
                    </p>
                  )}
                  {resource.mimeType && (
                    <Badge
                      variant="outline"
                      className="mt-1 text-[10px]"
                    >
                      {resource.mimeType}
                    </Badge>
                  )}
                </div>
                {onInspect && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 shrink-0 gap-1 px-2 text-[11px]"
                    onClick={() => onInspect("resource", resource)}
                  >
                    <BookOpen size={10} />
                    읽기
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </TabsContent>
    </Tabs>
  );
}
