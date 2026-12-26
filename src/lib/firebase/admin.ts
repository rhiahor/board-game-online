import { doc, getDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from './config';

/**
 * ผู้ใช้มีชื่อในคอลเลกชัน admins หรือไม่ (document id = อีเมลตัวพิมพ์เล็ก)
 * ใช้ตัดสินว่าจะแสดงหน้า Admin ไหม ส่วนสิทธิ์จริงบังคับที่ firestore.rules
 */
export async function isAdmin(user: User): Promise<boolean> {
  if (!user.email) return false;
  try {
    return (await getDoc(doc(db, 'admins', user.email))).exists();
  } catch (error) {
    if ((error as { code?: string }).code === 'permission-denied') return false;
    throw error;
  }
}
