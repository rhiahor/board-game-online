"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { LuX } from "react-icons/lu";
import { Modal } from "./Modal";
import { Button } from "./Button";
import { IconButton } from "./IconButton";

type Prompt = { message: string; action: string; danger: boolean; resolve: (ok: boolean) => void };
type Toast = { message: string; success: boolean };

export function notify(message: string, success = false) {
  window.dispatchEvent(new CustomEvent<Toast>("board:toast", { detail: { message, success } }));
}

/** danger = การกระทำที่ย้อนกลับไม่ได้ ปุ่มยืนยันจะเป็นสีแดง */
export function ask(message: string, action: string, danger = false) {
  return new Promise<boolean>(resolve => {
    window.dispatchEvent(new CustomEvent<Prompt>("board:confirm", { detail: { message, action, danger, resolve } }));
  });
}

export default function Notices() {
  const path = usePathname();
  const [toast, setToast] = useState<Toast>();
  const [prompt, setPrompt] = useState<Prompt>();
  const pending = useRef<Prompt | undefined>(undefined);

  function finish(ok: boolean) {
    pending.current?.resolve(ok);
    pending.current = undefined;
    setPrompt(undefined);
  }

  useEffect(() => {
    const show = (e: Event) => setToast((e as CustomEvent<Toast>).detail);
    const request = (e: Event) => {
      const next = (e as CustomEvent<Prompt>).detail;
      if (pending.current) return next.resolve(false);
      pending.current = next;
      setPrompt(next);
    };
    window.addEventListener("board:toast", show);
    window.addEventListener("board:confirm", request);
    return () => {
      window.removeEventListener("board:toast", show);
      window.removeEventListener("board:confirm", request);
      pending.current?.resolve(false);
    };
  }, []);

  useEffect(() => { finish(false); }, [path]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), toast.success ? 3500 : 7500);
    return () => clearTimeout(timer);
  }, [toast]);

  return <>
    {toast && <div className="app-toast fixed z-toast flex items-center gap-3 rounded-lg border-2 border-ink bg-surface p-2 pl-4 text-fg shadow-brutal">
      <span aria-hidden className={toast.success ? "h-3 w-3 shrink-0 rounded-full bg-success" : "h-3 w-3 shrink-0 rounded-full bg-danger"} />
      <span role={toast.success ? "status" : "alert"} className="min-w-0 flex-1 break-words text-small font-semibold">{toast.message}</span>
      <IconButton variant="ghost" icon={<LuX />} label="ปิดข้อความ" onClick={() => setToast(undefined)} />
    </div>}
    <Modal open={!!prompt} onClose={() => finish(false)} title={prompt?.action} size="sm"
      footer={<>
        <Button variant="outline" onClick={() => finish(false)}>ยกเลิก</Button>
        <Button variant={prompt?.danger ? "danger" : "primary"} onClick={() => finish(true)}>{prompt?.action}</Button>
      </>}>
      <p className="whitespace-pre-line break-words">{prompt?.message}</p>
    </Modal>
  </>;
}
