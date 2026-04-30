"use client";

import { useState, useTransition } from "react";
import { Briefcase, Users, FileCode, Share2, Lock } from "lucide-react";
import { RecapResult } from "./recap-result";
import { generateRecap, type RecapResult as RecapResultType, type EvidenceCounts } from "./actions";
import { FORMAT_META, type RecapPeriod, type RecapFormat } from "./constants";
import Link from "next/link";

const FORMAT_ICONS: Record<RecapFormat, React.ComponentType<{ className?: string }>> = {
  "client-update": Briefcase,
  standup: Users,
  "release-notes": FileCode,
  "build-in-public": Share2,
};

const FORMATS: RecapFormat[] = [
  "client-update",
  "standup",
  "release-notes",
  "build-in-public",
];

interface RecapControllerProps {
  period: RecapPeriod;
  evidence: EvidenceCounts;
  isPaid: boolean;
  usageCount: number;
  usageLimit: number;
  projectId?: string;
}

export function RecapController({
  period,
  evidence,
  isPaid,
  usageCount,
  usageLimit,
  projectId,
}: RecapControllerProps) {
  const [result, setResult] = useState<RecapResultType | null>(null);
  const [activeFormat, setActiveFormat] = useState<RecapFormat | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const atLimit = usageCount >= usageLimit;

  function handleGenerate(format: RecapFormat) {
    setActiveFormat(format);
    setError(null);
    startTransition(async () => {
      const res = await generateRecap(period, format, projectId);
      if (res.error) {
        setError(res.error);
        setResult(null);
      } else {
        setResult(res);
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Usage indicator */}
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs text-[#1A1A1A]/30">
          {usageCount} / {isPaid ? "50" : "3"} recaps this month
        </span>
        {!isPaid && (
          <Link
            href="/protected/settings"
            className="font-mono text-xs font-bold text-[#C0392B] hover:underline"
          >
            Upgrade for 50/month
          </Link>
        )}
      </div>

      {/* Format buttons */}
      {atLimit && !isPaid ? (
        <div className="border-2 border-[#1A1A1A]/20 border-dashed p-8 text-center space-y-4">
          <Lock className="h-8 w-8 text-[#1A1A1A]/20 mx-auto" />
          <p className="font-mono font-black text-[#1A1A1A]">Monthly limit reached</p>
          <p className="text-sm text-[#1A1A1A]/50">
            You've used all 3 free recaps this month.
          </p>
          <Link
            href="/protected/settings"
            className="inline-flex items-center gap-2 bg-[#1A1A1A] text-[#F4EEE0] font-black text-sm px-6 py-2.5 hover:bg-[#C0392B] transition-colors mt-2"
          >
            Upgrade to Ship
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {FORMATS.map((format) => {
            const Icon = FORMAT_ICONS[format];
            const meta = FORMAT_META[format];
            const isLoading = isPending && activeFormat === format;
            const isActive = result?.format === format && !isPending;

            return (
              <button
                key={format}
                onClick={() => handleGenerate(format)}
                disabled={isPending}
                className={`text-left p-4 border-2 transition-all ${
                  isActive
                    ? "border-[#C0392B] bg-[#C0392B] text-white"
                    : isLoading
                    ? "border-[#C0392B] bg-transparent"
                    : "border-[#1A1A1A]/20 hover:border-[#1A1A1A] bg-transparent"
                } disabled:opacity-60 disabled:cursor-not-allowed`}
              >
                <div className="flex items-start gap-3">
                  <Icon
                    className={`h-4 w-4 mt-0.5 shrink-0 ${
                      isLoading
                        ? "animate-pulse text-[#C0392B]"
                        : isActive
                        ? "text-white"
                        : "text-[#1A1A1A]/30"
                    }`}
                  />
                  <div className="space-y-0.5 min-w-0">
                    <p className={`text-sm font-black leading-tight ${
                      isActive ? "text-white" : "text-[#1A1A1A]"
                    }`}>{meta.label}</p>
                    <p className={`text-xs leading-tight ${
                      isActive ? "text-white/60" : "text-[#1A1A1A]/40"
                    }`}>
                      {isLoading ? "Generating…" : meta.description}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Error state */}
      {error && (
        <p className="text-sm text-destructive border-l-4 border-destructive bg-destructive/5 px-4 py-3 font-mono">
          {error}
        </p>
      )}

      {/* Result */}
      {result && !isPending && (
        <RecapResult
          text={result.text}
          format={result.format}
          onRegenerate={() => handleGenerate(result.format)}
          isRegenerating={isPending}
        />
      )}
    </div>
  );
}
