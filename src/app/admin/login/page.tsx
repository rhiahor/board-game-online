'use client';

import { useState, useEffect } from 'react';
import { GoogleAuthProvider, signInWithPopup, signOut, setPersistence, browserSessionPersistence, browserLocalPersistence } from 'firebase/auth';
import { FcGoogle } from 'react-icons/fc';
import { auth } from '@/lib/firebase/config';
import { isAdmin } from '@/lib/firebase/admin';
import { useRouter } from 'next/navigation';

const NOT_ADMIN = 'บัญชี Google นี้ไม่มีสิทธิ์ใช้หน้าแอดมิน';

const ERRORS: Record<string, string> = {
  'auth/popup-closed-by-user': '',
  'auth/cancelled-popup-request': '',
  'auth/popup-blocked': 'เบราว์เซอร์บล็อกหน้าต่างของ Google กรุณาอนุญาตป๊อปอัปแล้วลองใหม่',
  'auth/network-request-failed': 'เชื่อมต่อไม่ได้ กรุณาเช็กอินเทอร์เน็ตแล้วลองใหม่',
  'auth/operation-not-allowed': 'ยังไม่ได้เปิด Google ใน Firebase Authentication',
  'auth/unauthorized-domain': 'ยังไม่ได้เพิ่มโดเมนนี้ใน Firebase Authentication',
  // ปิดการสมัครไว้ บัญชีที่ไม่มีใน Firebase จึงได้ error นี้
  'auth/admin-restricted-operation': NOT_ADMIN,
  'auth/user-disabled': NOT_ADMIN,
};

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState<boolean | null>(null);

  useEffect(() => {
    setRememberMe(localStorage.getItem('adminRememberMe') === 'true');
    localStorage.removeItem('adminEmail'); // ค้างจากฟอร์มรหัสผ่านเดิม
  }, []);

  // ตั้งไว้ก่อนกดปุ่ม เพราะ Safari บล็อกป๊อปอัปที่เปิดหลัง await
  useEffect(() => {
    if (rememberMe === null) return;
    setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence).catch(console.error);
  }, [rememberMe]);

  const handleLogin = async () => {
    setError('');
    setLoading(true);

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const { user } = await signInWithPopup(auth, provider);

      if (!(await isAdmin(user))) {
        await signOut(auth);
        setError(NOT_ADMIN);
        return;
      }

      if (rememberMe) localStorage.setItem('adminRememberMe', 'true');
      else localStorage.removeItem('adminRememberMe');
      localStorage.setItem('adminLastActivity', Date.now().toString());
      router.push('/admin');
    } catch (err) {
      const message = ERRORS[(err as { code?: string }).code ?? ''];
      if (message === undefined) console.error('Admin login failed:', err);
      setError(message ?? 'เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-lg shadow-lg p-8 border border-gray-200">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-slate-700 rounded-lg flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Admin Panel</h1>
            <p className="text-gray-600 text-sm">เข้าสู่ระบบเพื่อจัดการระบบ</p>
          </div>

          {/* Error Message */}
          {error && (
            <div role="alert" className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogin}
            disabled={loading || rememberMe === null}
            className="flex min-h-12 w-full items-center justify-center gap-3 rounded-lg border border-gray-300 bg-white px-4 font-semibold text-gray-800 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FcGoogle aria-hidden className="h-5 w-5" />
            {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วย Google'}
          </button>

          <label className="mt-3 flex min-h-11 cursor-pointer items-center justify-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={rememberMe ?? false}
              disabled={loading}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 cursor-pointer rounded border-gray-300 text-slate-700 focus:ring-2 focus:ring-slate-600"
            />
            จำการเข้าสู่ระบบ
          </label>

          {/* Back to Home */}
          <div className="mt-6 text-center">
            <button
              onClick={() => router.push('/')}
              className="min-h-11 text-gray-600 hover:text-gray-900 transition-colors text-sm inline-flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              กลับหน้าหลัก
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
