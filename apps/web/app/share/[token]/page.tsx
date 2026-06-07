import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface SharedMessage {
  id: string;
  text: string;
  channel_name: string;
  character_limit: number | null;
}

interface SharedSummary {
  id: string;
  text: string;
  period_start: string | null;
  period_end: string | null;
  created_at: string;
  project_name: string;
  audience_name: string;
  messages: SharedMessage[];
}

async function getSharedSummary(token: string): Promise<SharedSummary | null> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("get_shared_summary", {
    p_share_token: token,
  });

  if (error || !data) {
    return null;
  }

  return data as SharedSummary;
}

function formatDate(date: string, options?: Intl.DateTimeFormatOptions) {
  return new Date(date).toLocaleDateString("en-US", options);
}

export default async function SharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const summary = await getSharedSummary(token);

  if (!summary) {
    notFound();
  }

  const emailMessage = summary.messages?.find(
    (m) => m.channel_name.toLowerCase() === "email"
  );

  const displayText = emailMessage ? emailMessage.text : summary.text;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-6 py-16 space-y-8">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="font-mono text-3xl font-bold">{summary.project_name}</h1>
          <div className="flex items-center gap-3 text-muted-foreground text-sm font-mono flex-wrap">
            <span>For {summary.audience_name}</span>
            {summary.period_start && summary.period_end && (
              <>
                <span>·</span>
                <span>
                  {formatDate(summary.period_start, {
                    month: "short",
                    day: "numeric",
                  })}
                  {" — "}
                  {formatDate(summary.period_end, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="border-t" />

        {/* Content */}
        <div className="space-y-4">
          <p className="text-foreground leading-relaxed whitespace-pre-wrap text-base">
            {displayText}
          </p>
        </div>

        {/* Footer */}
        <div className="border-t pt-6 flex items-center justify-between text-xs text-muted-foreground font-mono">
          <span>
            {formatDate(summary.created_at, {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </span>
          <a
            href="/"
            className="hover:text-foreground transition-colors"
          >
            Powered by Shipshow
          </a>
        </div>
      </div>
    </div>
  );
}
