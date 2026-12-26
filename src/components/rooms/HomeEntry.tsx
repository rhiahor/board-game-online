'use client';

import { useEffect, useState } from 'react';
import { LuX } from 'react-icons/lu';
import { Button, IconButton } from '@/components/ui';
import { ask } from '@/components/ui/Notices';
import { clearRoomPlayerId, lastSession } from '@/lib/utils/playerSession';
import { formatRoomCode } from '@/lib/utils/roomCode';

/** ห้องที่เล่นค้างไว้ หายเองเมื่อห้องปิดหรือร้าง */
export function ResumeRoom() {
  const [session, setSession] = useState<ReturnType<typeof lastSession>>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    async function sync() {
      const saved = lastSession();
      setSession(saved);
      if (!saved) return;
      try {
        const { resumeRoom } = await import('@/lib/firebase/resumeRoom');
        await resumeRoom(saved.roomId, false); // ลบห้องที่ใช้ไม่ได้ออกจากเครื่องนี้ให้เอง
        if (active) setSession(lastSession());
      } catch { /* ออฟไลน์: คงปุ่มไว้ให้ลองกดเอง */ }
    }
    void sync();
    const restored = (e: PageTransitionEvent) => { if (e.persisted) void sync(); };
    const changed = () => setSession(lastSession());
    window.addEventListener('pageshow', restored);
    window.addEventListener('storage', changed);
    return () => {
      active = false;
      window.removeEventListener('pageshow', restored);
      window.removeEventListener('storage', changed);
    };
  }, []);

  async function resume() {
    if (!session) return;
    setBusy(true);
    setNotice('');
    try {
      const { resumeRoom } = await import('@/lib/firebase/resumeRoom');
      const path = await resumeRoom(session.roomId);
      if (path) return location.assign(path);
      setSession(lastSession());
      setNotice('ห้องเดิมปิดแล้ว สร้างห้องใหม่หรือขอรหัสจากเพื่อนได้เลย');
    } catch {
      setNotice('ตรวจสอบห้องไม่ได้ เช็กอินเทอร์เน็ตแล้วลองอีกครั้ง');
    }
    setBusy(false);
  }

  async function forget() {
    if (!session || !await ask('ถ้าเกมเริ่มไปแล้ว คุณจะกลับเข้าห้องนี้ไม่ได้อีก', 'ไม่กลับห้องนี้')) return;
    clearRoomPlayerId(session.roomId);
    setSession(lastSession());
  }

  if (!session && !notice) return null;
  return <div>
    {session && <div className="flex flex-wrap items-center gap-2 rounded-lg border-2 border-ink bg-surface py-2 pl-4 pr-2">
      <p className="min-w-28 flex-1 text-small text-fg-muted">
        ห้องที่เล่นค้างไว้
        {session.code && <strong className="block font-number text-body text-fg">{formatRoomCode(session.code)}</strong>}
      </p>
      <Button variant="secondary" className="px-4" loading={busy} onClick={resume}>กลับเข้าห้อง</Button>
      <IconButton variant="danger" icon={<LuX />} label="ไม่กลับห้องนี้" disabled={busy} onClick={forget} />
    </div>}
    {notice && <p role="status" className="mt-2 text-small">{notice}</p>}
  </div>;
}

export function JoinByCode() {
  const [code, setCode] = useState('');
  return <form action="/join-room" className="flex gap-2">
    <input aria-label="รหัสห้อง 6 หลัก" className="h-14 w-0 min-w-0 flex-1 rounded-md border-2 border-ink bg-surface px-3 text-center font-number text-fg transition-shadow duration-fast focus:shadow-brutal-sm"
      inputMode="numeric" placeholder="รหัสห้อง 6 หลัก" value={formatRoomCode(code)}
      onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
    <input type="hidden" name="code" value={code} />
    <Button type="submit" variant="outline" className="h-14 px-4 sm:px-5" disabled={!!code && code.length !== 6}>เข้าร่วมห้อง</Button>
  </form>;
}
