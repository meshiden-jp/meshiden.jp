"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

const CodeBlock = ({ children, ...props }: React.ComponentPropsWithoutRef<"pre">) => {
  const preRef = useRef<HTMLPreElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const [copied, setCopied] = useState(false);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(preRef.current?.textContent ?? "");
      setCopied(true);
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("コピーエラー:", error);
      toast.error("コピーに失敗しました。");
    }
  };

  return (
    <div className="code-block relative">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? "コピーしました" : "コードをコピー"}
        className="no-print absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-md bg-white/10 text-gray-200 transition duration-150 hover:bg-white/20 active:scale-90 motion-reduce:transition-none motion-reduce:active:scale-100"
      >
        <Copy
          aria-hidden="true"
          className={`absolute h-4 w-4 transition duration-200 motion-reduce:transition-none ${copied ? "scale-50 opacity-0" : "scale-100 opacity-100"}`}
        />
        <Check
          aria-hidden="true"
          className={`absolute h-4 w-4 transition duration-200 motion-reduce:transition-none ${copied ? "scale-100 rotate-0 opacity-100" : "scale-50 -rotate-45 opacity-0"}`}
        />
      </button>
      <pre ref={preRef} {...props}>{children}</pre>
    </div>
  );
};

export default CodeBlock;
