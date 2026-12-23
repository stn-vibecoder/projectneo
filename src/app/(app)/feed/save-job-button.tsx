"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { saveJobToTracker } from "@/lib/actions/applications";
import { cn } from "@/lib/utils";

export function SaveJobButton({
  jobId,
  applicationId,
  signedIn = true,
  compact = false,
}: {
  jobId: string;
  applicationId?: string;
  /** Besøkende sendes til innlogging, og kommer tilbake til stillingen etterpå. */
  signedIn?: boolean;
  /** Rolig utgave til lister: lik bredde på alle rader, og bare ikon på mobil. */
  compact?: boolean;
}) {
  const t = useTranslations("feed");
  const [savedId, setSavedId] = useState(applicationId);
  const [pending, startTransition] = useTransition();

  const size = compact ? "max-sm:size-9 max-sm:px-0 sm:w-[5.5rem]" : undefined;
  const variant = compact ? "secondary" : "primary";
  const label = (text: string) => <span className={compact ? "max-sm:sr-only" : undefined}>{text}</span>;

  if (!signedIn) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(`/jobs/${jobId}`)}`}
        className={cn(buttonVariants({ variant, size: "sm" }), size)}
        title={t("signInToSave")}
      >
        <Bookmark />
        {label(t("saveToTracker"))}
      </Link>
    );
  }

  if (savedId) {
    return (
      <Link href={`/tracker/${savedId}`} className={cn(buttonVariants({ variant: "soft", size: "sm" }), size)} title={t("openInTracker")}>
        <BookmarkCheck />
        {label(t("savedToTracker"))}
      </Link>
    );
  }

  return (
    <Button
      size="sm"
      variant={variant}
      className={size}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await saveJobToTracker(jobId);
          if (res.ok) {
            setSavedId(res.data.applicationId);
            toast.success(t("savedToast"));
          } else {
            toast.error(res.error);
          }
        })
      }
    >
      <Bookmark />
      {label(t("saveToTracker"))}
    </Button>
  );
}
