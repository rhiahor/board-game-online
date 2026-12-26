import type { ReactNode } from "react";
import { LuArrowDown, LuArrowUp, LuArrowUpDown } from "react-icons/lu";
import { formatThaiDateTime as formatDate } from "@/lib/utils/date";
import type { SortField } from "../hooks/useLogFilters";
import { LogActions, LogBadges, type LogListProps } from "./LogCards";

type LogTableProps = LogListProps & {
  sortField: SortField;
  sortDirection: "asc" | "desc";
  onSort: (field: SortField) => void;
};

export function LogTable({ logs, questions, sortField, sortDirection, onSort, onEdit, onDelete }: LogTableProps) {
  const sortable = (field: SortField, label: ReactNode) => {
    const active = sortField === field;
    const Icon = !active ? LuArrowUpDown : sortDirection === "asc" ? LuArrowUp : LuArrowDown;
    return (
      <th scope="col" aria-sort={active ? (sortDirection === "asc" ? "ascending" : "descending") : undefined} className="px-2 first:pl-3">
        <button type="button" onClick={() => onSort(field)} className="flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded px-2 font-semibold hover:bg-fg/10">
          {label}<Icon aria-hidden className={active ? "" : "text-fg-subtle"} />
        </button>
      </th>
    );
  };

  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full text-left text-small">
        <thead className="border-b-2 border-ink bg-surface-muted">
          <tr>
            {sortable("number", "เลข")}
            {sortable("answer", "คำตอบ")}
            <th scope="col" className="px-4 font-semibold">โจทย์</th>
            {sortable("createdAt", "เวลา")}
            <th scope="col" className="px-4"><span className="sr-only">จัดการ</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/15">
          {logs.map(log => (
            <tr key={log.id} className="transition-colors duration-fast hover:bg-surface-muted">
              <td className="py-1.5 pl-5 pr-4 font-number text-h3 font-bold tabular-nums">{log.number}</td>
              <td className="px-4 py-1.5">
                <span className="flex min-w-40 flex-wrap items-center gap-2">
                  <span className="min-w-0 break-words font-semibold">{log.answer}</span><LogBadges log={log} />
                </span>
              </td>
              <td className="px-4 py-1.5 text-fg-muted"><span className="block min-w-32 break-words">{questions[log.questionId] || log.questionId}</span></td>
              <td className="whitespace-nowrap px-4 py-1.5 text-fg-muted">{formatDate(log.createdAt)}</td>
              <td className="py-1.5 pr-3"><span className="flex justify-end"><LogActions log={log} onEdit={onEdit} onDelete={onDelete} /></span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
