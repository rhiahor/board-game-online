/**
 * Firestore Utilities
 * ฟังก์ชันสำหรับจัดการข้อมูลใน Firestore
 */

import {
  updateDoc,
  serverTimestamp,
  getDoc
} from 'firebase/firestore';
import { roomPlayerRef, roomRef } from './refs';

/**
 * ข้อมูลเริ่มต้นของผู้เล่นใหม่ในห้อง (ใช้ตอนสร้างห้องและเข้าร่วมห้อง)
 */
export function createPlayerData(playerId: string, playerName: string, isHost: boolean) {
  return {
    id: playerId,
    name: playerName.trim(),
    isHost,
    isReady: false,
    isOnline: true,
    lastSeenAt: serverTimestamp(),
    joinedAt: serverTimestamp(),
  };
}

/**
 * Toggle Ready - เปลี่ยนสถานะ ready ของผู้เล่น
 */
export async function toggleReady(
  roomId: string,
  playerId: string,
  currentReadyState: boolean
): Promise<void> {
  try {
    const playerRef = roomPlayerRef(roomId, playerId);
    await updateDoc(playerRef, {
      isReady: !currentReadyState,
    });

    console.log(`✅ Toggled ready state for player ${playerId}`);
  } catch (error) {
    console.error('Error toggling ready:', error);
    throw new Error('ไม่สามารถเปลี่ยนสถานะ Ready ได้');
  }
}

/**
 * Start Game - เริ่มเกม (เฉพาะ host)
 */
export async function startGame(roomId: string): Promise<void> {
  try {
    const roomDocRef = roomRef(roomId);
    await updateDoc(roomDocRef, {
      status: 'playing',
      updatedAt: serverTimestamp(),
    });

    console.log(`✅ Started game in room ${roomId}`);
  } catch (error) {
    console.error('Error starting game:', error);
    throw new Error('ไม่สามารถเริ่มเกมได้');
  }
}

/**
 * Update Room Settings - อัพเดทการตั้งค่าห้อง (เฉพาะ host)
 */
export async function updateRoomSettings(
  roomId: string,
  hostId: string,
  settings: {
    maxPlayers?: number;
    timeLimit?: number;
  }
): Promise<void> {
  try {
    // Verify room exists and user is host
    const roomDocRef = roomRef(roomId);
    const roomSnap = await getDoc(roomDocRef);

    if (!roomSnap.exists()) {
      throw new Error('ไม่พบห้อง');
    }

    const roomData = roomSnap.data();

    if (roomData.hostId !== hostId) {
      throw new Error('เฉพาะ host เท่านั้นที่สามารถเปลี่ยนการตั้งค่าได้');
    }

    // Guard: maxPlayers must be >= current players
    if (settings.maxPlayers !== undefined) {
      if (settings.maxPlayers < roomData.currentPlayers) {
        throw new Error(`จำนวนผู้เล่นสูงสุดต้องมากกว่าหรือเท่ากับจำนวนผู้เล่นปัจจุบัน (${roomData.currentPlayers} คน)`);
      }
    }

    // Update only provided settings
    const updateData: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };

    if (settings.maxPlayers !== undefined) {
      updateData.maxPlayers = settings.maxPlayers;
    }

    if (settings.timeLimit !== undefined) {
      updateData.timeLimit = settings.timeLimit;
    }

    await updateDoc(roomDocRef, updateData);

    console.log(`✅ Updated room settings in room ${roomId}`);
  } catch (error) {
    console.error('Error updating room settings:', error);
    throw error;
  }
}
