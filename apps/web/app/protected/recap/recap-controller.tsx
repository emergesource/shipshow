"use client";

import { useState, useTransition } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Briefcase, Users, FileCode, Share2, Lock, Sparkles } from "lucide-react";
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
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-mono">
          {usageCount} / {isPaid ? "50" : "3"} recaps this month
        </span>
        {!isPaid && (
          <Link
            href="/protected/billing"
            className="text-primary hover:underline font-medium"
          >
            Upgrade for 50/month
          </Link>
        )}
      </div>

      {/* Format buttons */}
      {atLimit && !isPaid ? (
        <Card className="p-8 text-center space-y-3 border-dashed">
          <Lock className="h-8 w-8 text-muted-foreground mx-auto" />
          <p className="font-mono font-semibold">Monthly limit reached</p>
          <p className="text-sm text-muted-foreground">
            You've used all 3 free recaps this month.
          </p>
          <Link href="/protected/billing">
            <Button className="gap-2 mt-1">
              <Sparkles className="h-4 w-4" />
              Upgrade to Ship
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {FORMATS.map((format) => {
            const Icon = FORMAT_ICONS[format];
            const meta = FORMAT_META[format];
            const isLoading = isPending && activeFormat === format;

            return (
              <button
                key={format}
                onClick={() => handleGenerate(format)}
                disabled={isPending}
                className={`text-left p-4 rounded-lg border transition-all ${
                  result?.format === format && !isPending
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/40 hover:bg-accent/50"
                } disabled:opacity-60 disabled:cursor-not-allowed`}
              >
                <div className="flex items-start gap-3">
                  <Icon
                    className={`h-4 w-4 mt-0.5 shrink-0 ${
                      isLoading ? "animate-pulse text-primary" : "text-muted-foreground"
                    }`}
                  />
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-sm font-medium leading-tight">{meta.label}</p>
                    <p className="text-xs text-muted-foreground leading-tight">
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
        <p className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-4 py-3">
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
