import { deleteField, getDocs, orderBy, query, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from './config';
import { gameRef, gameSessionRef, roomPlayerRef, roomPlayersRef, roomRef } from './refs';
import { PLAYABLE_GAME_IDS } from '@/constants/ito';

export const HOST_TIMEOUT = 120_000;

export async function heartbeat(roomId: string, hostId: string) {
  const ref = roomRef(roomId);
  await runTransaction(db, async tx => {
    const room = await tx.get(ref);
    if (room.get('hostId') === hostId) tx.update(ref, { hostSeenAt: serverTimestamp() });
  });
}

export async function transferHost(roomId: string, expectedHost: string, actor: string, next: string) {
  const ref = roomRef(roomId);
  const previous = roomPlayerRef(roomId, expectedHost);
  const target = roomPlayerRef(roomId, next);
  await runTransaction(db, async tx => {
    const [room, oldHost, newHost] = await Promise.all([tx.get(ref), tx.get(previous), tx.get(target)]);
    if (room.get('hostId') !== expectedHost || next === expectedHost || !newHost.exists()) {
      throw Error('ข้อมูลห้องเปลี่ยนแล้ว กรุณาตรวจสอบรายชื่ออีกครั้ง');
    }
    const seen = Math.max(room.get('hostSeenAt')?.toMillis() ?? room.get('createdAt')?.toMillis() ?? 0,
      oldHost.get('lastSeenAt')?.toMillis() ?? 0);
    const targetSeen = newHost.get('lastSeenAt')?.toMillis();
    if (targetSeen && Date.now() - targetSeen >= 30_000) throw Error('ผู้เล่นออฟไลน์แล้ว');
    if (actor !== expectedHost && (actor !== next || !seen || Date.now() - seen < HOST_TIMEOUT)) {
      throw Error('หัวห้องกลับมาแล้ว');
    }
    if (oldHost.exists()) tx.update(previous, { isHost: false, isReady: false });
    tx.update(target, { isHost: true, isReady: false });
    tx.update(ref, { hostId: next, hostSeenAt: serverTimestamp(), updatedAt: serverTimestamp() });
  });
}

// Read membership again inside the transaction so a concurrent handoff,
// departure or kick cannot remove the new host or decrement the count twice.
export async function removeMember(roomId: string, id: string, actor: string) {
  const ref = roomRef(roomId);
  const member = roomPlayerRef(roomId, id);
  const candidates = actor === id ? await getDocs(query(roomPlayersRef(roomId), orderBy('joinedAt'))) : null;
  await runTransaction(db, async tx => {
    const [room, player] = await Promise.all([tx.get(ref), tx.get(member)]);
    if (!room.exists() || !player.exists()) return;
    const host = room.get('hostId');
    if (room.get('status') !== 'waiting' || (actor !== id && host !== actor)) throw Error('สถานะห้องเปลี่ยนแล้ว');
    const count = room.get('currentPlayers') - 1;
    if (count <= 0) {
      tx.delete(ref);
    } else if (host === id) {
      let successor;
      for (const candidate of candidates?.docs ?? []) {
        if (candidate.id === id) continue;
        const peer = await tx.get(candidate.ref);
        if (!peer.exists()) continue;
        successor ??= candidate.ref;
        const seen = peer.get('lastSeenAt')?.toMillis() ?? peer.get('joinedAt')?.toMillis();
        if (seen && Date.now() - seen < 30_000) {
          successor = candidate.ref;
          break;
        }
      }
      if (!successor) throw Error('รายชื่อเปลี่ยนแปลง กรุณาลองอีกครั้ง');
      tx.update(successor, { isHost: true, isReady: false });
      tx.update(ref, { hostId: successor.id, currentPlayers: count, hostSeenAt: serverTimestamp(), updatedAt: serverTimestamp() });
    } else {
      tx.update(ref, { currentPlayers: count, updatedAt: serverTimestamp() });
    }
    tx.delete(member);
  });
}

export async function reopenRoom(roomId: string, sessionId: string, actor: string, gameId: string) {
  const ref = roomRef(roomId);
  const members = await getDocs(roomPlayersRef(roomId));
  await runTransaction(db, async tx => {
    const [room, session, game] = await Promise.all([
      tx.get(ref), tx.get(gameSessionRef(sessionId)), tx.get(gameRef(gameId)),
    ]);
    if (room.get('hostId') !== actor || room.get('gameSessionId') !== sessionId ||
        room.get('status') !== 'playing' || session.get('phase') !== 'finished' ||
        session.get('roomId') !== roomId) throw Error('เกมหรือหัวห้องเปลี่ยนไปแล้ว');
    if (!game.exists() || game.get('isActive') === false || !PLAYABLE_GAME_IDS.includes(gameId)) throw Error('เกมนี้ยังไม่เปิดให้เล่น');
    const players = await Promise.all(members.docs.map(m => tx.get(m.ref)));
    if (players.length !== room.get('currentPlayers') || players.some(p => !p.exists()) ||
        !players.some(p => p.id === actor)) throw Error('รายชื่อเปลี่ยนแปลง กรุณาลองใหม่');
    const max = game.get('maxPlayer') || 8;
    if (players.length > max) throw Error('มีผู้เล่นมากเกินจำนวนที่เกมรองรับ');
    for (const player of players) tx.update(player.ref, { isReady: false, isHost: player.id === actor });
    tx.update(ref, {
      status: 'waiting', gameSessionId: deleteField(), gameId, gameType: game.get('name'),
      ...(gameId !== room.get('gameId') ? { timeLimit: game.get('defaultTimeMinutes') || deleteField() } : {}),
      maxPlayers: Math.min(max, Math.max(room.get('maxPlayers'), game.get('minPlayer') || 2)),
      hostSeenAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
  });
}
