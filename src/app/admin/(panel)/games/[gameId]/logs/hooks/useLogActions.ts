import { useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { ask, notify } from '@/components/ui/Notices';
import { db } from '@/lib/firebase/config';
import { deleteGameLogs, updateGameLogAnswer } from '@/lib/firebase/ito';
import type { ItoGameLog } from '@/lib/hooks/useItoGameLogs';

export function useLogActions(refresh: () => void) {
  const [editing, setEditing] = useState<ItoGameLog>();
  const [busy, setBusy] = useState(false);

  /** action คืน false = ไม่สำเร็จ */
  async function run(action: () => Promise<boolean>, done: string, failed: string) {
    setBusy(true);
    try {
      const ok = await action();
      if (ok) refresh();
      notify(ok ? done : failed, ok);
      return ok;
    } catch {
      notify(failed);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function deleteOne(log: ItoGameLog) {
    if (!await ask(`ลบคำตอบ “${log.answer}” ถาวร กู้คืนไม่ได้`, 'ลบคำตอบ', true)) return;
    await run(() => deleteGameLogs([log.id]), 'ลบคำตอบแล้ว', 'ลบคำตอบไม่สำเร็จ ลองอีกครั้ง');
  }

  async function deleteTests(expected: number) {
    const message = `ลบคำตอบทดสอบทั้งหมด ${expected} รายการถาวร กู้คืนไม่ได้\n\nคำตอบทดสอบคือคำตอบที่เป็นตัวเลขอย่างเดียว หรือตัวอักษรสุ่มที่ไม่มีความหมาย`;
    if (!await ask(message, `ลบ ${expected} รายการ`, true)) return;
    const failed = 'ลบคำตอบทดสอบไม่สำเร็จ ลองอีกครั้ง';
    setBusy(true);
    let ids: string[];
    try {
      const tests = await getDocs(query(collection(db, 'ito_game_logs'), where('isTest', '==', true)));
      ids = tests.docs.map(row => row.id);
    } catch {
      setBusy(false);
      return notify(failed);
    }
    if (ids.length !== expected) {
      setBusy(false);
      refresh();
      return notify('จำนวนคำตอบทดสอบเปลี่ยนไป กรุณาตรวจสอบอีกครั้ง');
    }
    await run(() => deleteGameLogs(ids), `ลบคำตอบทดสอบ ${ids.length} รายการแล้ว`, failed);
  }

  async function saveEdit(answer: string) {
    if (!editing) return;
    if (await run(() => updateGameLogAnswer(editing.id, answer), 'แก้ไขคำตอบแล้ว', 'แก้ไขคำตอบไม่สำเร็จ ลองอีกครั้ง')) setEditing(undefined);
  }

  return { busy, editing, startEdit: setEditing, cancelEdit: () => setEditing(undefined), saveEdit, deleteOne, deleteTests };
}
