"use client";

import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";
import { CodeBlock } from "@/components/code-block";

const components: Components = {
  code({ className, children }) {
    const lang = /language-(\w+)/.exec(className ?? "")?.[1] ?? "";
    const isBlock = Boolean(className?.startsWith("language-"));
    const code = String(children).replace(/\n$/, "");

    if (isBlock) {
      return <CodeBlock language={lang} code={code} />;
    }
    return (
      <code className="rounded bg-gray-200 px-1 py-0.5 font-mono text-xs text-gray-800 dark:bg-gray-700 dark:text-gray-200">
        {children}
      </code>
    );
  },
  pre({ children }) {
    return <>{children}</>;
  },
  a({ href, children }) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 underline underline-offset-2 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
      >
        {children}
      </a>
    );
  },
  h1({ children }) {
    return <h1 className="mb-3 mt-5 text-xl font-bold text-gray-900 dark:text-gray-100">{children}</h1>;
  },
  h2({ children }) {
    return <h2 className="mb-2 mt-4 text-lg font-semibold text-gray-900 dark:text-gray-100">{children}</h2>;
  },
  h3({ children }) {
    return <h3 className="mb-2 mt-3 text-base font-semibold text-gray-900 dark:text-gray-100">{children}</h3>;
  },
  p({ children }) {
    return <p className="mb-3 leading-7 last:mb-0">{children}</p>;
  },
  ul({ children }) {
    return <ul className="mb-3 list-disc pl-5 leading-7">{children}</ul>;
  },
  ol({ children }) {
    return <ol className="mb-3 list-decimal pl-5 leading-7">{children}</ol>;
  },
  li({ children }) {
    return <li className="mb-1">{children}</li>;
  },
  blockquote({ children }) {
    return (
      <blockquote className="my-3 border-l-4 border-gray-300 pl-4 text-gray-600 dark:border-gray-600 dark:text-gray-400">
        {children}
      </blockquote>
    );
  },
  table({ children }) {
    return (
      <div className="my-3 overflow-x-auto">
        <table className="min-w-full border-collapse text-sm">{children}</table>
      </div>
    );
  },
  thead({ children }) {
    return <thead className="bg-gray-100 dark:bg-gray-800">{children}</thead>;
  },
  th({ children }) {
    return (
      <th className="border border-gray-200 px-3 py-2 text-left font-semibold dark:border-gray-700">
        {children}
      </th>
    );
  },
  td({ children }) {
    return (
      <td className="border border-gray-200 px-3 py-2 dark:border-gray-700">
        {children}
      </td>
    );
  },
  hr() {
    return <hr className="my-4 border-gray-200 dark:border-gray-700" />;
  },
  strong({ children }) {
    return <strong className="font-semibold text-gray-900 dark:text-gray-100">{children}</strong>;
  },
};

interface MarkdownRendererProps {
  content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="text-sm text-gray-800 dark:text-gray-200">
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </Markdown>
    </div>
  );
}
