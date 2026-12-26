import Link from "next/link";
import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

type StatProps = { label: string; value?: number | string; hint?: ReactNode; href?: string };

/** ตัวเลขสรุป value ว่าง = กำลังโหลด, มี href = กดได้ (มีเงา) */
export function Stat({ label, value, hint, href }: StatProps) {
  const body = (
    <>
      <p className="text-small text-fg-muted">{label}</p>
      {value === undefined
        ? <Skeleton className="my-2 h-8 w-16" />
        : <p className="font-number text-h1 font-bold tabular-nums md:text-h1-lg">{typeof value === "number" ? value.toLocaleString() : value}</p>}
      {hint && <p className="text-caption text-fg-muted">{hint}</p>}
    </>
  );
  const classes = "block h-full rounded-lg border-2 border-ink bg-surface p-4 text-fg";
  return href ? <Link href={href} className={cn(classes, "brutal-press")}>{body}</Link> : <div className={classes}>{body}</div>;
}

export function StatGrid({ label, children }: { label: string; children: ReactNode }) {
  return <section aria-label={label} className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">{children}</section>;
}
