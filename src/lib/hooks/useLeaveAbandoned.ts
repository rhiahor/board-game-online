import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { notify } from '@/components/ui/Notices';
import { clearRoomPlayerId } from '@/lib/utils/playerSession';
import { isAbandoned } from '@/lib/utils/presence';
import type { Player } from '@/types';

/** ห้องร้าง: พากลับหน้าแรก หน้าที่เปิดค้างไว้จะได้ไม่ส่งสัญญาณไปฐานข้อมูลต่อ */
export function useLeaveAbandoned(roomId: string, playerId: string | null, players: Player[]) {
  const router = useRouter();
  const abandoned = !!playerId && isAbandoned(players, playerId);
  useEffect(() => {
    if (!abandoned) return;
    notify('คนอื่นออกจากห้องไปนานแล้ว สร้างห้องใหม่ได้เลย');
    clearRoomPlayerId(roomId);
    router.replace('/');
  }, [abandoned, roomId, router]);
}
