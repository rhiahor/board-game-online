'use client';

import { useState } from 'react';
import { Alert, Button } from '@/components/ui';
import { ask, notify } from '@/components/ui/Notices';
import { recoverIto } from '@/lib/firebase/recoverIto';
import { REMOVE_AFTER_MS, presenceLabel } from '@/lib/utils/presence';
import type { Room, Player } from '@/types';
import HostControls from './HostControls';

export default function PresenceBanner({ room, players, playerId, minimum }: {
  room: Room; players: Player[]; playerId: string; minimum: number;
}) {
  const [busy, setBusy] = useState(false);
  const absent = players.filter(p => !p.isOnline && p.id !== playerId);
  const enough = players.length - 1 >= minimum;

  async function remove(player: Player, lobby: boolean) {
    const action = lobby ? 'นำออกและกลับห้องรอ' : 'นำออกและเล่นต่อ';
    const detail = lobby ? 'เกมนี้จะจบลง ทุกคนที่เหลือจะกลับห้องรอ'
      : 'เก็บเลขและคำใบ้ที่ส่งแล้ว ทุกคนต้องโหวตหรือกดพร้อมใหม่ ร่างที่ยังไม่ส่งจะหาย';
    if (!await ask('นำ ' + player.name + ' ออกจากห้องใช่ไหม?\n' + detail, action)) return;
    setBusy(true);
    try {
      await recoverIto(room.id, room.gameSessionId!, playerId, players.map(p => p.id), player.id, lobby);
    } catch (error) {
      notify(error instanceof Error ? error.message : 'ทำรายการไม่ได้ กรุณาลองใหม่');
    } finally { setBusy(false); }
  }

  return <>
    <HostControls room={room} players={players} playerId={playerId} playing />
    {absent.length > 0 && <Alert tone="warning" title={'รอผู้เล่นกลับมา · ' + absent.length + ' คน'} className="mb-3">
      {absent.map(p => <div key={p.id} className="mt-1 break-words">
        {p.name} · <span aria-live="off">{presenceLabel(p)}</span>
        {room.hostId === playerId && (p.absentMs ?? 0) >= REMOVE_AFTER_MS &&
          <div className="mt-2 flex flex-wrap gap-2">
            <p className="w-full">{enough ? 'รอต่อได้โดยไม่ต้องกดอะไร' : 'ถ้านำออก ผู้เล่นจะไม่พอเล่นต่อ'}</p>
            {enough && <Button disabled={busy} onClick={() => remove(p, false)}>นำออกและเล่นต่อ</Button>}
            <Button variant="outline" disabled={busy} onClick={() => remove(p, true)}>นำออกและกลับห้องรอ</Button>
          </div>}
      </div>)}
    </Alert>}
  </>;
}
