"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { regenerateMessage, deleteMessage, sendEmail } from "@/app/protected/messages/actions";
import { Loader2, Copy, RotateCw, Trash2, Check, Mail } from "lucide-react";

interface MessageCardProps {
  message: {
    id: string;
    text: string;
    sent_at: string | null;
    channels: {
      id: string;
      name: string;
      character_limit: number | null;
    };
  };
}

export function MessageCard({ message }: MessageCardProps) {
  const router = useRouter();
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Email send state
  const [sendOpen, setSendOpen] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sentAt, setSentAt] = useState<string | null>(message.sent_at);

  const isEmailChannel = message.channels.name.toLowerCase() === "email";

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      console.error("Failed to copy");
    }
  }

  async function handleRegenerate() {
    setIsRegenerating(true);
    setError(null);

    const result = await regenerateMessage(message.id);

    if (result?.error) {
      setError(result.error);
    } else {
      router.refresh();
    }

    setIsRegenerating(false);
  }

  async function handleDelete() {
    if (!deleteConfirm) {
      setDeleteConfirm(true);
      return;
    }

    setIsDeleting(true);
    setError(null);

    const result = await deleteMessage(message.id);

    if (result?.error) {
      setError(result.error);
      setIsDeleting(false);
      setDeleteConfirm(false);
    } else {
      router.refresh();
    }
  }

  async function handleSendEmail() {
    if (!recipientEmail) return;

    setIsSending(true);
    setSendError(null);

    const result = await sendEmail(message.id, recipientEmail);

    if (result?.error) {
      setSendError(result.error);
      setIsSending(false);
    } else {
      setSentAt(new Date().toISOString());
      setSendOpen(false);
      setRecipientEmail("");
      setIsSending(false);
    }
  }

  const isOverLimit =
    message.channels.character_limit &&
    message.text.length > message.channels.character_limit;

  return (
    <Card className="p-5">
      <div className="space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-mono font-semibold">{message.channels.name}</h4>
              {message.channels.character_limit && (
                <span
                  className={`text-xs font-mono ${
                    isOverLimit ? "text-destructive" : "text-muted-foreground"
                  }`}
                >
                  {message.text.length}/{message.channels.character_limit}
                </span>
              )}
              {sentAt && (
                <span className="text-xs font-mono text-green-600 dark:text-green-400">
                  Sent {new Date(sentAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </span>
              )}
            </div>
            {isOverLimit && (
              <p className="text-xs text-destructive">Message exceeds character limit</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isEmailChannel && (
              <Dialog open={sendOpen} onOpenChange={setSendOpen}>
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    disabled={isRegenerating || isDeleting}
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Send
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle className="font-mono">Send email</DialogTitle>
                    <DialogDescription>
                      Deliver this update directly to your client's inbox
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium font-mono">
                        Recipient email
                      </label>
                      <Input
                        type="email"
                        placeholder="client@example.com"
                        value={recipientEmail}
                        onChange={(e) => setRecipientEmail(e.target.value)}
                        disabled={isSending}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSendEmail();
                        }}
                        className="font-mono"
                      />
                    </div>

                    {sendError && (
                      <p className="text-sm text-destructive">{sendError}</p>
                    )}

                    <div className="flex items-center gap-2 justify-end">
                      <Button
                        variant="outline"
                        onClick={() => setSendOpen(false)}
                        disabled={isSending}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleSendEmail}
                        disabled={!recipientEmail || isSending}
                        className="gap-2"
                      >
                        {isSending ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Sending...
                          </>
                        ) : (
                          "Send"
                        )}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="gap-2"
              disabled={isRegenerating || isDeleting}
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
            <Button
              variant="outline"
              size="sm"
              onClick={handleRegenerate}
              disabled={isRegenerating || isDeleting}
            >
              {isRegenerating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RotateCw className="h-3.5 w-3.5" />
              )}
            </Button>
            <Button
              variant={deleteConfirm ? "destructive" : "outline"}
              size="sm"
              onClick={handleDelete}
              disabled={isRegenerating || isDeleting}
            >
              {isDeleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>
        </div>

        {/* Message Text */}
        <p className="text-foreground leading-relaxed whitespace-pre-wrap">
          {message.text}
        </p>

        {error && <div className="text-sm text-destructive">{error}</div>}

        {deleteConfirm && (
          <p className="text-sm text-muted-foreground">
            Click delete again to confirm
          </p>
        )}
      </div>
    </Card>
  );
}
