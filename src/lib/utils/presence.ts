import type { Player } from '@/types';

export const HEARTBEAT_MS = 10_000;
export const REMOVE_AFTER_MS = 120_000;
/** ทุกคนที่เหลือหายไปนานเท่านี้ = ห้องร้าง ไม่ชวนกลับเข้าห้องอีก */
export const ABANDONED_AFTER_MS = 3 * 60 * 60_000;

export function isAbandoned(players: Player[], self: string | null) {
  const others = players.filter(p => p.id !== self);
  return others.length > 0 && others.every(p => (p.absentMs ?? 0) >= ABANDONED_AFTER_MS);
}

export function presenceAt(age: number): NonNullable<Player['presence']> {
  if (age >= 30_000) return 'offline';
  if (age >= 15_000) return 'reconnecting';
  return 'online';
}

export function presenceLabel(player: Player) {
  if (player.presence === 'reconnecting') return 'กำลังเชื่อมต่อใหม่';
  if (player.isOnline) return 'ออนไลน์';
  const seconds = Math.floor((player.absentMs ?? 0) / 1000);
  if (seconds >= 86400) return `ออฟไลน์ · ${Math.floor(seconds / 86400)} วัน`;
  if (seconds >= 3600) return `ออฟไลน์ · ${Math.floor(seconds / 3600)} ชั่วโมง`;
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
