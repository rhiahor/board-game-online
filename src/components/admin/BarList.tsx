type BarListProps = {
  label: string;
  data: Record<string, number>;
  total: number;
  format?: (key: string) => string;
  /** ลำดับที่มีความหมายในตัว เช่น ช่วงอายุ ไม่ใส่ = เรียงมากไปน้อย */
  order?: string[];
};

/** สัดส่วนของแต่ละกลุ่ม แถวละบรรทัด กลุ่มที่มากที่สุดสีเข้ม วางใน Panel */
export function BarList({ label, data, total, format = (key) => key, order = [] }: BarListProps) {
  const rest = Object.keys(data).filter(key => !order.includes(key)).sort((a, b) => data[b] - data[a]);
  const rows = [...order, ...rest].map(key => ({ key, count: data[key] ?? 0 }));
  const max = Math.max(1, ...rows.map(row => row.count));

  return (
    <table className="w-full text-small">
      <caption className="sr-only">{label}</caption>
      <thead className="sr-only">
        <tr><th scope="col">กลุ่ม</th><th scope="col">กราฟ</th><th scope="col">สัดส่วน</th><th scope="col">จำนวนคน</th></tr>
      </thead>
      <tbody>
        {rows.map(({ key, count }) => (
          <tr key={key}>
            <th scope="row" title={format(key)} className="max-w-28 truncate py-2 pr-3 text-left font-semibold sm:max-w-40">{format(key)}</th>
            <td aria-hidden className="w-full max-[339px]:hidden">
              <div className="h-4 rounded-sm bg-surface-muted">
                {count > 0 && <div className={`h-full min-w-1 rounded-sm ${count === max ? "bg-secondary" : "bg-secondary/40"}`} style={{ width: `${(count / max) * 100}%` }} />}
              </div>
            </td>
            <td className="pl-3 text-right font-semibold tabular-nums">{(total ? (count / total) * 100 : 0).toFixed(1)}%</td>
            <td className="whitespace-nowrap pl-3 text-right tabular-nums text-fg-muted">{count.toLocaleString()} คน</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
