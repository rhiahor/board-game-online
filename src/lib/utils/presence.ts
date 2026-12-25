import type { Player } from '@/types';

export const HEARTBEAT_MS = 10_000;
export const REMOVE_AFTER_MS = 120_000;

export function presenceAt(age: number): NonNullable<Player['presence']> {
  if (age >= 30_000) return 'offline';
  if (age >= 15_000) return 'reconnecting';
  return 'online';
}

export function presenceLabel(player: Player) {
  if (player.presence === 'reconnecting') return 'กำลังเชื่อมต่อใหม่';
  if (player.isOnline) return 'ออนไลน์';
  const seconds = Math.floor((player.absentMs ?? 0) / 1000);
  return 'ออฟไลน์ · ' + [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
}

export function changes(before: Player[], after: Player[], self: string) {
  const messages: string[] = [];
  for (const old of before) {
    if (old.id === self) continue;
    const next = after.find(p => p.id === old.id);
    if (!next) messages.push(old.name + ' ออกจากห้องแล้ว');
    else if (old.isOnline && !next.isOnline) messages.push(next.name + ' ขาดการเชื่อมต่อ');
    else if (!old.isOnline && next.isOnline) messages.push(next.name + ' กลับมาแล้ว');
  }
  const host = after.find(p => p.isHost);
  if (host && before.some(p => p.isHost && p.id !== host.id)) {
    messages.push((host.id === self ? 'คุณ' : host.name) + ' เป็นหัวห้องคนใหม่');
  }
  return messages;
}
