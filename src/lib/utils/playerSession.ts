const LAST_ROOM = 'lastRoomId';

function roomPlayerKey(roomId: string) {
  return `room_${roomId}_playerId`;
}

export function savePlayerSession(roomId: string, playerId: string, code?: string) {
  localStorage.setItem(roomPlayerKey(roomId), playerId);
  if (code) localStorage.setItem(`room_${roomId}_code`, code);
  localStorage.setItem('playerId', playerId);
  localStorage.setItem(LAST_ROOM, roomId);
}

export function getRoomPlayerId(roomId: string) {
  return localStorage.getItem(roomPlayerKey(roomId));
}

export function lastSession() {
  let roomId = localStorage.getItem(LAST_ROOM);
  // Older clients stored only the last player ID and a per-room mapping.
  const player = localStorage.getItem('playerId');
  if (!roomId && player) {
    const key = Object.keys(localStorage).find(k =>
      /^room_[\w-]+_playerId$/.test(k) && localStorage.getItem(k) === player);
    roomId = key?.slice(5, -9) ?? null;
  }
  if (!roomId || !/^[\w-]+$/.test(roomId) || !getRoomPlayerId(roomId)) return null;
  return { roomId, code: localStorage.getItem(`room_${roomId}_code`) };
}

export function clearRoomPlayerId(roomId: string) {
  if (localStorage.getItem('playerId') === getRoomPlayerId(roomId)) localStorage.removeItem('playerId');
  if (localStorage.getItem(LAST_ROOM) === roomId) localStorage.removeItem(LAST_ROOM);
  localStorage.removeItem(roomPlayerKey(roomId));
  localStorage.removeItem(`room_${roomId}_code`);
}
