import Link from "next/link";
import { Children, type ReactNode } from "react";
import { Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

type StatProps = { label: string; value?: number | string; hint?: ReactNode; href?: string };

/** ตัวเลขสรุป value ว่าง = กำลังโหลด, มี href = กดได้ (มีเงา) */
export function Stat({ label, value, hint, href }: StatProps) {
  const text = typeof value === "number" ? value.toLocaleString() : value;
  const body = (
    <>
      <p className="text-small text-fg-muted">{label}</p>
      {text === undefined
        ? <Skeleton className="my-2 h-8 w-16" />
        : <div className="font-number text-h1 font-bold tabular-nums [container-type:inline-size] md:text-h1-lg">
          {/* ย่อตามความกว้างกล่องและจำนวนตัวอักษร เลขยาวจึงไม่ล้น (1 ตัวกว้างราว 0.64em) */}
          <p className="whitespace-nowrap" style={{ fontSize: `min(1em, ${100 / (text.length * 0.64)}cqi)` }}>{text}</p>
        </div>}
      {hint && <p className="text-caption text-fg-muted">{hint}</p>}
    </>
  );
  const classes = "block h-full rounded-lg border-2 border-ink bg-surface p-4 text-fg";
  return href ? <Link href={href} className={cn(classes, "brutal-press")}>{body}</Link> : <div className={classes}>{body}</div>;
}

/** 3 ตัวเรียงแถวเดียวบนจอกว้าง บนมือถือตัวสุดท้ายเต็มแถว นอกนั้นแถวละ 4 */
export function StatGrid({ label, children }: { label: string; children: ReactNode }) {
  const three = Children.count(children) === 3;
  return (
    <section aria-label={label} className={cn("grid grid-cols-2 gap-3 md:gap-4", three ? "sm:grid-cols-3 max-sm:[&>:last-child]:col-span-2" : "lg:grid-cols-4")}>
      {children}
    </section>
  );
}
