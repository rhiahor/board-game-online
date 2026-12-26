import { LuPencil, LuTrash2 } from "react-icons/lu";
import { Badge, IconButton, Text } from "@/components/ui";
import type { ItoGameLog } from "@/lib/hooks/useItoGameLogs";
import { formatThaiDateTime as formatDate } from "@/lib/utils/date";

export type LogListProps = {
  logs: ItoGameLog[];
  questions: Record<string, string>;
  onEdit: (log: ItoGameLog) => void;
  onDelete: (log: ItoGameLog) => void;
};

export function LogBadges({ log }: { log: ItoGameLog }) {
  return <>
    {log.isEdited && <Badge tone="warning">แก้ไขแล้ว</Badge>}
    {log.isTest && <Badge>ทดสอบ</Badge>}
  </>;
}

export function LogActions({ log, onEdit, onDelete }: Pick<LogListProps, "onEdit" | "onDelete"> & { log: ItoGameLog }) {
  return <>
    <IconButton variant="ghost" icon={<LuPencil />} label={`แก้ไข ${log.answer}`} onClick={() => onEdit(log)} />
    <IconButton variant="ghost" icon={<LuTrash2 />} label={`ลบ ${log.answer}`} onClick={() => onDelete(log)} />
  </>;
}

/** รายการบนจอเล็ก จอใหญ่ใช้ LogTable */
export function LogCards({ logs, questions, onEdit, onDelete }: LogListProps) {
  return (
    <ul className="divide-y divide-ink/15 md:hidden">
      {logs.map(log => (
        <li key={log.id} className="flex gap-3 px-4 py-3">
          <span className="w-9 shrink-0 font-number text-h3 font-bold tabular-nums">{log.number}</span>
          <div className="min-w-0 flex-1">
            <Text className="break-words font-semibold">{log.answer}</Text>
            <Text variant="small" tone="muted" className="break-words">{questions[log.questionId] || log.questionId}</Text>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Text as="span" variant="caption" tone="muted">{formatDate(log.createdAt)}</Text>
              <LogBadges log={log} />
            </div>
          </div>
          <div className="-mr-2 flex shrink-0 flex-col"><LogActions log={log} onEdit={onEdit} onDelete={onDelete} /></div>
        </li>
      ))}
    </ul>
  );
}
