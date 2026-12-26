"use client";

import { PLAYABLE_GAME_IDS } from "@/constants/ito";
import { useState, useEffect, useMemo } from "react";
import { useGames } from "@/lib/hooks/useGames";
import PlayerNameInput from "./components/PlayerNameInput";
import GameSelector from "./components/GameSelector";
import MaxPlayersSelector from "./components/MaxPlayersSelector";
import TimeLimitInput from "./components/TimeLimitInput";
import RulesModal from "./components/RulesModal";
import { Alert, Button } from "@/components/ui";

import RoomEntryLayout from "@/components/rooms/RoomEntryLayout";
import { FaArrowRight } from "react-icons/fa6";
import { getPlayerNameError } from "@/lib/utils/playerName";
import { savePlayerSession } from "@/lib/utils/playerSession";
import { fetchJson } from "@/lib/utils/apiClient";

// API Response Types
interface CreateRoomResponse {
  success: boolean;
  roomId?: string;
  code?: string;
  playerId?: string;
  error?: string;
  details?: string;
}

export default function CreateRoomPage() {
  // Load games from Firestore
  const { games: available, loading: gamesLoading, error: gamesError } = useGames();
  const games = useMemo(() => available.filter(g => PLAYABLE_GAME_IDS.includes(g.id)), [available]);

  const [formData, setFormData] = useState({
    playerName: "",
    gameId: "", // Selected game ID
    maxPlayers: 4,
    timeLimit: 10, // Time limit in minutes (default 10)
  });

  useEffect(() => {
    const name = localStorage.getItem("lastPlayerName");
    if (name && !getPlayerNameError(name)) setFormData(prev => ({ ...prev, playerName: name }));
  }, []);

  const [errors, setErrors] = useState({
    playerName: "",
    gameId: "",
  });

  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [showRulesModal, setShowRulesModal] = useState(false);

  // Get selected game details
  const selectedGame = games.find((game) => game.id === formData.gameId);

  useEffect(() => {
    if (games.length === 1 && !formData.gameId) {
      setFormData(prev => ({ ...prev, gameId: games[0].id, maxPlayers: games[0].maxPlayer,
        timeLimit: games[0].defaultTimeMinutes || 10 }));
    }
  }, [games, formData.gameId]);

  const handlePlayerNameChange = (value: string) => {
    setFormData({ ...formData, playerName: value });

    // Validation
    setErrors({ ...errors, playerName: getPlayerNameError(value) });
  };

  const handleGameChange = (gameId: string) => {
    const game = games.find(g => g.id === gameId);
    if (!game) return;
    setFormData({ ...formData, gameId, maxPlayers: game.maxPlayer, timeLimit: game.defaultTimeMinutes || 10 });

    setErrors({ ...errors, gameId: "" });
  };

  const handleMaxPlayersChange = (value: number) => {
    setFormData({ ...formData, maxPlayers: value });
  };

  const handleTimeLimitChange = (value: number) => {
    setFormData({ ...formData, timeLimit: value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Clear previous errors
    setApiError(null);

    // Validation - Player Name
    const playerNameError = getPlayerNameError(formData.playerName);
    if (playerNameError) {
      setErrors({ ...errors, playerName: playerNameError });
      return;
    }

    // Validation - Game
    if (!selectedGame) {
      setErrors({ ...errors, gameId: "กรุณาเลือกเกม" });
      return;
    }

    // Start loading
    setIsLoading(true);

    try {
      // Call API
      const { data } = await fetchJson<CreateRoomResponse>("/api/rooms/create", {
        playerName: formData.playerName.trim(),
        gameId: formData.gameId,
        maxPlayers: formData.maxPlayers,
        timeLimit: selectedGame?.enableCustomTime ? formData.timeLimit : undefined,
      });

      if (data.success && data.roomId && data.playerId) {
        // Success!
        console.log("✅ Room created:", {
          roomId: data.roomId,
          code: data.code,
          playerId: data.playerId,
        });

        // Save NEW playerId to localStorage
        localStorage.setItem("lastPlayerName", formData.playerName.trim());
        savePlayerSession(data.roomId, data.playerId, data.code);

        console.log("💾 Saved new playerId to localStorage:", data.playerId);

        // Force full page reload to ensure clean state
        window.location.href = `/lobby/${data.roomId}`;
      } else {
        // API returned error
        const errorMsg = data.error || "เกิดข้อผิดพลาดในการสร้างห้อง";
        setApiError(errorMsg);
        console.error("❌ API Error:", data);
      }
    } catch (error) {
      // Network or parsing error
      console.error("❌ Create room error:", error);
      setApiError("ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <RoomEntryLayout mode="create">
      {/* API Error Message */}
      {apiError && (
        <Alert tone="danger" className="mb-6">
          {apiError}
        </Alert>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
        {/* Player Name Input */}
        <PlayerNameInput
          value={formData.playerName}
          onChange={handlePlayerNameChange}
          error={errors.playerName}
          disabled={isLoading}
        />

        {/* Game selection */}
        <GameSelector
          games={games}
          selectedGameId={formData.gameId}
          onChange={handleGameChange}
          onShowRules={() => setShowRulesModal(true)}
          error={errors.gameId}
          loading={gamesLoading}
          disabled={isLoading}
          gamesError={gamesError}
        />

        {selectedGame && <details className="rounded-lg border-2 border-ink p-3">
          <summary className="cursor-pointer font-semibold">ตั้งค่าเพิ่มเติม · สูงสุด {formData.maxPlayers} คน</summary>
          <div className="mt-4 space-y-4">
            <MaxPlayersSelector
              value={formData.maxPlayers}
              onChange={handleMaxPlayersChange}
              selectedGame={selectedGame}
              disabled={isLoading}
            />
            <TimeLimitInput
              value={formData.timeLimit}
              onChange={handleTimeLimitChange}
              selectedGame={selectedGame}
              disabled={isLoading}
            />
          </div>
        </details>}
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={isLoading}
          disabled={
            !!errors.playerName ||
            !!errors.gameId ||
            !formData.playerName.trim() ||
            !selectedGame ||
            isLoading
          }
        >
          {isLoading ? "กำลังสร้างห้อง..." : "สร้างห้องเกม"}
          {!isLoading && <FaArrowRight aria-hidden />}
        </Button>
      </form>

      {/* Info Box */}
      <Alert tone="info" className="mt-6 max-[700px]:hidden md:mt-8">
        <span className="font-semibold">เคล็ดลับ: </span>
        หลังจากสร้างห้องแล้ว คุณจะได้รับรหัสห้อง 6 หลักเพื่อแชร์ให้เพื่อนๆ
        เข้าร่วม
      </Alert>

      {/* Rules Modal */}
      <RulesModal
        isOpen={showRulesModal}
        onClose={() => setShowRulesModal(false)}
        gameName={selectedGame?.name || 'Ito'}
      />
    </RoomEntryLayout>
  );
}
