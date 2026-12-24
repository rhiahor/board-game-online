'use client';

import { LuInfo } from 'react-icons/lu';
import { Game } from '@/types';
import { ITO_GAME_ID } from '@/constants/ito';
import { Alert, Button, Spinner, Text } from '@/components/ui';

interface GameSelectorProps {
  games: Game[];
  selectedGameId: string;
  onChange: (gameId: string) => void;
  onShowRules: () => void;
  error: string;
  loading?: boolean;
  disabled?: boolean;
  gamesError?: string | null;
}

export default function GameSelector({
  games,
  selectedGameId,
  onChange,
  onShowRules,
  error,
  loading = false,
  disabled = false,
  gamesError = null,
}: GameSelectorProps) {
  const selectedGame = games.find((game) => game.id === selectedGameId);
  const isItoGame = selectedGame?.id === ITO_GAME_ID;

  return (
    <div>
      {loading ? (
        <div>
          <Text as="span" variant="small" className="mb-1.5 block font-semibold">
            เลือกเกม *
          </Text>
          <div className="flex h-11 w-full items-center justify-center gap-2 rounded-md border-2 border-ink bg-surface-muted px-4 text-body text-fg-muted">
            <Spinner size="sm" />
            กำลังโหลดรายการเกม...
          </div>
        </div>
      ) : gamesError ? (
        <div>
          <Text as="span" variant="small" className="mb-1.5 block font-semibold">
            เลือกเกม *
          </Text>
          <Alert tone="danger">{gamesError}</Alert>
        </div>
      ) : (
        <fieldset disabled={disabled} className="space-y-2">
          <legend className="mb-2 font-semibold">เลือกเกม</legend>
          {!games.length && <Text>ยังไม่มีเกมเปิดให้เล่น</Text>}
          {games.map(game => (
            <label key={game.id} className={"flex cursor-pointer items-start gap-3 rounded-xl border-2 border-ink p-4 " +
              (selectedGameId === game.id ? "bg-primary text-primary-on" : "bg-surface")}>
              <input type="radio" className="mt-1 h-5 w-5 accent-black" name="game" value={game.id}
                checked={selectedGameId === game.id} onChange={() => onChange(game.id)} />
              <span><strong>{game.name}</strong> · {game.minPlayer}–{game.maxPlayer} คน
                <span className="block text-small">{game.id === ITO_GAME_ID ? "ใบ้คำให้เพื่อนทาย แล้วช่วยกันเรียงเลขจากน้อยไปมาก" : game.description}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
      {error && (
        <Text variant="caption" className="mt-1.5">
          {error}
        </Text>
      )}

      {/* Rules Button - Show only for Ito game */}
      {isItoGame && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          fullWidth
          onClick={onShowRules}
          icon={<LuInfo aria-hidden />}
          className="mt-3"
        >
          กติกาการเล่น
        </Button>
      )}
    </div>
  );
}
