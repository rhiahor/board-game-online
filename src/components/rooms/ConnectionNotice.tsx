'use client';

import { useEffect, useState } from 'react';

export default function ConnectionNotice() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener('offline', sync);
    window.addEventListener('online', sync);
    window.addEventListener('pageshow', sync);
    return () => {
      window.removeEventListener('offline', sync);
      window.removeEventListener('online', sync);
      window.removeEventListener('pageshow', sync);
    };
  }, []);
  return offline ? <div role="status" className="sticky top-0 z-50 bg-warning p-3 text-center text-on-status">
    ออฟไลน์ · ระบบจะเชื่อมต่อใหม่เมื่อมีอินเทอร์เน็ต กรุณารอก่อนส่งคำตอบ
  </div> : null;
}
