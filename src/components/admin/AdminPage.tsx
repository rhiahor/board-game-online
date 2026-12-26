import type { ReactNode } from "react";
import { LuArrowLeft } from "react-icons/lu";
import { Button, Heading, Text } from "@/components/ui";

type AdminPageProps = { title: ReactNode; description?: ReactNode; back?: { href: string; label: string }; actions?: ReactNode; children: ReactNode };

/** หัวหน้าเพจและระยะห่างมาตรฐานของทุกหน้าในหลังบ้าน */
export function AdminPage({ title, description, back, actions, children }: AdminPageProps) {
  return (
    <>
      {back && <Button href={back.href} variant="ghost" size="sm" icon={<LuArrowLeft aria-hidden />} className="-ml-3 mb-1">{back.label}</Button>}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 md:mb-6">
        <div className="min-w-0">
          <Heading level="h1" className="break-words">{title}</Heading>
          {description && <Text variant="small" tone="muted" className="mt-1">{description}</Text>}
        </div>
        {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
      </div>
      <div className="space-y-5 md:space-y-6">{children}</div>
    </>
  );
}
