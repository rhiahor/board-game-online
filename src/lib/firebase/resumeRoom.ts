import { getDocFromServer } from 'firebase/firestore';
import { roomPlayerRef, roomRef } from './refs';
import { clearRoomPlayerId, getRoomPlayerId, savePlayerSession } from '../utils/playerSession';

export async function resumeRoom(roomId: string, remember = true) {
  const playerId = getRoomPlayerId(roomId);
  if (!playerId) return null;
  const [room, member] = await Promise.all([
    getDocFromServer(roomRef(roomId)), getDocFromServer(roomPlayerRef(roomId, playerId)),
  ]);
  if (getRoomPlayerId(roomId) !== playerId) return null;
  if (!room.exists() || !member.exists() || !['waiting', 'playing'].includes(room.get('status'))) {
    clearRoomPlayerId(roomId);
    return null;
  }
  if (remember) savePlayerSession(roomId, playerId, room.get('code'));
  return `/${room.get('status') === 'playing' ? 'game' : 'lobby'}/${roomId}`;
}
