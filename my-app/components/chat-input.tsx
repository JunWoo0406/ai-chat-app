"use client";

import { useState, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Send, Square } from "lucide-react";

interface ChatInputProps {
  onSend: (text: string) => void;
  onStop: () => void;
  isLoading: boolean;
  toolSelector?: ReactNode;
}

export function ChatInput({
  onSend,
  onStop,
  isLoading,
  toolSelector,
}: ChatInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  return (
    <div className="border-t border-gray-200 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-900">
      <div className="mx-auto max-w-3xl">
        {toolSelector && <div className="mb-2">{toolSelector}</div>}
        <div className="flex items-end gap-2">
          <div className="flex-1 rounded-xl border border-gray-300 bg-gray-50 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:focus-within:border-blue-400">
            <textarea
              ref={textareaRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onInput={handleInput}
              disabled={isLoading}
              placeholder="메시지를 입력하세요... (Enter로 전송, Shift+Enter로 줄바꿈)"
              rows={1}
              className="w-full resize-none rounded-xl bg-transparent px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:text-gray-100 dark:placeholder-gray-500"
            />
          </div>
          {isLoading ? (
            <button
              onClick={onStop}
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-red-500 text-white transition-colors hover:bg-red-600"
              aria-label="생성 중단"
            >
              <Square size={16} />
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!value.trim()}
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="전송"
            >
              <Send size={16} />
            </button>
          )}
        </div>
      </div>
      <p className="mt-1.5 text-center text-xs text-gray-400 dark:text-gray-600">
        AI는 실수를 할 수 있습니다. 중요한 정보는 직접 확인하세요.
      </p>
    </div>
  );
}
