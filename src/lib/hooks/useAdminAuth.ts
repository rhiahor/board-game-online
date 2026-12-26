/**
 * Custom Hook: useAdminAuth
 * ตรวจสอบการ login ของหน้า Admin: ถ้ายังไม่ login หรือไม่ใช่ Admin จะพาไปหน้า /admin/login
 * และเริ่มจับเวลา auto logout (useAdminActivity)
 * ใช้ที่ AdminFrame ที่เดียว หน้าอื่นใช้ useAdminUser
 */

'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth } from '@/lib/firebase/config';
import { isAdmin } from '@/lib/firebase/admin';
import { useAdminActivity } from './useAdminActivity';

export function useAdminAuth() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useAdminActivity();

  useEffect(() => onAuthStateChanged(auth, async (currentUser) => {
    if (!currentUser) {
      setUser(null);
      router.replace('/admin/login');
      return;
    }
    // เน็ตมีปัญหาก็ให้ผ่านไปก่อน เพราะ firestore.rules เป็นตัวกันข้อมูลจริง
    if (await isAdmin(currentUser).catch(() => true)) setUser(currentUser);
    else await signOut(auth); // callback นี้จะถูกเรียกอีกครั้งและพาไปหน้า login
  }), [router]);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Error logging out:', error);
    }
  }, []);

  return { user, logout };
}
