/**
 * ITO Game Component (Refactored)
 * เกมความสามัคคี - เรียงลำดับตัวเลขโดยการสื่อสาร
 */

"use client";

import { notify } from "@/components/ui/Notices";
import { cue } from "@/components/mobile/feedback";
import { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { useItoGame } from "@/lib/hooks/useItoGame";
import { useVotes } from "@/lib/hooks/useVotes";
import { useReadyStatus } from "@/lib/hooks/useReadyStatus";
import {
  submitPlayerAnswer,
  unsendPlayerAnswer,
  submitVote,
  startVotingPhase,
  updateSessionPhase,
} from "@/lib/firebase/ito";
import { getUniquePlayerIds } from "@/lib/utils/playerStatusUtils";
import { createAnswerId, parseAnswerId } from "@/lib/utils/voteUtils";
import { requestJson } from "@/lib/utils/apiClient";

// Components
import { REVEAL_SECONDS } from "@/constants/ito";
import { Button, Spinner } from "@/components/ui";
import GameHeader from "./ito/GameHeader";
import WritingPhase from "./ito/phases/WritingPhase";
import VotingPhase from "./ito/phases/VotingPhase";
import RevealPhase from "./ito/phases/RevealPhase";
import LevelCompletePhase from "./ito/phases/LevelCompletePhase";
import FinishedPhase from "./ito/phases/FinishedPhase";

interface ItoGameProps {
  presence: React.ReactNode;
  finishActions: React.ReactNode;
  sessionId: string;
  playerId: string;
}

// Extended type for answers with answerIndex
type ItoPlayerAnswerWithIndex = {
  playerId: string;
  playerName: string;
  number: number;
  answer: string;
  submittedAt?: Date;
  isRevealed: boolean;
  answerIndex: number;
};

export default function ItoGame({ sessionId, playerId, finishActions, presence }: ItoGameProps) {
  const { gameState, playerAnswers, myAnswers, loading } = useItoGame(
    sessionId,
    playerId
  );
  const { votes, voteCount, loading: votesLoading } = useVotes(sessionId);
  const { readyPlayers, readyCount } = useReadyStatus(sessionId);

  const [hidden, setHidden] = useState(false);
  const [answers, setAnswers] = useState<{ [answerIndex: number]: string }>({});
  const [selectedAnswerId, setSelectedAnswerId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [revealing, setRevealing] = useState(false);

  const prevAnswersRef = useRef<string>("");
  const prevLevelRef = useRef<number>(0);
  const mountTimeRef = useRef<number>(Date.now());

  // ค่า primitive สำหรับ effect deps (gameState เป็น object ใหม่ทุก snapshot)
  const currentLevel = gameState?.currentLevel;
  const phase = gameState?.phase;
  const phaseEndTimeMs = gameState?.phaseEndTime?.getTime();

  const lastCueRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!phase) return;
    const key = phase + ":" + currentLevel;
    if (lastCueRef.current && lastCueRef.current !== key) cue();
    lastCueRef.current = key;
  }, [phase, currentLevel]);

  const draftKey = "ito-draft:" + sessionId + ":" + playerId + ":" + currentLevel;
  useEffect(() => {
    if (!currentLevel) return;
    if (phase !== "voting") setSelectedAnswerId(null);
    if (phase !== "writing") sessionStorage.removeItem(draftKey);
    if (prevLevelRef.current === currentLevel) return;
    prevLevelRef.current = currentLevel;
    prevAnswersRef.current = "";
    let saved = {};
    try { saved = JSON.parse(sessionStorage.getItem(draftKey) || "{}"); }
    catch { sessionStorage.removeItem(draftKey); }
    setAnswers(saved);
  }, [currentLevel, draftKey, phase]);

  function saveDraft(next: Record<number, string>) {
    setAnswers(next);
    sessionStorage.setItem(draftKey, JSON.stringify(next));
  }

  // Auto-fill answers if already submitted
  useEffect(() => {
    if (!gameState || myAnswers.length === 0) return;

    const answersWithIndex = myAnswers as unknown as ItoPlayerAnswerWithIndex[];
    const expectedAnswersCount = gameState.currentLevel;

    if (myAnswers.length !== expectedAnswersCount) {
      return;
    }

    const hasStaleData = answersWithIndex.some(
      (ans) => ans.answer !== "" && !ans.submittedAt
    );

    if (hasStaleData) {
      return;
    }

    const answersKey = `L${gameState.currentLevel}|${answersWithIndex
      .map(
        (a) => `${a.answerIndex}:${a.answer || ""}:${a.submittedAt ? "1" : "0"}`
      )
      .sort()
      .join("|")}`;

    if (prevAnswersRef.current === answersKey) return;

    prevAnswersRef.current = answersKey;

    setAnswers((prevAnswers) => {
      const newAnswers = { ...prevAnswers };
      answersWithIndex.forEach((ans) => {
        if (ans.submittedAt) {
          newAnswers[ans.answerIndex] = ans.answer || "";
        } else if (!prevAnswers[ans.answerIndex]) {
          newAnswers[ans.answerIndex] = "";
        }
      });
      return newAnswers;
    });
  }, [myAnswers, gameState]);

  // Auto-transition from Writing to Voting when all players submitted
  useEffect(() => {
    if (!gameState || gameState.phase !== "writing") return;
    if (playerAnswers.length === 0) return;

    const uniquePlayerIds = getUniquePlayerIds(playerAnswers);
    const expectedAnswersPerPlayer = gameState.currentLevel;
    const totalExpectedAnswers = uniquePlayerIds.length * expectedAnswersPerPlayer;

    // ตรวจสอบว่าทุกคนส่งคำใบ้ครบหรือยัง
    const allSubmitted = playerAnswers.every(
      (ans) => ans.answer.trim() !== "" && ans.submittedAt !== undefined && ans.submittedAt !== null
    );

    const hasCorrectCount = playerAnswers.length === totalExpectedAnswers;

    if (allSubmitted && hasCorrectCount) {
      // เรียก API เพื่อเริ่ม Voting Phase พร้อม timer
      const startVoting = async () => {
        try {
          const response = await requestJson(`/api/games/ito/${sessionId}/startVoting`, {
            roomId: gameState.roomId,
            currentLevel: gameState.currentLevel,
          });

          if (!response.ok) {
            console.error("Failed to start voting phase");
          }
        } catch (error) {
          console.error("Error starting voting phase:", error);
        }
      };

      startVoting();
    }
  }, [gameState, playerAnswers, sessionId]);

  // Handle submit answer
  const handleSubmitAnswer = async (answerIndex: number) => {
    const answer = answers[answerIndex];
    if (!answer?.trim() || !gameState || submitting) return;

    setSubmitting(true);
    const success = await submitPlayerAnswer(
      sessionId,
      playerId,
      answer.trim(),
      answerIndex
    );

    if (!success) {
      notify("ส่งคำใบ้ไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วกดส่งอีกครั้ง");
    }
    setSubmitting(false);
  };

  // Handle edit answer
  const handleEditAnswer = async (answerIndex: number) => {
    if (submitting) return;

    setSubmitting(true);
    const success = await unsendPlayerAnswer(sessionId, playerId, answerIndex);

    if (!success) {
      notify("แก้ไขคำใบ้ไม่ได้ ลองอีกครั้งก่อนเริ่มโหวต");
    }
    setSubmitting(false);
  };

  // Handle submit vote
  const handleSubmitVote = async () => {
    if (!selectedAnswerId || submitting) return;

    const { playerId: votedPlayerId, answerIndex } = parseAnswerId(selectedAnswerId);

    setSubmitting(true);
    const success = await submitVote(
      sessionId,
      playerId,
      votedPlayerId,
      answerIndex
    );

    if (!success) {
      notify("โหวตไม่สำเร็จ เลือกคำใบ้และยืนยันอีกครั้ง");
    }
    setSubmitting(false);
  };

  // Handle reveal votes
  const handleRevealVotes = useCallback(async () => {
    // Guard: Prevent multiple simultaneous reveals
    if (revealing) return;

    setRevealing(true);
    try {
      await requestJson(`/api/games/ito/${sessionId}/reveal`);
    } catch (error) {
      console.error('Reveal error:', error);
    } finally {
      setTimeout(() => setRevealing(false), 2000);
    }
  }, [revealing, sessionId]);

  // Reset flags when entering voting phase
  useEffect(() => {
    if (gameState?.phase === "voting") {
      mountTimeRef.current = Date.now();
    }
  }, [gameState?.phase]);

  // Restore vote selection if player already voted
  useEffect(() => {
    if (!gameState || gameState.phase !== "voting") return;
    if (!votes || votes.length === 0) return;

    const myVote = votes.find((v) => v.playerId === playerId);

    if (myVote && !selectedAnswerId) {
      const restoredAnswerId = createAnswerId(myVote.votedForPlayerId, myVote.votedForAnswerIndex);
      setSelectedAnswerId(restoredAnswerId);
    }
  }, [votes, gameState, playerId, selectedAnswerId]);

  // Auto-reveal when all players have voted. Votes that arrive during the
  // short post-mount guard are revealed once it ends instead of being dropped.
  useEffect(() => {
    if (!gameState || gameState.phase !== "voting" || revealing || votesLoading) return;

    const uniquePlayerIds = getUniquePlayerIds(playerAnswers);
    const totalPlayers = uniquePlayerIds.length;
    const hasUnrevealedAnswersToVote = playerAnswers.some(a => !a.isRevealed);
    const allPlayersHaveAllAnswers = uniquePlayerIds.every(id =>
      playerAnswers.filter(a => a.playerId === id).length === gameState.currentLevel);
    if (totalPlayers < 2 || !hasUnrevealedAnswersToVote || !allPlayersHaveAllAnswers ||
        voteCount !== totalPlayers) return;

    // F5 protection: give a freshly mounted client time to load current votes.
    const wait = Math.max(0, 2000 - (Date.now() - mountTimeRef.current));
    const timer = setTimeout(handleRevealVotes, wait);
    return () => clearTimeout(timer);
  }, [voteCount, gameState, playerAnswers, revealing, handleRevealVotes, votesLoading]);

  // Auto-reveal when the voting deadline passes. Scheduled from the deadline
  // itself so a client that opens the game after time ran out still moves on.
  useEffect(() => {
    if (phase !== "voting" || phaseEndTimeMs === undefined || revealing || votesLoading || playerAnswers.length === 0) return;
    const now = Date.now();
    const wait = Math.max(0, phaseEndTimeMs - now, 2000 - (now - mountTimeRef.current));
    const timer = setTimeout(handleRevealVotes, wait);
    return () => clearTimeout(timer);
  }, [phase, phaseEndTimeMs, revealing, votesLoading, playerAnswers, handleRevealVotes]);

  // Count remaining time (เฉพาะ Voting Phase เท่านั้น)
  // Layout effect: set the time before paint so the clock never flashes 0:00.
  useLayoutEffect(() => {
    if (phaseEndTimeMs === undefined) {
      setTimeLeft(0);
      return;
    }

    // ไม่แสดง timer ใน Writing Phase
    if (phase === "writing") {
      setTimeLeft(0);
      return;
    }

    const tick = () => {
      const diff = Math.max(0, Math.floor((phaseEndTimeMs - Date.now()) / 1000));
      setTimeLeft(diff);
      if (diff === 0) clearInterval(interval);
    };
    const interval = setInterval(tick, 1000);
    tick();

    return () => clearInterval(interval);
  }, [phaseEndTimeMs, phase]);

  // Auto-transition from reveal phase
  useEffect(() => {
    if (!gameState || gameState.phase !== "reveal") return;

    let stopped = false;
    let timer = setTimeout(advance, REVEAL_SECONDS * 1000);

    async function advance() {
      if (!gameState) return;
      const allRevealedInLevel =
        gameState.revealedNumbers.length >= gameState.totalRounds;

      try {
        if (gameState.status === "lost" || gameState.status === "won") {
          await updateSessionPhase(sessionId, gameState, "finished");
        } else if (allRevealedInLevel) {
          await updateSessionPhase(sessionId, gameState, "levelComplete");
        } else if (!await startVotingPhase(sessionId, gameState.roomId, gameState)) {
          throw new Error("Voting did not start");
        }
      } catch (error) {
        console.error("Failed to leave reveal, retrying:", error);
        if (!stopped) timer = setTimeout(advance, 3000);
      }
    }

    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [gameState, sessionId]);

  // Auto-check if all players ready (levelComplete phase)
  useEffect(() => {
    if (!gameState || gameState.phase !== "levelComplete") return;

    const checkReady = async () => {
      const totalPlayers = getUniquePlayerIds(playerAnswers).length;

      if (readyCount === totalPlayers && totalPlayers > 0) {
        try {
          // Guard: Ensure phase is levelComplete before proceeding
          if (gameState.phase !== "levelComplete") return;

          // All levels completed - finish game
          if (gameState.currentLevel >= gameState.totalLevels) {
            await updateSessionPhase(sessionId, gameState, "finished", { status: "won" });
            return;
          }

          // Start next level
          const response = await requestJson(`/api/games/ito/${sessionId}/nextLevel`);

          if (!response.ok) {
            const result = await response.json();
            console.error('Failed to start next level:', result);
          }
        } catch (error) {
          console.error('Error in checkReady:', error);
        }
      }
    };

    checkReady();
  }, [gameState, sessionId, readyCount, playerAnswers]);

  // Loading state
  if (loading || !gameState) {
    return (
      <div className="flex flex-col items-center gap-3 text-center text-fg">
        <Spinner size="lg" />
        <p className="text-h3">กำลังโหลดเกม...</p>
      </div>
    );
  }

  const answersWithIndex = myAnswers as unknown as ItoPlayerAnswerWithIndex[];

  return (
    <div className="relative">
      {phase !== "finished" && presence}
      {/* Game Header - Sticky */}
      <GameHeader
        questionText={gameState.questionText}
        createdBy={gameState.questionCreatedBy}
        revealedCount={gameState.revealedNumbers.length}
        totalRounds={gameState.totalRounds}
        currentLevel={gameState.currentLevel}
        totalLevels={gameState.totalLevels}
        hearts={gameState.hearts}
        phase={gameState.phase}
        status={gameState.status}
        lastRevealResult={gameState.lastRevealResult || null}
        timeLeft={timeLeft}
        phaseEndTime={gameState.phaseEndTime}
        myNumbers={hidden ? [] : [...answersWithIndex]
          .sort((a, b) => a.answerIndex - b.answerIndex)
          .map((a) => ({ number: a.number, isRevealed: a.isRevealed }))}
        numbersHidden={hidden}
        onToggleNumbers={phase === "writing" || phase === "voting" ? () => setHidden(!hidden) : undefined}
      />

      {(phase === "writing" || phase === "voting") && (
        <div className="mb-3 flex justify-end max-[700px]:hidden">
          <Button variant="outline" aria-pressed={hidden} onClick={() => setHidden(!hidden)}>
            {hidden ? "แสดงเลขลับ" : "ซ่อนเลขลับ"}
          </Button>
        </div>
      )}

      {/* Content Container */}
      <div className="space-y-4 md:space-y-6">
      {/* Phase: Writing */}
      {gameState.phase === "writing" && (
        <WritingPhase
          hidden={hidden}
          myAnswers={answersWithIndex}
          playerAnswers={playerAnswers}
          gameState={gameState}
          answers={answers}
          setAnswers={saveDraft}
          submitting={submitting}
          handleSubmitAnswer={handleSubmitAnswer}
          handleEditAnswer={handleEditAnswer}
        />
      )}

      {/* Phase: Voting */}
      {gameState.phase === "voting" && (
        <VotingPhase
          hidden={hidden}
          myAnswers={answersWithIndex}
          playerAnswers={playerAnswers}
          votes={votes}
          voteCount={voteCount}
          playerId={playerId}
          gameState={gameState}
          answers={answers}
          setAnswers={setAnswers}
          selectedAnswerId={selectedAnswerId}
          setSelectedAnswerId={setSelectedAnswerId}
          submitting={submitting}
          handleSubmitAnswer={handleSubmitAnswer}
          handleSubmitVote={handleSubmitVote}
        />
      )}

      {/* Phase: Reveal */}
      {gameState.phase === "reveal" && (
        <RevealPhase
          playerAnswers={playerAnswers}
          gameState={gameState}
          lastRevealResult={gameState.lastRevealResult || null}
        />
      )}

      {/* Phase: Level Complete */}
      {gameState.phase === "levelComplete" && (
        <LevelCompletePhase
          sessionId={sessionId}
          playerId={playerId}
          playerAnswers={playerAnswers}
          readyPlayers={readyPlayers}
          readyCount={readyCount}
          gameState={gameState}
          submitting={submitting}
          setSubmitting={setSubmitting}
        />
      )}

      {/* Phase: Finished */}
      {gameState.phase === "finished" && (
        <FinishedPhase actions={finishActions} playerAnswers={playerAnswers} gameState={gameState} />
      )}
      </div>
    </div>
  );
}
