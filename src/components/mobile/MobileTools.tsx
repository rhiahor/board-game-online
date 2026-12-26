"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { LuSettings, LuDownload } from "react-icons/lu";
import { Button, IconButton, Modal } from "@/components/ui";
import { useTheme, type Theme } from "@/components/theme/ThemeProvider";
import { cue, defaults, preferences, unlockSound, type Preferences } from "./feedback";

type InstallEvent = Event & { prompt(): Promise<void> };
const themes: [Theme, string][] = [["light", "สว่าง"], ["dark", "มืด"], ["system", "ตามระบบ"]];
const labels = { sound: "เสียงเมื่อเปลี่ยนช่วงเกม", vibrate: "สั่นเมื่อเปลี่ยนช่วงเกม", motion: "ภาพเคลื่อนไหว", awake: "เปิดหน้าจอไว้ระหว่างเล่น" };

export function SettingsButton({ className }: { className?: string }) {
  return <IconButton icon={<LuSettings />} label="ตั้งค่าการเล่นและธีม" className={className}
    onClick={() => window.dispatchEvent(new Event("board:settings"))} />;
}

function useScreenAwake(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | undefined;
    let disposed = false;
    let pending = false;
    async function sync() {
      if (document.hidden || pending || (lock && !lock.released)) return;
      pending = true;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (disposed || document.hidden) await next.release();
        else lock = next;
      } catch { /* Low battery or browser policy may prevent a lock. */ }
      finally { pending = false; }
    }
    void sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", sync);
      void lock?.release().catch(() => {});
    };
  }, [enabled]);
}

export default function MobileTools() {
  const path = usePathname();
  const playing = path.startsWith("/game/");
  const { theme, setTheme } = useTheme();
  const [panel, setPanel] = useState<"settings" | "install" | null>(null);
  const [options, setOptions] = useState(defaults);
  const [installer, setInstaller] = useState<InstallEvent>();
  const [installed, setInstalled] = useState(false);
  const [update, setUpdate] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  useScreenAwake(playing && options.awake);

  useEffect(() => {
    setOptions(preferences());
    const settings = () => setPanel("settings");
    const install = () => setPanel("install");
    const prompt = (event: Event) => {
      event.preventDefault();
      setInstaller(event as InstallEvent);
    };
    const complete = () => { setInstalled(true); setPanel(null); };
    setInstalled(matchMedia("(display-mode: standalone)").matches ||
      !!(navigator as Navigator & { standalone?: boolean }).standalone);
    window.addEventListener("board:settings", settings);
    window.addEventListener("board:install", install);
    window.addEventListener("beforeinstallprompt", prompt);
    window.addEventListener("appinstalled", complete);
    return () => {
      window.removeEventListener("board:settings", settings);
      window.removeEventListener("board:install", install);
      window.removeEventListener("beforeinstallprompt", prompt);
      window.removeEventListener("appinstalled", complete);
    };
  }, []);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-reduce-motion", !options.motion);
    if (!options.sound) return;
    // On touch screens pointerdown is not a user gesture, so audio stays locked.
    const gestures = ["pointerup", "touchend", "click", "keydown"];
    gestures.forEach(type => document.addEventListener(type, unlockSound, true));
    return () => gestures.forEach(type => document.removeEventListener(type, unlockSound, true));
  }, [options.motion, options.sound]);

  useEffect(() => {
    const current = process.env.NEXT_PUBLIC_BOARD_RELEASE;
    if (!current || process.env.NODE_ENV !== "production") return;
    let last = Date.now();
    async function check() {
      if (document.hidden || !navigator.onLine || Date.now() - last < 60_000) return;
      last = Date.now();
      try {
        const response = await fetch("/api/version", { cache: "no-store" });
        if (!response.ok) return;
        const { version } = await response.json();
        if (version && current !== version) setUpdate(true);
      } catch { /* Recheck when online. */ }
    }
    const timer = setInterval(check, 15 * 60_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, []);

  function toggle(key: keyof Preferences) {
    const next = { ...options, [key]: !options[key] };
    setOptions(next);
    try { localStorage.setItem("play-preferences", JSON.stringify(next)); } catch {}
    if (key === "sound" && next.sound) unlockSound();
    if (key === "vibrate" && next.vibrate) cue({ ...next, sound: false });
  }

  async function install() {
    if (!installer) return;
    setInstaller(undefined);
    try { await installer.prompt(); } catch { /* Keep manual instructions visible. */ }
  }

  return <>
    {update && !dismissed && !path.startsWith("/admin") && <div role="status" className="flex flex-wrap items-center justify-center gap-3 bg-surface-muted p-2 text-small">
      {playing ? "มีเวอร์ชันใหม่ เล่นต่อได้เลย แล้วอัปเดตหลังจบเกม" : "มีเวอร์ชันใหม่พร้อมใช้งาน"}
      {!playing && <Button onClick={() => location.reload()}>อัปเดตเลย</Button>}
      <Button variant="ghost" onClick={() => setDismissed(true)}>ไว้ทีหลัง</Button>
    </div>}
    <Modal open={!!panel} title={panel === "install" ? "ติดตั้งบอร์ดเกม" : "ตั้งค่าการเล่น"} onClose={() => setPanel(null)} size="md">
      {panel === "settings" ? <div className="space-y-4">
        <fieldset><legend className="mb-2 font-semibold">ธีม</legend>
          <div className="grid grid-cols-3 gap-2">{themes.map(([id, label]) =>
            <Button key={id} size="sm" aria-pressed={theme === id} variant={theme === id ? "primary" : "outline"} onClick={() => setTheme(id)}>{label}</Button>
          )}</div>
        </fieldset>
        <div className="divide-y divide-current/20">
          {(Object.keys(labels) as (keyof Preferences)[]).map(key => {
            const supported = (key !== "awake" || !!navigator.wakeLock) && (key !== "vibrate" || !!navigator.vibrate) && (key !== "sound" || !!window.AudioContext);
            return <label key={key} className="flex min-h-12 items-center justify-between gap-2 py-2">
              <span>{labels[key]}{!supported && <small className="block">อุปกรณ์นี้ไม่รองรับ</small>}</span>
              <input className="size-5 shrink-0 accent-current" type="checkbox" disabled={!supported} checked={supported && options[key]} onChange={() => toggle(key)} />
            </label>;
          })}
        </div>
        <p className="text-small text-fg-muted">หากเครื่องตั้งค่าลดการเคลื่อนไหว เกมจะใช้ค่านั้นเสมอ</p>
        {(options.sound || options.vibrate) && <Button variant="outline" fullWidth onClick={async () => { if (options.sound) await unlockSound(); cue(options); }}>ลองเสียงและการสั่น</Button>}
        {!installed && <Button fullWidth icon={<LuDownload />} onClick={() => setPanel("install")}>ติดตั้งบนหน้าจอหลัก</Button>}
      </div> : panel === "install" && <div className="space-y-4">
        {installed ? <p>คุณกำลังใช้แอปจากหน้าจอหลักแล้ว</p> : <>
          {installer && <Button fullWidth onClick={install}>ติดตั้งแอป</Button>}
          <p><strong>iPhone / iPad</strong><br />เปิดใน Safari แตะปุ่มแชร์ เลือก “เพิ่มไปยังหน้าจอโฮม” แล้วแตะ “เพิ่ม”</p>
          <p><strong>Android</strong><br />เปิดใน Chrome แตะเมนู ⋮ เลือก “ติดตั้งแอป” หรือ “เพิ่มลงในหน้าจอหลัก”</p>
          <p className="text-small text-fg-muted">เกมใช้การเชื่อมต่ออินเทอร์เน็ตเพื่อเล่นกับเพื่อน</p>
        </>}
      </div>}
    </Modal>
  </>;
}
