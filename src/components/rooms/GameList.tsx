import { PLAYABLE_GAME_IDS } from "@/constants/ito";
import { useGames } from '@/lib/hooks/useGames';

export default function GameList() {
  const { games: available, loading, error } = useGames();
  const games = available.filter(g => PLAYABLE_GAME_IDS.includes(g.id));
  if (loading || error || !games.length) return <p role="status">{loading ? 'กำลังโหลดเกม…' : error ? 'โหลดเกมไม่ได้ ลองเปิดใหม่อีกครั้ง' : 'ยังไม่มีเกมเปิดให้เล่น'}</p>;
  return <ul className="mt-2 space-y-2">{games.map(game =>
    <li key={game.id}><strong>{game.name}</strong> · {game.minPlayer}–{game.maxPlayer} คน
      {game.description && <p>{game.description}</p>}
    </li>)}</ul>;
}
