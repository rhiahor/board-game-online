import { collection, deleteField, doc, runTransaction, serverTimestamp, updateDoc } from 'firebase/firestore';
import { ITO_GAME_ID } from '@/constants/ito';
import { REMOVE_AFTER_MS } from '@/lib/utils/presence';
import { createAnswerId } from '@/lib/utils/voteUtils';
import { db } from './config';
import { gameRef, gameSessionRef, roomPlayerRef, roomRef, sessionSubdocRef } from './refs';

export async function recoverIto(roomId: string, sessionId: string, host: string,
  ids: string[], target: string, toLobby: boolean) {
  const ref = roomRef(roomId);
  const old = gameSessionRef(sessionId);
  const next = doc(collection(db, 'game_sessions'));
  const remaining = ids.filter(id => id !== target);
  const changed = 'สถานะห้องเปลี่ยนแล้ว กรุณาตรวจสอบอีกครั้ง';
  if (host === target || !ids.includes(target) || !ids.includes(host) || new Set(ids).size !== ids.length) {
    throw Error(changed);
  }

  // Compare two server timestamps, never the host device's wall clock.
  await updateDoc(roomPlayerRef(roomId, host), { lastSeenAt: serverTimestamp() });
  await runTransaction(db, async tx => {
    const [room, session, game] = await Promise.all([tx.get(ref), tx.get(old), tx.get(gameRef(ITO_GAME_ID))]);
    if (room.get('hostId') !== host || room.get('gameSessionId') !== sessionId ||
        room.get('gameId') !== ITO_GAME_ID || room.get('status') !== 'playing' ||
        room.get('currentPlayers') !== ids.length || session.get('roomId') !== roomId ||
        session.get('status') !== 'playing' || session.get('phase') === 'finished' || !game.exists()) throw Error(changed);
    const players = await Promise.all(ids.map(id => tx.get(roomPlayerRef(roomId, id))));
    if (players.some(p => !p.exists())) throw Error(changed);
    const member = players[ids.indexOf(target)];
    const now = players[ids.indexOf(host)].get('lastSeenAt')?.toMillis();
    const last = member.get('lastSeenAt')?.toMillis() ?? member.get('joinedAt')?.toMillis();
    if (!now || !last || now - last < REMOVE_AFTER_MS) throw Error('ผู้เล่นกลับมาแล้วหรือยังออฟไลน์ไม่ครบ 2 นาที');
    if (toLobby) {
      for (const p of players) if (p.id !== target) tx.update(p.ref, { isReady: false });
      tx.update(ref, { status: 'waiting', gameSessionId: deleteField(), hostSeenAt: serverTimestamp() });
    } else {
      if (remaining.length < (game.get('minPlayer') || 2)) throw Error('ผู้เล่นไม่พอ กรุณากลับห้องรอ');
      if (!['writing', 'voting', 'levelComplete'].includes(session.get('phase'))) throw Error('รอเฉลยจบแล้วลองอีกครั้ง');
      // Isolate pending votes and late writes from the old roster. Copy only
      // surviving cards and recompute level completion from their actual flags.
      const level = session.get('currentLevel');
      if (!Number.isInteger(level) || level < 1 || level > 3) throw Error(changed);
      const cards = await Promise.all(remaining.flatMap(id => Array.from({ length: level }, (_, i) =>
        tx.get(sessionSubdocRef(sessionId, 'player_answers', createAnswerId(id, i))))));
      if (!cards.length || cards.some(c => !c.exists())) throw Error(changed);
      const revealed = cards.filter(c => c.get('isRevealed')).map(c => c.get('number')).sort((a,b) => a-b);
      const complete = revealed.length === cards.length;
      const won = complete && level >= session.get('totalLevels');
      tx.set(next, {
        ...session.data(), id: next.id, totalRounds: cards.length,
        currentRound: Math.min(session.get('currentRound'), revealed.length + 1),
        revealedNumbers: revealed, lastRevealResult: null, phaseEndTime: null,
        phase: won ? 'finished' : complete ? 'levelComplete' : 'writing',
        status: won ? 'won' : 'playing', updatedAt: serverTimestamp(),
      });
      for (const card of cards) tx.set(sessionSubdocRef(next.id, 'player_answers', card.id), card.data()!);
      tx.update(ref, { gameSessionId: next.id });
    }
    tx.delete(member.ref);
    tx.update(ref, { currentPlayers: remaining.length, updatedAt: serverTimestamp() });
  });
}
