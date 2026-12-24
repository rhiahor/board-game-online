import { useEffect, useState } from 'react';
import { collection, getDocsFromServer, limit, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { getRoomPlayerId } from '@/lib/utils/playerSession';
import { resumeRoom } from '@/lib/firebase/resumeRoom';

type Preview = { code: string; message: string; allowed?: boolean; resume?: { href: string; roomId: string } };

async function lookup(code: string): Promise<Preview> {
  const result = await getDocsFromServer(query(collection(db, 'rooms'), where('code', '==', code), limit(1)));
  const row = result.docs[0];
  if (!row) return { code, message: 'ไม่พบห้อง ตรวจสอบรหัสกับเจ้าของห้องอีกครั้ง' };
  const room = row.data();
  const message = `${room.gameType || 'ห้องเกม'} · ${room.currentPlayers}/${room.maxPlayers} คน`;
  if (getRoomPlayerId(row.id)) {
    const path = await resumeRoom(row.id, false);
    if (path) return { code, message, resume: { href: path, roomId: row.id } };
  }
  if (room.status !== 'waiting') return { code, message: 'เกมเริ่มแล้วหรือห้องปิดแล้ว ขอรหัสห้องใหม่จากเพื่อน' };
  if (room.currentPlayers >= room.maxPlayers) return { code, message: 'ห้องเต็มแล้ว ลองขอให้หัวห้องเพิ่มที่นั่ง' };
  return { code, message, allowed: true };
}

export function useRoomPreview(code: string) {
  const [result, setResult] = useState<Preview>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setResult(undefined);
    if (code.length !== 6) return;
    let active = true;
    const timer = setTimeout(() => {
      lookup(code).then(value => { if (active) setResult(value); }).catch(() => {
        if (active) setResult({ code, message: 'ตรวจสอบห้องไม่ได้ เช็กอินเทอร์เน็ตแล้วลองใหม่' });
      });
    }, 200);
    const reconnect = () => setAttempt(n => n + 1);
    window.addEventListener('online', reconnect);
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener('online', reconnect);
    };
  }, [code, attempt]);
  return { preview: result?.code === code ? result : undefined, retry: () => setAttempt(n => n + 1) };
}
