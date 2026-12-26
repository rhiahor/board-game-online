import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { Heading } from "./Heading";

type PanelProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  title?: ReactNode;
  actions?: ReactNode;
  /** false = เนื้อหาชิดขอบ ใช้กับรายการและตาราง */
  padded?: boolean;
};

/** กล่องข้อมูลที่กดไม่ได้ จึงไม่มีเงา (ของที่กดได้ใช้ Card interactive หรือ Button) */
export function Panel({ title, actions, padded = true, className, children, ...rest }: PanelProps) {
  return (
    <section className={cn("min-w-0 rounded-lg border-2 border-ink bg-surface text-fg", !padded && "overflow-hidden", className)} {...rest}>
      {(title || actions) && (
        <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b-2 border-ink px-4 py-2 md:px-5">
          {title && <Heading level="h3" as="h2">{title}</Heading>}
          {actions}
        </div>
      )}
      {padded ? <div className="p-4 md:p-5">{children}</div> : children}
    </section>
  );
}
