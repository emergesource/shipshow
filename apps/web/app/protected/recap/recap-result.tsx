"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Copy, Check, RotateCcw } from "lucide-react";
import { FORMAT_META, type RecapFormat } from "./constants";

interface RecapResultProps {
  text: string;
  format: RecapFormat;
  onRegenerate: () => void;
  isRegenerating: boolean;
}

export function RecapResult({
  text,
  format,
  onRegenerate,
  isRegenerating,
}: RecapResultProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div>
      {/* Red header strip */}
      <div className="bg-[#C0392B] px-4 py-2.5 flex items-center justify-between">
        <p className="text-xs font-mono font-black text-white uppercase tracking-widest">
          {FORMAT_META[format].label}
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 h-7 text-xs text-white/80 hover:text-white hover:bg-white/15"
            onClick={onRegenerate}
            disabled={isRegenerating}
          >
            <RotateCcw
              className={`h-3.5 w-3.5 ${isRegenerating ? "animate-spin" : ""}`}
            />
            {isRegenerating ? "Regenerating…" : "Regenerate"}
          </Button>
          <Button
            size="sm"
            className="gap-1.5 h-7 text-xs bg-white text-[#C0392B] hover:bg-[#F4EEE0] border-0"
            onClick={handleCopy}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </Button>
        </div>
      </div>
      <Card className="p-6 rounded-none border-t-0 border-l-[3px] border-l-[#C0392B]">
        <p className="text-sm leading-relaxed whitespace-pre-wrap">{text}</p>
      </Card>
    </div>
  );
}
