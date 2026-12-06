"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface CopyButtonProps {
  value: string;
  label?: string;
  className?: string;
}

export function CopyButton({ value, label, className = "" }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className={`inline-flex items-center gap-1.5 rounded-md border border-[#E7E5DE] bg-[#F8F7F4] px-2 py-1 text-xs font-medium text-[#575A63] transition hover:border-[#D6D3C9] hover:text-[#141518] ${className}`}
      title="Copy to clipboard"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[#166534]" strokeWidth={1.75} />
          <span className="text-[#166534]">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
          {label ? <span>{label}</span> : null}
        </>
      )}
    </button>
  );
}
