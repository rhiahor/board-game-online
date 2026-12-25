'use client';

import { useEffect, useState } from 'react';
import { Alert, Button, Modal } from '@/components/ui';
import { heartbeat, HOST_TIMEOUT, reopenRoom, transferHost } from '@/lib/firebase/roomActions';
import { PLAYABLE_GAME_IDS } from '@/constants/ito';
import type { Game, Player, Room } from '@/types';

interface Props {
  room: Room;
  players: Player[];
  playerId: string;
  playing?: boolean;
  finished?: { sessionId: string; games: Game[] };
}

export default function HostControls({ room, players, playerId, finished, playing }: Props) {
  const [expired, setExpired] = useState(false);
  const [dialog, setDialog] = useState<'transfer' | 'games' | null>(null);
  const [target, setTarget] = useState<Player>();
  const [busy, setBusy] = useState(false);
  const [disconnected, setDisconnected] = useState(false);
  const [error, setError] = useState('');
  const host = room.hostId === playerId;
  const seen = Math.max(room.hostSeenAt ?? 0, players.find(p => p.id === room.hostId)?.lastSeenAt ?? 0);
  const candidates = players.filter(p => p.id !== playerId && p.isOnline);
  const hasPeers = players.length > 1;
  useEffect(() => {
    setDialog(null);
    setError('');
  }, [room.hostId]);
  useEffect(() => {
    if (!host || !hasPeers) return;
    const beat = () => {
      if (navigator.onLine) heartbeat(room.id, playerId).then(() => setDisconnected(false), () => setDisconnected(true));
    };
    beat();
    const timer = setInterval(beat, 45_000);
    window.addEventListener('online', beat);
    return () => { clearInterval(timer); window.removeEventListener('online', beat); };
  }, [host, hasPeers, room.id, playerId]);

  useEffect(() => {
    setExpired(false);
    if (host) return;
    // Allow a returning host to renew before offering a takeover.
    const wait = Math.max(10_000, (seen || Date.now()) + HOST_TIMEOUT - Date.now());
    const timer = setTimeout(() => setExpired(true), wait);
    return () => clearTimeout(timer);
  }, [host, seen, room.hostId]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try { await action(); }
    catch (e) { setError(e instanceof Error ? e.message : 'ทำรายการไม่ได้ กรุณาลองอีกครั้ง'); }
    finally { setDialog(null); setBusy(false); }
  }

  const handoff = (next: string) => run(() => transferHost(room.id, room.hostId, playerId, next));
  const replay = (id: string) => run(() => reopenRoom(room.id, finished!.sessionId, playerId, id));
  const alternatives = finished?.games.filter(g => g.id !== room.gameId && PLAYABLE_GAME_IDS.includes(g.id)) ?? [];
  return <div className="space-y-2 text-center">
    {host && disconnected && <Alert tone="danger">ติดต่อห้องไม่ได้ กำลังลองใหม่</Alert>}
    {error && <Alert tone="danger">{error}</Alert>}
    {host && finished && <>
      <Button fullWidth loading={busy} onClick={() => replay(room.gameId)}>เล่นอีกครั้งกับกลุ่มเดิม</Button>
      <p className="text-small">กลับห้องเดิมให้ทุกคนกดพร้อมอีกครั้ง</p>
      {alternatives.length > 0
        ? <Button fullWidth variant="outline" disabled={busy} onClick={() => setDialog('games')}>เปลี่ยนเกม</Button>
        : <p className="text-small text-fg-muted">ยังไม่มีเกมอื่นให้เปลี่ยน</p>}
    </>}
    {!host && finished && <p role="status">รอหัวห้องเลือกเกมต่อไป</p>}
    {host && !playing && candidates.length > 0 && <Button variant="ghost" disabled={busy} onClick={() => { setTarget(undefined); setDialog('transfer'); }}>โอนสิทธิ์หัวห้อง</Button>}
    {!host && expired && <Button variant="outline" loading={busy} onClick={() => handoff(playerId)}>หัวห้องไม่ตอบสนอง · รับช่วงต่อ</Button>}
    <Modal open={!!dialog} title={dialog === 'transfer' ? 'เลือกหัวห้องคนใหม่' : 'เปลี่ยนเกมในห้องเดิม'} onClose={() => setDialog(null)}>
      <div className="space-y-3">
        {dialog === 'transfer' && target ? <>
          <p>โอนสิทธิ์ให้ {target.name} ดูแลห้องแทนคุณใช่ไหม?</p>
          <Button fullWidth variant="outline" disabled={busy} onClick={() => setTarget(undefined)}>ย้อนกลับ</Button>
          <Button fullWidth loading={busy} onClick={() => handoff(target.id)}>ยืนยันการโอน</Button>
        </> : dialog === 'transfer' ? candidates.map(p =>
          <Button key={p.id} fullWidth disabled={busy} onClick={() => setTarget(p)}>{p.name}</Button>
        ) : alternatives.map(g =>
          <Button key={g.id} fullWidth disabled={busy || g.maxPlayer < players.length} onClick={() => replay(g.id)}>{g.name} · {g.minPlayer}–{g.maxPlayer} คน</Button>
        )}
      </div>
    </Modal>
  </div>;
}
