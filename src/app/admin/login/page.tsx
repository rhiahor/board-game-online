'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { GoogleAuthProvider, signInWithPopup, signOut, setPersistence, browserSessionPersistence, browserLocalPersistence, type User } from 'firebase/auth';
import { FcGoogle } from 'react-icons/fc';
import { LuArrowLeft } from 'react-icons/lu';
import { ThemeToggle } from '@/components/theme';
import { Alert, Button, Heading, NumberCards, Text } from '@/components/ui';
import { auth } from '@/lib/firebase/config';
import { isAdmin } from '@/lib/firebase/admin';
import { cn } from '@/lib/utils/cn';

const NOT_ADMIN = 'บัญชี Google นี้ไม่มีสิทธิ์ใช้หน้าแอดมิน ลองเลือกบัญชีอื่น';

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

type Step = 'idle' | 'google' | 'checking' | 'opening';
const stepLabels: Record<Step, string> = {
  idle: 'เข้าสู่ระบบด้วย Google',
  google: 'รอเลือกบัญชี Google',
  checking: 'กำลังตรวจสิทธิ์',
  opening: 'กำลังเปิดหลังบ้าน',
};

export default function AdminLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('idle');
  const [error, setError] = useState('');
  const [rememberMe, setRememberMe] = useState<boolean | null>(null);
  const attempt = useRef(0);

  useEffect(() => {
    setRememberMe(localStorage.getItem('adminRememberMe') === 'true');
    localStorage.removeItem('adminEmail'); // ค้างจากฟอร์มรหัสผ่านเดิม
  }, []);

  // ล็อกอินค้างอยู่แล้ว ไม่ต้องกดซ้ำ
  useEffect(() => {
    let active = true;
    auth.authStateReady().then(async () => {
      if (!auth.currentUser || !await isAdmin(auth.currentUser) || !active || attempt.current) return;
      setStep('opening');
      router.replace('/admin');
    }).catch(() => {});
    return () => { active = false; };
  }, [router]);

  // ตั้งไว้ก่อนกดปุ่ม เพราะ Safari บล็อกป๊อปอัปที่เปิดหลัง await
  useEffect(() => {
    if (rememberMe === null) return;
    setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence).catch(console.error);
  }, [rememberMe]);

  async function enter(user: User) {
    setStep('checking');
    if (!(await isAdmin(user))) {
      await signOut(auth);
      setError(NOT_ADMIN);
      setStep('idle');
      return;
    }
    if (rememberMe) localStorage.setItem('adminRememberMe', 'true');
    else localStorage.removeItem('adminRememberMe');
    localStorage.setItem('adminLastActivity', Date.now().toString());
    setStep('opening'); // ค้างไว้จนหน้าใหม่ขึ้น ปุ่มจะได้ไม่กระพริบกลับ
    router.replace('/admin');
  }

  // กดซ้ำได้ระหว่างรอ: Firebase ยกเลิกหน้าต่างเก่า และผลของรอบเก่าจะถูกข้ามไป
  async function login() {
    const id = ++attempt.current;
    setError('');
    setStep('google');
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const { user } = await signInWithPopup(auth, provider);
      await enter(user);
    } catch (err) {
      if (id !== attempt.current) return;
      const message = ERRORS[(err as { code?: string }).code ?? ''];
      if (message === undefined) console.error('Admin login failed:', err);
      setError(message ?? 'เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่');
      setStep('idle');
    }
  }

  const busy = step !== 'idle';

  return (
    <div className="flex min-h-[100dvh] flex-col bg-bg text-fg md:grid md:grid-cols-2">
      <div className="grid place-items-center border-b-2 border-ink on-primary bg-primary px-4 pb-8 pt-[calc(2rem+env(safe-area-inset-top))] md:border-b-0 md:border-r-2 md:py-8">
        <NumberCards size="lg" busy={busy} />
      </div>

      <div className="flex flex-1 flex-col px-5 pb-6 pt-4 md:px-10">
        <div className="flex items-center justify-between">
          <Button href="/" variant="ghost" size="sm" icon={<LuArrowLeft aria-hidden />} className="-ml-3">หน้าผู้เล่น</Button>
          <ThemeToggle />
        </div>

        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-8">
          <Heading level="h1">หลังบ้านบอร์ดเกม</Heading>
          <Text tone="muted" className="mb-6 mt-2">สำหรับผู้ดูแล ใช้บัญชี Google ที่ได้รับสิทธิ์</Text>

          {error && <Alert tone="danger" className="mb-5">{error}</Alert>}

          <Button variant="outline" size="lg" fullWidth loading={busy} className={cn("px-3 sm:px-7", busy && "disabled:opacity-100")} disabled={rememberMe === null} icon={<FcGoogle aria-hidden className="h-6 w-6 shrink-0" />} onClick={login}>
            {stepLabels[step]}
          </Button>
          <p role="status" className="sr-only">{busy ? stepLabels[step] : ''}</p>

          {step === 'google' ? (
            <div className="mt-3 flex min-h-11 flex-wrap items-center gap-x-1 text-small text-fg-muted">
              ไม่เห็นหน้าต่าง Google?
              <button type="button" onClick={login} className="min-h-11 rounded px-1 font-semibold text-fg underline underline-offset-4">เปิดอีกครั้ง</button>
            </div>
          ) : (
            <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 text-small">
              <input type="checkbox" checked={rememberMe ?? false} disabled={busy} onChange={e => setRememberMe(e.target.checked)} className="h-5 w-5 accent-secondary" />
              จำการเข้าสู่ระบบในเครื่องนี้
            </label>
          )}
        </main>
      </div>
    </div>
  );
}
