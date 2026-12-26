import { cn } from "@/lib/utils/cn";

/** แท่งแทนเนื้อหาที่กำลังโหลด กำหนดขนาดด้วย className ให้ใกล้ของจริง */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block h-4 animate-pulse rounded-sm bg-fg/10 motion-reduce:animate-none", className)} />;
}

export function SkeletonRows({ rows = 6, label = "กำลังโหลด" }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className="divide-y divide-ink/15">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="space-y-2 px-4 py-4 md:px-5">
          <Skeleton className={i % 2 ? "w-1/2" : "w-2/3"} />
          <Skeleton className="h-3 w-1/4" />
        </div>
      ))}
    </div>
  );
}
