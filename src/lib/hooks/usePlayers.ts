/**
 * Custom Hook: usePlayers
 * จัดการ state ของผู้เล่นในห้อง
 * Listen to players sub-collection แบบ real-time จาก Firestore
 */

'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { updateDoc, serverTimestamp, query, orderBy, onSnapshot, DocumentData } from 'firebase/firestore';
import { notify } from '@/components/ui/Notices';
import { changes, HEARTBEAT_MS, presenceAt } from '@/lib/utils/presence';
import { roomPlayerRef, roomPlayersRef } from '@/lib/firebase/refs';
import { Player } from '@/types';

interface UsePlayersResult {
  players: Player[];
  confirmed: boolean;
  loading: boolean;
  error: string | null;
}

export function usePlayers(roomId: string, playerId: string | null): UsePlayersResult {
  const [confirmed, setConfirmed] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!roomId) {
      setLoading(false);
      setError('Room ID is required');
      return;
    }

    // Reference to players sub-collection
    const playersRef = roomPlayersRef(roomId);

    // Query: order by joinedAt (ascending - first joined first)
    const q = query(playersRef, orderBy('joinedAt', 'asc'));

    // Subscribe to real-time updates
    const unsubscribe = onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snapshot) => {
        setConfirmed(!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites);
        const playersData: Player[] = [];

        snapshot.forEach((doc) => {
          const data = doc.data({ serverTimestamps: 'previous' }) as DocumentData;

          // Convert Firestore Timestamp to Date
          const player: Player = {
            id: data.id,
            name: data.name,
            avatar: data.avatar,
            isHost: data.isHost,
            isReady: data.isReady,
            isOnline: true,
            lastSeenAt: data.lastSeenAt?.toMillis() ?? data.joinedAt?.toMillis(),
            joinedAt: data.joinedAt?.toDate() || new Date(),
          };

          playersData.push(player);
        });

        setPlayers(playersData);
        setError(null);
        setLoading(false);
      },
      (err) => {
        console.error('Error listening to players:', err);
        setError('โหลดรายชื่อผู้เล่นไม่ได้');
        setLoading(false);
      }
    );

    // Cleanup: unsubscribe on unmount
    return () => {
      unsubscribe();
    };
  }, [roomId]);

  // Every open tab renews the same lease. Closing one tab never marks another offline.
  const member = players.some(p => p.id === playerId);
  const [syncedRoom, setSyncedRoom] = useState<string>();
  const [clock, setClock] = useState<{ server: number; local: number }>();
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!member || !playerId) return;
    const ref = roomPlayerRef(roomId, playerId);
    let pending = false;
    let active = true;
    const beat = async () => {
      if (!navigator.onLine || pending) return;
      pending = true;
      try {
        await updateDoc(ref, { lastSeenAt: serverTimestamp() });
        if (active) setSyncedRoom(roomId);
      } catch {
        // A concurrent departure can delete the document. Never recreate it.
      } finally {
        pending = false;
      }
    };
    const resume = () => { if (!document.hidden) void beat(); };
    void beat();
    const interval = setInterval(beat, HEARTBEAT_MS);
    const tick = setInterval(() => setNow(performance.now()), 1000);
    window.addEventListener('online', beat);
    document.addEventListener('visibilitychange', resume);
    return () => {
      active = false;
      clearInterval(interval);
      clearInterval(tick);
      window.removeEventListener('online', beat);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [roomId, member, playerId]);

  const seen = players.find(p => p.id === playerId)?.lastSeenAt;
  useEffect(() => {
    if (confirmed && seen && syncedRoom === roomId) {
      const local = performance.now();
      setClock(prev => prev?.server === seen ? prev : { server: seen, local });
    }
  }, [seen, confirmed, syncedRoom, roomId]);

  // Cap extrapolation if our connection stalls so peers don't all appear
  // offline. Removal always rechecks the server timestamps in a transaction.
  const elapsed = clock ? Math.max(0, now - clock.local) : 0;
  const trusted = confirmed && !!clock && elapsed < 15_000;
  const serverNow = clock ? clock.server + Math.min(elapsed, HEARTBEAT_MS) : 0;
  const roster = useMemo(() => players.map(p => {
    const absentMs = Math.max(0, serverNow - (p.lastSeenAt ?? serverNow));
    const presence = presenceAt(absentMs);
    return { ...p, presence, absentMs, isOnline: presence !== 'offline' };
  }), [players, serverNow]);

  const previous = useRef<{ roomId: string; roster: Player[] } | null>(null);
  useEffect(() => {
    if (!trusted || !playerId || !member || !seen || seen !== clock?.server) return;
    if (previous.current?.roomId === roomId) {
      const messages = changes(previous.current.roster, roster, playerId);
      if (messages.length) notify(messages.join(' · '), messages.every(m => m.endsWith('กลับมาแล้ว')));
    }
    previous.current = { roomId, roster };
  }, [trusted, member, playerId, roomId, roster, seen, clock]);

  return { players: roster, confirmed, loading, error };
}
