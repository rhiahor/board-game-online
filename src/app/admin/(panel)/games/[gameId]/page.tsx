'use client';

import { notify } from "@/components/ui/Notices";
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { getDoc, updateDoc } from 'firebase/firestore';
import { gameRef } from '@/lib/firebase/refs';
import { LuChartColumn, LuList } from 'react-icons/lu';
import { AdminPage } from '@/components/admin';
import { Button, Input, Panel, SkeletonRows, Switch, Text } from '@/components/ui';
import { ITO_GAME_ID } from '@/constants/ito';

interface Game {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  minPlayer: number;
  maxPlayer: number;
  isActive?: boolean;
}

export default function GameManagementPage() {
  const router = useRouter();
  const params = useParams();
  const gameId = params.gameId as string;

  const [game, setGame] = useState<Game | null>(null);
  const [minPlayer, setMinPlayer] = useState<number>(1);
  const [maxPlayer, setMaxPlayer] = useState<number>(1);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [saving, setSaving] = useState(false);

  // Load game data
  useEffect(() => {
    if (!gameId) return;

    const loadGame = async () => {
      try {
        const gameDoc = await getDoc(gameRef(gameId));
        if (gameDoc.exists()) {
          const gameData = { id: gameDoc.id, ...gameDoc.data() } as Game;
          setGame(gameData);
          setMinPlayer(gameData.minPlayer ?? 1);
          setMaxPlayer(gameData.maxPlayer ?? 1);
          setIsActive(gameData.isActive ?? true);
        } else {
          notify('ไม่พบข้อมูลเกม');
          router.push('/admin');
        }
      } catch (error) {
        console.error('Error loading game:', error);
        notify('เกิดข้อผิดพลาดในการโหลดข้อมูล');
      }
    };

    loadGame();
  }, [gameId, router]);

  // Save player range
  const handleSave = async () => {
    if (!game) return;

    // Validation
    if (minPlayer < 1) {
      notify('จำนวนผู้เล่นขั้นต่ำต้องมากกว่า 0');
      return;
    }

    if (maxPlayer < minPlayer) {
      notify('จำนวนผู้เล่นสูงสุดต้องมากกว่าหรือเท่ากับจำนวนขั้นต่ำ');
      return;
    }

    setSaving(true);
    try {
      await updateDoc(gameRef(gameId), {
        minPlayer: minPlayer,
        maxPlayer: maxPlayer,
        isActive: isActive,
      });
      notify('บันทึกสำเร็จ', true);
    } catch (error) {
      console.error('Error saving:', error);
      notify('เกิดข้อผิดพลาดในการบันทึก');
    } finally {
      setSaving(false);
    }
  };

  const back = { href: '/admin', label: 'ภาพรวม' };
  if (!game) return <AdminPage title="ตั้งค่าเกม" back={back}><Panel padded={false}><SkeletonRows rows={4} /></Panel></AdminPage>;

  return (
    <AdminPage title={game.name} description={game.description} back={back}>
      <div className="grid items-start gap-5 md:gap-6 lg:grid-cols-[3fr_2fr]">
        <Panel title="ตั้งค่าการเล่น">
          <form className="space-y-5" onSubmit={e => { e.preventDefault(); void handleSave(); }} noValidate>
            <div className="grid grid-cols-2 gap-4">
              <Input label="ผู้เล่นขั้นต่ำ" type="number" inputMode="numeric" min="1" value={minPlayer || ''} onChange={e => setMinPlayer(Number(e.target.value) || 1)} />
              <Input label="ผู้เล่นสูงสุด" type="number" inputMode="numeric" min="1" value={maxPlayer || ''} onChange={e => setMaxPlayer(Number(e.target.value) || 1)} />
            </div>
            <div className="flex items-center gap-3">
              <Switch label="เปิดใช้เกมนี้" checked={isActive} onChange={setIsActive} />
              <div>
                <Text className="font-semibold">{isActive ? 'เปิดใช้' : 'ปิดอยู่'}</Text>
                <Text variant="small" tone="muted">{isActive ? 'ผู้เล่นเลือกเกมนี้ได้' : 'ซ่อนจากหน้าสร้างห้อง'}</Text>
              </div>
            </div>
            <Button type="submit" loading={saving}>บันทึกการตั้งค่า</Button>
          </form>
        </Panel>

        <div className="space-y-5 md:space-y-6">
          {gameId === ITO_GAME_ID && (
            <Panel title="เนื้อหาและข้อมูล">
              <div className="grid gap-3">
                <Button variant="outline" href="/admin/ito/questions" icon={<LuList aria-hidden />}>จัดการโจทย์</Button>
                <Button variant="outline" href={`/admin/games/${gameId}/logs`} icon={<LuChartColumn aria-hidden />}>ดูประวัติการเล่น</Button>
              </div>
            </Panel>
          )}
          {game.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- รูปมาจาก URL ภายนอกที่ admin ใส่เอง
            <img src={game.imageUrl} alt={`ภาพปก ${game.name}`} className="max-h-64 w-full rounded-lg border-2 border-ink object-cover" />
          )}
        </div>
      </div>
    </AdminPage>
  );
}
