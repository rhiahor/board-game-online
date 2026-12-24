'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Button, Modal } from '@/components/ui';

const QR = dynamic(() => import('qrcode.react').then(m => m.QRCodeSVG));

export default function Invite({ code }: { code: string }) {
  const [url, setUrl] = useState('');
  const [message, setMessage] = useState('');
  const invite = () => new URL('/join-room?code=' + encodeURIComponent(code), location.origin).href;
  async function share() {
    const link = invite();
    setMessage('');
    try {
      if (navigator.share) {
        await navigator.share({ title: 'มาเล่นบอร์ดเกมกัน', url: link });
      } else {
        await navigator.clipboard.writeText(link);
        setMessage('คัดลอกลิงก์แล้ว');
      }
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError')) setUrl(link);
    }
  }
  return <>
    <div className="mt-3 flex flex-wrap justify-center gap-2">
      <Button size="sm" onClick={share}>แชร์ลิงก์</Button>
      <Button size="sm" variant="outline" onClick={() => setUrl(invite())}>QR Code</Button>
    </div>
    <span role="status">{message}</span>
    <Modal open={!!url} title="สแกนเพื่อเข้าห้อง" onClose={() => setUrl('')}>
      {url && <QR value={url} size={240} marginSize={4} className="mx-auto h-auto max-w-full" />}
      <input aria-label="ลิงก์เข้าห้อง" className="mt-3 w-full rounded border p-2 text-black bg-white" readOnly value={url} onFocus={e => e.target.select()} />
    </Modal>
  </>;
}
