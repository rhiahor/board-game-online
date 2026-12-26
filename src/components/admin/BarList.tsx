import { Panel } from "@/components/ui";

type BarListProps = { title: string; data: Record<string, number>; total: number; format?: (key: string) => string };

/** สัดส่วนของแต่ละกลุ่ม เรียงมากไปน้อย */
export function BarList({ title, data, total, format = (key) => key }: BarListProps) {
  return (
    <Panel title={title}>
      <ul className="space-y-4">
        {Object.entries(data).sort(([, a], [, b]) => b - a).map(([key, count]) => {
          const percent = total ? (count / total) * 100 : 0;
          return (
            <li key={key}>
              <div className="mb-1.5 flex justify-between gap-3 text-small">
                <span className="min-w-0 break-words font-semibold">{format(key)}</span>
                <span className="shrink-0 tabular-nums text-fg-muted">{count.toLocaleString()} คน ({percent.toFixed(1)}%)</span>
              </div>
              <div aria-hidden className="h-3 overflow-hidden rounded-full border-2 border-ink bg-surface-muted">
                <div className="h-full bg-secondary" style={{ width: `${percent}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
