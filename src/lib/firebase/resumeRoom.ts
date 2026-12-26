import { getDocFromServer, getDocsFromServer, limit, orderBy, query } from 'firebase/firestore';
import { ABANDONED_AFTER_MS } from '../utils/presence';
import { roomPlayerRef, roomPlayersRef, roomRef } from './refs';
import { clearRoomPlayerId, getRoomPlayerId, savePlayerSession } from '../utils/playerSession';

export async function resumeRoom(roomId: string, remember = true) {
  const playerId = getRoomPlayerId(roomId);
  if (!playerId) return null;
  const [room, member, recent] = await Promise.all([
    getDocFromServer(roomRef(roomId)), getDocFromServer(roomPlayerRef(roomId, playerId)),
    getDocsFromServer(query(roomPlayersRef(roomId), orderBy('lastSeenAt', 'desc'), limit(2))),
  ]);
  if (getRoomPlayerId(roomId) !== playerId) return null;
  // Opening a dead room refreshes our own lease, so judge it by the other players.
  const lastSeen = (recent.docs.find(p => p.id !== playerId) ?? member).get('lastSeenAt')?.toMillis()
    ?? room.get('createdAt')?.toMillis() ?? 0;
  if (!room.exists() || !member.exists() || !['waiting', 'playing'].includes(room.get('status')) ||
      Date.now() - lastSeen >= ABANDONED_AFTER_MS) {
    clearRoomPlayerId(roomId);
    return null;
  }
  if (remember) savePlayerSession(roomId, playerId, room.get('code'));
  return `/${room.get('status') === 'playing' ? 'game' : 'lobby'}/${roomId}`;
}
