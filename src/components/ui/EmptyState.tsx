import type { ReactNode } from "react";
import { LuInbox } from "react-icons/lu";
import { Text } from "./Text";

type EmptyStateProps = { title: ReactNode; hint?: ReactNode; icon?: ReactNode; action?: ReactNode };

export function EmptyState({ title, hint, icon = <LuInbox />, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-1 px-4 py-12 text-center">
      <span aria-hidden className="mb-2 text-h1 text-fg-subtle">{icon}</span>
      <Text className="font-semibold">{title}</Text>
      {hint && <Text variant="small" tone="muted">{hint}</Text>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
