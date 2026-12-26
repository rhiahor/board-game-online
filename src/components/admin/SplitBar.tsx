const colors = ["bg-secondary", "bg-warning", "bg-success", "bg-fg-subtle"];

type SplitBarProps = { label: string; data: Record<string, number>; format?: (key: string) => string };

/** แถบเดียวแบ่งตามสัดส่วน ใช้เมื่อมีไม่เกิน 4 กลุ่มที่รวมกันได้ 100% */
export function SplitBar({ label, data, format = (key) => key }: SplitBarProps) {
  const rows = Object.entries(data).filter(([, count]) => count > 0).sort(([, a], [, b]) => b - a);
  const total = rows.reduce((sum, [, count]) => sum + count, 0);

  return (
    <div>
      <div aria-hidden className="flex h-8 divide-x-2 divide-ink overflow-hidden rounded-md border-2 border-ink">
        {rows.map(([key, count], i) => <div key={key} className={`min-w-1.5 ${colors[i] ?? colors[3]}`} style={{ flex: `${count} 1 0` }} />)}
      </div>
      <ul aria-label={label} className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-small">
        {rows.map(([key, count], i) => (
          <li key={key} className="flex items-center gap-2">
            <span aria-hidden className={`h-3.5 w-3.5 shrink-0 rounded-sm border-2 border-ink ${colors[i] ?? colors[3]}`} />
            <span className="font-semibold">{format(key)}</span>
            <span className="tabular-nums">{((count / total) * 100).toFixed(1)}%</span>
            <span className="tabular-nums text-fg-muted">{count.toLocaleString()} คน</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
