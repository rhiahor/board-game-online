'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui';
import { lastSession } from '@/lib/utils/playerSession';
import { formatRoomCode } from '@/lib/utils/roomCode';

export default function HomeEntry() {
  const [session, setSession] = useState<ReturnType<typeof lastSession>>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    function sync() { setSession(lastSession()); }
    sync();
    window.addEventListener('pageshow', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('pageshow', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  async function resume() {
    if (!session) return;
    setBusy(true);
    try {
      const { resumeRoom } = await import('@/lib/firebase/resumeRoom');
      const path = await resumeRoom(session.roomId);
      if (path) return location.assign(path);
      setSession(lastSession());
      setNotice('ห้องเดิมปิดแล้วหรือคุณไม่ได้อยู่ในห้องนี้ ขอรหัสใหม่จากเพื่อนได้เลย');
    } catch {
      setNotice('ตรวจสอบห้องไม่ได้ เช็กอินเทอร์เน็ตแล้วลองอีกครั้ง');
    } finally { setBusy(false); }
  }
  return <div className="mt-5 space-y-3">
    {session && <Button loading={busy} disabled={busy} onClick={resume}>
      กลับเข้าห้องเดิม {session.code && formatRoomCode(session.code)}
    </Button>}
    {notice && <p role="status">{notice}</p>}
    <form action="/join-room" className="flex flex-wrap items-center gap-2">
      <input aria-label="รหัสห้อง 6 หลัก" className="min-w-0 w-40 grow rounded-xl border-2 border-ink bg-surface px-3 py-3 text-center font-number text-fg transition-shadow duration-fast focus:shadow-brutal-sm"
        inputMode="numeric" placeholder="รหัสห้อง 6 หลัก" value={formatRoomCode(code)}
        onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
      <input type="hidden" name="code" value={code} />
      <Button type="submit" variant="outline" disabled={!!code && code.length !== 6}>เข้าร่วมห้อง</Button>
    </form>
  </div>;
}
