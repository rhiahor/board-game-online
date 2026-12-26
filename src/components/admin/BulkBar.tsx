import type { ReactNode } from "react";

/** แถบคำสั่งที่ขึ้นมาเมื่อเลือกรายการ ติดด้านบนตอนเลื่อน */
export function BulkBar({ text, children }: { text: string; children: ReactNode }) {
  return (
    <div role="region" aria-label="จัดการรายการที่เลือก"
      className="on-primary sticky top-[calc(4rem+env(safe-area-inset-top))] z-10 flex flex-wrap items-center gap-2 rounded-lg border-2 border-ink bg-primary p-3 text-primary-on lg:top-3">
      <span className="mr-auto font-semibold">{text}</span>
      {children}
    </div>
  );
}
