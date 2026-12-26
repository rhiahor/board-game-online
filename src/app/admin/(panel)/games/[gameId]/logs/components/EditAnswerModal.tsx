import { useEffect, useState } from "react";
import { Button, Input, Modal, Text } from "@/components/ui";
import type { ItoGameLog } from "@/lib/hooks/useItoGameLogs";

type Props = { log?: ItoGameLog; busy: boolean; onClose: () => void; onSave: (answer: string) => void };

export function EditAnswerModal({ log, busy, onClose, onSave }: Props) {
  const [answer, setAnswer] = useState("");
  useEffect(() => setAnswer(log?.answer ?? ""), [log]);

  return (
    <Modal open={!!log} onClose={() => !busy && onClose()} title="แก้ไขคำตอบ"
      footer={<>
        <Button variant="outline" onClick={onClose} disabled={busy}>ยกเลิก</Button>
        <Button type="submit" form="edit-answer" loading={busy} disabled={!answer.trim()}>บันทึก</Button>
      </>}>
      <form id="edit-answer" className="space-y-4" onSubmit={e => { e.preventDefault(); if (answer.trim()) onSave(answer.trim()); }}>
        <div>
          <Text variant="small" tone="muted">คำตอบเดิม</Text>
          <Text className="break-words">{log?.answer}</Text>
        </div>
        <Input label="คำตอบใหม่" value={answer} onChange={e => setAnswer(e.target.value)} />
      </form>
    </Modal>
  );
}
